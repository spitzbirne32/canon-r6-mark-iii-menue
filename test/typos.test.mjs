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
