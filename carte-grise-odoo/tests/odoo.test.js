// Création dans un faux Odoo (serveur JSON-RPC local en mémoire) : aucune donnée réelle n'est touchée.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Odoo, creerTout, chercherDoublons } from '../src/odoo.js';

const CHOIX = {
  'fleet.vehicle': { fuel_type: ['diesel', 'gasoline', 'full_hybrid', 'electric'], x_studio_type_de_carburant: ['Diesel', 'Essance', 'Electrique', 'Hybride'] },
  'project.task': { x_studio_type_de_carburant: ['Diesel', 'Essance', 'Electrique', 'Hybride'], fuel_type: ['diesel', 'gasoline'] },
  'fleet.vehicle.model': { vehicle_type: ['car', 'bike'] },
  'instruction.job.order': { status: ['in_progress', 'complete'], gap_tracking_mode: ['time', 'liters'] },
};
const CHAMPS = {
  'res.partner': ['name', 'is_company', 'street', 'zip', 'city', 'country_id', 'phone', 'email'],
  'fleet.vehicle': ['model_id', 'brand_id', 'license_plate', 'vin_sn', 'driver_id', 'acquisition_date', 'color', 'fuel_type', 'x_studio_type_de_carburant', 'x_studio_cylindre_1', 'x_studio_puissance', 'power', 'x_studio_variente', 'x_studio_version', 'co2', 'co2_standard', 'seats', 'x_studio_carte_grise', 'x_studio_carte_grise_filename'],
  'fleet.vehicle.model': ['name', 'brand_id', 'vehicle_type'],
  'project.task': ['name', 'project_id', 'analytic_account_id', 'partner_id', 'fleet_vehicle_id', 'is_jobcard', 'vin_sn', 'acquisition_date', 'x_studio_type_de_carburant', 'x_studio_cylindre_1', 'x_studio_puissance', 'odometer', 'gap_mileage_in', 'user_ids', 'number'],
  'instruction.job.order': ['task_id', 'description', 'status', 'pick_date', 'gap_catalogue_id', 'gap_time_minutes', 'gap_tracking_mode'],
};

let base, serveur, appels;
function reinitialiser() {
  appels = [];
  base = {
    'res.country': [{ id: 133, code: 'LU' }],
    'res.partner': [{ id: 10, name: 'Flammang Philippe', phone: '+352 621 123 456' }],
    'fleet.vehicle.model.brand': [{ id: 4, name: 'Audi' }],
    'fleet.vehicle.model': [],
    'fleet.vehicle': [{ id: 50, license_plate: 'VC5689', vin_sn: 'VF1R0300474880937', driver_id: [10, 'Flammang Philippe'], brand_id: [52, 'Renault'], model_id: [1440, 'Renault/CLIO'] }],
    'project.task': [],
    'instruction.job.order': [],
    'gap.symptom': [],
  };
}

// Filtre très simplifié : =, =ilike, ilike, in ; '|' entre deux termes
function correspond(r, domaine) {
  const terme = ([champ, op, val]) => {
    let v = r[champ];
    if (Array.isArray(v) && typeof v[0] === 'number' && op !== 'in') v = v[0];
    if (op === '=') return v === val;
    if (op === '=ilike') return String(v ?? '').toLowerCase() === String(val).toLowerCase();
    if (op === 'ilike') return String(v ?? '').toLowerCase().includes(String(val).toLowerCase());
    if (op === 'in') return val.includes(Array.isArray(v) ? v[0] : v);
    return true;
  };
  if (domaine[0] === '|') return terme(domaine[1]) || terme(domaine[2]);
  return domaine.every(terme);
}

let bases = null;

before(async () => {
  reinitialiser();
  serveur = http.createServer((req, res) => {
    let corps = '';
    req.on('data', (m) => (corps += m));
    req.on('end', () => {
      const { params } = JSON.parse(corps);
      const reponse = (result) => res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result }));
      if (params.service === 'db') return bases === null ? res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { message: 'Access Denied', data: { message: 'Access Denied' } } })) : reponse(bases);
      if (params.service === 'common') {
        if (!['test', 'autogap-prod-123'].includes(params.args[0])) {
          const message = `connection to server at "192.168.1.1", port 5432 failed: FATAL:  database "${params.args[0]}" does not exist`;
          return res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { message: 'Odoo Server Error', data: { message } } }));
        }
        return reponse(params.args[2] === 'bonne-cle' ? 7 : false);
      }
      const [, , , modele, methode, args, kwargs] = params.args;
      appels.push({ modele, methode, args });
      const table = (base[modele] ??= []);
      if (methode === 'fields_get') {
        const c = {};
        for (const n of CHAMPS[modele] || []) c[n] = { type: 'char' };
        for (const [n, vals] of Object.entries(CHOIX[modele] || {})) c[n] = { type: 'selection', selection: vals.map((v) => [v, v]) };
        return reponse(c);
      }
      if (methode === 'search_read') return reponse(table.filter((r) => correspond(r, args[0])).slice(0, kwargs.limit || 80));
      if (methode === 'search_count') return reponse(table.length);
      if (methode === 'create') {
        const id = 1000 + Object.values(base).flat().length;
        const rec = { id, ...args[0] };
        // Comme le vrai Odoo : la job card reçoit le créateur comme assigné, sans « is_jobcard » (champ calculé)
        if (modele === 'project.task') Object.assign(rec, { user_ids: [7], is_jobcard: false, number: `JOB/CARD/${id}` });
        table.push(rec);
        return reponse(id);
      }
      if (methode === 'write') {
        const rec = table.find((r) => r.id === args[0][0]);
        for (const [k, v] of Object.entries(args[1])) rec[k] = k === 'user_ids' && v[0]?.[0] === 5 ? [] : v;
        return reponse(true);
      }
      reponse(false);
    });
  });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
});
after(() => serveur.close());

const odoo = () => new Odoo({ url: `http://127.0.0.1:${serveur.address().port}`, db: 'test', login: 'tiago', api_key: 'bonne-cle' });

const VEHICULE = {
  plaque: 'vc 5796', vin: 'WAUZZZF40HA109783', marque: 'AUDI', modele: 'q3', variante: 'F3', version: 'XYZ',
  date_premiere_immatriculation: '2017-01-19', carburant: 'essence', cylindree_cm3: 1984, puissance_kw: 140,
  couleur: 'Gris', places: 5, co2: 145, norme_euro: 'EURO 6',
};

test('mauvaise clé : message clair', async () => {
  const o = new Odoo({ url: `http://127.0.0.1:${serveur.address().port}`, db: 'test', login: 'tiago', api_key: 'mauvaise' });
  await assert.rejects(o.connecter(), /refuse la connexion/);
});

test('création complète : client, véhicule, job card selon les règles GAP, travaux et symptômes', async () => {
  reinitialiser();
  const r = await creerTout(odoo(), {
    client: { nom_complet: 'Giraud Jean', rue: '35 Rue Michel Engels', code_postal: 'L-1465', ville: 'Luxembourg', pays: 'LU', email: ' Jean@Exemple.LU ', telephone: '' },
    vehicule: VEHICULE,
    jobcard: { km: '123456', travaux: [{ texte: 'vidange', catalogue_id: 1, minutes: 30, suivi: 'liters' }, { texte: 'bruit au freinage' }] },
    carte: { nom: 'carte.jpg', donnees: 'data:image/jpeg;base64,QUJD' },
  });

  const client = base['res.partner'].find((p) => p.id === r.client.id);
  assert.equal(client.email, 'jean@exemple.lu');
  assert.equal(client.country_id, 133);
  assert.equal(client.zip, 'L-1465');

  const v = base['fleet.vehicle'].find((x) => x.id === r.vehicule.id);
  assert.equal(v.license_plate, 'VC5796');
  assert.equal(v.driver_id, r.client.id);
  assert.equal(v.x_studio_type_de_carburant, 'Essance');
  assert.equal(v.fuel_type, 'gasoline');
  assert.equal(v.x_studio_puissance, '140 kW');
  assert.equal(v.x_studio_cylindre_1, 1984);
  assert.equal(v.x_studio_carte_grise, 'QUJD');
  assert.equal(v.brand_id, 4, 'marque Audi existante réutilisée');
  assert.equal(base['fleet.vehicle.model'][0].name, 'Q3');

  const jc = base['project.task'][0];
  assert.equal(jc.name, 'Audi/Q3/VC5796');
  assert.equal(jc.project_id, 2);
  assert.equal(jc.analytic_account_id, 4);
  assert.deepEqual(jc.user_ids, [], 'aucun assigné');
  assert.equal(jc.is_jobcard, true);
  assert.equal(jc.gap_mileage_in, 123456);
  assert.equal(r.jobcard.numero, jc.number);

  const lignes = base['instruction.job.order'];
  assert.deepEqual(lignes.map((l) => l.description), ['VIDANGE', 'BRUIT AU FREINAGE']);
  assert.equal(lignes[0].status, 'in_progress');
  assert.equal(lignes[0].gap_catalogue_id, 1);
  const symptomes = base['gap.symptom'];
  assert.deepEqual(symptomes.map((s) => [s.name, s.labour_line_id]), lignes.map((l) => [l.description, l.id]));
});

test('véhicule existant réutilisé : pas de nouveau véhicule, plaque d\'Odoo dans le titre', async () => {
  reinitialiser();
  const r = await creerTout(odoo(), {
    client: { id_existant: 10 },
    vehicule: { ...VEHICULE, id_existant: 50 },
    jobcard: { travaux: [] },
  });
  assert.equal(base['fleet.vehicle'].length, 1);
  assert.equal(r.vehicule.id, 50);
  assert.equal(base['project.task'][0].name, 'Renault/CLIO/VC5689');
  assert.ok(!appels.some((a) => a.modele === 'res.partner' && a.methode === 'create'));
});

test('choix refusé par Odoo : laissé vide avec un avertissement', async () => {
  reinitialiser();
  const r = await creerTout(odoo(), {
    client: { nom_complet: 'Test' },
    vehicule: { ...VEHICULE, carburant: 'hydrogene' },
    jobcard: {},
  });
  const v = base['fleet.vehicle'].find((x) => x.id === r.vehicule.id);
  assert.equal(v.fuel_type, undefined);
  assert.ok(r.avertissements.some((a) => a.includes('hydrogen')));
});

test('erreur à mi-chemin : ce qui est déjà créé est signalé', async () => {
  reinitialiser();
  await assert.rejects(
    creerTout(odoo(), { client: { nom_complet: 'Client Seul' }, vehicule: { ...VEHICULE, marque: '' }, jobcard: {} }),
    (e) => /Marque et modèle obligatoires/.test(e.message) && /Déjà créé dans Odoo : client/.test(e.message) && e.ids.client > 0,
  );
});

test('doublons : par plaque, par VIN et conducteur proposé', async () => {
  reinitialiser();
  const d = await chercherDoublons(odoo(), { plaque: 'vc 5689', vin: '', nom: 'Inconnu', prenom: '' });
  assert.equal(d.vehicules[0].id, 50);
  assert.ok(d.clients.some((c) => c.id === 10), 'le conducteur actuel est proposé');
  const parVin = await chercherDoublons(odoo(), { plaque: '', vin: 'vf1r0300474880937' });
  assert.equal(parVin.vehicules[0].id, 50);
});

test('base inexistante : retrouvée seule si Odoo donne la liste, et mémorisée', async () => {
  bases = ['autogap-prod-123'];
  let memorisee = null;
  const o = new Odoo({ url: `http://127.0.0.1:${serveur.address().port}`, db: 'autogap', login: 'tiago', api_key: 'bonne-cle' }, (db) => (memorisee = db));
  assert.equal(await o.connecter(), 7);
  assert.equal(o.db, 'autogap-prod-123');
  assert.equal(memorisee, 'autogap-prod-123');
  bases = null;
});

test('base inexistante et liste refusée : message en français qui dit où trouver le nom', async () => {
  bases = null;
  const o = new Odoo({ url: `http://127.0.0.1:${serveur.address().port}`, db: 'autogap', login: 'tiago', api_key: 'bonne-cle' });
  await assert.rejects(o.connecter(), /La base « autogap » n'existe pas.*Mes bases de données/);
});
