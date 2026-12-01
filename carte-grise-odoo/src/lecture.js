// Lecture d'une carte grise (photo, scan ou PDF) par l'IA Claude.
// Le résultat suit un schéma JSON fixe : l'IA ne peut pas répondre autre chose.
import Anthropic from '@anthropic-ai/sdk';

export const MODELE_IA = 'claude-opus-5-5';

const TEXTE = { type: 'string' };
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['titulaire', 'vehicule', 'champs_illisibles', 'remarques'],
  properties: {
    titulaire: {
      type: 'object',
      additionalProperties: false,
      required: ['est_societe', 'nom', 'prenom', 'rue', 'code_postal', 'ville', 'pays'],
      properties: {
        est_societe: { type: 'boolean', description: 'true si le titulaire est une entreprise' },
        nom: { ...TEXTE, description: 'C.1.1 : nom de famille, ou raison sociale complète pour une entreprise' },
        prenom: { ...TEXTE, description: 'C.1.2 : prénom(s) ; vide pour une entreprise' },
        rue: { ...TEXTE, description: 'C.1.3 : numéro et rue, ex. « 35 Rue Michel Engels »' },
        code_postal: { ...TEXTE, description: 'code postal SANS préfixe pays, ex. « 1465 »' },
        ville: TEXTE,
        pays: { ...TEXTE, description: 'code pays ISO à 2 lettres, ex. LU, FR, BE, DE, PT' },
      },
    },
    vehicule: {
      type: 'object',
      additionalProperties: false,
      required: ['plaque', 'vin', 'marque', 'modele', 'variante', 'version', 'date_premiere_immatriculation', 'carburant', 'cylindree_cm3', 'puissance_kw', 'couleur', 'places', 'co2', 'norme_euro'],
      properties: {
        plaque: { ...TEXTE, description: 'A : numéro d\'immatriculation' },
        vin: { ...TEXTE, description: 'E : numéro d\'identification (châssis), 17 caractères' },
        marque: { ...TEXTE, description: 'D.1 : marque' },
        modele: { ...TEXTE, description: 'D.3 : dénomination commerciale, ex. « Q3 », « Golf »' },
        variante: { ...TEXTE, description: 'D.2 : variante' },
        version: { ...TEXTE, description: 'D.2 : version' },
        date_premiere_immatriculation: { ...TEXTE, description: 'B : date de 1re immatriculation au format AAAA-MM-JJ' },
        carburant: {
          type: 'string',
          enum: ['diesel', 'essence', 'electrique', 'hybride_essence', 'hybride_diesel', 'hybride_rechargeable_essence', 'hybride_rechargeable_diesel', 'gpl', 'gnc', 'hydrogene', 'inconnu'],
          description: 'P.3 : source d\'énergie',
        },
        cylindree_cm3: { type: 'integer', description: 'P.1 : cylindrée en cm³ ; 0 si absente (électrique) ou illisible' },
        puissance_kw: { type: 'number', description: 'P.2 : puissance nette maximale en kW ; 0 si illisible' },
        couleur: TEXTE,
        places: { type: 'integer', description: 'S.1 : nombre de places assises ; 0 si illisible' },
        co2: { type: 'number', description: 'V.7 : CO2 en g/km ; 0 si absent' },
        norme_euro: { ...TEXTE, description: 'V.9 : norme environnementale, ex. « EURO 6d »' },
      },
    },
    champs_illisibles: { type: 'array', items: TEXTE, description: 'champs illisibles ou absents, en français' },
    remarques: { ...TEXTE, description: 'remarque courte utile au garagiste, sinon vide' },
  },
};

const CONSIGNE = `Tu lis des certificats d'immatriculation (cartes grises), surtout luxembourgeois, parfois français, belges, allemands ou portugais, pour un garage au Luxembourg.
Recopie exactement ce qui est imprimé, sans rien inventer. Un champ illisible ou absent reste vide (ou 0 pour un nombre) et son nom va dans champs_illisibles.
Le VIN (case E) a 17 caractères et ne contient jamais les lettres I, O ni Q : relis-le caractère par caractère.
Si plusieurs pages ou photos sont fournies (recto et verso), combine-les.
Si le document n'est pas une carte grise, laisse les champs vides et explique-le dans remarques.`;

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Vérifie et prépare les fichiers reçus de l'écran ({ nom, type, donnees } en base64). */
export function blocsFichiers(fichiers) {
  if (!Array.isArray(fichiers) || !fichiers.length) throw new Error('Aucun fichier reçu.');
  if (fichiers.length > 4) throw new Error('4 fichiers au maximum (recto, verso…).');
  return fichiers.map((f) => {
    const data = String(f.donnees || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
    if (!data) throw new Error(`Le fichier ${f.nom || ''} est vide.`);
    if (f.type === 'application/pdf') return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
    if (TYPES_IMAGE.includes(f.type)) return { type: 'image', source: { type: 'base64', media_type: f.type, data } };
    throw new Error(`Format non reconnu pour ${f.nom || 'le fichier'} : utilisez une photo JPEG ou PNG, ou un PDF. (Photos d'iPhone : réglez l'appareil photo sur « Le plus compatible ».)`);
  });
}

/** Message d'erreur en clair pour l'écran. */
export function erreurIa(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'La clé Anthropic est refusée : vérifiez-la dans les Réglages.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Cette clé Anthropic n\'a pas le droit d\'utiliser le service (compte restreint).';
  if (e instanceof Anthropic.RateLimitError) return 'Le service IA est saturé ou le plafond de dépense est atteint. Réessayez dans une minute.';
  if (e instanceof Anthropic.BadRequestError) return `Le service IA refuse le document : ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'Pas de connexion au service IA : vérifiez Internet.';
  if (e instanceof Anthropic.APIError) return `Erreur du service IA (${e.status ?? '?'}). Réessayez.`;
  return e?.message || String(e);
}

/** Envoie le document à l'IA et renvoie les données lues (objet conforme au schéma). */
export async function lireCarteGrise(fichiers, cle) {
  if (!cle) throw new Error('Clé Anthropic manquante : ouvrez les Réglages.');
  const client = new Anthropic({ apiKey: cle, authToken: null });
  const reponse = await client.beta.messages.create({
    model: MODELE_IA,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default', // si le modèle refuse, le service réessaie sur un autre modèle
    system: CONSIGNE,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{ role: 'user', content: [...blocsFichiers(fichiers), { type: 'text', text: 'Lis cette carte grise.' }] }],
  });
  if (reponse.stop_reason === 'refusal') throw new Error('Le service IA a refusé de lire ce document.');
  if (reponse.stop_reason === 'max_tokens') throw new Error('Réponse de l\'IA incomplète. Réessayez.');
  const texte = reponse.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    return JSON.parse(texte);
  } catch {
    throw new Error('Réponse de l\'IA illisible. Réessayez.');
  }
}
