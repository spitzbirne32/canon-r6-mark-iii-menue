import { action, choice, menu, multi, page, range } from './dsl.mjs';
import { FUNCTIONS } from './controls.mjs';

const enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';

const BUTTONS = [
  ['^{shutterbtn-halfpress} Auslöser halb gedrückt|{shutterbtn-halfpress} Shutter button half-press', 'Was beim halben Durchdrücken passiert. Für Back-Button-Fokus hier „Messung Start“ wählen.', 'back button fokus, back button focus, backbutton, af vom auslöser trennen'],
  ['^{btn-rec} Movie-Aufnahmetaste|{btn-rec} Movie shooting button', 'Taste mit dem roten Punkt.', 'rec taste, rote taste'],
  ['^{btn-mfn} Multifunktionstaste|{btn-mfn} Multi-function button', 'Taste hinter dem Auslöser.', 'mfn, m-fn'],
  ['^{btn-afon} AF-Start-Taste|{btn-afon} AF start button', 'Daumentaste für den Autofokus.', 'af-on, back button fokus'],
  ['^{btn-aelock} AE-Lock-Taste|{btn-aelock} AE lock button', 'Daumentaste zum Speichern der Belichtung.', 'sterntaste, ael, belichtungsspeicher'],
  ['^{btn-afframe} Taste für AF-Messfeldwahl|{btn-afframe} AF point selection button', 'Daumentaste ganz außen.', ''],
  ['^{btn-dof} Schärfentiefe-Prüftaste|{btn-dof} Depth-of-field preview button', 'Taste vorn neben dem Objektiv.', 'abblendtaste, abblenden'],
  ['^{btn-magnify} Vergrößern/Verkleinern-Taste|{btn-magnify} Magnify/reduce button', 'Taste mit der Lupe.', 'lupe, lupentaste'],
  ['^{btn-color} Farbmodustaste|{btn-color} Color mode button', 'Taste oben links neben MENU, bei der Wiedergabe für Bewertungen.', ''],
  ['^{btn-set} Einstelltaste|{btn-set} Set button', 'Taste in der Mitte von Schnellwahlrad 1.', 'set taste'],
  ['^{multi-controller} Multi-Controller|{multi-controller} Multi-controller', 'Kleiner Joystick auf der Rückseite.', 'joystick, af feld verschieben'],
  ['^{btn-lfn} Objektivfunktionstaste|{btn-lfn} Lens function button', 'Taste am Objektiv, falls vorhanden.', 'l-fn, objektivtaste, af stop taste'],
  ['^{btn-remote1} Taste 1 der Fernbedienung|{btn-remote1} Remote control button 1', 'Funktionstaste an der drahtlosen Fernbedienung BR-E2.', 'fernbedienung, br-e2'],
  ['^{btn-remote2} Taste 2 der Fernbedienung|{btn-remote2} Remote control button 2', 'Funktionstaste an der drahtlosen Fernbedienung BR-E2.', 'fernbedienung, br-e2'],
  ['^{btn-smn} Speedlite-Taste|{btn-smn} Speedlite direct button', 'Taste an einem passenden Canon-Blitz.', 'blitz taste'],
];

const available = { photo: { b: 'oPfpv#', f: 'oPfpv#', m: '' }, movie: { b: 'omvp#', f: '', m: 'omvp#' } };
const defaults = { photo: '#Pp', movie: '#v' };

function buttons(mode) {
  return BUTTONS.map(([name, desc, tags], i) => {
    const list = FUNCTIONS.filter(([scope, cells]) => available[mode][scope].includes(cells[i]) && available[mode][scope]);
    if (list.length < 2) return null;
    const own = list.some(([, cells]) => 'pv'.includes(cells[i]) && defaults[mode].includes(cells[i]));
    const isDefault = c => defaults[mode].includes(c) && (c !== '#' || !own);
    return choice(name, list.map(([, cells, label]) => (isDefault(cells[i]) ? '*' : '') + label).join(' ; '), desc, { ...(tags && { tags }) });
  }).filter(Boolean);
}
const shootingButtons = mode => menu('Tasten für Aufn. anpassen', buttons(mode), 'Belegt fast jede Taste der Kamera mit einer anderen Funktion.', { man: '9_0030#Customize_0030_1-1', id: `customize.tasten-${mode}`, tags: 'tastenbelegung, taste belegen, custom button, back button fokus, back button focus, tasten ändern, tasten umbelegen', dash: true });

const movieShutter = menu('Auslöserfunktion für Movies', [
  choice('Halb drücken', 'Messg+{mov}-Servo-AF ; Messg+One-Shot AF ; *Nur Messung', 'Was der halb gedrückte Auslöser beim Filmen tut.'),
  choice('Voll drücken', '*Keine Funktion ; Mov-Aufn.Start/Stop = Auslöser startet und stoppt Movies.', 'Was der ganz gedrückte Auslöser beim Filmen tut.'),
], 'Belegt den Auslöser für Movies.', { man: '9_0030#Customize_0030_1-2', tags: 'video mit auslöser starten, auslöser video, auslöser beim filmen' });

const none = 'Keine Funktion (deaktiviert)';
const dialCommon = ['Belichtungskorrektur', 'Direktauswahl AF-Feld', 'AF-Bereich auswählen', 'Bildstil', 'Auswahl Weißabgleich', 'Farbtemperatur auswählen', none];
const held = ['Verschlusszeit ändern', 'Blendenwert ändern', 'ISO-Empfindlichkeit einstellen', 'Belichtungskorrektur', 'Blitzbelichtungskorr./-leistung', 'AF-Bereich auswählen', 'Bildstil', 'Auswahl Weißabgleich', 'Farbtemperatur auswählen'].map(x => `${x} (dabei wird Messtaste gehalten)`);
const M_TV = 'Verschlusszeiteinstell. M-Modus', M_AV = 'Blendeneinstellung im M-Modus', ISO = 'ISO-Empfindlichkeit einstellen';
const pick = (list, def) => list.map(x => (x === def ? '*' : '') + x).join(' ; ');
const dials = menu('Wahlräd./St.-ring anpassen', [
  choice('^{dial} Hauptwahlrad|{dial} Main Dial', pick([M_TV, M_AV, none], M_TV), 'Rad hinter dem Auslöser.'),
  choice('^{dial2} Schnellwahlrad 2|{dial2} Quick Control Dial 2', pick([M_TV, M_AV, ISO, ...dialCommon], ISO), 'Oberes Rad auf der Rückseite.', { tags: 'iso rad' }),
  choice('^{sub-dial} Schnellwahlrad 1|{sub-dial} Quick Control Dial 1', pick([M_TV, M_AV, ISO, ...dialCommon], M_AV), 'Großes Rad auf der Rückseite.'),
  choice('^{controlring} Steuerungsring|{controlring} Control ring', pick([...held, 'Verschlusszeit ändern', 'Blendenwert ändern', ISO, ...dialCommon.filter(x => x !== 'Direktauswahl AF-Feld')], held[3]), 'Ring am RF-Objektiv oder am Adapter.', { tags: 'objektivring, control ring' }),
], 'Belegt Wahlräder und den Steuerungsring am Objektiv.', { man: '9_0030#Customize_0030_1-3', tags: 'wahlrad belegen, rad ändern, steuerungsring, control ring, objektivring', dash: true });
const direction = '*Normal ; Umgekehrt';
const dialDirection = choice('{dial}{dial2}{sub-dial} Richtung für Einst.Tv/Av', direction, 'Drehrichtung der Wahlräder für Zeit und Blende umkehren.', { man: '9_0030#Customize_0030_1-4', id: 'customize.richtung-raeder', tags: 'drehrichtung, umgekehrt, wahlrad richtung' });
const ringDirection = choice('{controlring} Richtung für Einst.Tv/Av', direction, 'Drehrichtung des Steuerungsrings für Zeit und Blende umkehren.', { man: '9_0030#Customize_0030_1-5', id: 'customize.richtung-ring', tags: 'drehrichtung, umgekehrt' });
const swapShoot = choice('{dial}/{dial2} bei Aufn. umschalten', disable, 'Vertauscht Hauptwahlrad und Schnellwahlrad 2 beim Aufnehmen.', { man: '9_0030#Customize_0030_1-6', id: 'customize.tausch-aufnahme', tags: 'wahlräder tauschen' });

const touchShutter = choice('Touch-Auslöser', disable, 'Antippen des Bildschirms stellt scharf und löst aus.', { man: '9_0030#Customize_0030_1-7', tags: 'touch auslösen, bildschirm auslösen, auslösen per fingertipp, mit dem finger auslösen' });
const lock = multi('Multifunktionssperre', '~Hauptwahlrad|Main Dial ; *~Schnellwahlrad 2|Quick Control Dial 2 ; *~Schnellwahlrad 1|Quick Control Dial 1 ; *~Multi-Controller|Multi-controller ; ~Touch-Steuerung|Touch control ; *~Steuerungsring|Control ring', 'Welche Bedienelemente der Schalter LOCK sperrt.', { man: '9_0030#Customize_0030_1-8', tags: 'lock, sperren, tastensperre, versehentlich verstellt' });
const zoomSide = name => menu(name, [choice('Zoomgeschwind.', '~Schnell|Fast ; ~Langsam|Slow'.replace('~Schnell', '*~Schnell'), 'Grundtempo.'), range('Geschwind.stufe', [1, 15, 8], 'Feinabstufung.', { note: 'Das Handbuch nennt keinen Standardwert.' })], name === 'Standby' ? 'Zoomtempo, solange nicht gefilmt wird.' : 'Zoomtempo während der Aufnahme.');
const zoomSpeed = menu('Objektiv Geschw. opt. Zoom', [zoomSide('Standby'), zoomSide('Aufnahme')], 'Zoomtempo bei Objektiven mit Motorzoom.', { man: '9_0030#Customize_0030_1-9', note: 'Nur mit unterstütztem Objektiv.', tags: 'power zoom, motorzoom, pz' });

const touchDrag = menu('Touch & Drag AF-Einstell.', [
  choice('Touch & Drag AF', disable, 'Schaltet die Funktion ein.', { main: true }),
  choice('Pos.-Methode', '~Absolut|Absolute = Feld springt an die berührte Stelle. ; *~Relativ|Relative = Feld bewegt sich wie ein Mauszeiger.', 'Wie das Feld dem Finger folgt.'),
  choice('Akt. Touch-Ber.', '~Ges. Display|Whole panel ; *~Rechts|Right ; ~Links|Left ; ~Oben|Top ; ~Unten|Bottom ; ~O. rechts|Top right', 'Welcher Teil des Bildschirms auf Tippen und Ziehen reagiert.', { partial: true }),
  range('Rel. Empfindlich.', [-1, 1, 0], 'Tempo bei relativer Bewegung.'),
], 'AF-Feld mit dem Daumen auf dem Bildschirm verschieben, während man durch den Sucher schaut.', { man: '9_0030#Customize_0030_1-10', tags: 'touchpad, nase, fokuspunkt verschieben, touch pad af' });
const areaControl = choice('Auswahlsteuerung AF-Bereich', '*~{area-frame}→M-Fn-Taste|{area-frame}→M-Fn button ; ~{area-frame}→Hauptwahlrad|{area-frame}→Main Dial', 'Womit nach Druck auf die AF-Messfeldwahl der AF-Bereich gewechselt wird.', { man: '9_0030#Customize_0030_1-11' });
const sensitivity = range('{multi-controller-menu} Empfindlichk.-AF-Messfeldw.', [-1, 1, 0], 'Wie schnell der Joystick das AF-Feld bewegt.', { man: '9_0030#Customize_0030_1-12', tags: 'joystick, multi-controller schneller' });
const ringUse = menu('Fokus-/Steuerungsring', [
  choice('Fokus-/Steuerungsring', '*Verwenden als Fokusring ; Verwenden als Steuerungsring', 'Fokusring oder Steuerungsring.', { via: 'direct' }),
  choice('Fokusmodus AF, wenn als Steuerungsring verwend.', '*~Nein|No ; ~Ja|Yes', 'Mit Q umschaltbar: beschränkt den Fokussiermodus auf AF, solange der Ring als Steuerungsring dient.', { via: 'quick', needs: 'Verwenden als Steuerungsring', note: 'Dazu erst „Verwenden als Steuerungsring“ wählen.' }),
], 'Ob der Fokusring des Objektivs scharf stellt oder als Steuerungsring dient.', { man: '9_0030#Customize_0030_1-13', note: 'Erscheint nur bei passenden Objektiven ohne Schalter für den Fokus-/Steuerungsring.', tags: 'ring am objektiv umschalten' });
const ringTurn = choice('Fokusring-Drehung', direction, 'Drehrichtung des Fokusrings.', { man: '9_0030#Customize_0030_1-14', tags: 'drehrichtung, umgekehrt, nikon' });
const ringSense = choice('RF Obj. MF Fokusringempfindl.', '*Variiert mit Drehgeschwind. ; Mit Drehungsgrad verknüpft = Gleicher Drehweg ergibt immer gleiche Verlagerung, egal wie schnell gedreht wird.', 'Wie der elektronische Fokusring reagiert.', { man: '9_0030#Customize_0030_1-15', tags: 'linearer fokus, focus by wire, schärfe ziehen' });

const playFns = ['Schützen', 'Bewertung', 'Bilder löschen', 'Schützen (Bildsprung m.{assigned-button}+{sub-dial})', 'Bewertung (Bildsprung m.{assigned-button}+{sub-dial})', 'Ausschnitt', 'Bildsuche', 'Vergrößern/Verkleinern', 'Bilder z. Smartphone senden', 'Bilder zum FTP-Server übertr.', 'Bildausw./übertr. (FTP-Serv.)', 'Bildausw./üb.tr. (EOS Utility)'];
const same = 'Wie Benutzerdef. Taste b. Aufn.';
const playButtons = menu('Tasten für Wiederg. anp.', [
  choice('^{btn-mfn} Multifunktionstaste|{btn-mfn} Multi-function button', pick([...playFns, same, none], 'Bilder z. Smartphone senden'), 'Taste hinter dem Auslöser.'),
  choice('^{btn-dof} Schärfentiefe-Prüftaste|{btn-dof} Depth-of-field preview button', pick([...playFns, same, none], same), 'Taste vorn neben dem Objektiv.'),
  choice('^{btn-color} Farbmodus-/Bewertungstaste|{btn-color} Color mode/rating button', pick([...playFns, none], 'Bewertung'), 'Taste oben links neben MENU.'),
  choice('^{btn-set} Einstelltaste|{btn-set} Set button', pick([...playFns, none], none), 'Taste in der Mitte von Schnellwahlrad 1.'),
], 'Belegt vier Tasten für die Wiedergabe neu.', { man: '9_0030#Customize_0030_2-1', tags: 'tastenbelegung wiedergabe, löschen taste', dash: true });
const jumps = ['^Bild für Bild|One image at a time', '10 Bilder überspringen', 'Bilder entsprechend der angegeb. Zahl überspringen', '^Nach Datum|By date', '^Nach Ordner|By folder', 'Zum ersten Bild der Szene springen (Reihenaufnahme)', '^Nur Movies|Movies only', '^Nur Fotos|Stills only', '^Nur geschützte Bilder|Protected images only', 'Bilder nach Bewertung anzeigen'];
const jumpDial = choice('Bildsprung mit {dial}', pick(jumps, jumps[1]), 'Wie weit das Hauptwahlrad bei der Wiedergabe springt.', { man: '9_0030#Customize_0030_2-2', id: 'customize.bildsprung-rad', tags: 'bilder überspringen, blättern' });
const jumpButton = choice('Bildsprung m.{assigned-button}+{sub-dial}', pick(jumps, jumps[5]), 'Zweite Sprungart: belegte Taste halten und Schnellwahlrad 1 drehen.', { man: '9_0030#Customize_0030_2-3', id: 'customize.bildsprung-taste', note: 'Dazu muss eine Taste mit „Schützen“ oder „Bewertung“ samt Bildsprung belegt sein.', tags: 'serie überspringen, serienbilder durchblättern' });
const swapPlay = choice('{dial}/{dial2} bei Wiederg. umschalten', disable, 'Vertauscht Hauptwahlrad und Schnellwahlrad 2 bei der Wiedergabe.', { man: '9_0030#Customize_0030_2-4', id: 'customize.tausch-wiedergabe', tags: 'wahlräder tauschen' });

const touch = choice('Touch-Steuerung', '*Aktivieren ; Deaktiv.', 'Schaltet den Touchscreen ein oder aus.', { man: '9_0030#Customize_0030_3-1', tags: 'touchscreen ausschalten, touch aus, berührung' });
const clearAll = action('Alle angep. Bedienelem. lösch.', 'Setzt alle Tasten- und Radbelegungen zurück.', { man: '9_0030#Customize_0030_3-2', tags: 'tastenbelegung zurücksetzen, reset' });

const pages = mode => [
  page('Angepasste Bedienelemente bei Aufn.', [shootingButtons(mode), movieShutter, dials, dialDirection, ringDirection, swapShoot]),
  page('Angepasste Bedienelemente bei Aufn.', mode === 'photo' ? [touchShutter, lock, zoomSpeed] : [lock, zoomSpeed]),
  page('Angepasste Bedienelemente bei Aufn.', [touchDrag, areaControl, sensitivity, ringUse, ringTurn, ringSense]),
  page('Angepasste Bedienelem. bei Wiederg.', [playButtons, jumpDial, jumpButton, swapPlay]),
  page('Angep. Bedienelem./Zurücksetzen', [touch, clearAll]),
];
export const photo = pages('photo');
export const movie = pages('movie');
