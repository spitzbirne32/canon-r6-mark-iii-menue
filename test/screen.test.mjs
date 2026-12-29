import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU } from '../src/data/index.mjs';
import { createState, jump, open } from '../src/lib/menu.mjs';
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
    open(s);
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
