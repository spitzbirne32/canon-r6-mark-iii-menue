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

test('kurze Suchwörter führen zuerst zum Hauptpunkt', () => {
  const first = { datum: 'Datum/Zeit/-zone', zeit: 'Datum/Zeit/-zone', netzfrequenz: 'Systemfrequenz', pal: 'Systemfrequenz', flimmern: 'Anti-Flacker-Aufn', iso: '{still}ISO-Empfindl. Einstellungen', 'iso auto': '{still}ISO-Empfindl. Einstellungen', lautstärke: 'Lautstärke' };
  for (const [q, want] of Object.entries(first)) assert.equal(search(index, q, { mode: 'photo' })[0]?.node.de, want, q);
});

test('getrennt geschriebene Wörter finden das zusammengesetzte', () => {
  const pairs = { 'netz frequenz': 'netzfrequenz', 'weiß abgleich': 'weißabgleich', 'piep ton': 'piepton', 'zeit raffer': 'zeitraffer' };
  for (const [split, whole] of Object.entries(pairs)) assert.equal(names(split)[0], names(whole)[0], split);
});

test('eine Funktion, die sich auf viele Tasten legen lässt, erscheint nur einmal', () => {
  const hits = search(index, 'augen af', { mode: 'photo', limit: 40 }).filter(h => h.option !== undefined).map(h => h.trail.at(-1).de + '/' + h.node.options[h.option].de);
  assert.equal(new Set(hits).size, hits.length, hits.join(' | '));
});

test('Bedienverben lenken die Suche nicht um', () => {
  const place = q => { const [h] = search(index, q, { mode: 'photo' }); return h && [h.path.tab, h.path.page, h.path.row].join('/'); }; // dieselbe Menüzeile genügt
  const nouns = 'belichtungskorrektur;iso;weißabgleich;bildstil;zebra;datum;wlan;piepton;histogramm;serienbild;copyright;messmethode;canon log;bluetooth;sprache;tipps;filter;lupe'.split(';');
  for (const noun of nouns) for (const q of [`${noun} ändern`, `${noun} einstellen`, `${noun} ausschalten`, `${noun} aktivieren`, `wie ändere ich ${noun}`, `wo kann ich ${noun} einstellen`, ...['ausblenden', 'einschränken', 'ignorieren', 'umgehen'].map(v => `${noun} ${v}`)]) {
    assert.ok(place(noun), noun);
    assert.equal(place(q), place(noun), q);
  }
});

test('steht das Verb im Menünamen, zählt es weiter', () => {
  assert.equal(first('Movie-Rot.info ändern'), 'Movie-Rot.info ändern');
  assert.equal(first('Sucher-Info/Einstellungen ändern'), 'Sucher-Info/Einstellungen ändern');
  assert.ok(names('ändern').length > 0, 'allein bleibt das Verb ein Suchwort');
});

test('naheliegende Wörter führen an die richtige Stelle', () => {
  const first = { 'bilder drehen': 'Fotos drehen', 'bild drehen': 'Fotos drehen', 'display aus': 'Stromsparmodus', 'display ausschalten': 'Stromsparmodus', individualmodus: 'Indiv. Aufnahmemodus (C1-C3)' };
  for (const [q, want] of Object.entries(first)) {
    const [hit] = search(index, q, { mode: 'photo' });
    assert.ok(hit && [...hit.trail, hit.node].some(n => n.de === want), `${q} → ${hit?.node.de}`);
  }
});

test('auch umschriebene Untermenüpunkte sind auffindbar', () => {
  const want = {
    photo: {
      'karte 1': '{card1}', 'karte 2 formatieren': '{card2}', 'cfexpress formatieren': '{card1}', augenfokus: 'Augenerkennung', 'bildrauschen verringern': 'High ISO Rauschreduzierung',
      'schutz aufheben': 'Alle Bild.im Ordner ungeschützt', 'my menu leeren': 'Alle Positionen löschen', 'my menu als startseite': 'Menüanzeige', 'individualfunktionen zurücksetzen': 'Alle C.Fn löschen',
      'bild verkleinern': 'Größe ändern', 'sucher heller': 'Sucherhelligkeit', 'monitor farbe': 'Bildschirm-/Sucherfarbton', 'schrift größer': 'Hilfetextgröße', 'ausgefressene lichter': 'Überbelicht.warn.',
      'ai servo empfindlichkeit': 'AI Servo Reaktion', 'autofokus beim filmen': 'Movie-Servo-AF',
    },
    movie: { 'autofokus filmen': 'Movie-Servo-AF', 'autofokus beim filmen': 'Movie-Servo-AF' },
  };
  const bad = [];
  for (const mode of ['photo', 'movie']) for (const [q, name] of Object.entries(want[mode])) if (!names(q, mode, 3).includes(name)) bad.push(`${q} → ${name}, gefunden: ${names(q, mode, 3).join(' | ')}`);
  assert.deepEqual(bad, []);
});

test('liegen alle genauen Treffer unter der Anzeigeschwelle, springt die Ersatzsuche ein', () => {
  for (const q of ['standard speichern', 'als standard speichern']) assert.ok(names(q).length > 0, q);
});

test('zusammengesetzte Wörter, die so nirgends stehen, führen über ihre Teile ans Ziel', () => {
  const want = { videoformat: 'Movie-Aufn.format', sprachauswahl: 'Sprache{language}', displayhelligkeit: 'Bildschirmhelligkeit', tiererkennung: 'Motiv z. Erkennen', fahrzeugerkennung: 'Motiv z. Erkennen', personenerkennung: 'Motiv z. Erkennen', vogelerkennung: 'Motiv z. Erkennen', beschnittlinien: 'Schneidedaten hinzufügen' };
  const bad = Object.entries(want).filter(([q, name]) => first(q) !== name).map(([q, name]) => `${q} → ${name}, gefunden: ${names(q, 'photo', 3).join(' | ')}`);
  assert.deepEqual(bad, []);
});

test('zerlegt wird nur, was sonst gar nichts trifft', () => {
  // „bildstabilisatr“ ist ein Tippfehler und nicht „Bild“ + „stabil…“
  assert.equal(first('bildstabilisatr'), first('bildstabilisator'));
  // „kühlschrank“ ist nicht „kühler“ + „einschränken“, der hintere Teil muss ein Wort beginnen oder beenden
  for (const q of ['kühlschrank', 'xyzxyzxyz', 'tierxyzxyz', 'xyzerkennung', 'qqqqqqqqqqqqqqqq']) assert.deepEqual(names(q), [], q);
  // „nacht“ klingt wie „nicht“; das darf keinen Punkt nach vorn holen, in dessen Erklärung nur das steht
  assert.match(first('nachtmodus'), /modus/i);
});

test('Umschreibungen führen auch dann ans Ziel, wenn kein Wort des Namens darin vorkommt', () => {
  const want = { // Suche: gemeinter Punkt, unter den ersten drei
    photo: {
      'tiererkennung ausblenden': 'Zu erkenn. Motiv eingrenzen', 'af bereiche ausblenden': 'AF-Ber. begrenzen', 'fehlbelichtung vermeiden': 'Safety Shift', fehlbelichtung: 'Safety Shift',
      zuschnitt: 'Ausschnitt', 'heif in jpg': 'Umwandlung HEIF→JPEG', 'heic in jpg': 'Umwandlung HEIF→JPEG', 'filter auf foto': 'Kreativassistent', bildfilter: 'Kreativassistent',
      'hindernis vor motiv ignorieren': 'AI Servo Reaktion', 'vergrößerung aufheben beim auslösen': '{shutterbtn-halfpress}-Taste: MF-Vergröß. löschen', 'flüssige anzeige serienbild': '{shooting-high2}Schnellanzeige',
      'zuletzt angesehenes bild': 'Anz.v. Betrachtet', 'löschen vorauswahl': 'Standard-Löschoption', 'auslösen per fingertipp': 'Touch-Auslöser', 'mit finger auslösen': 'Touch-Auslöser', 'iso drittelstufen': 'ISO-Einstellstufen',
      'höchste iso festlegen': 'ISO-Bereich', 'langzeitbelichtung rauschen': 'Rauschred. bei Langzeitbel.', 'seitenverhältnis hilfslinien': 'Aufnahmebereich', 'schnelleinstellung leeren': 'Alle Elemente löschen',
      'verbindung entfernen': 'Verbindungsinformationen löschen', 'computer verbindung entfernen': '{computer} Mit EOS Utility verbinden', 'ring am objektiv umschalten': 'Fokus-/Steuerungsring',
    },
    movie: { '23.98': '^', '23,98': '^', '24p': '^', '29.97': '^', '59.94': '^', 'zuschnitt video': 'Movie beschneiden' },
  };
  const bad = [];
  for (const mode of ['photo', 'movie']) for (const [q, name] of Object.entries(want[mode])) {
    const got = names(q, mode, 3), goal = name === '^' ? 'Movie-Aufn.größe' : name;
    if (!got.includes(goal)) bad.push(`${q} → ${goal}, gefunden: ${got.join(' | ')}`);
  }
  assert.deepEqual(bad, []);
});

test('Alltagswörter, die Canon anders nennt, führen ans Ziel', () => {
  const want = { // Suche: gemeinter Punkt, unter den ersten drei
    photo: {
      diashow: 'Diaschau', 'dia show': 'Diaschau', 'diashow starten': 'Diaschau', 'diashow endlos': 'Wiederholen', 'mehr brennweite': 'Digital-Telekonv.', 'brennweite verlängern': 'Digital-Telekonv.',
      'nur raw anzeigen': 'Dateityp (1)', 'nur videos anzeigen': 'Dateityp (1)', 'c1 zurücksetzen': 'Einstellungen löschen', 'c3 löschen': 'Einstellungen löschen',
      'ständig fokussieren': 'Vorschau AF', 'dauernd scharfstellen': 'Vorschau AF', 'zoomposition beibehalten': 'Position halten', 'reihenfolge der personen': 'Prio. reg. Pers. ändern/löschen',
      'auslösen obwohl unscharf': 'One-Shot AF Prior.Auslösung', 'unscharf auslösen': 'One-Shot AF Prior.Auslösung', 'sucher wie spiegelreflex': 'Opt.Sucher simul.', 'lupe beim filmen': 'Aufn.anzeige vergr.',
      'auslöser beim filmen': 'Auslöserfunktion für Movies', 'schärfe nachträglich verschieben': 'Dual Pixel RAW', 'look beibehalten': 'Kreativass.-Daten behalten', 'iso beibehalten': 'Empf.v.Mess./ISO Auto-Limit', 'nur jpg anzeigen': 'Dateityp (1)', rauschunterdrückung: 'High ISO Rauschreduzierung', fokusreihe: 'Fokus-Bracketing',
      wellenform: 'Helligkeits-Info', hotspot: 'WLAN-Einstellungen', router: 'WLAN-Einstellungen', laptop: '{computer} Mit EOS Utility verbinden', drucker: 'Druckauftrag',
      farbsäume: 'Farbfehlerkorrektur', tastentöne: 'Touch-Töne', fotostil: 'Bildstil', '4k über hdmi': 'HDMI-Auflösung', autos: 'Motiv z. Erkennen',
    },
    movie: { diashow: 'Diaschau', 'ständig fokussieren': 'Movie-Servo-AF', 'lupe beim filmen': 'Aufn.anzeige vergr.', 'auslöser beim filmen': 'Auslöserfunktion für Movies', wellenform: 'Helligkeits-Info' },
  };
  const bad = [];
  for (const mode of ['photo', 'movie']) for (const [q, name] of Object.entries(want[mode])) if (!names(q, mode, 3).includes(name)) bad.push(`${mode}: ${q} → ${name}, gefunden: ${names(q, mode, 3).join(' | ')}`);
  assert.deepEqual(bad, []);
});

test('was nur ähnlich klingt, steht nicht vor dem gemeinten Punkt', () => {
  const want = { 'scharf stellen': 'AF-Betrieb', verschieben: 'Touch & Drag AF-Einstell.', bildnummer: '{still}Datei-Nummer.', 'bildnummer zurücksetzen': '{still}Datei-Nummer.', töne: 'Lautstärke', 'töne aus': 'Piep-Ton', scharfstellen: 'AF-Betrieb', 'motiv im ganzen bild verfolgen': 'Nachf. ges. Ber. Servo-AF' };
  const bad = [];
  for (const [q, name] of Object.entries(want)) { const [hit] = search(index, q, { mode: 'photo' }); if (!hit || ![...hit.trail, hit.node].some(n => n.de === name)) bad.push(`${q} → ${name}, gefunden: ${names(q, 'photo', 3).join(' | ')}`); }
  assert.deepEqual(bad, []);
});
