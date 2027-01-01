// Bedienschritte an der Kamera bis zu einem Menüpunkt oder einer Option.
// Rückgabe: [{ control, text, at }]
//   control  'switch' | 'mode' | 'menu' | 'dial2' | 'main' | 'dial1' | 'set' | 'info' | 'quick' | 'color' | 'here'
//   text     Anweisung auf Deutsch, Menünamen in der gewählten Menüsprache (können Symbole wie {still} enthalten)
//   at       { path, open }: Bildschirm nach dem Schritt, also jump(path) und bei open zusätzlich enter()
import { named } from './symbols.mjs';

const quote = name => `„${named(name)}“`;
const KEY = {
  info: name => `INFO-Taste drücken: ${quote(name)}`,
  quick: name => `Q-Taste drücken: ${quote(name)}`,
  color: name => `Farbmodus-Taste drücken: Parameter von ${quote(name)}`,
};

export function route(tabs, menu, path, currentMode, lang = 'de') {
  const { mode, tab, page: pageNo, row, sub = [], option } = path;
  const pages = menu[mode][tab], page = pages[pageNo], { only } = page.items[row];
  const steps = [];
  let here = { mode, tab: 0, page: 0, row: 0, sub: [] };
  const add = (control, text, change = {}, open = false) => {
    here = { ...here, ...change };
    steps.push({ control, text, at: { path: here, open } });
  };
  const enter = node => {
    // Bei den Cases wählt SET nur aus
    if (node.enter !== 'info') add('set', 'SET drücken', {}, node.enter !== 'color');
    if (node.enter) add(node.enter, KEY[node.enter](node[lang]), {}, true);
  };

  if (mode !== currentMode) add('switch', `Umschalter für Foto- und Movie-Aufnahme auf ${mode === 'movie' ? 'Movie' : 'Foto'} stellen`);
  // Das Menü in A+ ist kürzer: Seiten- und Zeilennummern des vollen Menüs gelten dort nicht
  if (only) add('mode', `Modus-Wahlrad auf ${only} stellen`);
  add('menu', 'MENU-Taste drücken');
  add('dial2', `Schnellwahlrad 2 drehen bis ${quote(tabs[tab][lang])}, die ${tab + 1}. Registerkarte`, { tab });
  add('main', `Hauptwahlrad drehen bis ${only ? 'zur Seite' : `Seite ${pageNo + 1} von ${pages.length},`} ${quote(page[lang])}`, { page: pageNo });

  let node = page.items[row], opened = false;
  add('dial1', `Schnellwahlrad 1 drehen bis ${quote(node[lang])}${only ? '' : `, ${row + 1}. Zeile`}`, { row });
  sub.forEach((id, depth) => {
    if (!opened) enter(node);
    const index = node.children.findIndex(c => c.id === id), change = { sub: sub.slice(0, depth + 1), option: undefined };
    const { needs } = node.children[index], from = needs && node.children.find(c => c.via === 'direct' && c.options.some(o => o.de === needs));
    if (from) {
      const first = from.options.findIndex(o => o.de === needs);
      add('here', `${quote(from.options[first][lang])} auswählen`, { sub: [...sub.slice(0, depth), from.id], option: first });
    }
    node = node.children[index];
    opened = Boolean(node.via);
    if (node.via === 'direct') add('here', `${quote(node[lang])} auf diesem Bildschirm einstellen`, change);
    else if (node.via) add(node.via, KEY[node.via](node[lang]), change, true);
    else add('dial1', `Schnellwahlrad 1 drehen bis ${quote(node[lang])}, ${index + 1}. Zeile`, change);
  });

  if (option !== undefined) {
    if (!opened) enter(node);
    const name = quote(node.options[option][lang]);
    if (node.via === 'direct') add('here', `${name} auswählen`, { option });
    else add('dial1', `Schnellwahlrad 1 drehen bis ${name}`, { option });
    add('set', 'SET drücken');
  } else if (!opened) enter(node);
  else if (node.via === 'direct') add('set', 'SET drücken');
  return steps;
}
