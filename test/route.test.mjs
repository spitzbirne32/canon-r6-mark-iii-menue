import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { route } from '../src/lib/route.mjs';
import { createState, jump, enter, screen, openNodes, currentPage } from '../src/lib/menu.mjs';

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

test('was es nur in A+ gibt, beginnt mit dem Modus-Wahlrad und nennt keine Nummern aus dem vollen Menü', () => {
  const row = MENU.photo[0][7].items.findIndex(n => n.only === 'A+');
  assert.equal(MENU.photo[0][7].items[row]?.de, 'Kreativass.-Daten behalten');
  const steps = route(TABS, MENU, { mode: 'photo', tab: 0, page: 7, row, sub: [] }, 'movie', 'de');
  assert.deepEqual(controls(steps), ['switch', 'mode', 'menu', 'dial2', 'main', 'dial1', 'set']);
  assert.equal(steps[1].text, 'Modus-Wahlrad auf A+ stellen');
  assert.doesNotMatch(steps[4].text + steps[5].text, /Seite \d|\d\. Zeile/);
  assert.match(steps[4].text, /Aufnahme-Assist\./); assert.match(steps[5].text, /Kreativass\.-Daten behalten/);
});

test('der Weg nennt auch Punkte beim Namen, die auf der Kamera nur ein Symbol sind', () => {
  const format = MENU.photo[4][0].items[4];
  assert.equal(format.de, 'Karte formatieren');
  const steps = route(TABS, MENU, { mode: 'photo', tab: 4, page: 0, row: 4, sub: [format.children[0].id] }, 'photo', 'de');
  assert.match(steps.at(-2).text, /„\{card1\} Karte 1“, 1\. Zeile/);
});

test('ein Weg zu einer Option endet mit ihrer Auswahl', () => {
  const node = MENU.photo[0][5].items[0];
  const steps = route(TABS, MENU, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [], option: 1 }, 'photo', 'de');
  assert.deepEqual(controls(steps).slice(-2), ['dial1', 'set']);
  assert.match(steps.at(-2).text, new RegExp(node.options[1].de.replace(/[+]/g, '\\+')));
});

test('mit englischer Menüsprache stehen im deutschen Weg die englischen Bezeichnungen', () => {
  const text = route(TABS, MENU, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [] }, 'photo', 'en').map(s => s.text).join('\n');
  for (const part of [/„Shooting“/, /„Drive mode“/, /Seite 6 von 10/]) assert.match(text, part);
  assert.doesNotMatch(text, /Aufnahme|Betriebsart/);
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

// Handbuch UG-04_Shooting_0470, 0480, 0690, UG-09_Customize_0030: Die zusätzliche Taste wirkt erst, wenn der passende Wert markiert ist
test('vor INFO oder Q nennt der Weg den Wert, der dafür ausgewählt sein muss', () => {
  for (const [id, first, control] of [
    ['shooting.intervall-timer.anzahl-aufn', 'Aktivieren', 'info'], ['shooting.langzeitb-timer.belicht-zeit', 'Aktivieren', 'info'],
    ['shooting.display-slash-finder-display-bildr-einst.geringere-bildrate-verm', 'Flüssig', 'info'], ['customize.fokus-steuerungsring.fokusmodus-af-wenn-als-steuerungsring-verwend', 'Verwenden als Steuerungsring', 'quick'],
  ]) {
    const path = locate('photo', id), steps = route(TABS, MENU, path, 'photo', 'de'), at = steps.findIndex(s => s.control === control), s = createState(MENU);
    assert.deepEqual([steps[at - 2].control, steps[at - 1].control, steps[at - 1].text], ['set', 'here', `„${first}“ auswählen`], id);
    jump(s, steps[at - 1].at.path);
    assert.equal(screen(s).items[screen(s).cursor].de, first, id);
    assert.equal(steps[at].at.path.option, undefined, id);
  }
  assert.deepEqual(way('shooting.intervall-timer.anzahl-aufn'), ['dial1', 'set', 'here', 'info', 'dial1', 'set']);
});

test('jeder Knoten hat einen vollständigen Weg in beiden Sprachen', () => {
  for (const mode of ['photo', 'movie']) MENU[mode].forEach(pages => pages.forEach(p => p.items.forEach(function visit(n) {
    for (const lang of ['de', 'en']) for (const s of route(TABS, MENU, locate(mode, n.id), mode, lang)) {
      assert.ok(s.text.length > 4 && !/undefined|null|NaN/.test(s.text), `${n.id}: ${s.text}`);
    }
    (n.children ?? []).forEach(visit);
  })));
});

test('Werte auf einem gemeinsamen Bildschirm nennen kein Rad, weil es je nach Feld ein anderes ist', () => {
  assert.deepEqual(way('shooting.bildqualitaet.raw', 1), ['dial1', 'set', 'here', 'here', 'set']);
});

// ---- Was der Bildschirm nach jedem Schritt zeigt ----
test('beim Case zeigt SET noch die Menüseite, erst die Farbmodus-Taste die Parameter', () => {
  const s = createState(MENU), seen = route(TABS, MENU, locate('photo', 'af.case-auto.case-auto-charakter'), 'photo', 'de').slice(4).map(({ control, at }) => { jump(s, at.path); if (at.open) enter(s); return [control, screen(s).node?.id]; });
  assert.deepEqual(seen, [['set', undefined], ['color', 'af.case-auto'], ['dial1', 'af.case-auto'], ['set', 'af.case-auto.case-auto-charakter']]);
});

const play = path => {
  const s = createState(MENU);
  return route(TABS, MENU, path, path.mode, 'de').map(({ at }) => { jump(s, at.path); if (at.open) enter(s); return s.stack.length + ':' + (screen(s).node?.id ?? `${s.tab}/${s.page}/${s.row}`) + '@' + screen(s).cursor; });
};

test('jeder Schritt kennt den Bildschirm danach', () => {
  const path = locate('photo', 'shooting.weissabgleich-einstellung.wb-korr-einst');
  assert.deepEqual(play(path), ['0:0/0/0@0', '0:0/0/0@0', '0:0/3/0@0', '0:0/3/0@0', '1:shooting.weissabgleich-einstellung@0', '1:shooting.weissabgleich-einstellung@2', '2:shooting.weissabgleich-einstellung.wb-korr-einst@0']);
});

test('der Weg endet immer beim gesuchten Punkt', () => {
  for (const mode of ['photo', 'movie']) MENU[mode].forEach(pages => pages.forEach(p => p.items.forEach(function visit(n) {
    const path = locate(mode, n.id), s = createState(MENU);
    const { at } = route(TABS, MENU, path, mode, 'de').at(-1);
    jump(s, at.path); if (at.open) enter(s);
    const reached = [...openNodes(s), screen(s).node ? screen(s).items[screen(s).cursor] : currentPage(s).items[s.row]].filter(Boolean).map(x => x.id);
    assert.ok(reached.includes(n.id), `${mode} ${n.id}: ${reached}`);
    (n.children ?? []).forEach(visit);
  })));
});

test('Registerkarte, Zeile und Umschalter werden genau benannt', () => {
  const texts = (path, mode) => route(TABS, MENU, { sub: [], ...path }, mode, 'de').map(s => s.text);
  const photo = texts({ mode: 'photo', tab: 4, page: 1, row: 2 }, 'movie');
  assert.match(photo[0], /auf Foto stellen$/);
  assert.match(photo[2], /, die 5\. Registerkarte$/);
  assert.match(photo[4], /, 3\. Zeile$/);
  assert.match(texts({ mode: 'movie', tab: 0, page: 0, row: 0 }, 'photo')[0], /auf Movie stellen$/);
});

test('ein Schritt mit INFO, Q oder Farbmodus-Taste zeigt danach das Geöffnete', () => {
  let checked = 0;
  for (const mode of ['photo', 'movie']) MENU[mode].forEach((pages, tab) => pages.forEach((p, page) => p.items.forEach((item, row) => {
    (function visit(node, sub) {
      for (const step of route(TABS, MENU, { mode, tab, page, row, sub }, mode, 'de')) {
        if (['info', 'quick', 'color'].includes(step.control)) { checked++; assert.equal(step.at.open, true, `${node.id}: ${step.text}`); }
      }
      (node.children ?? []).forEach(c => visit(c, [...sub, c.id]));
    })(item, []);
  })));
  assert.ok(checked > 20, `${checked} Schritte geprüft`);
});
