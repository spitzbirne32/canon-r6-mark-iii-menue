// Jeder Menüpunkt muss sich über seine Bezeichnung finden lassen. Aufgeteilt nach Modus und Sprache,
// damit node --test die vier Teile gleichzeitig prüft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../../src/data/index.mjs';
import { normalize, buildIndex, search } from '../../src/lib/search.mjs';

export const findable = (mode, lang) => test(`jeder Menüpunkt findet sich über seine Bezeichnung (${mode}, ${lang})`, () => {
  const index = buildIndex(TABS, MENU), bad = [];
  let checked = 0;
  MENU[mode].forEach((pages, tab) => pages.forEach((page, p) => page.items.forEach((item, row) => {
    (function check(node, sub) {
      if (normalize(node[lang])) {
        checked++;
        const same = n => normalize(n.de) === normalize(node.de) || normalize(n.en) === normalize(node.en);
        const hits = search(index, node[lang], { mode, limit: 200 });
        const i = hits.findIndex(h => h.path.tab === tab && h.path.page === p && h.path.row === row && h.path.sub.join() === sub.join());
        const ahead = i < 0 ? Infinity : hits.slice(0, i).filter(h => !same(h.node)).length;
        if (ahead >= 5) bad.push(`„${node[lang]}“ (${node.id}) auf Platz ${ahead + 1}`);
      }
      (node.children ?? []).forEach(c => check(c, [...sub, c.id]));
    })(item, []);
  })));
  assert.deepEqual(bad, []);
  assert.ok(checked > 400, `nur ${checked} Punkte geprüft`);
});
