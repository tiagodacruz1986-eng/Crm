// Écran de l'atelier : une page à afficher sur la télévision de l'atelier, ouverte par un lien secret (sans compte).
// Une colonne par mécanicien (ce qu'il pointe en ce moment, ses rendez-vous du jour, ses OR) avec, pour chaque OR,
// le temps prévu par le gérant et le temps déjà passé, intervention par intervention.
// En lecture seule, et sans rien de confidentiel : ni nom de client, ni téléphone, ni prix.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, all, get, run, dataDir, getSettings, setSetting, localDateTime, today } from './db.js';
import { orderTimes, isOver } from './worktime.js';
import { sniff } from './brands.js';
import { BusinessError } from './business.js';

// ---------- Photo des mécaniciens (fiche utilisateur ; affichée sur l'écran de l'atelier) ----------
if (!all('PRAGMA table_info(users)').some((c) => c.name === 'photo_ext')) db.exec('ALTER TABLE users ADD COLUMN photo_ext TEXT');
if (!all('PRAGMA table_info(users)').some((c) => c.name === 'photo_version')) db.exec('ALTER TABLE users ADD COLUMN photo_version TEXT');
const PHOTO_DIR = path.join(dataDir, 'user-photos');
const PHOTO_TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const photoName = (id, ext) => `user-${Number(id)}.${ext}`;

export function saveUserPhoto(id, buf) {
  if (!get('SELECT 1 FROM users WHERE id=?', id)) throw new BusinessError('Utilisateur introuvable', 404);
  if (!Buffer.isBuffer(buf) || !buf.length) throw new BusinessError('Fichier vide');
  if (buf.length > 5 * 1024 * 1024) throw new BusinessError('Photo trop lourde (5 Mo maximum)');
  const ext = sniff(buf);
  if (!ext) throw new BusinessError('Format non pris en charge : utilisez une photo JPEG, PNG ou WebP');
  fs.mkdirSync(PHOTO_DIR, { recursive: true });
  for (const e of Object.keys(PHOTO_TYPES)) fs.rmSync(path.join(PHOTO_DIR, photoName(id, e)), { force: true });
  fs.writeFileSync(path.join(PHOTO_DIR, photoName(id, ext)), buf);
  const version = String(Date.now());
  run('UPDATE users SET photo_ext=?, photo_version=? WHERE id=?', ext, version, id);
  return { photo_version: version };
}
export function deleteUserPhoto(id) {
  for (const e of Object.keys(PHOTO_TYPES)) fs.rmSync(path.join(PHOTO_DIR, photoName(id, e)), { force: true });
  run('UPDATE users SET photo_ext=NULL, photo_version=NULL WHERE id=?', id);
  return { ok: true };
}
/** Fichier de la photo d'un utilisateur, ou null. */
export function userPhotoFile(id) {
  const u = get('SELECT photo_ext FROM users WHERE id=?', Number(id));
  if (!u?.photo_ext || !PHOTO_TYPES[u.photo_ext]) return null;
  const file = path.join(PHOTO_DIR, photoName(id, u.photo_ext));
  return fs.existsSync(file) ? { file, type: PHOTO_TYPES[u.photo_ext] } : null;
}

const KEY = 'workshop_screen';
const r4 = (n) => Math.round((Number(n) || 0) * 1e4) / 1e4;

/** Le lien de l'écran (créé à la première demande). */
export function screenToken() {
  const cur = getSettings()[KEY];
  if (cur?.token) return cur.token;
  return renewScreenToken();
}
/** Nouveau lien : l'ancien ne fonctionne plus (écran volé, lien partagé par erreur…). */
export function renewScreenToken() {
  const token = crypto.randomBytes(24).toString('base64url');
  setSetting(KEY, { token, created_at: localDateTime() });
  return token;
}
/** Le lien reçu est-il celui de l'écran ? (comparaison à temps constant) */
export function checkScreenToken(t) {
  const cur = getSettings()[KEY]?.token;
  if (!cur || typeof t !== 'string') return false;
  const a = Buffer.from(t), b = Buffer.from(cur);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const STATUS_ORDER = { in_progress: 0, waiting_parts: 1, open: 2, done: 3 };

/** Tout ce que l'écran affiche, calculé à l'instant « now ». */
export function screenBoard(now = localDateTime()) {
  const s = getSettings();
  const day = today();
  const docs = all(`SELECT d.id, d.number, d.status, d.stage, d.promised_at, d.mechanic_id, v.plate, v.make, v.model
    FROM documents d LEFT JOIN vehicles v ON v.id=d.vehicle_id
    WHERE d.type='order' AND (d.status IN ('open','in_progress','waiting_parts')
      OR (d.status='done' AND (substr(COALESCE(d.updated_at, d.date),1,10)=?
        OR EXISTS (SELECT 1 FROM time_entries t WHERE t.document_id=d.id AND t.kind='work' AND substr(COALESCE(t.end, t.start),1,10)=?))))`, day, day);
  const orders = docs.map((d) => {
    const lines = all('SELECT id, kind, description, quantity, planned_hours, done FROM document_lines WHERE document_id=? ORDER BY sequence, id', d.id);
    const wt = orderTimes(d.id, lines, now);
    const interventions = lines.filter((l) => wt.byLine.has(l.id)).map((l) => {
      const t = wt.byLine.get(l.id);
      return { id: l.id, description: l.description || '', done: !!l.done, planned: t.planned, spent: r4(t.spent), active: t.active,
        workers: t.workers, over: isOver(t.spent, t.planned) };
    });
    const workers = [...new Set([...interventions.flatMap((i) => i.workers), ...wt.general.workers])];
    return {
      id: d.id, number: d.number, status: d.status, stage: d.stage || 'received', plate: d.plate, make: d.make, model: d.model,
      mechanic_id: d.mechanic_id, promised_at: d.promised_at, late: !!d.promised_at && d.promised_at.replace('T', ' ') < now.replace('T', ' ') && d.status !== 'done',
      planned: wt.planned, spent: r4(wt.spent), comparable: r4(wt.comparable), over: wt.over,
      // vitesse d'avance du temps comparé au temps prévu (chronos en cours hors interventions sans temps prévu) : l'écran fait tourner les compteurs entre deux rafraîchissements
      rate: interventions.filter((i) => i.planned).reduce((n, i) => n + i.active, 0) + wt.general.active,
      active: wt.active, general: { spent: r4(wt.general.spent), active: wt.general.active, workers: wt.general.workers },
      interventions, workers,
    };
  }).sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.promised_at || '9999').localeCompare(b.promised_at || '9999') || a.id - b.id);

  const mechanics = all(`SELECT u.id, u.name, u.color, u.job_title, CASE WHEN u.photo_ext IS NOT NULL THEN u.photo_version END AS photo_version,
      (SELECT start FROM time_entries t WHERE t.user_id=u.id AND t.kind='presence' AND t.end IS NULL ORDER BY start DESC LIMIT 1) AS present_since,
      (SELECT document_id || ':' || COALESCE(line_id, '') || ':' || start FROM time_entries t WHERE t.user_id=u.id AND t.kind='work' AND t.end IS NULL ORDER BY start DESC LIMIT 1) AS working
    FROM users u WHERE u.active=1 AND (u.role='mechanic' OR EXISTS (SELECT 1 FROM documents d WHERE d.mechanic_id=u.id AND d.type='order' AND d.status IN ('open','in_progress','waiting_parts')))
    ORDER BY u.name`).map((u) => {
    let current = null;
    if (u.working) {
      const [docId, lineId, ...rest] = u.working.split(':');
      const o = orders.find((x) => x.id === Number(docId));
      const line = o && lineId ? o.interventions.find((i) => i.id === Number(lineId)) : null;
      current = o ? { document_id: o.id, number: o.number, plate: o.plate, line: line?.description || null, since: rest.join(':'),
        planned: line ? line.planned : o.planned, spent: line ? line.spent : o.comparable, rate: line ? line.active : o.rate } : null;
    }
    const appointments = all(`SELECT a.start, a.end, a.title, a.status, v.plate, v.make, v.model, d.number AS document_number FROM appointments a
      LEFT JOIN vehicles v ON v.id=a.vehicle_id LEFT JOIN documents d ON d.id=a.document_id
      WHERE a.mechanic_id=? AND substr(a.start,1,10)=? AND COALESCE(a.status,'') NOT IN ('cancelled','no_show') ORDER BY a.start`, u.id, day);
    return { id: u.id, name: u.name, color: u.color, job_title: u.job_title || '', photo_version: u.photo_version || null, present: !!u.present_since, current, appointments };
  });
  const known = new Set(mechanics.map((m) => m.id));
  for (const o of orders) if (!known.has(o.mechanic_id)) o.mechanic_id = null; // mécanicien désactivé : « À attribuer »
  return {
    garage: { name: s.company?.name || 'Atelier', logo: s.layout?.logo_version && s.layout.show_logo !== false ? `/logo?v=${s.layout.logo_version}` : null },
    now, mechanics, orders,
  };
}
