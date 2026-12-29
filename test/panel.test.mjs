import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { createState, setValue } from '../src/lib/menu.mjs';
import { drawPanel } from '../src/ui/panel.mjs';

const slip = {};
const draw = (s, node, option) => {
  drawPanel(slip, { s, node, path: { mode: 'photo', tab: 0, page: 0, row: 0, sub: [], option }, places: { photo: {} }, steps: [], current: -1, playing: false, lang: 'de' });
  return slip.innerHTML;
};
const all = nodes => nodes.flatMap(n => [n, ...all(n.children ?? [])]);
const long = all(MENU.photo.flat().flatMap(p => p.items)).filter(n => n.type === 'choice' && n.options.length > 12);
const terms = html => [...html.matchAll(/<div( class="marked")?><dt>(.*?)<\/dt>/g)].map(m => ({ marked: Boolean(m[1]), set: m[2].includes('eingestellt') }));

test('auch bei langen Listen nennt der Zettel den eingestellten Wert', () => {
  assert.ok(long.length > 20, `${long.length} lange Listen`);
  const s = createState(MENU);
  for (const node of long) assert.equal(terms(draw(s, node)).filter(t => t.set).length, 1, node.id);
  const node = long[0], last = node.options.length - 1;
  setValue(s, node, last);
  assert.equal(terms(draw(s, node)).filter(t => t.set).length, 1);
});

test('auch bei langen Listen nennt der Zettel den angesprungenen Wert und die Gesamtzahl', () => {
  const s = createState(MENU);
  for (const node of long) {
    const html = draw(s, node, node.options.length - 1);
    assert.equal(terms(html).filter(t => t.marked).length, 1, node.id);
    const complete = terms(html).length === node.options.length;
    if (complete) assert.doesNotMatch(html, /Insgesamt/, node.id);
    else assert.match(html, new RegExp(`Insgesamt ${node.options.length} Werte`), node.id);
  }
});

test('kurze Listen stehen vollständig da', () => {
  const node = all(MENU.photo.flat().flatMap(p => p.items)).find(n => n.type === 'choice' && n.options.length === 3);
  const html = draw(createState(MENU), node);
  assert.equal(terms(html).length, 3);
  assert.doesNotMatch(html, /Insgesamt/);
});
