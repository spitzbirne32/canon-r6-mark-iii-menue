// Ein fehlender Buchstabe darf keinen Menüpunkt unauffindbar machen, auch nicht tief in einem Untermenü.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { buildIndex, search, normalize } from '../src/lib/search.mjs';

const index = buildIndex(TABS, MENU);
const place = (q, want, mode) => search(index, q, { mode, limit: 40 }).findIndex(h => h.node.de === want);

test('jeder Name aus einem Wort findet sich auch mit einem fehlenden Buchstaben', () => {
  const bad = [];
  let checked = 0;
  for (const { node, paths } of index.list) {
    const word = normalize(node.de);
    if (!/^\p{L}{6,}$/u.test(word)) continue;
    const at = Math.floor(word.length / 2), typo = word.slice(0, at) + word.slice(at + 1);
    if (index.vocabulary.some(w => w.includes(typo))) continue; // „Ordner“ ohne n ist „order“, also ein anderes richtiges Wort
    const i = place(typo, node.de, paths.photo ? 'photo' : 'movie');
    checked++;
    if (i < 0 || i >= 10) bad.push(`${typo} → ${node.de}, Platz ${i + 1 || 'keiner'}`);
  }
  assert.deepEqual([...new Set(bad)], []);
  assert.ok(checked > 150, `nur ${checked} Namen geprüft`);
});

test('mit Tippfehler steht der gemeinte Unterpunkt weit oben', () => {
  const want = { 'kennwotabfr.': 'Kennwortabfr.', bildahl: 'Bildwahl', zetpunkt: 'Zeitpunkt', hitogramm: 'Histogramm', sommerzet: 'Sommerzeit' };
  for (const [q, name] of Object.entries(want)) { const i = place(q, name, 'movie'); assert.ok(i >= 0 && i < 3, `${q} → Platz ${i + 1}`); }
});

test('richtig geschriebene Suchen bekommen keine ähnlich klingenden Unterpunkte dazu', () => {
  const sub = q => search(index, q, { mode: 'photo', limit: 40 }).filter(h => h.trail.length > 1).map(h => normalize([h.node, ...h.trail, ...(h.node.options ?? [])].flatMap(n => [n.de, n.en]).concat(h.node.tags ?? [], h.node.desc).join(' ')).replaceAll(' ', ''));
  for (const q of ['kontrast', 'histogramm', 'bracketing', 'bluetooth']) {
    const strangers = sub(q).filter(text => !text.includes(normalize(q)));
    assert.deepEqual(strangers, [], q);
  }
});

test('auch in kurzen Wörtern darf ein Buchstabe fehlen, falsch oder doppelt sein', () => {
  const want = { 'von kare laden': 'Von Karte laden', 'von kate laden': 'Von Karte laden', 'von katre laden': 'Von Karte laden', 'kare formatieren': 'Karte formatieren', 'pip ton': 'Piep-Ton', wln: 'WLAN-Einstellungen', 'foro drehen': 'Fotos drehen', 'zeba einstellungen': 'Zebra-Einstellungen' };
  const bad = Object.entries(want).filter(([q, name]) => { const i = place(q, name, 'photo'); return i < 0 || i >= 3; }).map(([q, name]) => `${q} → Platz ${place(q, name, 'photo') + 1}`);
  assert.deepEqual(bad, []);
});

test('kein Name geht verloren, wenn einem Wort mit fünf Buchstaben einer fehlt', () => {
  const bad = [];
  let checked = 0;
  for (const { node, paths } of index.list) for (const word of normalize(node.de).split(' ')) {
    if (!/^\p{L}{5}$/u.test(word)) continue;
    const typo = word.slice(0, 2) + word.slice(3);
    if (normalize(typo) !== typo) continue; // „laen“ gilt als „län“, das ist kein fehlender Buchstabe mehr
    if (index.vocabulary.some(w => w.startsWith(typo))) continue;
    const i = place(normalize(node.de).split(' ').map(w => (w === word ? typo : w)).join(' '), node.de, paths.photo ? 'photo' : 'movie');
    checked++;
    if (i < 0 || i >= 10) bad.push(`${typo} in „${node.de}“, Platz ${i + 1 || 'keiner'}`);
  }
  assert.deepEqual([...new Set(bad)], []);
  assert.ok(checked > 30, `nur ${checked} Wörter geprüft`);
});

test('ein richtig geschriebenes kurzes Wort holt keine ähnlichen Wörter dazu', () => {
  for (const [q, stranger] of [['ton', /\bzone\b/], ['rot', /\bort\b/], ['auto', /\bfoto\b/], ['hoch', /\bnoch\b/]]) {
    const hits = search(index, q, { mode: 'photo', limit: 40 }).filter(h => !normalize([h.node, ...h.trail, ...(h.node.options ?? [])].flatMap(n => [n.de, n.en]).concat(h.node.tags ?? [], h.node.desc).join(' ')).replaceAll(' ', '').includes(q));
    assert.deepEqual(hits.map(h => h.node.de), [], `${q} ${stranger}`);
  }
});
