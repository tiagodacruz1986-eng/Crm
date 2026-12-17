// Carte Grise → Odoo : petit serveur local (sur ce PC uniquement) qui sert l'écran et parle à l'IA et à Odoo.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { lireReglages, reglagesPublics, enregistrerReglages } from './src/reglages.js';
import { lireCarteGrise, erreurIa, MODELE_IA } from './src/lecture.js';
import { Odoo, ErreurOdoo, chercherDoublons, creerTout, catalogue } from './src/odoo.js';
import { normaliserPlaque, normaliserVin, problemesVin, formaterCodePostal, nomClient, estLeasing, dateIso } from './src/regles.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5199;
const HOTES = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const MAX_CORPS = 40 * 1024 * 1024;

const memoriserBase = (db) => enregistrerReglages({ odoo: { db } });
const odooDepuisReglages = () => new Odoo(lireReglages().odoo, memoriserBase);

/** Propositions prêtes pour le formulaire à partir de la lecture de l'IA. */
export function preparer(lecture) {
  const t = lecture.titulaire || {};
  const v = lecture.vehicule || {};
  const avertissements = [];
  const vin = normaliserVin(v.vin);
  avertissements.push(...problemesVin(vin));
  if (estLeasing(t.nom)) avertissements.push(`Le titulaire « ${t.nom} » semble être une société de leasing : qui est le client à facturer (conducteur ou entreprise) ?`);
  if (lecture.champs_illisibles?.length) avertissements.push(`Illisible ou absent : ${lecture.champs_illisibles.join(', ')}.`);
  if (lecture.remarques) avertissements.push(lecture.remarques);
  return {
    client: {
      est_societe: Boolean(t.est_societe),
      nom: t.nom || '',
      prenom: t.prenom || '',
      nom_complet: nomClient(t),
      rue: t.rue || '',
      code_postal: formaterCodePostal(t.code_postal, t.pays || 'LU'),
      ville: t.ville || '',
      pays: String(t.pays || 'LU').toUpperCase(),
      telephone: '',
      email: '',
    },
    vehicule: {
      plaque: normaliserPlaque(v.plaque),
      vin,
      marque: v.marque || '',
      modele: v.modele || '',
      variante: v.variante || '',
      version: v.version || '',
      date_premiere_immatriculation: dateIso(v.date_premiere_immatriculation),
      carburant: v.carburant || 'inconnu',
      cylindree_cm3: v.cylindree_cm3 || 0,
      puissance_kw: v.puissance_kw || 0,
      couleur: v.couleur || '',
      places: v.places || 0,
      co2: v.co2 || 0,
      norme_euro: v.norme_euro || '',
    },
    avertissements,
  };
}

const actions = {
  'GET /api/reglages': () => reglagesPublics(),
  'POST /api/reglages': (corps) => enregistrerReglages(corps),

  'POST /api/tester': async () => {
    const r = lireReglages();
    const resultat = { odoo: null, ia: null };
    try {
      const odoo = new Odoo(r.odoo, memoriserBase);
      await odoo.connecter();
      const n = await odoo.appel('fleet.vehicle', 'search_count', [[]]);
      resultat.odoo = { ok: true, message: `Connecté à Odoo : ${n} véhicules dans le parc.` };
    } catch (e) {
      resultat.odoo = { ok: false, message: e.message };
    }
    try {
      if (!r.anthropic_key) throw new Error('Clé Anthropic manquante.');
      await new Anthropic({ apiKey: r.anthropic_key, authToken: null }).models.retrieve(MODELE_IA);
      resultat.ia = { ok: true, message: 'Clé Anthropic valide.' };
    } catch (e) {
      resultat.ia = { ok: false, message: erreurIa(e) };
    }
    return resultat;
  },

  'POST /api/lire': async (corps) => {
    const r = lireReglages();
    let lecture;
    try {
      lecture = await lireCarteGrise(corps.fichiers, r.anthropic_key);
    } catch (e) {
      throw new Error(erreurIa(e));
    }
    const propose = preparer(lecture);
    let doublons = { vehicules: [], clients: [], jobcards: [] };
    try {
      doublons = await chercherDoublons(odooDepuisReglages(), { ...propose.vehicule, ...propose.client });
    } catch (e) {
      propose.avertissements.push(`Recherche des doublons dans Odoo impossible : ${e.message}`);
    }
    return { ...propose, doublons };
  },

  'POST /api/doublons': (corps) => chercherDoublons(odooDepuisReglages(), corps),
  'GET /api/catalogue': () => catalogue(odooDepuisReglages()),
  'POST /api/creer': (corps) => creerTout(odooDepuisReglages(), { ...corps, reglages: lireReglages() }),
};

function repondre(res, statut, donnees, type = 'application/json; charset=utf-8') {
  res.writeHead(statut, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type.startsWith('application/json') ? JSON.stringify(donnees) : donnees);
}

function lireCorps(req) {
  return new Promise((ok, ko) => {
    const morceaux = [];
    let taille = 0;
    req.on('data', (m) => {
      taille += m.length;
      if (taille > MAX_CORPS) { ko(new Error('Fichier trop lourd (40 Mo au maximum).')); req.destroy(); }
      else morceaux.push(m);
    });
    req.on('end', () => {
      if (!morceaux.length) return ok({});
      try { ok(JSON.parse(Buffer.concat(morceaux).toString('utf8'))); } catch { ko(new Error('Requête illisible.')); }
    });
    req.on('error', ko);
  });
}

export const serveur = http.createServer(async (req, res) => {
  // Uniquement depuis ce PC, et jamais depuis une autre page web
  if (!HOTES.has(req.headers.host)) return repondre(res, 403, { erreur: 'Accès refusé.' });
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return repondre(res, 200, fs.readFileSync(path.join(ICI, 'public', 'index.html')), 'text/html; charset=utf-8');
  }
  const action = actions[`${req.method} ${url.pathname}`];
  if (!action) return repondre(res, 404, { erreur: 'Introuvable.' });
  if (req.method === 'POST' && !String(req.headers['content-type'] || '').startsWith('application/json')) {
    return repondre(res, 415, { erreur: 'Format refusé.' });
  }
  try {
    const corps = req.method === 'POST' ? await lireCorps(req) : {};
    repondre(res, 200, await action(corps));
  } catch (e) {
    if (!(e instanceof ErreurOdoo)) console.error(e);
    repondre(res, 400, { erreur: e.message || String(e), ids: e.ids });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  serveur.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.log(`Carte Grise → Odoo tourne déjà : http://127.0.0.1:${PORT}`);
      process.exit(0);
    }
    throw e;
  });
  serveur.listen(PORT, '127.0.0.1', () => {
    console.log(`Carte Grise → Odoo est prêt : http://127.0.0.1:${PORT}`);
    console.log('Laissez cette fenêtre ouverte pendant l\'utilisation (vous pouvez la réduire).');
  });
}
