import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU } from '../src/data/index.mjs';
import { createState, setMode, move, open, back, jump, screen, getValue, setValue, isChanged, resetAll, showValue, pathOf, enter, pressInfo, pressQuick, pressColor, activeCase, refresh, restore } from '../src/lib/menu.mjs';

const memory = (start = {}) => {
  const data = { ...start };
  return { data, getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, removeItem: k => { delete data[k]; } };
};
const at = state => [state.tab, state.page, state.row];
const find = (mode, id) => {
  const walk = nodes => nodes.reduce((hit, n) => hit ?? (n.id === id ? n : walk(n.children ?? [])), undefined);
  return walk(MENU[mode].flat().flatMap(p => p.items));
};
const row = (mode, tab, page, type) => MENU[mode][tab][page].items.findIndex(n => n.type === type);

test('startet im Fotomodus auf der ersten Seite', () => {
  const s = createState(MENU);
  assert.deepEqual([s.mode, ...at(s), s.stack], ['photo', 0, 0, 0, []]);
});

test('Registerkarten laufen in beide Richtungen um', () => {
  const s = createState(MENU);
  move(s, 'tab-'); assert.deepEqual(at(s), [7, 0, 0]);
  move(s, 'tab+'); assert.deepEqual(at(s), [0, 0, 0]);
});

test('Blättern geht über die Registerkarte hinaus weiter', () => {
  const s = createState(MENU);
  s.page = 9; s.row = 2;
  move(s, 'page+'); assert.deepEqual(at(s), [1, 0, 0]);
  move(s, 'page-'); assert.deepEqual(at(s), [0, 9, 0]);
  s.page = 0;
  move(s, 'page-'); assert.deepEqual(at(s), [7, 0, 0]);
});

test('Zeilen laufen am Ende der Seite um', () => {
  const s = createState(MENU), last = MENU.photo[0][0].items.length - 1;
  move(s, 'row-'); assert.equal(s.row, last);
  move(s, 'row+'); assert.equal(s.row, 0);
});

test('Untermenü öffnen und verlassen stellt die Zeile wieder her', () => {
  const s = createState(MENU);
  s.page = 2; s.row = MENU.photo[0][2].items.findIndex(n => n.type === 'menu');
  const parent = MENU.photo[0][2].items[s.row], before = s.row;
  open(s);
  assert.deepEqual(s.stack, [parent.id]);
  assert.equal(screen(s).node, parent);
  move(s, 'row+'); assert.equal(s.cursor, 1 % parent.children.length);
  open(s); assert.equal(s.stack.length, 2);
  back(s); assert.deepEqual([s.stack, s.cursor], [[parent.id], 1 % parent.children.length]);
  back(s); assert.deepEqual([s.stack, s.row], [[], before]);
  assert.equal(back(s), false);
});

test('in einem Untermenü bleiben Registerkarte und Seite stehen', () => {
  const s = createState(MENU);
  s.page = 2; s.row = row('photo', 0, 2, 'menu'); open(s);
  move(s, 'tab+'); move(s, 'page+');
  assert.deepEqual([s.tab, s.page, s.stack.length], [0, 2, 1]);
});

test('Auswahl beginnt beim aktuellen Wert, SET übernimmt und kehrt zurück', () => {
  const s = createState(MENU);
  s.page = 5; s.row = 0; // Betriebsart
  const node = MENU.photo[0][5].items[0];
  open(s); assert.equal(s.cursor, node.def);
  move(s, 'row+'); open(s);
  assert.deepEqual([s.stack, getValue(s, node)], [[], node.def + 1]);
  assert.equal(isChanged(s, node), true);
  setValue(s, node, node.def); assert.equal(isChanged(s, node), false);
});

test('MENU verwirft eine noch nicht bestätigte Auswahl', () => {
  const s = createState(MENU), node = MENU.photo[0][5].items[0];
  s.page = 5; open(s); move(s, 'row+'); back(s);
  assert.equal(getValue(s, node), node.def);
});

test('Häkchen werden umgeschaltet, ohne die Ansicht zu verlassen', () => {
  const s = createState(MENU), node = find('photo', 'af.ber-begrenzen') ?? find('photo', MENU.photo[1].flatMap(p => p.items).find(n => n.type === 'multi').id);
  jump(s, pathTo('photo', node.id)); open(s); open(s);
  assert.deepEqual([s.stack.at(-1), getValue(s, node).includes(0)], [node.id, !node.def.includes(0)]);
});

test('Regler bleiben im erlaubten Bereich und werden mit SET übernommen', () => {
  const s = createState(MENU), node = find('movie', MENU.movie[1].flatMap(p => p.items).find(n => n.type === 'range').id);
  jump(s, pathTo('movie', node.id)); open(s); assert.equal(s.cursor, node.def);
  for (let i = 0; i < 50; i++) move(s, 'row+');
  assert.equal(s.cursor, node.max);
  open(s); assert.equal(getValue(s, node), node.max);
});

test('Regler mit Kommastellen rechnen ohne Rundungsreste', () => {
  const s = createState(MENU);
  const node = { id: 'x', type: 'range', min: -3, max: 3, def: 0, step: 0.1 };
  setValue(s, node, 0.1 + 0.2);
  assert.equal(getValue(s, node), 0.3);
});

test('Moduswechsel behält die Registerkarte und begrenzt Seite und Zeile', () => {
  const s = createState(MENU);
  s.tab = 1; s.page = 6; s.row = 5; // AF hat im Movie-Modus nur 6 Seiten
  setMode(s, 'movie');
  assert.equal(s.tab, 1); assert.equal(s.page, 5);
  assert.ok(s.row < MENU.movie[1][5].items.length);
});

test('Sprung zu einem Unterpunkt öffnet die Ebenen darüber und markiert ihn', () => {
  const s = createState(MENU);
  MENU.photo[0][2].items.forEach((n, r) => (n.children ?? []).forEach((c, i) => {
    jump(s, { mode: 'photo', tab: 0, page: 2, row: r, sub: [c.id] });
    assert.deepEqual([...at(s), s.stack, s.cursor], [0, 2, r, [n.id], i]);
  }));
});

test('Sprung zu einer Option öffnet die Auswahl mit dieser Option', () => {
  const s = createState(MENU), node = MENU.photo[0][5].items[0];
  jump(s, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [], option: 2 });
  assert.deepEqual([s.stack, s.cursor, getValue(s, node)], [[node.id], 2, node.def]);
});

test('geänderte Werte überstehen einen Neustart, Zurücksetzen löscht sie', () => {
  const store = memory(), node = MENU.photo[0][5].items[0];
  const s = createState(MENU, store); setValue(s, node, 3);
  assert.equal(getValue(createState(MENU, store), node), 3);
  resetAll(s);
  assert.equal(getValue(s, node), node.def);
  assert.equal(getValue(createState(MENU, store), node), node.def);
});

test('kaputter oder gesperrter Speicher führt zu Standardwerten statt zum Absturz', () => {
  const node = MENU.photo[0][5].items[0], key = 'r6m3-menue.werte';
  const blocked = { getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('gesperrt'); }, removeItem() { throw new Error('gesperrt'); } };
  for (const bad of ['{kaputt', 'null', '[]', '7', JSON.stringify({ [node.id]: 'gibt es nicht' }), JSON.stringify({ [node.id]: { a: 1 } })]) {
    assert.equal(getValue(createState(MENU, memory({ [key]: bad })), node), node.def, bad);
  }
  const s = createState(MENU, blocked);
  setValue(s, node, 1); assert.equal(getValue(s, node), 1);
  resetAll(s); assert.equal(getValue(s, node), node.def);
});

// ---- Die Seite ist in zwei Fenstern offen ----
const [first, second] = [MENU.photo[0][5].items[0], MENU.photo[0][5].items[5]];
test('zwei Fenster überschreiben einander keine Werte', () => {
  const store = memory(), a = createState(MENU, store), b = createState(MENU, store);
  setValue(a, first, 3); setValue(b, second, 0);
  for (const s of [b, createState(MENU, store)]) assert.deepEqual([getValue(s, first), getValue(s, second)], [3, 0]);
  setValue(b, first, first.def);
  assert.equal(getValue(createState(MENU, store), first), first.def, 'auch das Zurückstellen gilt');
  assert.equal(getValue(createState(MENU, store), second), 0);
});

test('refresh holt, was ein anderes Fenster gespeichert hat, und sagt, ob sich etwas geändert hat', () => {
  const store = memory(), a = createState(MENU, store), b = createState(MENU, store);
  assert.equal(refresh(a), false);
  setValue(b, first, 3);
  assert.equal(refresh(a), true); assert.equal(getValue(a, first), 3);
  resetAll(b);
  assert.equal(refresh(a), true); assert.deepEqual(a.values, {});
});

test('Zurücksetzen lässt sich rückgängig machen, ohne Neueres aus einem anderen Fenster zu verlieren', () => {
  const store = memory(), a = createState(MENU, store), b = createState(MENU, store);
  setValue(a, first, 3);
  const before = a.values;
  resetAll(a); setValue(b, second, 0); restore(a, before);
  const later = createState(MENU, store);
  for (const s of [a, later]) assert.deepEqual([getValue(s, first), getValue(s, second)], [3, 0]);
});

test('lässt sich nichts speichern, gelten alle Werte bis zum Schließen', () => {
  const full = { getItem: () => null, setItem() { throw new Error('voll'); }, removeItem() {} };
  for (const store of [full, undefined]) {
    const s = createState(MENU, store);
    setValue(s, first, 3); setValue(s, second, 0);
    assert.equal(refresh(s), false);
    assert.deepEqual([getValue(s, first), getValue(s, second)], [3, 0]);
  }
});

// ---- Weg zum markierten Punkt ----
const pathTo = (mode, id) => {
  for (const [tab, pages] of MENU[mode].entries()) for (const [page, p] of pages.entries()) for (const [row, n] of p.items.entries()) {
    const sub = (function dig(node) { if (node.id === id) return []; for (const c of node.children ?? []) { const d = dig(c); if (d) return [c.id, ...d]; } })(n);
    if (sub) return { mode, tab, page, row, sub };
  }
  throw new Error(`${id} fehlt`);
};

test('pathOf nennt genau den Weg, zu dem jump gesprungen ist', () => {
  const s = createState(MENU);
  for (const path of [
    { mode: 'photo', tab: 1, page: 2, row: 0, sub: [] },
    pathTo('photo', 'shooting.farbmodus.bildstil.detaileinst.kontrast'),
    { ...pathTo('movie', 'shooting.movie-aufn-groesse.bildrate'), option: 1 },
  ]) { jump(s, path); assert.deepEqual(pathOf(s), path); }
});

test('pathOf bleibt beim Punkt selbst, wenn Regler, Vorgang oder Untermenü offen sind', () => {
  const s = createState(MENU);
  for (const type of ['range', 'action', 'info']) {
    const node = MENU.photo.flat().flatMap(p => p.items).flatMap(n => n.children ?? []).find(n => n.type === type);
    const path = pathTo('photo', node.id);
    jump(s, path); open(s);
    assert.deepEqual(pathOf(s), path, node.id);
  }
});

// ---- INFO, Q und Farbmodus-Taste ----
test('INFO öffnet, was an der Kamera nur über INFO erreichbar ist, sonst nichts', () => {
  const s = createState(MENU);
  jump(s, pathTo('photo', 'shooting.farbmodus.bildstil'));
  assert.equal(pressInfo(s), true);
  assert.equal(screen(s).node.id, 'shooting.farbmodus.bildstil');
  assert.equal(pressInfo(s), true, 'zweites INFO: Detaileinstellungen');
  assert.equal(screen(s).node.id, 'shooting.farbmodus.bildstil.detaileinst');
  jump(s, pathTo('photo', 'shooting.alo.staerke'));
  assert.equal(pressInfo(s), true);
  assert.equal(screen(s).node.id, 'shooting.alo.deakt-im-modus-m-o-b');
  jump(s, { mode: 'photo', tab: 0, page: 5, row: 0, sub: [] });
  assert.equal(pressInfo(s), false);
  assert.deepEqual(s.stack, []);
});

test('Q wechselt auf der Menüseite die Registerkarte und schaltet bei Tonwert Priorität auf D+', () => {
  const s = createState(MENU);
  assert.equal(pressQuick(s), true); assert.equal(s.tab, 1);
  jump(s, pathTo('photo', 'shooting.tonwert.stufe'));
  assert.equal(pressQuick(s), true);
  assert.equal(screen(s).node.id, 'shooting.tonwert.fuer-hdr-pq-d+-verwend');
  jump(s, pathTo('photo', 'shooting.alo.staerke'));
  assert.equal(pressQuick(s), false);
});

test('die Farbmodus-Taste öffnet nur die Parameter der Cases und führt von dort zurück', () => {
  const s = createState(MENU), path = pathTo('photo', 'af.case-manuell');
  assert.equal(pressColor(s), false);
  jump(s, path);
  assert.equal(pressColor(s), true);
  assert.equal(screen(s).node.id, 'af.case-manuell');
  assert.equal(pressColor(s), true);
  assert.deepEqual([s.stack, s.row], [[], path.row]);
});

// Handbuch UG-05_AF-Drive_0090: SET wählt den Case, erst die Farbmodus-Taste führt zu den Parametern
test('SET wählt einen Case aus, ohne ihn zu öffnen, und die Wahl bleibt gespeichert', () => {
  const store = memory(), s = createState(MENU, store), manual = pathTo('photo', 'af.case-manuell');
  jump(s, pathTo('photo', 'af.case-auto'));
  assert.equal(activeCase(s).id, 'af.case-auto', 'ab Werk');
  jump(s, manual); open(s);
  assert.deepEqual([s.stack, s.row, activeCase(s).id], [[], manual.row, 'af.case-manuell']);
  const later = createState(MENU, store); jump(later, manual);
  assert.equal(activeCase(later).id, 'af.case-manuell');
  jump(s, pathTo('photo', 'af.case-auto')); open(s);
  assert.deepEqual([activeCase(s).id, s.values], ['af.case-auto', {}], 'zurück auf Standard ist nichts mehr geändert');
  jump(s, manual); open(s); resetAll(s);
  assert.equal(activeCase(s).id, 'af.case-auto');
  jump(s, { mode: 'photo', tab: 0, page: 0, row: 0 });
  assert.equal(activeCase(s), undefined, 'auf anderen Seiten gibt es keinen');
});

test('enter öffnet auch einen Case, damit ein gezeigter Weg bei den Parametern ankommt', () => {
  const s = createState(MENU);
  jump(s, pathTo('photo', 'af.case-manuell')); enter(s);
  assert.deepEqual([s.stack, s.values], [['af.case-manuell'], {}]);
});

// Handbuch UG-04_Shooting_0470: INFO öffnet „Interv./Aufn. einst.“ mit beiden Werten
test('INFO zeigt beim Intervall-Timer Intervall und Anzahl auf einem Bildschirm', () => {
  const s = createState(MENU), names = () => screen(s).items.map(n => n.de);
  jump(s, pathTo('photo', 'shooting.intervall-timer')); open(s);
  assert.equal(pressInfo(s), true);
  assert.deepEqual([screen(s).node.de, names()], ['Interv./Aufn. einst.', ['Intervall', 'Anzahl Aufn.']]);
  move(s, 'row+'); open(s);
  assert.equal(screen(s).node.de, 'Anzahl Aufn.');
});

test('INFO und Q wirken auch, während der Wert markiert ist, der auf demselben Bildschirm steht', () => {
  const s = createState(MENU);
  for (const [id, press, target] of [['shooting.intervall-timer', pressInfo, 'Interv./Aufn. einst.'], ['shooting.langzeitb-timer', pressInfo, 'Belicht.zeit'], ['customize.fokus-steuerungsring', pressQuick, 'Fokusmodus AF, wenn als Steuerungsring verwend.']]) {
    jump(s, pathTo('photo', id)); open(s); open(s); move(s, 'row+');
    assert.equal(screen(s).node.via, 'direct', id);
    assert.equal(press(s), true, id);
    assert.deepEqual([screen(s).node.de, s.stack.length, s.values], [target, 2, {}]);
    back(s); assert.equal(screen(s).node.id, id);
  }
  jump(s, pathTo('photo', 'shooting.bildqualitaet')); open(s); open(s);
  const before = structuredClone([s.stack, s.cursor]);
  assert.equal(pressInfo(s), false); assert.deepEqual([s.stack, s.cursor], before, 'ohne solche Taste bleibt alles stehen');
});

test('Blättern innerhalb einer Registerkarte geht genau eine Seite weiter und zurück', () => {
  const s = createState(MENU);
  move(s, 'page+'); assert.deepEqual(at(s), [0, 1, 0]);
  move(s, 'page+'); assert.deepEqual(at(s), [0, 2, 0]);
  move(s, 'page-'); move(s, 'page-'); assert.deepEqual(at(s), [0, 0, 0]);
});

test('MENU meldet, ob es noch eine Ebene zurückging', () => {
  const s = createState(MENU);
  open(s);
  assert.equal(back(s), true);
  assert.equal(back(s), false);
});

test('gespeicherte Werte an den Rändern des Reglers gelten, solche daneben nicht', () => {
  const node = find('photo', 'shooting.farbmodus.bildstil.detaileinst.kontrast'), key = 'r6m3-menue.werte';
  const stored = v => getValue(createState(MENU, memory({ [key]: JSON.stringify({ [node.id]: v }) })), node);
  assert.deepEqual([node.min, node.max].map(stored), [node.min, node.max]);
  assert.deepEqual([node.min - 1, node.max + 1, String(node.max)].map(stored), [node.def, node.def, node.def]);
});

test('bei Häkchen bleibt auch die erste Option gespeichert', () => {
  const node = MENU.photo.flat().flatMap(p => p.items).flatMap(n => [n, ...(n.children ?? [])]).find(n => n.type === 'multi'), store = memory();
  setValue(createState(MENU, store), node, [1, 0]);
  assert.deepEqual(getValue(createState(MENU, store), node), [0, 1]);
});

test('ein offener Regler und eine offene Auswahl zeigen den Wert, der von außen gesetzt wurde', () => {
  for (const [id, value] of [['shooting.farbmodus.bildstil.detaileinst.kontrast', 2], [MENU.photo[0][5].items[0].id, 3]]) {
    const s = createState(MENU), node = find('photo', id);
    setValue(s, node, value);
    jump(s, pathTo('photo', id)); open(s);
    assert.equal(screen(s).cursor, value, id);
    resetAll(s); showValue(s);
    assert.equal(screen(s).cursor, node.def, id);
    open(s);
    assert.equal(isChanged(s, node), false, 'SET speichert den alten Wert nicht wieder');
  }
});

test('showValue lässt die Markierung in Menüs und Häkchenlisten stehen', () => {
  const s = createState(MENU);
  jump(s, { mode: 'photo', tab: 0, page: 3, row: 0, sub: [MENU.photo[0][3].items[0].children[1].id] });
  showValue(s);
  assert.equal(s.cursor, 1);
  const fresh = createState(MENU);
  showValue(fresh);
  assert.deepEqual(at(fresh), [0, 0, 0]);
});
