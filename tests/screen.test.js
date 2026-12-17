// Écran de l'atelier (télévision) : lien secret, lecture seule, temps prévu / temps passé par mécanicien et par OR.
process.env.TZ ||= 'Europe/Luxembourg';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 4900 + Math.floor(Math.random() * 90);
const ROOT = `http://127.0.0.1:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'garage-screen-'));
let server, admin, customer;

async function call(method, url, body, tok) {
  const res = await fetch(ROOT + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, text };
}
const A = (method, url, body) => call(method, '/api' + url, body, admin);
const pad = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;

before(async () => {
  let out = '';
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, ANTHROPIC_API_KEY: '', PUBLIC_URL: '', MAIL_TRANSPORT: 'json' }, stdio: 'pipe' });
  server.stdout.on('data', (d) => { out += d; });
  server.stderr.on('data', (d) => { out += d; });
  for (let i = 0; i < 80 && !/démarré/.test(out); i++) await new Promise((r) => setTimeout(r, 100));
  const s = await call('POST', '/api/auth/setup', { name: 'Gérant', email: 'g@t.lu', password: 'secret123', company: 'Garage Test' });
  assert.equal(s.status, 200, out);
  admin = s.data.token;
  await A('PUT', '/settings', { attendance: { kiosk_pin: false } });
  customer = (await A('POST', '/customers', { name: 'Madame Confidentielle', phone: '+352 621 999 888' })).data.id;
});
after(() => { server.kill(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('lien de l\'écran : secret, renouvelable, réservé aux administrateurs de l\'atelier', async () => {
  const first = await A('GET', '/workshop-screen');
  assert.equal(first.status, 200);
  const t1 = new URL(first.data.url).searchParams.get('t');
  assert.ok(t1 && t1.length >= 30, 'jeton long');
  assert.equal(new URL((await A('GET', '/workshop-screen')).data.url).searchParams.get('t'), t1, 'le même lien à chaque fois');
  // le jeton n'apparaît pas dans les paramètres lisibles par tout le personnel
  assert.ok(!(await A('GET', '/settings')).text.includes(t1));

  assert.equal((await call('GET', `/ecran-api/${t1}`)).status, 200);
  assert.equal((await call('GET', '/ecran-api/mauvais-lien')).status, 404);
  assert.equal((await call('GET', '/api/workshop-screen')).status, 401, 'sans compte : refusé');

  const t2 = new URL((await A('POST', '/workshop-screen/renew')).data.url).searchParams.get('t');
  assert.notEqual(t2, t1);
  assert.equal((await call('GET', `/ecran-api/${t1}`)).status, 404, 'l\'ancien lien ne fonctionne plus');
  assert.equal((await call('GET', `/ecran-api/${t2}`)).status, 200);

  // un mécanicien (session tablette) ne peut pas lire le lien
  const mid = (await A('POST', '/users', { name: 'Curieux', role: 'mechanic', pin: '4321' })).data.id;
  const mtok = (await call('POST', '/api/kiosk/login', { user_id: mid })).data.token;
  assert.equal((await call('GET', '/api/workshop-screen', undefined, mtok)).status, 403);
  await A('PUT', `/users/${mid}`, { active: 0 });
});

test('écran : colonnes par mécanicien, temps prévu / passé par OR et par intervention, sans client ni prix', async () => {
  const mid = (await A('POST', '/users', { name: 'Paulo', role: 'mechanic', pin: '4321' })).data.id;
  const mtok = (await call('POST', '/api/kiosk/login', { user_id: mid })).data.token;
  const vehicle = (await A('POST', '/vehicles', { customer_id: customer, plate: 'AB 1234', make: 'Volkswagen', model: 'Golf' })).data.id;
  const r = await A('POST', '/documents', { type: 'order', customer_id: customer, vehicle_id: vehicle, mechanic_id: mid, customer_complaint: 'Bruit au freinage', lines: [
    { kind: 'labor', description: 'Plaquettes AV', quantity: 1.5, unit_price: 80, tax_rate: 17, planned_hours: 1 },
    { kind: 'fee', description: 'Forfait climatisation', quantity: 1, unit_price: 89, tax_rate: 17, planned_hours: 0.5 },
    { kind: 'part', description: 'Filtre à huile', quantity: 1, unit_price: 14, tax_rate: 17 },
  ] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const d = (await A('GET', `/documents/${r.data.id}`)).data;
  const plaquettes = d.lines[0];
  assert.equal((await call('POST', '/api/kiosk/clock', { action: 'start', document_id: d.id, line_id: plaquettes.id }, mtok)).status, 200);
  // 1 h 15 déjà passée sur les plaquettes (prévu : 1 h) → dépassement
  const e = (await A('GET', `/timesheets?from=${local(new Date(Date.now() - 86400000)).slice(0, 10)}&to=${local(new Date()).slice(0, 10)}`)).data.entries.find((x) => x.user_id === mid && x.kind === 'work' && !x.end);
  assert.equal((await A('PUT', `/timesheets/${e.id}`, { start: local(new Date(Date.now() - 1.25 * 3600000)) })).status, 200);

  const token = new URL((await A('GET', '/workshop-screen')).data.url).searchParams.get('t');
  const res = await call('GET', `/ecran-api/${token}`);
  assert.equal(res.status, 200);
  const b = res.data;
  assert.equal(b.garage.name, 'Garage Test');
  const col = b.mechanics.find((m) => m.id === mid);
  assert.ok(col, 'colonne du mécanicien');
  assert.ok(!b.mechanics.some((m) => m.name === 'Curieux'), 'mécanicien désactivé : pas de colonne');
  assert.equal(col.current.number, d.number);
  assert.equal(col.current.line, 'Plaquettes AV');
  assert.equal(col.current.planned, 1);
  assert.ok(near(col.current.spent, 1.25), `temps en cours ${col.current.spent}`);
  assert.equal(col.current.rate, 1);

  const o = b.orders.find((x) => x.id === d.id);
  assert.equal(o.mechanic_id, mid);
  assert.equal(o.plate, 'AB 1234');
  assert.equal(o.status, 'in_progress');
  assert.equal(o.planned, 1.5);
  assert.ok(near(o.comparable, 1.25));
  assert.equal(o.over, false, 'l\'OR entier reste dans son temps prévu (1 h 15 sur 1 h 30)');
  assert.deepEqual(o.interventions.map((i) => i.description), ['Plaquettes AV', 'Forfait climatisation'], 'pas de pièce');
  const ip = o.interventions[0];
  assert.equal(ip.planned, 1);
  assert.equal(ip.over, true);
  assert.equal(ip.active, 1);
  assert.deepEqual(ip.workers, ['Paulo']);

  // rien de confidentiel sur l'écran
  for (const secret of ['Confidentielle', '621 999', 'Bruit au freinage', 'unit_price', 'total', '"80', 'pin']) assert.ok(!res.text.includes(secret), `pas de « ${secret} » sur l'écran`);

  // OR terminé il y a longtemps : plus à l'écran ; OR facturé ou annulé : jamais
  assert.equal((await A('POST', `/documents/${d.id}/status`, { status: 'cancelled' })).status, 200);
  const after2 = (await call('GET', `/ecran-api/${token}`)).data;
  assert.ok(!after2.orders.some((x) => x.id === d.id), 'OR annulé retiré');
  assert.equal(after2.mechanics.find((m) => m.id === mid).current, null, 'chrono arrêté avec l\'annulation');
});

test('page de l\'écran servie sans compte', async () => {
  const r = await fetch(`${ROOT}/ecran.html`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ecran\.js/);
});

test('photo du mécanicien : ajoutée par l\'administrateur, affichée sur l\'écran par son lien seulement', async () => {
  const mid = (await A('POST', '/users', { name: 'Kevin', role: 'mechanic', pin: '4321' })).data.id;
  // petite image PNG (1 × 1 pixel)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const up = (body, tok = admin) => fetch(`${ROOT}/api/users/${mid}/photo`, { method: 'POST', headers: { 'Content-Type': 'image/png', Authorization: `Bearer ${tok}` }, body });
  assert.equal((await up(Buffer.from('<svg onload=alert(1)>'))).status, 400, 'pas de SVG ni de faux fichier');
  const r = await up(png);
  assert.equal(r.status, 200);
  const v = (await r.json()).photo_version;
  assert.ok(v);
  const mtok = (await call('POST', '/api/kiosk/login', { user_id: mid })).data.token;
  assert.equal((await up(png, mtok)).status, 403, 'un mécanicien ne change pas les photos');

  const token = new URL((await A('GET', '/workshop-screen')).data.url).searchParams.get('t');
  const b = (await call('GET', `/ecran-api/${token}`)).data;
  assert.equal(b.mechanics.find((m) => m.id === mid).photo_version, v);
  const img = await fetch(`${ROOT}/ecran-api/${token}/photo/${mid}`);
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await fetch(`${ROOT}/ecran-api/mauvais/photo/${mid}`)).status, 404, 'sans le bon lien : rien');
  assert.equal((await fetch(`${ROOT}/api/users/${mid}/photo`)).status, 401, 'sans compte : rien');

  assert.equal((await A('DELETE', `/users/${mid}/photo`)).status, 200);
  assert.equal((await fetch(`${ROOT}/ecran-api/${token}/photo/${mid}`)).status, 404);
  assert.equal((await call('GET', `/ecran-api/${token}`)).data.mechanics.find((m) => m.id === mid).photo_version, null);
});
