import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU } from '../src/data/index.mjs';
import { createState, setMode, move, open, back, jump, screen, getValue, setValue, isChanged, resetAll } from '../src/lib/menu.mjs';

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
  jump(s, pathOf('photo', node)); open(s); open(s);
  assert.deepEqual([s.stack.at(-1), getValue(s, node).includes(0)], [node.id, !node.def.includes(0)]);
});

test('Regler bleiben im erlaubten Bereich und werden mit SET übernommen', () => {
  const s = createState(MENU), node = find('movie', MENU.movie[1].flatMap(p => p.items).find(n => n.type === 'range').id);
  jump(s, pathOf('movie', node)); open(s); assert.equal(s.cursor, node.def);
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

function pathOf(mode, target) {
  for (const [tab, pages] of MENU[mode].entries()) for (const [page, p] of pages.entries()) for (const [r, n] of p.items.entries()) {
    const sub = (function dig(node) { if (node.id === target.id) return []; for (const c of node.children ?? []) { const d = dig(c); if (d) return [c.id, ...d]; } })(n);
    if (sub) return { mode, tab, page, row: r, sub };
  }
}
