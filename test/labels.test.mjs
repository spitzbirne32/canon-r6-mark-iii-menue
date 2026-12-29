import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { createState, setValue } from '../src/lib/menu.mjs';
import { buildIndex, placesOf } from '../src/lib/search.mjs';
import { named, parts, plain, SYMBOLS } from '../src/lib/symbols.mjs';
import { valueText, formatNumber } from '../src/lib/values.mjs';
import { drawn, icon, rich } from '../src/ui/icons.mjs';

const all = mode => { const list = []; (function walk(nodes) { nodes.forEach(n => { list.push(n); walk(n.children ?? []); }); })(MENU[mode].flat().flatMap(p => p.items)); return list; };
const find = id => all('photo').find(n => n.id === id) ?? all('movie').find(n => n.id === id);

test('jedes Symbol in den Menüdaten hat einen Namen und eine Zeichnung', () => {
  const used = new Set([...all('photo'), ...all('movie')].flatMap(n => [n, ...(n.options ?? [])]).flatMap(x => [x.de, x.en, x.desc ?? '', x.note ?? '']).flatMap(t => [...t.matchAll(/\{([^}]+)\}/g)].map(m => m[1])));
  assert.ok(used.size > 50);
  assert.deepEqual([...used].filter(n => !SYMBOLS[n]), [], 'ohne Namen');
  assert.deepEqual([...used].filter(n => !drawn(n)), [], 'ohne Zeichnung');
});

test('Text mit Symbolen wird in Teile zerlegt und lässt sich vorlesen', () => {
  assert.deepEqual(parts('{still}/{mov} separat'), [{ symbol: 'still' }, { text: '/' }, { symbol: 'mov' }, { text: ' separat' }]);
  assert.equal(plain('{still}Datei-Nummer.'), 'Foto Datei-Nummer.');
  assert.equal(plain('Sprache{language}'), 'Sprache', 'Schmucksymbole werden nicht vorgelesen');
  assert.equal(plain('{btn-afon} AF-Start-Taste'), 'AF-Start-Taste');
  assert.equal(plain('{btn-color} Farbmodustaste'), 'Farbmodustaste');
  for (const n of [...all('photo'), ...all('movie')]) assert.ok(plain(n.de).trim() && !/[{}]|undefined/.test(plain(n.de)), n.de);
});

test('besteht eine Bezeichnung nur aus Symbolen, steht außerhalb des Kamerabildschirms ihr Name dabei', () => {
  assert.equal(named('{card1}'), '{card1} Karte 1');
  assert.equal(named('{still}/{mov}'), '{still}/{mov} Foto/Movie');
  assert.equal(named('{still}Datei-Nummer.'), '{still}Datei-Nummer.');
  assert.equal(named('–'), '–');
  assert.equal(named('{raw}'), '{raw}', 'das Symbol zeigt schon das Wort RAW');
});

test('ein Symbol bleibt in der Zeile seines Wortes', () => {
  const tie = inner => `<span class="tie">${inner}</span>`;
  assert.equal(rich('{still}Ausschnitt-/Seitenverhältnis'), `${tie(`${icon('still')}Ausschnitt-`)}/<wbr>Seitenverhältnis`);
  assert.equal(rich('{btn-magnify} Vergrößern/Verkleinern-Taste'), `${tie(`${icon('btn-magnify')} Vergrößern`)}/<wbr>Verkleinern-Taste`);
  assert.equal(rich('{dial}/{dial2} an'), `${tie(`${icon('dial')}/`)}${tie(`${icon('dial2')} an`)}`);
  assert.equal(rich('Tv/Av'), 'Tv/Av');
  assert.equal(rich('{btn-afon} AF-Start-Taste'), `${tie(`${icon('btn-afon')} AF-`)}Start-Taste`);
  assert.equal(rich('bis {still} & {mov}'), `bis ${tie(`${icon('still')} &amp;`)} ${icon('mov')}`);
  assert.equal(rich('Sprache{language}'), tie(`Sprache${icon('language')}`));
  assert.equal(rich('{q1}{q2} an'), `${tie(`${icon('q1')}${icon('q2')} an`)}`);
});

test('Zahlen erscheinen mit Vorzeichen, Komma und ohne Rundungsreste', () => {
  assert.equal(formatNumber({ min: -3, max: 3, step: 1 / 3 }, 0.3333), '+0,3');
  assert.equal(formatNumber({ min: -9, max: 9, step: 1 }, -4), '−4');
  assert.equal(formatNumber({ min: -9, max: 9, step: 1 }, 0), '0');
  assert.equal(formatNumber({ min: 1, max: 5, step: 1 }, 3), '3');
});

test('die Menüzeile zeigt den Wert wie die Kamera', () => {
  const s = createState(MENU), value = (id, lang = 'de') => valueText(s, find(id), lang);
  const drive = MENU.photo[0][5].items[0];
  assert.equal(valueText(s, drive, 'de'), drive.options[drive.def].de);
  assert.equal(value('shooting.alo'), 'Standard', 'Untermenü zeigt den Wert, der direkt darin steht');
  assert.equal(value('shooting.fokus-bracketing'), find('shooting.fokus-bracketing').children[0].options[1].de, 'Schalter mit gleichem Namen');
  assert.equal(value('shooting.objektivaberrationskorrektur'), '', 'Untermenü ohne Hauptwert');
  setValue(s, find('shooting.alo.staerke'), 0);
  assert.equal(value('shooting.alo', 'en'), 'Disable');
});

test('Hauptschalter, Strich für unverändert und Sternchen für geändert stehen wie auf der Kamera', () => {
  const s = createState(MENU);
  const row = (mode, tab, page) => MENU[mode][tab][page].items.map(n => valueText(s, n, 'de'));
  assert.equal(row('photo', 0, 2)[4], 'Aus', 'HDR-Modus');
  assert.equal(row('photo', 0, 3)[0], find('shooting.weissabgleich-einstellung.weissabgleich').options[find('shooting.weissabgleich-einstellung.weissabgleich').def].de);
  assert.deepEqual(row('photo', 1, 1), ['Personen', 'Auto', '']);
  assert.deepEqual(row('photo', 1, 4), ['-', 'Dasselbe für vertik./horiz.', '-', '-']);
  assert.equal(row('photo', 1, 5)[0], 'Aus', 'MF Peaking');
  assert.deepEqual(row('photo', 3, 2).slice(0, 3), ['Aus', 'Aktivieren', 'Aktivieren'], 'Flugzeugmodus, WLAN, Bluetooth');
  assert.equal(row('photo', 4, 0)[1], 'Reihenauf.', 'Datei-Nummer.');
  assert.equal(row('photo', 4, 1)[0], '', 'Datum und Uhrzeit kennt der Simulator nicht');
  assert.deepEqual(row('photo', 5, 0).slice(0, 3), ['-', '', '-']);
  assert.deepEqual(row('photo', 6, 1).slice(2), ['-', '-', '-']);
  assert.deepEqual(row('movie', 0, 7).slice(3), ['Aus', 'Aus'], 'Falschfarben, Zebra');
  assert.equal(row('photo', 0, 1)[0], '0', 'Beli.korr./AEB');
  assert.equal(row('photo', 0, 7)[3], '', 'Sucher-Anz.format');
  assert.equal(row('photo', 0, 7)[6], 'nur in A+');
  assert.equal(valueText(s, MENU.photo[0][7].items[6], 'en'), 'A+ only');
  assert.equal(row('photo', 3, 3)[1], '-', 'USB-Verbindungs-App wählen');
  assert.equal(row('movie', 0, 0)[0], '', 'Aufnahmemodus gilt nur auf SCN und S&F');
  assert.equal(row('movie', 0, 5)[0], 'Aus', 'Voraufnahmeeinst.');
  assert.deepEqual(row('movie', 0, 8), ['', '', '', '', 'Ein'], 'Anzeige und Schnellsteuerung');
  const buttons = MENU.photo[5][0].items[0], one = buttons.children[0];
  setValue(s, one, one.def ? 0 : 1);
  const limit = MENU.photo[1][4].items[0];
  setValue(s, limit, [0]);
  assert.equal(valueText(s, buttons, 'de'), '*'); assert.equal(valueText(s, limit, 'de'), '*');
});

test('der vorgelesene Text ändert an der Bezeichnung nichts außer den Symbolen', () => {
  for (const n of [...all('photo'), ...all('movie')]) if (!n.de.includes('{')) assert.equal(plain(n.de), n.de);
  assert.equal(plain('{monitor}/{viewfinder}'), 'Bildschirm/Sucher');
  assert.equal(plain('{shutterbtn-halfpress}-Taste: MF-Vergröß. löschen'), 'Auslöser-Taste: MF-Vergröß. löschen');
  assert.equal(plain('Auto 1 ({vari-angle}: nur Bildschirm)'), 'Auto 1 (ausgeklappter Bildschirm: nur Bildschirm)');
});

test('zu jedem Punkt ist bekannt, wo er in welchem Modus liegt', () => {
  const index = buildIndex(TABS, MENU);
  const photo = { mode: 'photo', tab: 0, page: 5, row: 0, sub: [] }, node = MENU.photo[0][5].items[0];
  assert.deepEqual(placesOf(index, 0, node.id).photo, photo);
  assert.deepEqual(Object.keys(placesOf(index, 0, 'shooting.falschfarb-einst')), ['movie']);
});
