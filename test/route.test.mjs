import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { route } from '../src/lib/route.mjs';

const controls = steps => steps.map(s => s.control);

test('Betriebsart im Fotomodus: MENU, Registerkarte, Seite, Zeile, SET', () => {
  const steps = route(TABS, MENU, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [] }, 'photo', 'de');
  assert.deepEqual(controls(steps), ['menu', 'dial2', 'main', 'dial1', 'set']);
  assert.match(steps[1].text, /Aufnahme/); assert.match(steps[1].text, /1\. Registerkarte/);
  assert.match(steps[2].text, /Seite 6 von 10/);
  assert.match(steps[3].text, /Betriebsart/); assert.match(steps[3].text, /1\. Zeile/);
});

test('liegt der Punkt im anderen Modus, kommt zuerst der Umschalter', () => {
  const path = { mode: 'movie', tab: 0, page: 7, row: 0, sub: [] };
  const steps = route(TABS, MENU, path, 'photo', 'de');
  assert.equal(steps[0].control, 'switch'); assert.match(steps[0].text, /Movie/);
  assert.equal(route(TABS, MENU, path, 'movie', 'de')[0].control, 'menu');
});

test('jede Untermenüebene hängt ein Paar aus Auswahl und SET an', () => {
  const wb = MENU.photo[0][3].items[0], child = wb.children[1];
  const steps = route(TABS, MENU, { mode: 'photo', tab: 0, page: 3, row: 0, sub: [child.id] }, 'photo', 'de');
  assert.deepEqual(controls(steps), ['menu', 'dial2', 'main', 'dial1', 'set', 'dial1', 'set']);
  assert.match(steps[5].text, new RegExp(child.de)); assert.match(steps[5].text, /2\. Zeile/);
});

test('ein Weg zu einer Option endet mit ihrer Auswahl', () => {
  const node = MENU.photo[0][5].items[0];
  const steps = route(TABS, MENU, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [], option: 1 }, 'photo', 'de');
  assert.deepEqual(controls(steps).slice(-2), ['dial1', 'set']);
  assert.match(steps.at(-2).text, new RegExp(node.options[1].de.replace(/[+]/g, '\\+')));
});

test('auf Englisch stehen englische Bezeichnungen, ohne deutsche Reste', () => {
  const steps = route(TABS, MENU, { mode: 'movie', tab: 0, page: 5, row: 0, sub: [] }, 'photo', 'en');
  const all = steps.map(s => s.text).join(' ');
  assert.match(all, /page 6 of 10/i);
  assert.doesNotMatch(all, /Seite|Zeile|Registerkarte|drücken|wählen/);
});

test('jede Zeile jeder Seite liefert vollständige Texte', () => {
  for (const mode of ['photo', 'movie']) MENU[mode].forEach((pages, tab) => pages.forEach((p, page) => p.items.forEach((n, row) => {
    for (const lang of ['de', 'en']) for (const s of route(TABS, MENU, { mode, tab, page, row, sub: [] }, mode, lang)) assert.doesNotMatch(s.text, /undefined|\bnull\b/);
  })));
});

// ---- Einstellungen, die an der Kamera nicht über SET erreicht werden ----
const locate = (mode, id) => {
  for (const [tab, pages] of MENU[mode].entries()) for (const [page, p] of pages.entries()) for (const [row, n] of p.items.entries()) {
    const sub = (function dig(node) { if (node.id === id) return []; for (const c of node.children ?? []) { const d = dig(c); if (d) return [c.id, ...d]; } })(n);
    if (sub) return { mode, tab, page, row, sub };
  }
  throw new Error(`${id} fehlt`);
};
const way = (id, option) => controls(route(TABS, MENU, { ...locate('photo', id), option }, 'photo', 'de')).slice(3);

test('Stufe der Belichtungsoptimierung steht direkt auf dem Bildschirm, das Häkchen setzt INFO', () => {
  assert.deepEqual(way('shooting.alo.staerke'), ['dial1', 'set', 'here', 'set']);
  assert.deepEqual(way('shooting.alo.deakt-im-modus-m-o-b'), ['dial1', 'set', 'info']);
});

test('D+ für HDR PQ schaltet die Q-Taste um', () => {
  assert.deepEqual(way('shooting.tonwert.fuer-hdr-pq-d+-verwend'), ['dial1', 'set', 'quick']);
});

test('Details eines Bildstils: im Farbmodus zweimal INFO', () => {
  assert.deepEqual(way('shooting.farbmodus.bildstil.detaileinst.kontrast'), ['dial1', 'set', 'dial1', 'info', 'info', 'dial1', 'set']);
});

test('Canon Log: Farbmodus, Custom Picture mit INFO öffnen, Datei wählen', () => {
  assert.deepEqual(way('shooting.farbmodus.custom-picture.datei-cp-auswaehlen', 1), ['dial1', 'set', 'dial1', 'info', 'dial1', 'set', 'dial1', 'set']);
});

test('Case-Parameter öffnet die Farbmodus-Taste', () => {
  assert.deepEqual(way('af.case-manuell.ai-servo-reaktion'), ['dial1', 'set', 'color', 'dial1', 'set']);
});

test('jeder Knoten hat einen vollständigen Weg in beiden Sprachen', () => {
  for (const mode of ['photo', 'movie']) MENU[mode].forEach(pages => pages.forEach(p => p.items.forEach(function visit(n) {
    for (const lang of ['de', 'en']) for (const s of route(TABS, MENU, locate(mode, n.id), mode, lang)) {
      assert.ok(s.text.length > 4 && !/undefined|null|NaN/.test(s.text), `${n.id}: ${s.text}`);
    }
    (n.children ?? []).forEach(visit);
  })));
});
