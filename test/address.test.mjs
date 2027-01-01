import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { buildIndex, caption, search } from '../src/lib/search.mjs';
import { address, linked } from '../src/lib/keys.mjs';

const index = buildIndex(TABS, MENU);
const places = index.list.flatMap(e => Object.values(e.paths).map(path => ({ id: e.node.id, path })));
const at = (id, mode) => places.find(p => p.id === id && p.path.mode === mode).path;

test('jeder Menüpunkt hat in beiden Modi eine eigene Adresse, die nach dem Neuladen wieder zu ihm führt', () => {
  assert.ok(places.length > 1200, `${places.length} Plätze`);
  const used = new Set();
  for (const { id, path } of places) {
    const hash = address(index, path);
    assert.deepEqual(linked(index, hash, 'photo'), path, hash);
    assert.ok(hash.endsWith(id), hash);
    assert.ok(!used.has(hash) && used.add(hash), `doppelt: ${hash}`);
    assert.equal(encodeURI(hash), hash, 'ohne Sonderzeichen, damit der Link beim Verschicken heil bleibt');
  }
});

test('die Adresse nennt den Modus nur, wenn er nicht ohnehin klar ist', () => {
  assert.equal(address(index, at('customize.multifunktionssperre', 'photo')), '#customize.multifunktionssperre');
  assert.equal(address(index, at('customize.multifunktionssperre', 'movie')), '#movie/customize.multifunktionssperre');
  const onlyMovie = index.list.find(e => e.paths.movie && !e.paths.photo && index.list.filter(x => x.node.id === e.node.id).length === 1);
  assert.equal(address(index, onlyMovie.paths.movie), `#${onlyMovie.node.id}`);
});

test('steht die Markierung auf einem Wert, führt die Adresse zu seinem Menüpunkt', () => {
  const path = at('customize.multifunktionssperre', 'photo');
  assert.equal(address(index, { ...path, option: 1 }), address(index, path));
});

test('unbekannte Zusätze in der Adresse stören nicht, unbekannte Punkte ändern nichts', () => {
  assert.equal(linked(index, '#quatsch/customize.multifunktionssperre', 'movie').mode, 'movie');
  for (const hash of ['#movie/', '#movie/gibt-es-nicht', '#/', '#movie']) assert.equal(linked(index, hash, 'photo'), null, hash);
});

test('die Kurzinfo nennt Name und Ort wie die Trefferliste', () => {
  const hit = search(index, 'augenerkennung', { mode: 'photo' })[0];
  assert.deepEqual(caption(hit, 'de'), { name: 'Augenerkennung', where: 'Autofokus, Seite 2' });
  assert.equal(caption(hit, 'en').where, 'Autofocus, Seite 2');
  const value = search(index, 'augenerkennung', { mode: 'photo' }).find(h => h.option !== undefined);
  assert.equal(caption(value, 'de').name, value.node.options[value.option].de);
  assert.match(caption(value, 'de').where, /^Anpassbare Steuerung, Seite 1 › .+ › Movie-Aufnahmetaste$/);
});
