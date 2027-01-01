import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { KEYS } from '../src/data/keys.mjs';
import { buildIndex } from '../src/lib/search.mjs';
import { factory, linked } from '../src/lib/keys.mjs';
import { keyList } from '../src/ui/keylist.mjs';

const index = buildIndex(TABS, MENU), html = keyList(index);
const row = id => html.match(new RegExp(`<details[^>]*data-id="${id}"[\\s\\S]*?</details>`))[0];

test('die Liste nennt alle 31 Teile mit fortlaufender Nummer, Name und Erklärung', () => {
  const rows = [...html.matchAll(/<details[^>]*data-id="([^"]+)"[\s\S]*?<\/details>/g)];
  assert.deepEqual(rows.map(m => m[1]), KEYS.map(k => k.id));
  rows.forEach(([text], i) => {
    assert.ok(text.includes(`<span class="key-nr">${i + 1}</span>`), KEYS[i].id);
    assert.ok(text.includes(KEYS[i].name) && text.includes(KEYS[i].short), KEYS[i].id);
    assert.ok(text.includes(KEYS[i].text.slice(0, 30)), KEYS[i].id);
  });
  assert.deepEqual([...html.matchAll(/<h3[^>]*>([^<]+)</g)].map(m => m[1]), ['Vorn', 'Oben', 'Hinten', 'Anschlüsse', 'Speicherkarten']);
});

test('die Werksbelegung steht mit Sprung ins Menü dabei', () => {
  for (const key of KEYS) for (const { when, value, id } of factory(index, key)) {
    assert.ok(row(key.id).includes(`href="index.html#${id}"`), `${key.id}: ${id}`);
    assert.ok(row(key.id).includes(when), `${key.id}: ${when}`);
    assert.ok(row(key.id).replace(/<wbr>/g, '').includes(value.split('{')[0].slice(0, 12)), `${key.id}: ${value}`);
  }
  assert.ok(row('trash').includes('href="index.html#playback.bilder-loeschen"'));
  assert.doesNotMatch(row('release'), /href=/);
});

test('jeder Sprung aus der Liste führt im Menüfinder zum richtigen Punkt', () => {
  const links = [...html.matchAll(/href="index\.html#([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.length > 20);
  for (const id of links) for (const mode of ['photo', 'movie']) {
    const path = linked(index, `#${id}`, mode);
    assert.ok(path, id);
    const node = path.sub.reduce((n, s) => n.children.find(c => c.id === s), MENU[path.mode][path.tab][path.page].items[path.row]);
    assert.equal(node.id, id);
  }
});

test('ein unbekannter oder kaputter Sprung ändert nichts', () => {
  for (const hash of ['', '#', '#gibt-es-nicht', '#%E0%A4%A', '#__proto__']) assert.equal(linked(index, hash, 'photo'), null, hash);
});

test('ein Sprung bleibt im eingestellten Modus, wenn es den Punkt dort gibt', () => {
  assert.equal(linked(index, '#customize.multifunktionssperre', 'movie').mode, 'movie');
  assert.equal(linked(index, '#customize.multifunktionssperre', 'photo').mode, 'photo');
});

test('das Schild am Modell ist kurz genug für seine Spalte', () => {
  for (const key of KEYS) assert.ok((key.tag ?? key.name).length <= 23, `${key.id}: ${key.tag ?? key.name}`);
});

test('bei Anschlüssen und Karten stehen die technischen Daten und alle passenden Menüpunkte dabei', () => {
  for (const key of KEYS.filter(k => k.facts)) {
    const text = row(key.id);
    assert.ok(text.includes('<h4>Technische Daten</h4>'), key.id);
    for (const [name, value] of key.facts) assert.ok(text.includes(`<dt>${name}</dt><dd>${value}</dd>`), `${key.id}: ${name}`);
    assert.equal([...text.matchAll(/class="key-menu"/g)].length, [key.menu ?? []].flat().length, key.id);
    assert.doesNotMatch(text, /Werksbelegung/);
  }
  assert.ok(row('hdmi').includes('href="index.html#setup.hdmi-aufloesung"'));
  assert.ok(row('card1').includes('href="index.html#setup.karte-formatieren"') && row('card2').includes('href="index.html#setup.karte-formatieren"'));
  assert.doesNotMatch(row('menu'), /Technische Daten/);
});
