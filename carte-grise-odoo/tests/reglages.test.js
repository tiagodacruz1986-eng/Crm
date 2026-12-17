import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.CGO_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'cgo-'));
const { enregistrerReglages, lireReglages } = await import('../src/reglages.js');

test('nom de base collé dans « Adresse » : refusé avec un message clair', () => {
  assert.throws(() => enregistrerReglages({ odoo: { url: 'danielasilva583-odoo-16-production-9152946' } }), /Base de données/);
  assert.throws(() => enregistrerReglages({ odoo: { url: 'https://danielasilva583-odoo-16-production-9152946' } }), /Base de données/);
});

test('adresse et base correctes : enregistrées', () => {
  enregistrerReglages({ odoo: { url: 'autogap.odoo.com', db: 'ma-base-123' } });
  const r = lireReglages();
  assert.equal(r.odoo.url, 'https://autogap.odoo.com');
  assert.equal(r.odoo.db, 'ma-base-123');
});

test('adresse avec /fr ou /web#… : on ne garde que le site', () => {
  enregistrerReglages({ odoo: { url: 'https://autogap.odoo.com/fr' } });
  assert.equal(lireReglages().odoo.url, 'https://autogap.odoo.com');
  enregistrerReglages({ odoo: { url: 'https://autogap.odoo.com/web#action=12&model=project.task' } });
  assert.equal(lireReglages().odoo.url, 'https://autogap.odoo.com');
});
