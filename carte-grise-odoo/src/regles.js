// Règles du garage (sans accès réseau) : mise en forme des données lues sur la carte grise
// avant leur envoi à Odoo. Testées dans tests/regles.test.js.

/** Plaque : majuscules, sans espace ni tiret (« vc 5689 » → « VC5689 »), comme dans le Parc automobile. */
export function normaliserPlaque(p) {
  return String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** VIN : majuscules, sans espace. */
export function normaliserVin(v) {
  return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Problèmes d'un VIN (liste vide = correct) : 17 caractères, jamais I, O ni Q. */
export function problemesVin(v) {
  const vin = normaliserVin(v);
  const p = [];
  if (!vin) return ['VIN absent'];
  if (vin.length !== 17) p.push(`le VIN a ${vin.length} caractères au lieu de 17`);
  const interdits = [...new Set(vin.match(/[IOQ]/g) || [])];
  if (interdits.length) p.push(`le VIN contient ${interdits.join(', ')} (jamais dans un VIN : vérifier 1 / 0)`);
  return p;
}

// Préfixe du code postal selon le pays (règle GAP : « L-3522 », « F-57100 »…)
const PREFIXES = { LU: 'L', FR: 'F', BE: 'B', DE: 'D', PT: 'P', IT: 'I', NL: 'NL', CH: 'CH', ES: 'E', AT: 'A' };

/** Code postal avec préfixe pays et tiret, sans espace : (« 3522 », « LU ») → « L-3522 ». */
export function formaterCodePostal(cp, pays = 'LU') {
  const code = String(pays || 'LU').toUpperCase();
  const prefixe = PREFIXES[code] || code;
  let s = String(cp || '').toUpperCase().replace(/\s+/g, '');
  if (!s) return '';
  // Retire un préfixe déjà présent (« L-3522 », « L3522 », « LU-3522 »)
  s = s.replace(new RegExp(`^(${prefixe}|${code})-?(?=\\d)`), '');
  return `${prefixe}-${s}`;
}

/** Nom et prénom comme dans Odoo : « GIRAUD » + « jean-baptiste » → « Giraud Jean-Baptiste ». Sociétés : tel quel. */
export function nomClient({ nom, prenom, est_societe }) {
  const n = String(nom || '').trim().replace(/\s+/g, ' ');
  const p = String(prenom || '').trim().replace(/\s+/g, ' ');
  if (est_societe) return n;
  const casse = (s) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, sep, l) => sep + l.toUpperCase());
  return [casse(n), casse(p)].filter(Boolean).join(' ');
}

// Sociétés de leasing connues : le titulaire n'est souvent pas le client à facturer
const LEASING = ['leaseplan', 'arval', 'ald automotive', 'ayvens', 'athlon', 'bil lease', 'alphabet', 'axus', 'société générale fleet', 'mobilize lease', 'volkswagen financial', 'bmw financial', 'mercedes-benz financial', 'lease'];
export function estLeasing(nom) {
  const n = String(nom || '').toLowerCase();
  return LEASING.some((l) => n.includes(l));
}

/** Carburant lu par l'IA → champs Odoo (champ GAP affiché + champ standard). */
export function champsCarburant(carburant) {
  switch (carburant) {
    case 'diesel': return { x_studio_type_de_carburant: 'Diesel', fuel_type: 'diesel' };
    case 'essence': return { x_studio_type_de_carburant: 'Essance', fuel_type: 'gasoline' };
    case 'electrique': return { x_studio_type_de_carburant: 'Electrique', fuel_type: 'electric' };
    case 'hybride_essence': return { x_studio_type_de_carburant: 'Hybride', fuel_type: 'full_hybrid' };
    case 'hybride_diesel': return { x_studio_type_de_carburant: 'Hybride', fuel_type: 'full_hybrid' };
    case 'hybride_rechargeable_essence': return { x_studio_type_de_carburant: 'Hybride', fuel_type: 'plug_in_hybrid_gasoline' };
    case 'hybride_rechargeable_diesel': return { x_studio_type_de_carburant: 'Hybride', fuel_type: 'plug_in_hybrid_diesel' };
    case 'gpl': return { fuel_type: 'lpg' };
    case 'gnc': return { fuel_type: 'cng' };
    case 'hydrogene': return { fuel_type: 'hydrogen' };
    default: return {};
  }
}

/** Marque « VOLKSWAGEN » → « Volkswagen » ; sigles courts (BMW, DS, MG) gardés en majuscules. */
export function nomMarque(m) {
  const s = String(m || '').trim().replace(/\s+/g, ' ');
  if (!s) return '';
  if (/^[A-Z0-9]{1,3}$/i.test(s)) return s.toUpperCase();
  return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep, l) => sep + l.toUpperCase());
}

/** Titre de la job card, comme dans l'atelier : « Audi/Q3/VC5796 ». */
export function titreJobCard(marque, modele, plaque) {
  return [nomMarque(marque), String(modele || '').trim().toUpperCase(), normaliserPlaque(plaque)].filter(Boolean).join('/');
}

/** Date JJ/MM/AAAA ou AAAA-MM-JJ → AAAA-MM-JJ (ou '' si invalide). */
export function dateIso(d) {
  const s = String(d || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return valide(+m[1], +m[2], +m[3]) ? s : '';
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m && valide(+m[3], +m[2], +m[1])) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}
function valide(a, mo, j) {
  const d = new Date(Date.UTC(a, mo - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === mo - 1 && d.getUTCDate() === j && a > 1900;
}

/** Travail de l'atelier en MAJUSCULES, sans espaces en trop. */
export function travail(t) {
  return String(t || '').trim().replace(/\s+/g, ' ').toUpperCase();
}
