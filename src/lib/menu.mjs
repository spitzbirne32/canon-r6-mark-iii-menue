// Zustand des simulierten Kameramenüs: wo der Cursor steht, was geöffnet ist und welche Werte gelten.
// Ein Weg (Path) ist { mode, tab, page, row, sub: [ids der Unterpunkte], option?: Nummer der Option }.
const KEY = 'r6m3-menue.werte';
const wrap = (i, n) => (i + n) % n;
const clamp = (i, min, max) => Math.min(Math.max(i, min), max);

export function createState(menu, storage) {
  return { menu, storage, mode: 'photo', tab: 0, page: 0, row: 0, stack: [], cursor: 0, values: load(storage) };
}

// Werte liegen als Bezeichnung statt als Nummer im Speicher, damit sie eine geänderte Optionsliste überstehen.
function load(storage) {
  try {
    const data = JSON.parse(storage?.getItem(KEY) ?? '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch { return {}; }
}
function save({ storage, values }) {
  try { storage?.setItem(KEY, JSON.stringify(values)); } catch { /* ohne Speicher gelten die Werte bis zum Schließen */ }
}

const pages = s => s.menu[s.mode][s.tab];
export const currentPage = s => pages(s)[s.page];
const byId = (nodes, id) => nodes.find(n => n.id === id);

// Knoten von der Menüseite bis zur geöffneten Ansicht
export function openNodes(s) {
  let level = currentPage(s).items;
  return s.stack.map(id => { const node = byId(level, id); level = node.children ?? []; return node; });
}

// Was gerade zu sehen ist: Menüseite (node fehlt), Untermenü, Auswahl oder Regler
export function screen(s) {
  const node = openNodes(s).at(-1);
  if (!node) return { items: currentPage(s).items, cursor: s.row };
  return { node, items: node.children ?? node.options ?? [], cursor: s.cursor };
}

export function getValue(s, node) {
  const stored = Object.hasOwn(s.values, node.id) ? s.values[node.id] : undefined;
  const index = name => node.options.findIndex(o => o.de === name);
  if (node.type === 'choice') return index(stored) >= 0 ? index(stored) : node.def;
  if (node.type === 'multi') return Array.isArray(stored) ? stored.map(index).filter(i => i >= 0) : node.def;
  if (node.type === 'range') return typeof stored === 'number' && stored >= node.min && stored <= node.max ? stored : node.def;
  return undefined;
}

const snap = (node, v) => clamp(+(Math.round((v - node.min) / node.step) * node.step + node.min).toFixed(4), node.min, node.max);
export function setValue(s, node, value) {
  if (node.type === 'choice') s.values[node.id] = node.options[value].de;
  if (node.type === 'multi') s.values[node.id] = [...value].sort((a, b) => a - b).map(i => node.options[i].de);
  if (node.type === 'range') s.values[node.id] = snap(node, value);
  if (!isChanged(s, node)) delete s.values[node.id];
  save(s);
}

// Zieht die Markierung nach, wenn sich der Wert der offenen Ansicht von außen geändert hat
export function showValue(s) {
  const { node } = screen(s);
  if (node?.type === 'choice' || node?.type === 'range') s.cursor = getValue(s, node);
}

export const isChanged = (s, node) => JSON.stringify(getValue(s, node)) !== JSON.stringify(node.def);

export function resetAll(s) {
  s.values = {};
  try { s.storage?.removeItem(KEY); } catch { /* siehe save */ }
}

export function setMode(s, mode) {
  Object.assign(s, { mode, stack: [], cursor: 0 });
  s.page = clamp(s.page, 0, pages(s).length - 1);
  s.row = clamp(s.row, 0, currentPage(s).items.length - 1);
}

function turnPage(s, step) {
  const page = s.page + step;
  if (page < 0 || page >= pages(s).length) {
    s.tab = wrap(s.tab + step, s.menu[s.mode].length);
    s.page = step > 0 ? 0 : pages(s).length - 1;
  } else s.page = page;
  s.row = 0;
}

export function move(s, dir) {
  const kind = dir.slice(0, -1), step = dir.endsWith('+') ? 1 : -1;
  const { node, items } = screen(s);
  if (kind === 'row') {
    if (!node) s.row = wrap(s.row + step, items.length);
    else if (node.type === 'range') s.cursor = snap(node, s.cursor + step * node.step);
    else if (items.length) s.cursor = wrap(s.cursor + step, items.length);
  } else if (!node) {
    if (kind === 'page') turnPage(s, step);
    else Object.assign(s, { tab: wrap(s.tab + step, s.menu[s.mode].length), page: 0, row: 0 });
  }
}

const startCursor = (s, node) => (node.type === 'choice' || node.type === 'range' ? getValue(s, node) : 0);

// SET: markierten Punkt öffnen oder die Eingabe der offenen Ansicht übernehmen
export function open(s) {
  const { node, items, cursor } = screen(s);
  if (!node || node.type === 'menu') {
    s.stack.push(items[cursor].id);
    s.cursor = startCursor(s, items[cursor]);
  } else if (node.type === 'multi') {
    const on = getValue(s, node);
    setValue(s, node, on.includes(cursor) ? on.filter(i => i !== cursor) : [...on, cursor]);
  } else {
    if (node.type !== 'action' && node.type !== 'info') setValue(s, node, cursor);
    back(s);
  }
}

// MENU: eine Ebene zurück; false, wenn schon die Menüseite zu sehen ist
export function back(s) {
  if (!s.stack.length) return false;
  const id = s.stack.pop();
  s.cursor = s.stack.length ? screen(s).items.findIndex(n => n.id === id) : 0;
  return true;
}

export function jump(s, { mode, tab, page, row, sub = [], option }) {
  Object.assign(s, { mode, tab, page, row, stack: [], cursor: 0 });
  if (!sub.length && option === undefined) return;
  s.stack = [currentPage(s).items[row].id, ...sub];
  if (option !== undefined) s.cursor = option;
  else back(s);
}

// Weg zu dem, was gerade markiert ist; Umkehrung von jump
export function pathOf(s) {
  const { node, items, cursor } = screen(s);
  const path = { mode: s.mode, tab: s.tab, page: s.page, row: s.row, sub: s.stack.slice(1) };
  if (node?.type === 'menu' && items.length) path.sub.push(items[cursor].id);
  if (node?.options) path.option = cursor;
  return path;
}

// Unterpunkt der offenen Ansicht öffnen, den die Kamera nur über INFO oder Q zeigt
function openVia(s, via) {
  const { node, items } = screen(s);
  const index = node?.type === 'menu' ? items.findIndex(n => n.via === via) : -1;
  if (index < 0) return false;
  s.cursor = index;
  open(s);
  return true;
}
function openWith(s, key) {
  const { node, items, cursor } = screen(s);
  if ((node && node.type !== 'menu') || items[cursor]?.enter !== key) return false;
  open(s);
  return true;
}

// INFO, Q und Farbmodus-Taste; false, wenn die Taste an dieser Stelle nichts öffnet
export const pressInfo = s => openWith(s, 'info') || openVia(s, 'info');
export const pressColor = s => openWith(s, 'color');
export function pressQuick(s) {
  if (s.stack.length) return openVia(s, 'quick');
  move(s, 'tab+');
  return true;
}
