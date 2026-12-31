import { action, choice, menu, multi, page } from './dsl.mjs';

const enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';
const at = n => `10_0030#Custom_0030_${n}`;

// Auswahl in ganzen Stufen vom Standardwert bis zur anderen Grenze
const SPEEDS = ['30"', '15"', '8"', '4"', '2"', '1"', '0"5', '1/4', '1/8', '1/15', '1/30', '1/60', '1/125', '1/250', '1/500', '1/1000', '1/2000', '1/4000', '1/8000', '1/16000'];
const F_STOPS = ['f/1.0', 'f/1.4', 'f/2.0', 'f/2.8', 'f/4.0', 'f/5.6', 'f/8.0', 'f/11', 'f/16', 'f/22', 'f/32', 'f/45', 'f/64', 'f/91'];
const span = (list, def, end) => {
  const [a, b] = [list.indexOf(def), list.indexOf(end)];
  const part = list.slice(Math.min(a, b), Math.max(a, b) + 1);
  return (a < b ? part : part.reverse()).map(x => `${x === def ? '*' : ''}~${x}|${x}`).join(' ; ');
};
const speeds = (name, def, end) => choice(name, span(SPEEDS, def, end), `Einstellbar von ${def} bis ${end} Sekunden, hier in ganzen Stufen.`);
const stops = (name, def, end) => choice(name, span(F_STOPS, def, end), `Einstellbar von ${def} bis ${end}, hier in ganzen Stufen.`);

export const customPages = [
  page('Belichtung C.Fn', [
    choice('Einstellstufen', '*~1/3-Stufe|1/3-stop ; ~1/2-Stufe|1/2-stop', 'Schrittweite für Verschlusszeit, Blende, Belichtungskorrektur und AEB.', { man: at('1-1'), tags: 'drittelstufen, halbe stufen' }),
    choice('ISO-Einstellstufen', '*~1/3-stufig|1/3-stop ; ~Ganzstufig|1-stop', 'Schrittweite beim manuellen Einstellen von ISO.', { man: at('1-2'), tags: 'iso schritte, iso drittelstufen' }),
    choice('Empf.v.Mess./ISO Auto-Limit', '*Auto nach Mess. wiederherst. ; Empfindl.n.Messung beibeh.', 'Ob bei ISO-Automatik nach dem Ende der Messung wieder „Auto“ gilt oder der Wert bleibt, den die Kamera während der Messung eingestellt hat.', { man: at('1-3'), tags: 'iso beibehalten' }),
    choice('Automatisches Bracketingende', '*Aktivieren = Belichtungs- und Weißabgleichsreihen enden beim Ausschalten. ; Deaktiv.', 'Ob Reihen beim Ausschalten der Kamera gelöscht werden.', { man: at('1-4'), tags: 'aeb beenden' }),
    choice('Bracketing-Sequenz', '*~0,-,+|0,-,+ ; ~-,0,+|-,0,+ ; ~+,0,-|+,0,-', 'Reihenfolge der Bilder einer Belichtungs- oder Weißabgleichsreihe.', { man: at('1-5'), tags: 'aeb reihenfolge' }),
    choice('Anzahl Belichtungsreihenaufn.', '*~3 Aufnahmen|3 shots ; ~2 Aufnahmen|2 shots ; ~5 Aufnahmen|5 shots ; ~7 Aufnahmen|7 shots', 'Wie viele Bilder eine Belichtungsreihe umfasst.', { man: at('1-6'), tags: 'aeb anzahl, hdr reihe, 5 bilder, 7 bilder' }),
  ]),
  page('Belichtung C.Fn', [
    choice('Safety Shift', '*Deaktiv. ; Verschlusszeit/Blende ; ISO-Empfindlichkeit', 'Ändert Zeit, Blende oder ISO automatisch, wenn die eingestellten Werte keine richtige Belichtung erlauben.', { man: at('1-7'), tags: 'belichtung retten, fehlbelichtung' }),
    choice('Selbe Belicht.f.neue Blende', '*Deaktiv. ; ISO-Empfindlichkeit ; ISO-Empfindl./Verschl.zeit ; Verschlusszeit', 'Hält die Helligkeit im Modus M konstant, wenn sich die größte Blende durch Zoom, Konverter oder Objektivwechsel ändert.', { man: at('1-8') }),
    multi('Messmeth. AE-Speich. n. Fokus', '*Mehrfeldmessung ; Selektivmessung ; Spotmessung ; Mittenbetonte Messung', 'Bei angehakten Messmethoden wird die Belichtung gespeichert, sobald One-Shot AF scharf gestellt hat.', { man: at('1-9'), tags: 'belichtung speichern, ae lock' }),
    menu('Einst.Verschlusszeitenbereich', [
      menu('Mechan.Verschl./elek.1.Verschl.', [speeds('Langsamste Zeit', '30"', '1/4000'), speeds('Schnellste Zeit', '1/8000', '15"')], 'Bereich für mechanischen Verschluss und elektronischen ersten Vorhang.'),
      menu('Elektronisch', [speeds('Langsamste Zeit', '30"', '1/8000'), speeds('Schnellste Zeit', '1/16000', '15"')], 'Bereich für den elektronischen Verschluss.'),
    ], 'Begrenzt die wählbaren Verschlusszeiten.', { man: at('1-10'), tags: 'verschlusszeit begrenzen, schnellster verschluss, kürzeste verschlusszeit, 1/16000', dash: true }),
    menu('Einstellung Blendenbereich', [stops('Größte Blende', 'f/1.0', 'f/64'), stops('Kleinste Blende', 'f/91', 'f/1.4')], 'Begrenzt die wählbaren Blenden.', { man: at('1-11'), tags: 'blende begrenzen', dash: true }),
  ]),
  page('Sonstige C.Fn/Zurücksetzen', [
    choice('Schneidedaten hinzufügen', '*Deaktiv. ; ~6:6|6:6 ; ~3:4|3:4 ; ~4:5|4:5 ; ~6:7|6:7 ; ~10:12|10:12 ; ~5:7|5:7', 'Zeigt Linien für ein anderes Seitenverhältnis und merkt es im Bild vor, damit Digital Photo Professional es zuschneiden kann. Das Bild selbst bleibt vollständig.', { man: at('2-1'), note: 'Nur, wenn „Ausschnitt-/Seitenverhältnis“ auf „Vollformat“ steht.', tags: 'cropping info, beschnitt, schnittlinien, rahmen, passbild' }),
    choice('Standard-Löschoption', '*Abbruch ; ~Löschen|Erase = Nach der Löschtaste genügt SET. ; ~Löschen RAW|Erase RAW ; ~Löschen nicht-RAW|Erase non-RAW', 'Welche Antwort nach Druck auf die Löschtaste vorgewählt ist.', { man: at('2-2'), tags: 'schneller löschen, löschen bestätigen, vorauswahl beim löschen' }),
    choice('Ohne Objektiv auslösen', disable, 'Erlaubt Fotos und Movies, wenn kein Objektiv angesetzt ist.', { man: at('2-3'), tags: 'manuelles objektiv, altglas, adapter, teleskop, kamera löst nicht aus, kein objektiv' }),
    choice('Obj. b. Abschalt. einziehen', enable, 'Fährt STM-Objektive mit Zahnradantrieb beim Ausschalten ein, zum Beispiel das RF35mm F1.8 Macro IS STM.', { man: at('2-4'), tags: 'objektiv einfahren, stm' }),
    choice('IPTC-Informationen hinzufügen', disable, 'Schreibt vorher geladene IPTC-Angaben in Fotos.', { man: at('2-5'), tags: 'iptc, presse, metadaten' }),
    action('Alle C.Fn löschen', 'Setzt alle Individualfunktionen zurück.', { man: at('2-6'), tags: 'individualfunktionen zurücksetzen, individualfunktionen löschen, reset' }),
  ]),
];

const my = n => `10_0050#Custom_0050_${n}`;
const needsTab = { note: 'Abgeblendet, bis eine Registerkarte „My Menu“ angelegt wurde.' };
export const myMenuPages = [
  page('Verw. Mein Menü', [
    action('Registerkarte My Menu hinzuf.', 'Legt eine eigene Registerkarte an, bis zu fünf Stück. Danach erscheint davor „MY MENU1“ mit „MY MENU1: Konfig.“; dort lassen sich bis zu sechs häufig genutzte Punkte ablegen, sortieren und löschen.', { man: my(1), tags: 'eigenes menü, favoriten, my menu, mein menü, menü anpassen' }),
    action('Alle Reg.karten My Menu lösch', 'Entfernt alle eigenen Registerkarten samt Namen.', { man: my(4), ...needsTab }),
    action('Alle Positionen löschen', 'Leert die Registerkarten, behält sie aber.', { man: my(4), ...needsTab, tags: 'my menu leeren, mein menü leeren' }),
    choice('Menüanzeige', '*Normale Anzeige = Zuletzt gezeigter Menübildschirm. ; Von Reg.karte My Menu anz. = MENU öffnet zuerst My Menu. ; Nur Reg.karte My Menu anz. = Blendet alle anderen Registerkarten aus.', 'Was die Taste MENU zuerst zeigt.', { man: my(5), ...needsTab, tags: 'my menu startseite, my menu zuerst, startseite menü, menü zeigt nur my menu, registerkarten fehlen' }),
  ]),
];
