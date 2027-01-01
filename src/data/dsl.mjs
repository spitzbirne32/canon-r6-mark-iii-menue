// Kurzschreibweise für die Menüdaten.
// Bezeichnung: 'Deutsch' (Englisch aus en.mjs) oder 'Deutsch|English'.
//   Vorsatz ~  steht nur auf einem Handbuch-Screenshot, nicht im Handbuchtext
//   Vorsatz ^  erscheint auf der Kamera nur als Symbol; Benennung nach der Teileliste
// Optionen:    'A ; *B = Erklärung' – mit ; getrennt, * markiert den Standardwert bzw. gesetzte Häkchen.
// Zugang:      Unterpunkte öffnet normalerweise SET. Ausnahmen:
//   via 'direct'          steht ohne weiteren Schritt auf dem Bildschirm des übergeordneten Punkts
//   via 'info' | 'quick'  wird dort mit der INFO- bzw. Q-Taste erreicht
//   needs 'Aktivieren'    diese Taste wirkt erst, wenn dort dieser Wert markiert ist
//   enter 'info'|'color'  der Punkt selbst öffnet sich mit INFO bzw. der Farbmodus-Taste statt mit SET
//   cases: true           SET wählt die Karte nur aus, von den Geschwistern gilt immer eine
// Wert in der Menüzeile (siehe lib/values.mjs):
//   main: true   Schalter im Untermenü, dessen Wert die Zeile des Untermenüs zeigt
//   dash: true   Zeile zeigt nur - (unverändert) oder * (geändert)
//   quiet: true  Zeile zeigt keinen Wert
// only: 'A+'     Punkt gibt es nur mit dieser Stellung des Modus-Wahlrads
// {name} steht für ein Symbol, siehe src/ui/icons.mjs.
import { EN } from './en.mjs';
import { SHOT } from './screenshots.mjs';

const BOOKS = { 4: 'UG-04_Shooting_', 5: 'UG-05_AF-Drive_', 6: 'UG-06_Playback_', 7: 'UG-07_Network_', 8: 'UG-08_Set-up_', 9: 'UG-09_Customize_', 10: 'UG-10_Custom_' };
const manualPage = code => code.replace(/^(\d+)_/, (_, n) => BOOKS[n]);

export function label(text) {
  const mark = { '~': { shot: true }, '^': { icon: true } }[text[0]];
  const [de, en] = (mark ? text.slice(1) : text).split('|');
  const known = en ?? EN[de] ?? SHOT[de] ?? (/\p{L}{2}/u.test(de.replace(/\{[^}]*\}/g, '')) ? undefined : de);
  return { de, en: known, ...(mark ?? (!en && !EN[de] && SHOT[de] && { shot: true })) };
}

function parseOptions(text) {
  const def = [];
  const options = text.split(' ; ').map((part, i) => {
    let [name, desc] = part.trim().split(' = ');
    if (name.startsWith('*')) { def.push(i); name = name.slice(1); }
    return { ...label(name), ...(desc && { desc }) };
  });
  return { options, def };
}

function node(type, name, desc, { man, tags, ...rest } = {}, more = {}) {
  return { type, ...label(name), desc, ...more, ...rest, ...(man && { man: manualPage(man) }), ...(tags && { tags: tags.split(',').map(t => t.trim()) }) };
}

export const choice = (name, options, desc, extra) => {
  const { options: list, def } = parseOptions(options);
  return node('choice', name, desc, extra, { options: list, def: def[0] });
};
export const multi = (name, options, desc, extra) => node('multi', name, desc, extra, parseOptions(options));
export const range = (name, [min, max, def, step = 1], desc, extra) => node('range', name, desc, extra, { min, max, def, step });
export const menu = (name, children, desc, extra) => node('menu', name, desc, extra, { children });
export const action = (name, desc, extra) => node('action', name, desc, extra);
export const info = (name, desc, extra) => node('info', name, desc, extra);
export const page = (name, items) => ({ ...label(name), items });

const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9+]+/g, '-').replace(/^-|-$/g, '');

// Vergibt ids aus dem Menüpfad und reicht die Handbuchseite an Unterpunkte weiter.
export function finish(nodes, prefix, man) {
  return nodes.map(n => {
    const id = n.id ?? `${prefix}.${slug(n.de)}`;
    const page = n.man ?? man;
    return { ...n, id, man: page, ...(n.children && { children: finish(n.children, id, page) }) };
  });
}
