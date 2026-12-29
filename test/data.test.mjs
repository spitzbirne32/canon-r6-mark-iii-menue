import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TABS, MENU } from '../src/data/index.mjs';

const manual = JSON.parse(readFileSync(new URL('../data/manual-index.json', import.meta.url), 'utf8'));
const MODES = ['photo', 'movie'];
const TAB_IDS = ['shooting', 'af', 'playback', 'network', 'setup', 'customize', 'custom', 'mymenu'];

const walk = (nodes, fn, trail = []) => nodes.forEach(n => { fn(n, trail); walk(n.children ?? [], fn, [...trail, n.de]); });
const each = fn => MODES.forEach(mode => MENU[mode].forEach((pages, t) => pages.forEach((page, p) =>
  walk(page.items, (n, trail) => fn(n, `${mode}/${TABS[t].id}/${p + 1}/${[...trail, n.de].join(' › ')}`, mode)))));

// Das Handbuch führt die Case-Parameter als eigene Punkte auf, die Kamera zeigt sie unter dem jeweiligen Case.
const manualItems = page => page.items.flatMap(n => [n, ...(n.cases ? n.children : [])]);
// Dieser Zusatz steht nur im Handbuch, um die Foto- und Movie-Fassung der Seite zu unterscheiden.
const onScreen = title => title.replace(/ \((Fotoaufnahmen|Movie-Aufnahmen|still photo shooting|movie recording)\)$/, '')
  .replace(/^(Versch\. Einst\.|Various settings)\/\1$/, '$1');
const inMode = (page, mode) => page.mode === mode
  || (page.mode === 'both' && !/\((Movie-Aufnahmen|Fotoaufnahmen)\)$/.test(page.de))
  || (page.mode === 'both' && page.de.endsWith(mode === 'photo' ? '(Fotoaufnahmen)' : '(Movie-Aufnahmen)'));

test('Registerkarten stehen in der Reihenfolge der Kamera', () => {
  assert.deepEqual(TABS.map(t => t.id), TAB_IDS);
});

for (const [mode, counts] of [['photo', [10, 7, 5, 4, 8, 5, 3, 1]], ['movie', [10, 6, 5, 4, 8, 5, 3, 1]]]) {
  test(`Seitenzahl je Registerkarte (${mode})`, () => {
    assert.deepEqual(MENU[mode].map(pages => pages.length), counts);
  });
  TAB_IDS.forEach((tab, t) => test(`Seitenaufbau entspricht dem Handbuch (${mode}/${tab})`, () => {
    const expected = manual.pages.filter(p => p.tab === tab && inMode(p, mode));
    assert.equal(MENU[mode][t].length, expected.length);
    expected.forEach((want, i) => {
      const got = MENU[mode][t][i];
      assert.deepEqual([got.de, got.en], [onScreen(want.de), onScreen(want.en)]);
      // Was es nur in A+ gibt, nennt das Handbuch in einem Hinweis statt in der Liste der Seite
      assert.deepEqual(manualItems(got).filter(n => !n.only).map(n => [n.de, n.en]), want.items.map(it => [it.de, it.en]), `Seite ${i + 1}`);
    });
  }));
}

test('jede Bezeichnung ist im Handbuch belegt oder ausdrücklich gekennzeichnet', () => {
  const known = new Set(Object.entries(manual.terms).flatMap(([de, list]) => list.map(en => `${de}|${en}`)));
  for (const p of manual.pages) p.items.forEach(it => known.add(`${it.de}|${it.en}`));
  const neutral = s => !/\p{L}{2}/u.test(s.replace(/\{[^}]*\}/g, ''));
  const bad = new Set();
  each((n, where) => {
    for (const x of [n, ...(n.options ?? [])]) {
      if (!x.de || !x.en) bad.add(`${where}: „${x.de}“ ohne Englisch`);
      else if (!x.shot && !x.icon && !(neutral(x.de) && x.de === x.en) && !known.has(`${x.de}|${x.en}`)) bad.add(`${where}: „${x.de}“ / „${x.en}“ nicht belegt`);
    }
  });
  assert.deepEqual([...bad], []);
});

test('Knoten sind vollständig und in sich stimmig', () => {
  const bad = [], types = ['choice', 'multi', 'range', 'menu', 'action', 'info'];
  const ids = { photo: new Set(), movie: new Set() };
  each((n, where, mode) => {
    // Punkte mit shared.-Kennung stehen auf der Kamera an zwei Stellen und teilen sich den Wert.
    if (ids[mode].has(n.id) && !n.id.startsWith('shared.')) bad.push(`${where}: id ${n.id} doppelt`);
    ids[mode].add(n.id);
    if (!types.includes(n.type)) bad.push(`${where}: Art ${n.type}`);
    if (!manual.files.includes(n.man?.split('#')[0])) bad.push(`${where}: Handbuchseite ${n.man}`);
    if (!n.desc?.trim()) bad.push(`${where}: Erklärung fehlt`);
    if (n.type === 'choice' && !(n.options?.length > (n.partial ? 0 : 1) && n.options[n.def])) bad.push(`${where}: Auswahl/Standard`);
    if (n.type === 'multi' && !(n.options?.length > 1 && Array.isArray(n.def) && n.def.every(i => n.options[i]))) bad.push(`${where}: Häkchen`);
    if (n.type === 'range' && !(n.min < n.max && n.min <= n.def && n.def <= n.max && n.step > 0)) bad.push(`${where}: Zahlenbereich`);
    if (n.type === 'menu' && !n.children?.length) bad.push(`${where}: leeres Untermenü`);
    if (n.type !== 'menu' && n.children) bad.push(`${where}: Kinder ohne Untermenü`);
    if (n.via && !(['direct', 'info', 'quick'].includes(n.via) && n.id.split('.').length > 2)) bad.push(`${where}: Zugang ${n.via}`);
    if (n.enter && !(['info', 'color'].includes(n.enter) && n.type === 'menu')) bad.push(`${where}: Zugang ${n.enter}`);
    if (n.options && new Set(n.options.map(o => o.de)).size !== n.options.length) bad.push(`${where}: Option doppelt`);
  });
  assert.deepEqual(bad, []);
});

test('gleiche id bedeutet in Foto und Movie dieselbe Einstellung', () => {
  const seen = new Map(), bad = [];
  each((n, where) => {
    const shape = JSON.stringify([n.type, n.de, n.options?.map(o => o.de), n.def, n.min, n.max]);
    if (seen.has(n.id) && seen.get(n.id) !== shape) bad.push(`${where}: id ${n.id}`);
    seen.set(n.id, shape);
  });
  assert.deepEqual(bad, []);
});

test('Erklärungen sind eigene Texte ohne Reste aus der Datenpflege', () => {
  const bad = [];
  each((n, where) => { if ([n.desc, n.note, n.de, n.en, ...(n.options ?? []).flatMap(o => [o.de, o.en, o.desc])].some(s => /TODO|\?\?|undefined|¦|\s{2}/.test(s ?? ''))) bad.push(where); });
  assert.deepEqual(bad, []);
});

test('Erklärungen, die dem Handbuch widersprachen, sagen jetzt dasselbe wie das Handbuch', () => {
  const all = nodes => nodes.flatMap(n => [n, ...all(n.children ?? [])]);
  const nodes = all(MENU.photo.flat().flatMap(p => p.items));
  const text = name => { const n = nodes.find(x => x.de === name); return `${n.desc} ${n.note ?? ''}`; };
  assert.match(text('{still}/{mov} separat'), /Movies auf Karte 1.*Fotos auf Karte 2.*gesperrt/); // 8_0030
  assert.match(text('Kameraindex'), /Zwei Zeichen/); // 8_0060
  assert.match(text('IS Modus'), /Objektiv.*ohne IS-Schalter/); // 4_0530
  assert.doesNotMatch(text('IS Modus'), /Gehäuse/);
  const advanced = nodes.find(n => n.de === 'Erweiterte Verbindung');
  assert.match(advanced.desc, /direkt/); assert.match(advanced.children[0].desc, /[Dd]irekte WLAN-Verbindung/); // 7_0080
  const hold = nodes.find(n => n.de === 'Rückschauzeit').options.find(o => o.de === 'Halten');
  assert.match(hold.desc, /Stromsparmodus/); // 4_0590
});
