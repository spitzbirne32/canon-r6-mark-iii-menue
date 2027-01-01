import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = (await Promise.all(['style', 'kamera'].map(f => readFile(new URL(`../src/ui/${f}.css`, import.meta.url), 'utf8')))).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

// Regeln als [{ selector, body, media }], eine Ebene @media genügt hier
function rules(text, media = '') {
  const list = [];
  for (let i = 0; i < text.length;) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    let depth = 1, end = open + 1;
    while (depth) { const c = text[end++]; if (c === '{') depth++; else if (c === '}') depth--; }
    const head = text.slice(i, open).split(';').at(-1).trim(), body = text.slice(open + 1, end - 1);
    if (head.startsWith('@media')) list.push(...rules(body, head.slice(6).trim()));
    else if (!head.startsWith('@')) for (const selector of head.split(/,(?![^(]*\))/)) list.push({ selector: selector.trim(), body, media });
    i = end;
  }
  return list;
}
const all = rules(css), bare = s => s.replace(/:not\([^)]*\)|\[aria-pressed="false"\]|:hover|:active|::before/g, '').replaceAll(':where()', '').trim();

test('Farben beim Darüberfahren gelten nur mit der Maus, sonst blieben sie nach dem Antippen stehen', () => {
  const hover = all.filter(r => r.selector.includes(':hover'));
  assert.ok(hover.length > 15, `${hover.length} Regeln`);
  assert.deepEqual(hover.filter(r => r.media !== '(hover: hover)').map(r => r.selector), []);
});

test('was auf die Maus reagiert, reagiert auch auf das Drücken', () => {
  const pressed = new Set(all.filter(r => r.selector.includes(':active') && !r.media).map(r => bare(r.selector)));
  const missing = all.filter(r => r.selector.includes(':hover')).map(r => bare(r.selector)).filter(s => !pressed.has(s));
  assert.deepEqual(missing, []);
});

test('alles Ausgewählte bleibt im Kontrastmodus erkennbar', () => {
  const forced = all.filter(r => r.media === '(forced-colors: active)').map(r => r.selector).join('\n');
  for (const part of ['.choice button[aria-pressed="true"]', '.mode button[aria-pressed="true"]', '.tab[aria-current]', '.lcd-pages button[aria-current]::before', '.row-active', '.step[aria-current]', '.hits li[aria-selected="true"]', '.key-row[open] summary', '.tag.is-picked', '.values .marked', '.is-next']) assert.ok(forced.includes(part), part);
});

test('Ausgewähltes sieht in allen Auswahlreihen gleich aus', () => {
  const own = all.filter(r => !r.media && /\.choice button\[aria-pressed="true"\]/.test(r.selector) && !r.selector.startsWith('.choice'));
  assert.deepEqual(own.map(r => r.selector), [], 'keine eigene Farbe je Auswahlreihe');
});

// Gewicht eines Selektors, soweit es hier vorkommt: Klassen, Attribute und Zustände, dann Elementnamen
const weight = s => { const t = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').replace(/::[\w-]+/g, ''); return [(t.match(/\.[\w-]+|\[[^\]]+\]|:(?!not)[\w-]+/g) ?? []).length, (t.match(/(^|[\s(])[a-z]\w*/g) ?? []).length]; };
test('„gedrückt“ setzt sich auch unter dem Mauszeiger durch', () => {
  for (const h of all.filter(r => r.selector.includes(':hover'))) {
    const rivals = all.filter(r => r.selector.includes(':active') && !r.media && bare(r.selector) === bare(h.selector)).map(r => weight(r.selector)), [a, b] = weight(h.selector);
    assert.ok(rivals.some(([x, y]) => x > a || (x === a && y >= b)), h.selector);
  }
});
