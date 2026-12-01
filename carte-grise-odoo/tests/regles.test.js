import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliserPlaque, problemesVin, formaterCodePostal, nomClient, estLeasing, champsCarburant, titreJobCard, dateIso, nomMarque, travail } from '../src/regles.js';
import { blocsFichiers } from '../src/lecture.js';

test('plaque sans espace, en majuscules', () => {
  assert.equal(normaliserPlaque('vc 5689'), 'VC5689');
  assert.equal(normaliserPlaque('GN-1234'), 'GN1234');
});

test('VIN : 17 caractères, jamais I, O ni Q', () => {
  assert.deepEqual(problemesVin('WAUZZZF40HA109783'), []);
  assert.match(problemesVin('WAUZZZF40HA10978')[0], /16 caractères/);
  assert.match(problemesVin('WAUZZZF4OHA109783').join(), /contient O/);
  assert.deepEqual(problemesVin(''), ['VIN absent']);
});

test('code postal avec préfixe pays et tiret', () => {
  assert.equal(formaterCodePostal('3522', 'LU'), 'L-3522');
  assert.equal(formaterCodePostal('L 3522', 'LU'), 'L-3522');
  assert.equal(formaterCodePostal('L3522', 'LU'), 'L-3522');
  assert.equal(formaterCodePostal('L-3522', 'lu'), 'L-3522');
  assert.equal(formaterCodePostal('57100', 'FR'), 'F-57100');
  assert.equal(formaterCodePostal('4700', 'BE'), 'B-4700');
  assert.equal(formaterCodePostal('', 'LU'), '');
});

test('nom du client comme dans Odoo', () => {
  assert.equal(nomClient({ nom: 'GIRAUD', prenom: 'JEAN-BAPTISTE FRANÇOIS' }), 'Giraud Jean-Baptiste François');
  assert.equal(nomClient({ nom: "D'ALMEIDA", prenom: 'ana' }), "D'Almeida Ana");
  assert.equal(nomClient({ nom: 'SCHAFER Luxembourg S.à r.l.', est_societe: true }), 'SCHAFER Luxembourg S.à r.l.');
});

test('leasing reconnu', () => {
  assert.ok(estLeasing('LeasePlan Luxembourg S.A.'));
  assert.ok(estLeasing('ARVAL LUXEMBOURG'));
  assert.ok(!estLeasing('Flammang Philippe'));
});

test('carburant : champ GAP et champ standard', () => {
  assert.deepEqual(champsCarburant('essence'), { x_studio_type_de_carburant: 'Essance', fuel_type: 'gasoline' });
  assert.deepEqual(champsCarburant('diesel'), { x_studio_type_de_carburant: 'Diesel', fuel_type: 'diesel' });
  assert.deepEqual(champsCarburant('inconnu'), {});
});

test('titre de job card et marque', () => {
  assert.equal(titreJobCard('AUDI', 'q3', 'vc 5796'), 'Audi/Q3/VC5796');
  assert.equal(nomMarque('BMW'), 'BMW');
  assert.equal(nomMarque('mercedes-benz'), 'Mercedes-Benz');
});

test('dates', () => {
  assert.equal(dateIso('19/01/2017'), '2017-01-19');
  assert.equal(dateIso('2017-01-19'), '2017-01-19');
  assert.equal(dateIso('31/02/2017'), '');
  assert.equal(dateIso(''), '');
});

test('travaux en majuscules', () => {
  assert.equal(travail('  vidange   + filtre '), 'VIDANGE + FILTRE');
});

test('fichiers : images et PDF acceptés, autres formats refusés', () => {
  const [img, pdf] = blocsFichiers([
    { nom: 'a.jpg', type: 'image/jpeg', donnees: 'data:image/jpeg;base64,QUJD' },
    { nom: 'b.pdf', type: 'application/pdf', donnees: 'QUJD' },
  ]);
  assert.deepEqual(img, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } });
  assert.equal(pdf.type, 'document');
  assert.throws(() => blocsFichiers([{ nom: 'c.heic', type: 'image/heic', donnees: 'QUJD' }]), /Format non reconnu/);
  assert.throws(() => blocsFichiers([]), /Aucun fichier/);
});
