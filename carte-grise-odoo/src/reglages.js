// Réglages enregistrés sur ce PC (dossier %APPDATA%\CarteGriseOdoo), jamais dans le programme lui-même.
// Les clés (Odoo et Anthropic) ne sont jamais renvoyées à l'écran.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const dossierDonnees = process.env.CGO_DATA
  || (process.env.APPDATA ? path.join(process.env.APPDATA, 'CarteGriseOdoo') : path.join(os.homedir(), '.carte-grise-odoo'));
const FICHIER = path.join(dossierDonnees, 'reglages.json');

const DEFAUT = {
  odoo: { url: 'https://autogap.odoo.com', db: 'autogap', login: '', api_key: '' },
  anthropic_key: '',
  projet_id: 2, // projet « Mécanique »
  analytique_id: 4, // compte analytique « Mécanique »
};

export function lireReglages() {
  try {
    const r = JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
    return { ...DEFAUT, ...r, odoo: { ...DEFAUT.odoo, ...(r.odoo || {}) } };
  } catch {
    return structuredClone(DEFAUT);
  }
}

const indice = (k) => (k ? `…${String(k).slice(-4)}` : null);

/** Ce que l'écran peut voir : tout sauf les clés (seulement leurs 4 derniers caractères). */
export function reglagesPublics() {
  const r = lireReglages();
  return {
    odoo: { url: r.odoo.url, db: r.odoo.db, login: r.odoo.login, cle: indice(r.odoo.api_key) },
    anthropic: { cle: indice(r.anthropic_key) },
    projet_id: r.projet_id,
    analytique_id: r.analytique_id,
    complet: Boolean(r.odoo.url && r.odoo.login && r.odoo.api_key && r.anthropic_key),
  };
}

/** Enregistre ; une clé laissée vide garde l'ancienne. */
export function enregistrerReglages(n = {}) {
  const r = lireReglages();
  const o = n.odoo || {};
  const propre = (s) => String(s ?? '').trim();
  const suivant = {
    odoo: {
      url: o.url !== undefined ? propre(o.url).replace(/\/+$/, '') : r.odoo.url,
      db: o.db !== undefined ? propre(o.db) : r.odoo.db,
      login: o.login !== undefined ? propre(o.login) : r.odoo.login,
      api_key: propre(o.api_key) || r.odoo.api_key,
    },
    anthropic_key: propre(n.anthropic_key) || r.anthropic_key,
    projet_id: Number(n.projet_id) || r.projet_id,
    analytique_id: Number(n.analytique_id) || r.analytique_id,
  };
  if (suivant.odoo.url && !/^https?:\/\//i.test(suivant.odoo.url)) suivant.odoo.url = `https://${suivant.odoo.url}`;
  if (suivant.odoo.url) {
    let hote = '';
    try { hote = new URL(suivant.odoo.url).hostname; } catch { /* vérifié juste après */ }
    if (!hote || (!hote.includes('.') && hote !== 'localhost')) {
      throw new Error("L'adresse Odoo doit être un site, par exemple https://autogap.odoo.com. Le nom de la base va dans le champ « Base de données ».");
    }
    // On ne garde que le site : « https://autogap.odoo.com/fr » ou « …/web#… » → « https://autogap.odoo.com »
    suivant.odoo.url = new URL(suivant.odoo.url).origin;
  }
  if (suivant.anthropic_key && !/^sk-ant-[A-Za-z0-9_-]{16,400}$/.test(suivant.anthropic_key)) {
    throw new Error('La clé Anthropic doit commencer par « sk-ant- » : recopiez-la en entier.');
  }
  fs.mkdirSync(dossierDonnees, { recursive: true });
  fs.writeFileSync(FICHIER, JSON.stringify(suivant, null, 2), { mode: 0o600 });
  return reglagesPublics();
}
