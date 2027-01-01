import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TABS, MENU } from '../src/data/index.mjs';

const manual = JSON.parse(readFileSync(new URL('../data/manual-index.json', import.meta.url), 'utf8'));
const MODES = ['photo', 'movie'];
const TAB_IDS = ['shooting', 'af', 'playback', 'network', 'setup', 'customize', 'custom', 'mymenu'];

const walk = (nodes, fn, trail = []) => nodes.forEach(n => { fn(n, trail); walk(n.children ?? [], fn, [...trail, n.de]); });
const each = fn => MODES.forEach(mode => MENU[mode].forEach((pages, t) => pages.forEach((page, p) =>
  walk(page.items, (n, trail) => fn(n, `${mode}/${TABS[t].id}/${p + 1}/${[...trail, n.de].join(' › ')}`, mode)))));

// Das Handbuch führt die Case-Parameter als eigene Punkte auf, die Kamera zeigt sie unter dem jeweiligen Case.
const manualItems = page => page.items.flatMap(n => [n, ...(n.cases ? n.children : [])]);
// Dieser Zusatz steht nur im Handbuch, um die Foto- und Movie-Fassung der Seite zu unterscheiden.
const onScreen = title => title.replace(/ \((Fotoaufnahmen|Movie-Aufnahmen|still photo shooting|movie recording)\)$/, '')
  .replace(/^(Versch\. Einst\.|Various settings)\/\1$/, '$1');
const inMode = (page, mode) => page.mode === mode
  || (page.mode === 'both' && !/\((Movie-Aufnahmen|Fotoaufnahmen)\)$/.test(page.de))
  || (page.mode === 'both' && page.de.endsWith(mode === 'photo' ? '(Fotoaufnahmen)' : '(Movie-Aufnahmen)'));

test('Registerkarten stehen in der Reihenfolge der Kamera', () => {
  assert.deepEqual(TABS.map(t => t.id), TAB_IDS);
});

for (const [mode, counts] of [['photo', [10, 7, 5, 4, 8, 5, 3, 1]], ['movie', [10, 6, 5, 4, 8, 5, 3, 1]]]) {
  test(`Seitenzahl je Registerkarte (${mode})`, () => {
    assert.deepEqual(MENU[mode].map(pages => pages.length), counts);
  });
  TAB_IDS.forEach((tab, t) => test(`Seitenaufbau entspricht dem Handbuch (${mode}/${tab})`, () => {
    const expected = manual.pages.filter(p => p.tab === tab && inMode(p, mode));
    assert.equal(MENU[mode][t].length, expected.length);
    expected.forEach((want, i) => {
      const got = MENU[mode][t][i];
      assert.deepEqual([got.de, got.en], [onScreen(want.de), onScreen(want.en)]);
      // Was es nur in A+ gibt, nennt das Handbuch in einem Hinweis statt in der Liste der Seite
      assert.deepEqual(manualItems(got).filter(n => !n.only).map(n => [n.de, n.en]), want.items.map(it => [it.de, it.en]), `Seite ${i + 1}`);
    });
  }));
}

test('jede Bezeichnung ist im Handbuch belegt oder ausdrücklich gekennzeichnet', () => {
  const known = new Set(Object.entries(manual.terms).flatMap(([de, list]) => list.map(en => `${de}|${en}`)));
  for (const p of manual.pages) p.items.forEach(it => known.add(`${it.de}|${it.en}`));
  const neutral = s => !/\p{L}{2}/u.test(s.replace(/\{[^}]*\}/g, ''));
  const bad = new Set();
  each((n, where) => {
    for (const x of [n, ...(n.options ?? [])]) {
      if (!x.de || !x.en) bad.add(`${where}: „${x.de}“ ohne Englisch`);
      else if (!x.shot && !x.icon && !(neutral(x.de) && x.de === x.en) && !known.has(`${x.de}|${x.en}`)) bad.add(`${where}: „${x.de}“ / „${x.en}“ nicht belegt`);
    }
  });
  assert.deepEqual([...bad], []);
});

test('Knoten sind vollständig und in sich stimmig', () => {
  const bad = [], types = ['choice', 'multi', 'range', 'menu', 'action', 'info'];
  const ids = { photo: new Set(), movie: new Set() };
  each((n, where, mode) => {
    // Punkte mit shared.-Kennung stehen auf der Kamera an zwei Stellen und teilen sich den Wert.
    if (ids[mode].has(n.id) && !n.id.startsWith('shared.')) bad.push(`${where}: id ${n.id} doppelt`);
    ids[mode].add(n.id);
    if (!types.includes(n.type)) bad.push(`${where}: Art ${n.type}`);
    if (!manual.files.includes(n.man?.split('#')[0])) bad.push(`${where}: Handbuchseite ${n.man}`);
    if (!n.desc?.trim()) bad.push(`${where}: Erklärung fehlt`);
    if (n.type === 'choice' && !(n.options?.length > (n.partial ? 0 : 1) && n.options[n.def])) bad.push(`${where}: Auswahl/Standard`);
    if (n.type === 'multi' && !(n.options?.length > 1 && Array.isArray(n.def) && n.def.every(i => n.options[i]))) bad.push(`${where}: Häkchen`);
    if (n.type === 'range' && !(n.min < n.max && n.min <= n.def && n.def <= n.max && n.step > 0)) bad.push(`${where}: Zahlenbereich`);
    if (n.type === 'menu' && !n.children?.length) bad.push(`${where}: leeres Untermenü`);
    if (n.type !== 'menu' && n.children) bad.push(`${where}: Kinder ohne Untermenü`);
    if (n.via && !(['direct', 'info', 'quick'].includes(n.via) && n.id.split('.').length > 2)) bad.push(`${where}: Zugang ${n.via}`);
    if (n.enter && !(['info', 'color'].includes(n.enter) && n.type === 'menu')) bad.push(`${where}: Zugang ${n.enter}`);
    if (n.options && new Set(n.options.map(o => o.de)).size !== n.options.length) bad.push(`${where}: Option doppelt`);
  });
  assert.deepEqual(bad, []);
});

test('gleiche id bedeutet in Foto und Movie dieselbe Einstellung', () => {
  const seen = new Map(), bad = [];
  each((n, where) => {
    const shape = JSON.stringify([n.type, n.de, n.options?.map(o => o.de), n.def, n.min, n.max]);
    if (seen.has(n.id) && seen.get(n.id) !== shape) bad.push(`${where}: id ${n.id}`);
    seen.set(n.id, shape);
  });
  assert.deepEqual(bad, []);
});

test('Erklärungen sind eigene Texte ohne Reste aus der Datenpflege', () => {
  const bad = [];
  each((n, where) => { if ([n.desc, n.note, n.de, n.en, ...(n.options ?? []).flatMap(o => [o.de, o.en, o.desc])].some(s => /TODO|\?\?|undefined|¦|\s{2}/.test(s ?? ''))) bad.push(where); });
  assert.deepEqual(bad, []);
});

test('Erklärungen, die dem Handbuch widersprachen, sagen jetzt dasselbe wie das Handbuch', () => {
  const all = nodes => nodes.flatMap(n => [n, ...all(n.children ?? [])]);
  const nodes = all(MENU.photo.flat().flatMap(p => p.items));
  const text = name => { const n = nodes.find(x => x.de === name); return `${n.desc} ${n.note ?? ''}`; };
  assert.match(text('{still}/{mov} separat'), /Movies auf Karte 1.*Fotos auf Karte 2.*gesperrt/); // 8_0030
  assert.match(text('Kameraindex'), /Zwei Zeichen/); // 8_0060
  assert.match(text('IS Modus'), /Objektiv.*ohne IS-Schalter/); // 4_0530
  assert.doesNotMatch(text('IS Modus'), /Gehäuse/);
  const advanced = nodes.find(n => n.de === 'Erweiterte Verbindung');
  assert.match(advanced.desc, /direkt/); assert.match(advanced.children[0].desc, /[Dd]irekte WLAN-Verbindung/); // 7_0080
  const hold = nodes.find(n => n.de === 'Rückschauzeit').options.find(o => o.de === 'Halten');
  assert.match(hold.desc, /Stromsparmodus/); // 4_0590
});

// Jede Zeile: Ende des Menüwegs, Handbuchseite, was dastehen muss, was nicht mehr dastehen darf.
// Trägt ein Untermenü denselben Namen wie sein Schalter, ist das Untermenü gemeint.
const CHECKED = [
  ['Bildqualität › RAW', '4_0070', /CRAW|kleinere Datei/, /kaum schlechter/],
  ['Dual Pixel RAW', '4_0080', /elektronischem Verschluss/],
  ['Digital-Telekonv.', '4_0130', /mindert die Bildqualität/, /ohne die Pixelanzahl/],
  ['Digitalzoom', '4_0120', /Full HD.*29,97 und 23,98.*NTSC.*25.*PAL/, /und langsamer/],
  ['Audiostatus', '4_0140', /aktive Mikrofon.*Kopfhörer/, /Filter/],
  ['{mov}ISO-Empfindl. Einstellungen › ISO-Empfindlichk.', '4_0170', /M und S&F M/],
  ['Längste Verschl.zeit › Manuell', '4_0180', /nicht länger belichtet/, /unterschreitet/],
  ['{mov} Langzeitautomatik', '4_0200', /Movie Av/],
  ['Anti-Flacker-Aufn', '4_0210', /Helligkeit und Farbe/, /am hellsten/],
  ['Messmethode', '4_0230', /Gegenlicht/, /fokussierte Motiv/],
  ['HLG Color', '4_0260', /BT\.2390/, /Kräftigere/],
  ['Skin Detail › Chroma', '4_0260', /Sättigung/],
  ['Skin Detail › Area', '4_0260', /Farbumfang/],
  ['Skin Detail › Y Level', '4_0260', /Helligkeit/],
  ['Datei {CP} bearb.', '4_0260', /C1 bis C4/, /C1 bis C6/],
  ['{hdr-mode}HDR-Modus › {hdr-mode}HDR-Mod.-Aufn.', '4_0310', /Landschaft/, /größter Dynamikumfang/],
  ['HDR fortsetzen', '4_0310', /Nur bei „Dyn\. Bereich“/],
  ['Auto Bildabgleich', '4_0310', /Nur bei „Dyn\. Bereich“/],
  ['{hdr-mode}HDR-Modus › Quellbild. speich', '4_0310', /Nur bei „Dyn\. Bereich“/],
  ['Autom. Belichtungsoptimierung', '4_0320', /zu geringem oder zu hohem Kontrast/],
  ['Weißabgleich-Einstellung › WB-Korr.einst.', '4_0350'],
  ['Weißabgleich-Einstellung › WB-Korrektur', '4_0350'],
  ['Bildauswahl Mehrfachbelichtung', '4_0440', /JPEG-Bild von der Karte.*Nicht wählbar.*RAW.*HEIF/, /vorhandenes RAW/],
  ['Auslöser-Modus', '4_0500', /Leiser und erschütterungsärmer/, /Lautlos|= Leiser, weniger/],
  ['Tally-Lampe', '4_0520', /[Bb]linkt/],
  ['Datei {CP} hinzuf.', '4_0550', /nennt das Handbuch nicht/, /Custom Picture aktiv/],
  ['{shooting-high2}Schnellanzeige', '4_0600', /elektronischem Verschluss/],
  ['Fr. Sp.platz Karte (%) Anz.', '4_0660', /möglichen Aufnahmen/],
  ['Fokusentfern.anzg.', '4_0660', /RF-S/],
  ['Blitzzündung', '4_0820'],
  ['Geschw.-Prior. synch.', '4_0820', /Synchronzeit.*1\/320.*Mechanisch/, /Mehr Tempo/],
  ['Motiverkennung AF', '5_0050', /nicht erkannt/, /Bild verlässt/],
  ['AF-Bereich', '5_0060', /darüber, darunter, links und rechts.*rundherum/, /vier Nachbar/],
  ['Augenerkennung', '5_0060', /wählt das Auge selbst/, /geeignete/],
  ['Pers.-Priorität registrieren', '5_0080', /„Personen“/, /Automatisch/],
  ['Registr./abr. AF-Einstellungen', '5_0100', /Fokusassistent/, /komplette/],
  ['Motiv-Umschaltempfindlichkeit', '5_0100', /am leichtesten/, /sofort/],
  ['Movie-Servo-AF Geschwind.', '5_0100', /Movie-Servo-AF.*Aktivieren/],
  ['Motivverfolgung nach Fokus.', '5_0100', /Drehen am Fokusring/],
  ['{still} Bildkopie', '6_0160', /Movies/],
  ['RAW-Bildbearbeitung', '6_0180', /RAW-Movies/, /dieser Kamera/],
  ['Zielserver vertrauen', '7_0070', /Stammzertifikat/, /fehlendem Zertifikat/],
  ['Autom. Übertragung', '7_0070', /Movies/],
  ['Kameraname', '7_0140', /16 Zeichen/, /[Mm]odellname/],
  ['Systemfrequenz', '8_0120', /PAL.*24.*NTSC.*23,98/],
  ['WLAN-Freq. band', '7_0120', /Gegenstelle/, /Reichweite|Schneller/],
  ['Komm.-Einst.a. Karte speich./lad.', '7_0190', /desselben Modells/],
  ['Movies › Benutzerdefiniert', '8_0060', /[Bb]is zu fünf/],
  ['Karte formatieren', '8_0070', /Löschtaste/, /Bei SD-Karten/],
  ['Erläuterungen', '8_0140', /Schnelleinstellung/],
  ['Lautst.Auslöser', '8_0160', /Immer Ton beim Auslösen/, /[Kk]ünstlich/],
  ['Bildschirm-/Sucherfarbton', '8_0200', /nur Stufe 2/, /Warmer|Kühler/],
  ['Auslöser bei Abschaltung', '8_0250', /leiser/],
  ['Jetzt reinigen{clean-now}', '8_0260', null, /Rüttelt/],
  ['Kam.-Einst.Karte speich./lad.', '8_0300', /anderer Firmware-Version/, /vor einem Firmware-Update/],
  ['Protokoll anzeigen', '8_0330', /Änderungen an Kennwort, Netzwerk/, /Warnungen/],
  ['Kennwortabfr.', '8_0340', /automatischer Abschaltung.*keinen Standard/],
  ['Fokus-Bracketing › Tiefenkomb.Schnitt', '4_0450', /vor dem Zusammensetzen/, /Ergebnis/],
  ['Zebra-Einstellungen › Zebra-1-Stufe', '4_0650', /Zahlenbereich nennt das Handbuch nicht/],
  ['Zebra-Einstellungen › Zebra-2-Stufe', '4_0650', /Zahlenbereich nennt das Handbuch nicht/],
  ['Eingegebene Daten löschen', '8_0340', /Aufnahme- und Menüeinstellungen/, /persönliche/],
  ['{btn-remote1} Taste 1 der Fernbedienung', '9_0030', /BR-E2/, /Griff/],
  ['Objektiv Geschw. opt. Zoom', '9_0030', null, /Zoomadapter/],
  ['Fokus-/Steuerungsring', '9_0030', /ohne Schalter/, /kombiniertem/],
  ['Empf.v.Mess./ISO Auto-Limit', '10_0030', /den die Kamera/],
  ['Bracketing-Sequenz', '10_0030', /Weißabgleichsreihe/],
  ['Schneidedaten hinzufügen', '10_0030', /Digital Photo Professional.*Vollformat/, /im RAW/],
  ['Standard-Löschoption', '10_0030', /genügt SET/, /Zweimal/],
  ['Ohne Objektiv auslösen', '10_0030', /kein Objektiv angesetzt/, /nötig für/],
  ['Obj. b. Abschalt. einziehen', '10_0030', /STM/],
];

for (const [path, page, want, not] of CHECKED) {
  test(`Handbuch ${page}: ${path}`, () => {
    const found = [];
    each((n, where) => { if (` › ${where.split('/').slice(3).join('/')}`.endsWith(` › ${path}`)) found.push([where.split(' › ').length, n]); });
    assert.ok(found.length, 'Punkt nicht gefunden');
    const depth = Math.min(...found.map(f => f[0]));
    for (const [, n] of found.filter(f => f[0] === depth)) {
      const text = [n.desc, ...(n.options ?? []).map(o => `${o.de} = ${o.desc ?? ''}`), n.note ?? ''].join(' ');
      assert.match(n.man, new RegExp(`^UG-0?${page.split('_')[0]}_\\D*${page.split('_')[1]}(#|$)`));
      if (want) assert.match(text, want);
      if (not) assert.doesNotMatch(text, not);
    }
  });
}

test('ohne Standardwert im Handbuch steht wie angekündigt die Mitte des Bereichs', () => {
  const bad = [];
  each((n, where) => { if (/hier steht die Mitte/.test(n.note ?? '') && Math.abs(n.def - (n.min + n.max) / 2) > n.step) bad.push(`${where}: ${n.def}`); });
  assert.deepEqual([...new Set(bad)], []);
});

test('Reihenfolge und Voreinstellung entsprechen den Bildschirmfotos des Handbuchs', () => {
  const want = {
    'Erkenn. Prio. AE während AF': ['Deaktiv.', '*Aktivieren'], 'Kennwortabfr.': ['*Ein', 'Aus'], // 4_0240, 8_0340
    'Gleiche Datei ü.schr.': ['Aktivieren', '*Deaktiv.'], 'Zielserver vertrauen': ['Aktivieren', '*Deaktiv.'], 'Energiesparmodus': ['Aktivieren', '*Deaktiv.'], // 7_0070
    'Nutzerauthent.': ['Deaktiv.', '*Aktivieren'], // 7_0090
  };
  const bad = [], seen = new Set();
  each((n, where) => {
    if (!want[n.de] || !n.options) return; // „Nutzerauthent.“ heißt auch das Menü darüber
    seen.add(n.de);
    const got = n.options.map((o, i) => (i === n.def ? '*' : '') + o.de);
    if (got.join() !== want[n.de].join()) bad.push(`${where}: ${got}`);
  });
  assert.deepEqual([bad, seen.size], [[], Object.keys(want).length]);
});

test('was INFO bei den Fahrzeugen umschaltet, steht dabei und lässt sich suchen', () => { // 5_0060
  const found = [];
  each(n => { if (n.de === 'Motiv z. Erkennen') found.push(n); });
  assert.equal(found.length, 2);
  for (const n of found) {
    assert.match(n.options.find(o => o.de === 'Fahrzeuge').desc, /INFO.*Spot-Erkennung/);
    assert.ok(n.tags.includes('spoterkennung'));
  }
});

test('der Wert, den eine weitere Taste voraussetzt, steht auf demselben Bildschirm zur Auswahl', () => {
  let checked = 0;
  each((n, where) => {
    for (const c of n.children ?? []) if (c.needs) {
      checked++;
      assert.ok(['info', 'quick'].includes(c.via), where);
      assert.ok(n.children.some(x => x.via === 'direct' && x.options.some(o => o.de === c.needs)), `${where} › ${c.de}`);
    }
  });
  assert.ok(checked >= 4, `${checked} geprüft`);
});

test('Zusatzoptionen, die eine weitere Taste brauchen, stehen im Menü', () => {
  const want = [ // Untermenü, Zusatzoption, Taste, Voreinstellung, Handbuchseite
    ['{display-slash-finder} Display-Bildr. einst.', 'Geringere Bildrate verm.', 'info', 'Nein', '4_0690'],
    ['Fokus-/Steuerungsring', 'Fokusmodus AF, wenn als Steuerungsring verwend.', 'quick', 'Nein', '9_0030'],
  ];
  for (const [parent, name, via, def, page] of want) {
    const found = [];
    each((n, where) => { if (where.endsWith(` › ${name}`) || where.endsWith(`/${name}`)) found.push([where, n]); });
    assert.ok(found.length, name);
    for (const [where, n] of found) {
      assert.ok(where.endsWith(`${parent} › ${name}`), where);
      assert.deepEqual([n.via, n.options[n.def].de], [via, def]);
      assert.match(n.note ?? '', /^Dazu erst „(Flüssig|Verwenden als Steuerungsring)“ wählen/); // sonst zeigt die Kamera die Zusatzoption nicht
      assert.ok(n.man.split('#')[0].endsWith(page.split('_')[1]), n.man);
    }
  }
});
