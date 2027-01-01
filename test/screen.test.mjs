import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU } from '../src/data/index.mjs';
import { createState, jump, open, enter } from '../src/lib/menu.mjs';
import { drawScreen } from '../src/ui/screen.mjs';

// drawScreen schreibt nur HTML in das Element; für den Test genügt ein Stellvertreter
const draw = s => {
  const lcd = { innerHTML: '', dataset: {}, classList: { toggle() {} }, querySelector: () => null };
  drawScreen(lcd, s, 'de');
  return lcd.innerHTML;
};
const focused = html => [...html.matchAll(/<button[^>]*data-focus[^>]*>/g)].map(m => m[0]);

test('auf jedem Bildschirm bekommt genau ein Knopf den Fokus, beim Regler ist es SET', () => {
  const s = createState(MENU);
  assert.match(focused(draw(s))[0], /data-row="0"/);
  let ranges = 0;
  const visit = (n, path) => {
    jump(s, path);
    enter(s);
    const buttons = focused(draw(s));
    assert.equal(buttons.length, 1, n.id);
    if (['range', 'action', 'info'].includes(n.type)) assert.match(buttons[0], /data-press="set"/, n.id);
    if (n.type === 'range') ranges++;
    (n.children ?? []).forEach(c => visit(c, { ...path, sub: [...path.sub, c.id] }));
  };
  for (const mode of ['photo', 'movie']) MENU[mode].forEach((pages, tab) => pages.forEach((p, page) => p.items.forEach((n, row) => visit(n, { mode, tab, page, row, sub: [] }))));
  assert.ok(ranges > 50, `${ranges} Regler geprüft`);
});

test('der SET-Knopf eines Reglers nennt den eingestellten Wert', () => {
  const s = createState(MENU);
  jump(s, { mode: 'photo', tab: 0, page: 2, row: 2 });
  open(s);
  assert.match(focused(draw(s))[0], /aria-label="SET OK: 0"/);
});

test('bei den Cases ist der ausgewählte gekennzeichnet, und die Farbmodus-Taste steht unten bereit', () => {
  const s = createState(MENU), page = MENU.photo[1].findIndex(p => p.items.some(n => n.cases)), row = MENU.photo[1][page].items.findIndex(n => n.de === 'Case Manuell');
  const pressed = () => [...draw(s).matchAll(/<button[^>]*class="row([^"]*)"[^>]*aria-pressed="(true|false)"[^>]*\s+aria-label="([^"]+)"/g)].map(m => [m[3], m[2], / row-on/.test(m[1])]);
  const feet = () => [...draw(s).matchAll(/data-press="(\w+)"/g)].map(m => m[1]);
  jump(s, { mode: 'photo', tab: 1, page, row });
  assert.deepEqual(pressed(), [['Case Auto', 'true', true], ['Case Manuell', 'false', false]]);
  assert.deepEqual(feet(), ['color', 'set']);
  open(s);
  assert.deepEqual(pressed(), [['Case Auto', 'false', false], ['Case Manuell', 'true', true]]);
  enter(s);
  assert.deepEqual(feet(), ['color'], 'zurück geht es hier mit derselben Taste');
  jump(s, { mode: 'photo', tab: 1, page: 0, row: 0 });
  assert.deepEqual([pressed(), feet()], [[], ['info', 'set']]);
});

test('der eingestellte Wert trägt einen Haken, nicht nur eine andere Farbe', () => {
  const s = createState(MENU), rows = html => html.split('<li>').slice(1);
  let lists = 0;
  const visit = (n, path) => {
    jump(s, path);
    enter(s);
    const list = rows(draw(s)), on = list.filter(r => / row-on/.test(r)), ticked = list.filter(r => r.includes('class="tick"'));
    if (n.type === 'choice') {
      lists++;
      assert.equal(on.length, 1, n.id);
      assert.deepEqual(ticked, on, n.id);
    } else if (n.type !== 'menu') assert.equal(ticked.length, 0, `${n.id}: Mehrfachauswahl hat ihre Kästchen`);
    (n.children ?? []).forEach(c => visit(c, { ...path, sub: [...path.sub, c.id] }));
  };
  for (const mode of ['photo', 'movie']) MENU[mode].forEach((pages, tab) => pages.forEach((p, page) => p.items.forEach((n, row) => visit(n, { mode, tab, page, row, sub: [] }))));
  assert.ok(lists > 200, `${lists} Auswahllisten geprüft`);
});
