import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { buildIndex, search, normalize } from '../src/lib/search.mjs';

const index = buildIndex(TABS, MENU);
const names = (q, mode = 'photo', limit = 10) => search(index, q, { mode, limit }).map(h => h.node.de);
const first = (q, mode = 'photo') => names(q, mode)[0];

test('Schreibweisen fallen zusammen', () => {
  for (const q of ['Weißabgleich', 'weissabgleich', 'WEISSABGLEICH ']) assert.equal(normalize(q), 'weissabgleich');
  assert.equal(normalize('Schärfe'), normalize('schaerfe'));
  assert.equal(normalize('{still}ISO-Empfindl. Einstellungen'), 'iso empfindl einstellungen');
});

test('Weißabgleich wird in allen Schreibweisen und auf Englisch gefunden', () => {
  for (const q of ['weissabgleich', 'Weißabgleich', 'white balance']) assert.equal(first(q), 'Weißabgleich-Einstellung', q);
});

test('Umgangssprache führt über Schlagwörter zum Ziel', () => {
  assert.equal(first('augen af'), 'Augenerkennung');
  assert.equal(first('serienbild'), 'Betriebsart');
});

test('Tippfehler werden verziehen', () => {
  assert.equal(first('bilstabilisator'), 'IS (Bildstabilisator) Modus');
  assert.ok(names('belichtngskorrektur').length > 0);
});

test('Treffer aus dem anderen Modus nennen ihren Modus', () => {
  const hit = search(index, 'zebra', { mode: 'photo' })[0];
  assert.deepEqual([hit.modes, hit.path.mode], [['movie'], 'movie']);
});

test('gleicher Punkt in beiden Modi erscheint einmal, mit dem Weg des aktuellen Modus', () => {
  for (const mode of ['photo', 'movie']) {
    const hits = search(index, 'Karte formatieren', { mode }).filter(h => h.node.de === 'Karte formatieren');
    assert.deepEqual([hits.length, hits[0].modes, hits[0].path.mode], [1, ['photo', 'movie'], mode]);
  }
});

// Das Fotomenü enthält auf den letzten beiden Seiten auch Movie-Einstellungen, der Movie-Punkt gilt daher in beiden Modi.
test('ISO für Foto und Movie sind getrennte Treffer', () => {
  const hits = search(index, 'iso', { mode: 'photo', limit: 20 }).filter(h => /ISO-Empfindl\. Einstellungen/.test(h.node.de));
  assert.deepEqual(hits.map(h => [h.node.de.slice(0, 5), h.modes.join()]), [['{stil', 'photo'], ['{mov}', 'photo,movie']]);
});

test('leere und unsinnige Eingaben liefern nichts', () => {
  for (const q of ['', '   ', 'xyzxyz', '???', '{}']) assert.deepEqual(search(index, q, { mode: 'photo' }), [], q);
});

test('ein Punkt, den beide Modi kennen, wird nicht zusätzlich für den anderen Modus gelistet', () => {
  const hits = search(index, 'tasten belegen', { mode: 'photo' }).filter(h => h.node.de === 'Tasten für Aufn. anpassen');
  assert.deepEqual(hits.map(h => h.path.mode), ['photo']);
});

test('eine gesuchte Option wird mit ihrer Nummer genannt', () => {
  const hit = search(index, 'Mehrfeldmessung', { mode: 'photo' })[0];
  assert.equal(hit.node.de, 'Messmethode');
  assert.equal(hit.node.options[hit.option].de, 'Mehrfeldmessung');
});

test('jeder Menüpunkt findet sich über seine deutsche und englische Bezeichnung', () => {
  const bad = [];
  for (const mode of ['photo', 'movie']) MENU[mode].forEach((pages, tab) => pages.forEach((page, p) => page.items.forEach((item, row) => {
    (function check(node, sub) {
      for (const lang of ['de', 'en']) {
        const same = n => normalize(n.de) === normalize(node.de) || normalize(n.en) === normalize(node.en);
        const hits = normalize(node[lang]) ? search(index, node[lang], { mode, limit: 200 }) : null;
        if (!hits) continue;
        const i = hits.findIndex(h => h.path.tab === tab && h.path.page === p && h.path.row === row && h.path.sub.join() === sub.join());
        const ahead = i < 0 ? Infinity : hits.slice(0, i).filter(h => !same(h.node)).length;
        if (ahead >= 5) bad.push(`${mode}: „${node[lang]}“ (${node.id}) auf Platz ${ahead + 1}`);
      }
      (node.children ?? []).forEach(c => check(c, [...sub, c.id]));
    })(item, []);
  })));
  assert.deepEqual(bad, []);
});

// Womit man sucht, wenn man den Namen des Menüpunkts nicht kennt
const EVERYDAY = {
  photo: {
    'karte formatieren': 'Karte formatieren', 'sd karte löschen': 'Karte formatieren', 'datum einstellen': 'Datum/Zeit/-zone', 'uhrzeit': 'Datum/Zeit/-zone',
    'sprache': 'Sprache{language}', 'language': 'Sprache{language}', 'piepton ausschalten': 'Piep-Ton', 'lautlos': 'Funktion Leiser Auslöser', 'gitter': 'Gitteranzeige',
    'raw': 'Bildqualität', 'sensor reinigen': 'Sensorreinigung', 'focus stacking': 'Fokus-Bracketing', 'fokus stacking': 'Fokus-Bracketing', 'handy verbinden': 'M. Smartphone verb.(Tablet)',
    'wlan': 'WLAN-Einstellungen', 'wifi': 'WLAN-Einstellungen', 'firmware': 'Firmware', 'copyright': 'Copyright-Informationen', 'strom sparen': 'Stromsparmodus', 'akku': 'Info Akkuladung',
    'tasten belegen': 'Tasten für Aufn. anpassen', 'back button fokus': 'Tasten für Aufn. anpassen', 'focus peaking': 'Einst. für MF Peaking', 'doppelbelichtung': 'Mehrfachbelichtg.',
    'zeitraffer': 'Intervall-Timer', 'tiere': 'Motiv z. Erkennen', 'selbstauslöser': 'Betriebsart', 'blitz': 'Steuerung externes Speedlite', 'werkseinstellung': 'Kam. zurücks.', 'reset': 'Kam. zurücks.',
    'geotagging': 'GPS-Geräteeinstellungen', 'elektronischer verschluss': 'Auslöser-Modus', 'bild löschen': 'Bilder löschen', 'akkuanzeige': 'Info Akkuladung', 'schnellster verschluss': 'Einst.Verschlusszeitenbereich', 'helligkeit bildschirm': 'Bildschirmhelligkeit', 'wie stelle ich den weißabgleich ein': 'Weißabgleich-Einstellung',
  },
  movie: {
    '4k 120': 'Movie-Aufn.größe', '120fps': 'Movie-Aufn.größe', 'bildrate': 'Movie-Aufn.größe', 'zeitlupe': 'Aufnahmemodus', 'timecode': 'Timecode', 'falschfarben': 'Falschfarb.Einst.', 'zebra': 'Zebra-Einstellungen',
    'mikrofon': 'Audioeinst.', 'windfilter': 'Windfilter', 'open gate': 'Open Gate', 'c-log': 'Farbmodus', 'canon log': 'Farbmodus', 'tally': 'Tally-Lampe', 'proxy': 'Aufn.funkt.+Karte/Ordner ausw',
  },
};
for (const mode of ['photo', 'movie']) test(`Alltagssuchen treffen unter den ersten drei (${mode})`, () => {
  const bad = Object.entries(EVERYDAY[mode]).filter(([q, want]) => !search(index, q, { mode, limit: 3 }).some(h => [h.node, ...h.trail].some(n => normalize(n.de) === normalize(want))));
  assert.deepEqual(bad.map(([q, want]) => `${q} → ${want}, gefunden: ${names(q, mode, 3).join(' | ')}`), []);
});
