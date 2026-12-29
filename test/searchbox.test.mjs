import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { buildIndex } from '../src/lib/search.mjs';
import { searchBox } from '../src/ui/searchbox.mjs';

const index = buildIndex(TABS, MENU);

// Nur das Nötigste vom Browser: Elemente mit Ereignissen, Attributen und Listeneinträgen aus innerHTML
function element() {
  const on = {}, attributes = {};
  let html = '', children = [];
  return {
    value: '', hidden: false, textContent: '', scrollTop: 0, clientHeight: 1000, children,
    get innerHTML() { return html; },
    set innerHTML(text) {
      html = text;
      this.children = [...text.matchAll(/<li ([^>]*)>/g)].map(([, raw]) => {
        const li = element();
        for (const [, k, v] of raw.matchAll(/([\w-]+)="([^"]*)"/g)) li.setAttribute(k, v);
        return Object.assign(li, { id: li.getAttribute('id'), offsetTop: 0, offsetHeight: 40 });
      });
    },
    setAttribute: (k, v) => { attributes[k] = String(v); }, getAttribute: k => attributes[k] ?? null, removeAttribute: k => { delete attributes[k]; },
    addEventListener: (type, f) => { (on[type] ??= []).push(f); },
    fire(type, e = {}) { (on[type] ?? []).forEach(f => f({ preventDefault() {}, stopPropagation() {}, ...e })); },
    focus() { this.fire('focus'); }, blur() {}, select() {},
  };
}
function setup() {
  const all = Object.fromEntries(['q', 'hits-box', 'hits', 'hits-head', 'clear'].map(id => [id, element()])), picked = [];
  all['hits-box'].hidden = true;
  globalThis.document = { getElementById: id => all[id], addEventListener() {} };
  searchBox({ index, getMode: () => 'photo', getLang: () => 'de', onPick: hit => picked.push(hit) });
  const press = (...keys) => keys.forEach(key => all.q.fire('keydown', { key }));
  const marked = () => all.hits.children.filter(li => li.getAttribute('aria-selected') === 'true').map(li => li.id);
  return { input: all.q, list: all.hits, box: all['hits-box'], head: all['hits-head'], picked, press, marked };
}

test('die Vorschläge im leeren Suchfeld gehen mit Pfeilen und Enter', () => {
  const { input, press, marked, picked } = setup();
  input.focus();
  assert.deepEqual(marked(), [], 'erst die Pfeiltaste markiert');
  press('ArrowDown', 'ArrowDown');
  assert.deepEqual(marked(), ['hit-1']);
  assert.equal(input.getAttribute('aria-activedescendant'), 'hit-1');
  press('Enter');
  assert.equal(input.value, 'Serienbild');
  assert.deepEqual(marked(), ['hit-0'], 'danach steht der beste Treffer bereit');
  assert.equal(picked.length, 0);
  press('Enter');
  assert.equal(picked[0].node.de, 'Betriebsart');
});

test('Pfeil nach oben beginnt beim letzten Vorschlag, Enter ohne Auswahl tut nichts', () => {
  const { input, list, press, marked, box } = setup();
  input.focus();
  press('Enter');
  assert.deepEqual([input.value, box.hidden], ['', false]);
  press('ArrowUp');
  assert.deepEqual(marked(), [`hit-${list.children.length - 1}`]);
});

test('Pfeile laufen in der Trefferliste um, Esc leert erst das Feld und schließt dann', () => {
  const { input, list, press, marked, box } = setup();
  input.focus(); input.value = 'zebra'; input.fire('input');
  press('ArrowUp');
  assert.deepEqual(marked(), [`hit-${list.children.length - 1}`]);
  press('ArrowDown');
  assert.deepEqual(marked(), ['hit-0']);
  press('Escape');
  assert.deepEqual([input.value, box.hidden, marked()], ['', false, []]);
  press('Escape');
  assert.equal(box.hidden, true);
});

test('Treffer nennen Seite, Weg und Modus, die Zeile darüber die Anzahl', () => {
  const { input, list, head } = setup();
  const type = text => { input.value = text; input.fire('input'); };
  type('zebra-muster');
  assert.match(list.innerHTML, /<span class="hit-path">Aufnahme, Seite 8 › Zebra-Einstellungen<\/span>/);
  assert.match(list.innerHTML, /<span class="only-mode">nur Movie<\/span>/);
  assert.match(list.children[0].getAttribute('aria-label'), /^Zebra-Muster, Aufnahme, Seite 8, Zebra-Einstellungen, nur Movie$/);
  assert.match(head.textContent, new RegExp(`^${list.children.length} Treffer$`));
  type('sensorreinigung'); // gibt es in beiden Modi
  assert.doesNotMatch(list.innerHTML.split('</li>')[0], /only-mode/);
  type('xyzxyzxyz');
  assert.match(head.textContent, /^Nichts gefunden zu „xyzxyzxyz“/);
  type('');
  assert.equal(head.textContent, 'Oft gesucht');
});
