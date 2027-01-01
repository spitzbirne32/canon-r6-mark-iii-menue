import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, MENU } from '../src/data/index.mjs';
import { KEYS, SIDES } from '../src/data/keys.mjs';
import { factory, target } from '../src/lib/keys.mjs';
import { buildIndex } from '../src/lib/search.mjs';
import { parts, plain } from '../src/lib/symbols.mjs';
import { drawn } from '../src/ui/icons.mjs';

const index = buildIndex(TABS, MENU);
const key = id => KEYS.find(k => k.id === id);
const values = id => Object.fromEntries(factory(index, key(id)).map(f => [f.when, plain(f.value)]));

test('alle Tasten, Räder, Schalter, Anschlüsse und Kartenschächte aus der Teileliste, jedes einmal', () => {
  const numbers = fig => KEYS.filter(k => k.fig === fig).map(k => k.nr).sort((a, b) => a - b);
  assert.deepEqual(numbers(1), [1, 2, 3, 4, 5, 6, 10, 17, 23]);
  assert.deepEqual(numbers(2), [3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21]);
  assert.deepEqual(numbers(3), [1, 6, 7, 8, 12, 13]);
  assert.equal(new Set(KEYS.map(k => k.id)).size, KEYS.length);
});

test('die Liste läuft Seite für Seite, Anschlüsse und Karten stehen am Ende: Die Nummern der Tasten bleiben', () => {
  assert.deepEqual([...new Set(KEYS.map(k => k.side))], Object.keys(SIDES));
  const runs = KEYS.filter((k, i) => k.side !== KEYS[i - 1]?.side).length;
  assert.equal(runs, 5);
  assert.deepEqual(KEYS.slice(24).map(k => k.id), ['mic', 'phones', 'remote', 'usb', 'hdmi', 'card1', 'card2']);
  assert.ok(KEYS.slice(0, 24).every(k => ['front', 'top', 'back'].includes(k.side)));
});

test('Kurztexte passen in eine Beschriftung, Erklärungen sind ganze Sätze', () => {
  for (const k of KEYS) {
    assert.ok(plain(k.short).length <= 29, `${k.id}: ${k.short}`);
    assert.doesNotMatch(k.short, /\.$/, k.id);
    assert.match(k.text, /^[A-ZÄÖÜ].{30,}\.$/u, k.id);
  }
});

test('Aufschriften sind entweder Text oder ein gezeichnetes Symbol', () => {
  for (const k of KEYS) for (const p of parts(k.mark ?? '')) if (p.symbol) assert.ok(drawn(p.symbol), `${k.id}: ${p.symbol}`);
});

test('jeder Verweis führt zu einem Menüpunkt', () => {
  for (const k of KEYS) for (const id of [...[k.menu ?? []].flat(), ...(k.set ?? []).map(([, id]) => id)]) assert.ok(target(index, id), `${k.id}: ${id}`);
  assert.throws(() => target(index, 'customize.gibt-es-nicht'));
});

test('die Werksbelegung kommt aus dem Menü und stimmt mit dem Handbuch überein', () => {
  assert.deepEqual(values('mfn'), { 'Foto und Movie': 'Wahlradfunktionen einstellen', Wiedergabe: 'Bilder z. Smartphone senden' });
  assert.deepEqual(values('afon'), { 'Foto und Movie': 'Messung und AF Start' });
  assert.deepEqual(values('aelock'), { Foto: 'AE-Speicherung/FE-Speicherung', Movie: 'AE-Speicherung (halten)' });
  assert.deepEqual(values('afpoint'), { 'Foto und Movie': 'AF-Messfeldwahl' });
  assert.deepEqual(values('dof'), { Foto: 'Schärfentiefe-Kontrolle', Movie: 'Audiostatus', Wiedergabe: 'Wie Benutzerdef. Taste b. Aufn.' });
  assert.deepEqual(values('magnify'), { 'Foto und Movie': 'Vergrößern/Verkleinern' });
  assert.deepEqual(values('color'), { 'Foto und Movie': 'Farbmodus', Wiedergabe: 'Bewertung' });
  assert.deepEqual(values('set'), { 'Foto und Movie': 'AF-Nachf. ges. Ber. start./stopp.', 'Wiedergabe, zusätzlich': 'Keine Funktion (deaktiviert)' });
  assert.deepEqual(values('stick'), { 'Foto und Movie': 'Direktauswahl AF-Feld' });
  assert.deepEqual(values('rec'), { Foto: 'Movie-Aufn.' });
  assert.deepEqual(values('shutter'), { 'Foto, halb gedrückt': 'Messung und AF Start', 'Movie, halb gedrückt': 'Nur Messung', 'Movie, ganz gedrückt': 'Keine Funktion' });
  assert.deepEqual(values('main'), { Aufnahme: 'Verschlusszeiteinstell. M-Modus', Wiedergabe: '10 Bilder überspringen' });
  assert.deepEqual(values('dial2'), { Aufnahme: 'ISO-Empfindlichkeit einstellen' });
  assert.deepEqual(values('dial1'), { Aufnahme: 'Blendeneinstellung im M-Modus' });
  assert.deepEqual(values('power'), { 'Bei LOCK gesperrt': 'Schnellwahlrad 2, Schnellwahlrad 1, Multi-Controller, Steuerungsring' });
});

test('Tasten mit fester Aufgabe haben keine Werksbelegung', () => {
  for (const id of ['mode', 'switch', 'release', 'menu', 'quick', 'play', 'info', 'diopter', 'trash']) assert.deepEqual(values(id), {}, id);
});

test('Anschlüsse und Karten nennen ihre Bauart so, wie sie in den technischen Daten des Handbuchs steht', () => {
  const facts = id => Object.fromEntries(key(id).facts);
  assert.equal(facts('mic').Buchse, 'Klinke 3,5 mm, Stereo, 3-polig');
  assert.equal(facts('phones').Buchse, 'Klinke 3,5 mm, Stereo');
  assert.equal(facts('remote').Buchse, 'Canon E3');
  assert.equal(facts('usb').Buchse, 'USB-C');
  assert.match(facts('usb').Tempo, /USB 3\.2 Gen 2.*10 Gbit\/s/);
  assert.match(facts('hdmi').Buchse, /^HDMI Typ A/);
  assert.equal(facts('card1').Karte, 'CFexpress 2.0, Typ B');
  assert.match(facts('card1')['Größe'], /8 TB/);
  assert.equal(facts('card2').Karte, 'SD, SDHC, SDXC');
  assert.match(facts('card2').Tempo, /UHS-I und UHS-II/);
  for (const k of KEYS) assert.equal(Boolean(k.facts), ['ports', 'grip'].includes(k.side), k.id);
});
