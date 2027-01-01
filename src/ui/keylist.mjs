// Die Liste aller Bedienelemente. Sie entsteht schon beim Bauen und steht fertig in der Seite: So gibt es sie auch
// ohne 3D-Ansicht, und Tastatur und Screenreader kommen darüber an jede Erklärung.
import { KEYS, SIDES } from '../data/keys.mjs';
import { factory, target } from '../lib/keys.mjs';
import { named } from '../lib/symbols.mjs';
import { rich } from './icons.mjs';

const link = (id, text) => `<a href="index.html#${id}">${text}</a>`;

function row(index, key, nr) {
  const rows = factory(index, key);
  return `<details class="key-row" name="taste" data-id="${key.id}"><summary><span class="key-nr">${nr}</span><span class="key-name">${key.name}<small>${key.short}</small></span>${key.mark ? `<span class="cap key-mark">${rich(key.mark)}</span>` : ''}</summary><div class="key-text"><p>${rich(key.text)}</p>${
    key.facts ? `<h4>Technische Daten</h4><dl class="values">${key.facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>` : ''}${
    rows.length ? `<h4>Werksbelegung</h4><dl class="values">${rows.map(r => `<div><dt>${r.when}</dt><dd>${rich(named(r.value))} ${link(r.id, `Im Menü zeigen<span class="visually-hidden">: ${r.when}</span>`)}</dd></div>`).join('')}</dl>` : ''}${
    [key.menu ?? []].flat().map(id => `<p class="key-menu">${link(id, `Im Menü zeigen: ${rich(target(index, id).node.de)}`)}</p>`).join('')}</div></details>`;
}

export const keyList = index => Object.entries(SIDES).map(([side, name]) =>
  `<section class="key-side"><h3>${name}</h3>${KEYS.map((k, i) => (k.side === side ? row(index, k, i + 1) : '')).join('\n')}</section>`).join('\n');
