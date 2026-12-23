import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildInput, parseCsv } from './collect.mjs';

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const config = JSON.parse(read('config.example.json'));
const tracking = parseCsv(read('tracking.sample.csv'));
const source = () => JSON.parse(read('source.sample.json'));

test('cevapsız konuşmayı alır, elle yürütüleni atlar', () => {
  const [ada, umut] = buildInput(source(), tracking, config).unanswered;
  assert.equal(ada.skip, undefined);
  assert.equal(umut.skipReason, 'elle yürütülen konuşma');
});

test('daha önce mesaj atılan bağlantıya tekrar yazmaz', () => {
  assert.deepEqual(buildInput(source(), tracking, config).accepted.map((p) => p.name), ['Deniz Örnek']);
});

test('okunamayan alan null kalır, boş alan [] kalır', () => {
  const r = buildInput({ ...source(), conversations: null, connections: [] }, tracking, config);
  assert.equal(r.unanswered, null);
  assert.deepEqual(r.accepted, []);
  assert.equal(r.warnings.length, 1);
});

test('davet sayısı okunamazsa hak sıfırdır, tavan aşılmaz', () => {
  const left = (sentToday) => buildInput({ ...source(), sentToday }, tracking, config).invitesLeft;
  assert.deepEqual([left(null), left(2), left(99)], [0, 3, 0]);
});

test('atlama listesi ve tarih penceresi uygulanır', () => {
  const s = source();
  s.connections[0].date = '2030-01-01';
  assert.deepEqual(buildInput(s, tracking, config).accepted, []);
  const r = buildInput(source(), tracking, { ...config, skipProfiles: ['https://example.com/in/ada'] });
  assert.equal(r.unanswered[0].skipReason, 'atlama listesinde');
});

test('CSV tırnak, virgül ve satır sonunu korur', () => {
  assert.equal(parseCsv('a,b\r\n1,"x, ""y""\nz"\r\n')[0].b, 'x, "y"\nz');
});
