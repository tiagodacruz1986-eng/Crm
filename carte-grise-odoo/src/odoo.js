// Connexion à Odoo (API JSON-RPC avec une clé API) et création du client, du véhicule et de la job card,
// selon les règles de l'atelier GAP.
import { normaliserPlaque, normaliserVin, champsCarburant, nomMarque, titreJobCard, dateIso, travail } from './regles.js';

export class ErreurOdoo extends Error {}

export class Odoo {
  constructor({ url, db, login, api_key }, quandBaseTrouvee = null) {
    if (!url || !login || !api_key) throw new ErreurOdoo('Réglages Odoo incomplets : adresse, identifiant et clé API.');
    this.url = String(url).trim().replace(/\/+$/, '');
    try { this.url = new URL(this.url).origin; } catch { /* adresse invalide : l'erreur de connexion le dira */ }
    this.db = String(db ?? '').trim();
    this.quandBaseTrouvee = quandBaseTrouvee;
    this.login = login.trim();
    this.cle = api_key.trim();
    this.uid = null;
  }

  async rpc(service, method, args) {
    let res;
    try {
      res = await fetch(`${this.url}/jsonrpc`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      throw new ErreurOdoo(`Odoo ne répond pas (${this.url}) : vérifiez l'adresse et Internet.`);
    }
    if (!res.ok) throw new ErreurOdoo(`Odoo a répondu ${res.status} : vérifiez l'adresse (${this.url}).`);
    const json = await res.json().catch(() => null);
    if (!json) throw new ErreurOdoo('Réponse d\'Odoo illisible : vérifiez l\'adresse.');
    if (json.error) {
      const d = json.error.data || {};
      throw new ErreurOdoo(d.message || json.error.message || 'Erreur Odoo');
    }
    return json.result;
  }

  // Nom de la base : si celui des réglages est vide ou n'existe pas, on demande la liste à Odoo
  // (possible seulement si l'instance l'autorise) et on prend la base si elle est seule.
  async trouverBase() {
    let bases = [];
    try { bases = await this.rpc('db', 'list', []); } catch { bases = []; }
    if (!Array.isArray(bases)) bases = [];
    const sousDomaine = new URL(this.url).hostname.split('.')[0].toLowerCase();
    const choix = bases.length === 1 ? bases[0] : bases.find((b) => b.toLowerCase() === sousDomaine)
      || (bases.filter((b) => b.toLowerCase().startsWith(sousDomaine)).length === 1 ? bases.find((b) => b.toLowerCase().startsWith(sousDomaine)) : null);
    if (!choix) {
      const avant = this.db ? `La base « ${this.db} » n'existe pas sur ${this.url}. ` : '';
      const liste = bases.length ? ` Bases trouvées : ${bases.join(', ')}.` : '';
      throw new ErreurOdoo(`${avant}Mettez le bon nom dans Réglages → Base. Vous le trouvez sur odoo.com → Se connecter → « Mes bases de données ».${liste}`);
    }
    this.db = choix;
    if (this.quandBaseTrouvee) { try { this.quandBaseTrouvee(choix); } catch { /* réglage non enregistré : on continue */ } }
    return choix;
  }

  async connecter() {
    if (this.uid) return this.uid;
    if (!this.db) await this.trouverBase();
    let uid;
    try {
      uid = await this.rpc('common', 'authenticate', [this.db, this.login, this.cle, {}]);
    } catch (e) {
      if (!/does not exist|n'existe pas/i.test(e.message)) throw e;
      await this.trouverBase();
      uid = await this.rpc('common', 'authenticate', [this.db, this.login, this.cle, {}]);
    }
    if (!uid) throw new ErreurOdoo('Odoo refuse la connexion : vérifiez la base, l\'identifiant et la clé API.');
    this.uid = uid;
    return uid;
  }

  async appel(modele, methode, args = [], kwargs = {}) {
    await this.connecter();
    return this.rpc('object', 'execute_kw', [this.db, this.uid, this.cle, modele, methode, args, kwargs]);
  }

  chercher(modele, domaine, champs, options = {}) {
    return this.appel(modele, 'search_read', [domaine], { fields: champs, ...options });
  }
  creer(modele, valeurs) {
    return this.appel(modele, 'create', [valeurs]).then((r) => (Array.isArray(r) ? r[0] : r));
  }
  ecrire(modele, id, valeurs) {
    return this.appel(modele, 'write', [[id], valeurs]);
  }
  lien(modele, id) {
    return `${this.url}/web#id=${id}&model=${modele}&view_type=form`;
  }

  /** Valeurs autorisées des listes de choix (pour ne jamais envoyer une valeur qu'Odoo refuserait). */
  async choix(modele) {
    this._choix ??= {};
    if (!this._choix[modele]) {
      const champs = await this.appel(modele, 'fields_get', [], { attributes: ['type', 'selection'] });
      this._choix[modele] = Object.fromEntries(Object.entries(champs).filter(([, c]) => c.type === 'selection').map(([n, c]) => [n, new Set((c.selection || []).map((s) => s[0]))]));
      this._champs ??= {};
      this._champs[modele] = new Set(Object.keys(champs));
    }
    return this._choix[modele];
  }

  /** Retire les champs inexistants et les choix non autorisés ; note ce qui a été retiré. */
  async nettoyer(modele, valeurs, avertissements) {
    const choix = await this.choix(modele);
    const existants = this._champs[modele];
    const propre = {};
    for (const [k, v] of Object.entries(valeurs)) {
      if (v === undefined || v === null || v === '') continue;
      if (!existants.has(k)) continue;
      if (choix[k] && !choix[k].has(v)) {
        avertissements.push(`« ${v} » n'est pas un choix possible pour ${k} dans Odoo : laissé vide.`);
        continue;
      }
      propre[k] = v;
    }
    return propre;
  }
}

/** Cherche ce qui existe déjà : véhicule (plaque ou VIN), clients au même nom / téléphone / e-mail, job cards ouvertes. */
export async function chercherDoublons(odoo, { plaque, vin, nom, prenom, nom_complet, telephone, email }) {
  const p = normaliserPlaque(plaque);
  const v = normaliserVin(vin);
  const termes = [];
  if (p) termes.push(['license_plate', '=ilike', p]);
  if (v) termes.push(['vin_sn', '=ilike', v]);
  const domaineVehicule = termes.length === 2 ? ['|', ...termes] : termes;
  const vehicules = termes.length
    ? await odoo.chercher('fleet.vehicle', domaineVehicule, ['display_name', 'license_plate', 'vin_sn', 'driver_id', 'model_id'], { limit: 5 })
    : [];

  const domaines = [];
  const mots = [nom, prenom].map((s) => String(s || '').trim()).filter(Boolean);
  if (mots.length) domaines.push(mots.map((m) => ['name', 'ilike', m]));
  else if (nom_complet) domaines.push([['name', 'ilike', nom_complet]]);
  const tel = String(telephone || '').replace(/[^\d+]/g, '');
  if (tel.length >= 6) domaines.push([['phone', 'ilike', tel.slice(-6)]]);
  if (email) domaines.push([['email', '=ilike', String(email).trim()]]);
  const vus = new Map();
  for (const d of domaines) {
    for (const c of await odoo.chercher('res.partner', d, ['name', 'street', 'zip', 'city', 'phone', 'email', 'is_company'], { limit: 8 })) vus.set(c.id, c);
  }
  // Le conducteur actuel du véhicule trouvé est toujours proposé
  for (const veh of vehicules) {
    if (veh.driver_id && !vus.has(veh.driver_id[0])) {
      const [c] = await odoo.chercher('res.partner', [['id', '=', veh.driver_id[0]]], ['name', 'street', 'zip', 'city', 'phone', 'email', 'is_company'], { limit: 1 });
      if (c) vus.set(c.id, c);
    }
  }

  const jobcards = vehicules.length
    ? await odoo.chercher('project.task', [['fleet_vehicle_id', 'in', vehicules.map((x) => x.id)], ['is_jobcard', '=', true], ['is_closed', '=', false]], ['name', 'number', 'stage_id'], { limit: 5 })
    : [];

  return { vehicules, clients: [...vus.values()], jobcards };
}

/** Travaux du catalogue GAP (boutons de l'écran). */
export function catalogue(odoo) {
  return odoo.chercher('gap.service.catalogue', [['active', '=', true]], ['name', 'target_minutes', 'tracking_mode', 'category_id'], { order: 'sequence, name', limit: 200 });
}

async function trouverOuCreerModele(odoo, marque, modele, avertissements) {
  const nMarque = nomMarque(marque);
  const nModele = String(modele || '').trim().toUpperCase();
  if (!nMarque || !nModele) throw new ErreurOdoo('Marque et modèle obligatoires pour créer le véhicule.');
  let [b] = await odoo.chercher('fleet.vehicle.model.brand', [['name', '=ilike', nMarque]], ['name'], { limit: 1 });
  const brandId = b ? b.id : await odoo.creer('fleet.vehicle.model.brand', { name: nMarque });
  if (!b) avertissements.push(`Nouvelle marque créée dans Odoo : ${nMarque}.`);
  const [m] = await odoo.chercher('fleet.vehicle.model', [['brand_id', '=', brandId], ['name', '=ilike', nModele]], ['name'], { limit: 1 });
  if (m) return { brandId, modelId: m.id };
  const valeurs = await odoo.nettoyer('fleet.vehicle.model', { name: nModele, brand_id: brandId, vehicle_type: 'car' }, avertissements);
  avertissements.push(`Nouveau modèle créé dans Odoo : ${nMarque}/${nModele}.`);
  return { brandId, modelId: await odoo.creer('fleet.vehicle.model', valeurs) };
}

/**
 * Crée (ou réutilise) le client et le véhicule, puis crée la job card et ses travaux.
 * En cas d'erreur en cours de route, l'erreur indique ce qui a déjà été créé (pour ne pas le recréer).
 */
export async function creerTout(odoo, { client, vehicule, jobcard, carte, reglages = {} }) {
  const avertissements = [];
  const crees = [];
  const ids = {};
  const projetId = Number(reglages.projet_id) || 2; // Mécanique
  const analytiqueId = Number(reglages.analytique_id) || 4; // Mécanique
  try {
    // 1. Client
    let clientId = Number(client.id_existant) || null;
    if (!clientId) {
      if (!String(client.nom_complet || '').trim()) throw new ErreurOdoo('Nom du client obligatoire.');
      let countryId;
      if (client.pays) {
        const [pays] = await odoo.chercher('res.country', [['code', '=', String(client.pays).toUpperCase()]], ['id'], { limit: 1 });
        countryId = pays?.id;
      }
      clientId = await odoo.creer('res.partner', await odoo.nettoyer('res.partner', {
        name: client.nom_complet.trim(),
        is_company: Boolean(client.est_societe),
        street: client.rue,
        zip: client.code_postal,
        city: client.ville,
        country_id: countryId,
        phone: client.telephone,
        email: client.email ? String(client.email).trim().toLowerCase() : undefined,
      }, avertissements));
      crees.push(`client n° ${clientId}`);
      ids.client = clientId;
    }

    // 2. Véhicule
    let plaque = normaliserPlaque(vehicule.plaque);
    let vin = normaliserVin(vehicule.vin);
    const carburant = champsCarburant(vehicule.carburant);
    const kw = Number(vehicule.puissance_kw) || 0;
    const cylindree = Math.round(Number(vehicule.cylindree_cm3) || 0);
    const immat = dateIso(vehicule.date_premiere_immatriculation);
    let vehiculeId = Number(vehicule.id_existant) || null;
    let marque = vehicule.marque, modele = vehicule.modele;
    if (vehiculeId) {
      const [ex] = await odoo.chercher('fleet.vehicle', [['id', '=', vehiculeId]], ['driver_id', 'brand_id', 'model_id', 'license_plate', 'vin_sn'], { limit: 1 });
      if (!ex) throw new ErreurOdoo('Le véhicule choisi n\'existe plus dans Odoo.');
      if (!ex.driver_id || ex.driver_id[0] !== clientId) {
        await odoo.ecrire('fleet.vehicle', vehiculeId, { driver_id: clientId });
        avertissements.push('Le véhicule existant a été attribué à ce client.');
      }
      if (ex.license_plate) plaque = normaliserPlaque(ex.license_plate);
      if (ex.vin_sn) vin = normaliserVin(ex.vin_sn);
      if (ex.brand_id) marque = ex.brand_id[1];
      if (ex.model_id) modele = String(ex.model_id[1]).split('/').pop();
    } else {
      const { brandId, modelId } = await trouverOuCreerModele(odoo, vehicule.marque, vehicule.modele, avertissements);
      const valeurs = {
        model_id: modelId,
        brand_id: brandId,
        license_plate: plaque,
        vin_sn: vin,
        driver_id: clientId,
        acquisition_date: immat,
        color: vehicule.couleur,
        ...carburant,
        x_studio_cylindre_1: cylindree || undefined,
        x_studio_puissance: kw ? `${kw} kW` : undefined,
        power: kw || undefined,
        x_studio_variente: vehicule.variante,
        x_studio_version: vehicule.version,
        co2: Number(vehicule.co2) || undefined,
        co2_standard: vehicule.norme_euro,
        seats: Number(vehicule.places) || undefined,
      };
      if (carte?.donnees) {
        valeurs.x_studio_carte_grise = String(carte.donnees).replace(/^data:[^,]*,/, '');
        valeurs.x_studio_carte_grise_filename = carte.nom || 'carte-grise';
      }
      vehiculeId = await odoo.creer('fleet.vehicle', await odoo.nettoyer('fleet.vehicle', valeurs, avertissements));
      crees.push(`véhicule n° ${vehiculeId}`);
      ids.vehicule = vehiculeId;
    }

    // 3. Job card — règles GAP : assignés vides, is_jobcard, projet et compte analytique Mécanique
    const km = Math.round(Number(jobcard?.km) || 0);
    const valeursJc = await odoo.nettoyer('project.task', {
      name: titreJobCard(marque, modele, plaque),
      project_id: projetId,
      analytic_account_id: analytiqueId,
      partner_id: clientId,
      fleet_vehicle_id: vehiculeId,
      is_jobcard: true,
      vin_sn: vin,
      acquisition_date: immat,
      x_studio_type_de_carburant: carburant.x_studio_type_de_carburant,
      x_studio_cylindre_1: cylindree || undefined,
      x_studio_puissance: kw ? `${kw} kW` : undefined,
      odometer: km || undefined,
      gap_mileage_in: km || undefined,
    }, avertissements);
    const tacheId = await odoo.creer('project.task', valeursJc);
    crees.push(`job card n° ${tacheId}`);
    ids.jobcard = tacheId;

    let [jc] = await odoo.chercher('project.task', [['id', '=', tacheId]], ['user_ids', 'is_jobcard', 'number', 'x_studio_type_de_carburant'], { limit: 1 });
    const corrections = {};
    if (jc.user_ids?.length) corrections.user_ids = [[5, 0, 0]];
    if (!jc.is_jobcard) corrections.is_jobcard = true;
    if (carburant.x_studio_type_de_carburant && jc.x_studio_type_de_carburant !== carburant.x_studio_type_de_carburant) corrections.x_studio_type_de_carburant = carburant.x_studio_type_de_carburant;
    if (Object.keys(corrections).length) {
      await odoo.ecrire('project.task', tacheId, corrections);
      [jc] = await odoo.chercher('project.task', [['id', '=', tacheId]], ['user_ids', 'is_jobcard', 'number'], { limit: 1 });
      if (jc.user_ids?.length) avertissements.push('Odoo a remis un assigné sur la job card : retirez-le à la main.');
      if (!jc.is_jobcard) avertissements.push('La job card n\'est pas marquée « Job Card » dans Odoo : vérifiez-la.');
    }

    // 4. Travaux : une ligne « Instructions » puis le symptôme client qui la référence
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const lignes = [];
    for (const t of jobcard?.travaux || []) {
      const description = travail(t.texte);
      if (!description) continue;
      const ligne = await odoo.nettoyer('instruction.job.order', {
        task_id: tacheId,
        description,
        status: 'in_progress',
        pick_date: aujourdhui,
        gap_catalogue_id: Number(t.catalogue_id) || undefined,
        gap_time_minutes: Number(t.minutes) || undefined,
        gap_tracking_mode: t.suivi || undefined,
      }, avertissements);
      const ligneId = await odoo.creer('instruction.job.order', ligne);
      await odoo.creer('gap.symptom', { task_id: tacheId, name: description, labour_line_id: ligneId });
      lignes.push(description);
    }

    return {
      client: { id: clientId, lien: odoo.lien('res.partner', clientId) },
      vehicule: { id: vehiculeId, lien: odoo.lien('fleet.vehicle', vehiculeId) },
      jobcard: { id: tacheId, numero: jc.number || `n° ${tacheId}`, lien: odoo.lien('project.task', tacheId) },
      travaux: lignes,
      avertissements,
    };
  } catch (e) {
    const err = new ErreurOdoo(e.message + (crees.length ? ` — Déjà créé dans Odoo : ${crees.join(', ')}. Ne relancez pas sans vérifier.` : ''));
    err.ids = ids;
    throw err;
  }
}
