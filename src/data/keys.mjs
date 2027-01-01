// Tasten, Räder, Schalter, Anschlüsse und Kartenschächte für die 3D-Ansicht. Namen und Nummern nach der Teileliste des Handbuchs
// (Seite UG-00_Before_0120), die Erklärungen sind selbst geschrieben.
//   mark    Aufschrift an der Kamera als Text oder {Symbol}
//   fig, nr Abbildung der Teileliste und Nummer darin
//   tag     kürzerer Name für das Schild am Modell
//   short   ein paar Wörter für die Beschriftung am Modell
//   set     Werksbelegung: [wann, Kennung des Menüpunkts]; den Wert liefern die Menüdaten
//   menu    passender Menüpunkt oder mehrere, falls keine Werksbelegung schon dorthin führt
//   facts   technische Daten als [was, Wert], nach UG-11_Reference_0090, UG-00_Before_0090 und UG-05_AF-Drive_0140
export const PARTS = 'UG-00_Before_0120.html';
export const SIDES = { front: 'Vorn', top: 'Oben', back: 'Hinten', ports: 'Anschlüsse', grip: 'Speicherkarten' };

const shoot = name => [['Foto', `customize.tasten-photo.${name}`], ['Movie', `customize.tasten-movie.${name}`]];
const play = name => ['Wiedergabe', `customize.tasten-fuer-wiederg-anp.${name}`];
const dial = name => ['Aufnahme', `customize.wahlraed-st-ring-anpassen.${name}`];

export const KEYS = [
  { id: 'shutter', side: 'front', fig: 1, nr: 5, name: 'Auslöser', short: 'Stellt scharf und löst aus',
    text: 'Halb gedrückt stellt die Kamera scharf und misst die Belichtung, ganz gedrückt nimmt sie das Foto auf. Aus dem Menü und der Wiedergabe führt halbes Drücken sofort zurück zur Aufnahme.',
    set: [['Foto, halb gedrückt', 'customize.tasten-photo.shutterbtn-halfpress-ausloeser-halb-gedrueckt'], ['Movie, halb gedrückt', 'customize.ausloeserfunktion-fuer-movies.halb-druecken'], ['Movie, ganz gedrückt', 'customize.ausloeserfunktion-fuer-movies.voll-druecken']] },
  { id: 'dof', side: 'front', fig: 1, nr: 10, name: 'Schärfentiefe-Prüftaste', short: 'Zeigt, was scharf wird',
    text: 'Schließt die Blende auf den eingestellten Wert. So sieht man schon vor dem Foto, welcher Bereich scharf wird. Beim Filmen zeigt die Taste den Audiostatus.',
    set: [...shoot('btn-dof-schaerfentiefe-prueftaste'), play('btn-dof-schaerfentiefe-prueftaste')] },
  { id: 'release', side: 'front', fig: 1, nr: 23, name: 'Objektiventriegelungstaste', tag: 'Objektiventriegelung', short: 'Löst das Objektiv',
    text: 'Taste drücken und das Objektiv dabei bis zum Anschlag drehen, dann lässt es sich abnehmen.' },

  { id: 'mfn', side: 'top', fig: 1, nr: 4, name: 'Multifunktionstaste', mark: 'M-Fn', short: 'Einstellungen für die Räder',
    text: 'Blendet Einstellungen wie Weißabgleich, Betriebsart und ISO ein, die man dann mit den Rädern ändert. Erneutes Drücken wechselt zur nächsten Einstellung. Bei der Wiedergabe schickt die Taste Bilder ans Smartphone.',
    set: [...shoot('btn-mfn-multifunktionstaste'), play('btn-mfn-multifunktionstaste')] },
  { id: 'main', side: 'top', fig: 1, nr: 3, name: 'Hauptwahlrad', mark: '{dial}', short: 'Verschlusszeit oder Blende',
    text: 'Stellt in Tv und M die Verschlusszeit ein, in Av die Blende. Im Menü blättert es durch die Seiten, bei der Wiedergabe überspringt es Bilder.',
    set: [dial('dial-hauptwahlrad'), ['Wiedergabe', 'customize.bildsprung-rad']] },
  { id: 'rec', side: 'top', fig: 1, nr: 6, name: 'Taste für Movie-Aufnahme', tag: 'Movie-Aufnahme', mark: '{btn-rec}', short: 'Startet und stoppt Movies',
    text: 'Startet ein Movie und beendet es wieder. Bei der Wiedergabe wechselt die Taste zwischen Movies und Fotos.',
    set: [['Foto', 'customize.tasten-photo.btn-rec-movie-aufnahmetaste']] },
  { id: 'mode', side: 'top', fig: 1, nr: 1, name: 'Modus-Wahlrad', short: 'Wählt den Aufnahmemodus',
    text: 'Legt fest, wie viel die Kamera selbst entscheidet. A+ und SCN nehmen fast alles ab, in Fv, P, Tv, Av, M und B stellt man mehr selbst ein. C1 bis C3 rufen gespeicherte Einstellungen auf, S&F ist für Zeitlupe und Zeitraffer beim Filmen.',
    menu: 'setup.indiv-aufnahmemodus-c1-c3' },
  { id: 'power', side: 'top', fig: 1, nr: 2, name: 'Netzschalter mit Multifunktionssperre', tag: 'Netzschalter', mark: 'OFF LOCK ON', short: 'Ein, aus, Bedienung sperren',
    text: 'ON schaltet die Kamera ein. Auf LOCK ist sie ebenfalls an, aber die unten genannten Bedienelemente sind gesperrt, damit sich nichts aus Versehen verstellt.',
    set: [['Bei LOCK gesperrt', 'customize.multifunktionssperre']] },
  { id: 'dial2', side: 'top', fig: 2, nr: 7, name: 'Schnellwahlrad 2', mark: '{dial2}', short: 'Stellt die ISO ein',
    text: 'Stellt bei der Aufnahme die ISO-Empfindlichkeit ein. Im Menü wechselt es die Registerkarte, bei der Wiedergabe vergrößert und verkleinert es das Bild.',
    set: [dial('dial2-schnellwahlrad-2')] },
  { id: 'switch', side: 'top', fig: 1, nr: 17, name: 'Umschalter für Foto- und Movie-Aufnahme', tag: 'Foto/Movie-Umschalter', mark: '{still} {mov}', short: 'Foto oder Movie',
    text: 'Stellt die Kamera auf Fotos oder Movies um. Damit ändern sich auch das Menü und die Belegung einiger Tasten.' },

  { id: 'color', side: 'back', fig: 2, nr: 16, name: 'Farbmodus- und Bewertungstaste', tag: 'Farbmodus, Bewertung', mark: 'RATE COLOR', short: 'Farbmodus, sonst Bewertung',
    text: 'Öffnet bei der Aufnahme den Farbmodus mit Bildstil, Farbfilter und benutzerdefiniertem Bild. Bei der Wiedergabe bewertet die Taste das Bild mit Sternen.',
    set: [...shoot('btn-color-farbmodustaste'), play('btn-color-farbmodus-bewertungstaste')] },
  { id: 'menu', side: 'back', fig: 2, nr: 3, name: 'Menütaste', mark: 'MENU', short: 'Öffnet und schließt das Menü',
    text: 'Öffnet das Kameramenü. Im Menü geht sie einen Schritt zurück und am Ende wieder zur Aufnahme.' },
  { id: 'diopter', side: 'back', fig: 3, nr: 1, name: 'Knopf zur Dioptrieneinstellung', tag: 'Dioptrieneinstellung', short: 'Stellt den Sucher scharf',
    text: 'Nach links oder rechts drehen, bis die Anzeige im Sucher scharf zu sehen ist. Auf die Fotos hat das keinen Einfluss.' },
  { id: 'stick', side: 'back', fig: 2, nr: 8, name: 'Multi-Controller', mark: '{multi-controller}', short: 'Verschiebt das AF-Feld',
    text: 'Kleiner Joystick für acht Richtungen, der sich auch hineindrücken lässt. Er verschiebt das AF-Feld, wählt im Menü aus und bewegt den Ausschnitt vergrößerter Bilder.',
    set: shoot('multi-controller-multi-controller') },
  { id: 'afon', side: 'back', fig: 2, nr: 6, name: 'AF-Start-Taste', mark: 'AF-ON', short: 'Stellt mit dem Daumen scharf',
    text: 'Startet den Autofokus, ohne dass ein Finger den Auslöser berührt. In den Kreativ-Programmen wirkt sie bei Fotos ab Werk wie der halb gedrückte Auslöser.',
    set: shoot('btn-afon-af-start-taste') },
  { id: 'aelock', side: 'back', fig: 3, nr: 7, name: 'AE-Lock-Taste', mark: '{btn-aelock}', short: 'Speichert die Belichtung',
    text: 'Hält die gemessene Belichtung fest, damit man den Bildausschnitt danach noch ändern kann. Mit Blitz speichert sie die Blitzbelichtung.',
    set: shoot('btn-aelock-ae-lock-taste') },
  { id: 'afpoint', side: 'back', fig: 3, nr: 8, name: 'Taste für AF-Messfeldwahl', tag: 'AF-Messfeldwahl', mark: '{btn-afframe}', short: 'Wählt AF-Feld und AF-Bereich',
    text: 'Nach dem Drücken verschiebt der Multi-Controller das AF-Feld, und die Multifunktionstaste wechselt den AF-Bereich.',
    set: shoot('btn-afframe-taste-fuer-af-messfeldwahl') },
  { id: 'magnify', side: 'back', fig: 2, nr: 9, name: 'Vergrößern/Verkleinern-Taste', tag: 'Vergrößern/Verkleinern', mark: '{btn-magnify}', short: 'Vergrößert die Anzeige',
    text: 'Vergrößert vor der Aufnahme einen Ausschnitt, damit man die Schärfe prüfen kann. Bei der Wiedergabe vergrößert sie das Foto.',
    set: shoot('btn-magnify-vergroessern-verkleinern-taste') },
  { id: 'info', side: 'back', fig: 2, nr: 14, name: 'Infotaste', mark: 'INFO', short: 'Wechselt die Anzeige',
    text: 'Jeder Druck wechselt, welche Informationen zu sehen sind, bei der Aufnahme und bei der Wiedergabe. In einigen Menüs öffnet sie weitere Einstellungen.',
    menu: 'shooting.anzeige-aufn-info' },
  { id: 'quick', side: 'back', fig: 2, nr: 10, name: 'Schnelleinstellungstaste', tag: 'Schnelleinstellung', mark: 'Q', short: 'Öffnet die Schnelleinstellung',
    text: 'Zeigt wichtige Einstellungen auf einem Bildschirm, bei der Aufnahme und bei der Wiedergabe. Im Menü wechselt sie die Registerkarte.',
    menu: 'shooting.still-anpassung-schnelleinstellung' },
  { id: 'dial1', side: 'back', fig: 2, nr: 11, name: 'Schnellwahlrad 1', mark: '{sub-dial}', short: 'Belichtung, in M die Blende',
    text: 'Stellt die Belichtungskorrektur ein, im Modus M die Blende. Im Menü wählt es die Zeile, bei der Wiedergabe das nächste oder vorige Bild.',
    set: [dial('sub-dial-schnellwahlrad-1')] },
  { id: 'set', side: 'back', fig: 2, nr: 12, name: 'Einstelltaste', mark: 'SET', short: 'Bestätigt und verfolgt Motive',
    text: 'Bestätigt im Menü die Auswahl. Bei der Aufnahme startet und beendet sie die Motivverfolgung, bei der Wiedergabe öffnet sie ein Movie zum Abspielen.',
    set: [...shoot('btn-set-einstelltaste'), ['Wiedergabe, zusätzlich', 'customize.tasten-fuer-wiederg-anp.btn-set-einstelltaste']] },
  { id: 'play', side: 'back', fig: 2, nr: 13, name: 'Wiedergabetaste', mark: '{playback}', short: 'Zeigt die Aufnahmen',
    text: 'Zeigt das zuletzt aufgenommene oder angesehene Bild. Erneutes Drücken führt zurück zur Aufnahme.' },
  { id: 'trash', side: 'back', fig: 3, nr: 6, name: 'Löschtaste', mark: '{erase}', short: 'Löscht das gezeigte Bild',
    text: 'Löscht bei der Wiedergabe das gezeigte Bild, sobald man „Löschen“ bestätigt. Gelöschte Bilder lassen sich nicht wiederherstellen. In einigen Menüs setzt die Taste Werte zurück.',
    menu: 'playback.bilder-loeschen' },

  { id: 'mic', side: 'ports', fig: 2, nr: 17, name: 'Eingang für externes Mikrofon', tag: 'Mikrofon', mark: 'MIC', short: 'Ton vom externen Mikrofon',
    text: 'Nimmt beim Filmen den Ton eines externen Mikrofons auf. Den Stecker ganz hineinschieben und hier nur ein Mikrofon anschließen.',
    facts: [['Buchse', 'Klinke 3,5 mm, Stereo, 3-polig']], menu: 'shooting.audioeinst.externes-mikrofon' },
  { id: 'phones', side: 'ports', fig: 2, nr: 19, name: 'Kopfhöreranschluss', tag: 'Kopfhörer', mark: '{headphones}', short: 'Ton beim Filmen mithören',
    text: 'Gibt den Ton beim Filmen und bei der Wiedergabe aus. Wie laut er ist, stellt man im Menü als Tonpegel ein.',
    facts: [['Buchse', 'Klinke 3,5 mm, Stereo']], menu: 'setup.audioueberwachung.kopfhoerer.tonpegel' },
  { id: 'remote', side: 'ports', fig: 2, nr: 21, name: 'Fernbedienungsbuchse', tag: 'Fernbedienung', mark: '{release-cable}', short: 'Auslösen per Kabel',
    text: 'Hier kommt ein Auslösekabel hinein, mit dem man aus der Ferne auslöst. Die Buchse liegt unter einer eigenen kleinen Klappe. Drahtlose Fernbedienungen verbindet man stattdessen über Bluetooth.',
    facts: [['Buchse', 'Canon E3'], ['Auslösekabel', 'RS-80E3, RS-60E3']], menu: 'network.remote-ctrl-mit-drahtlos-fernbed-verbind' },
  { id: 'usb', side: 'ports', fig: 2, nr: 18, name: 'Digital-Anschluss', tag: 'USB-C', mark: '{usb}', short: 'Daten und Strom über USB',
    text: 'Verbindet die Kamera mit einem Computer oder Smartphone. Mit einem USB-Netzadapter lädt hier der Akku, oder die Kamera bekommt darüber ihren Strom. Ein Akku muss immer eingesetzt sein.',
    facts: [['Buchse', 'USB-C'], ['Tempo', 'USB 3.2 Gen 2, 10 Gbit/s'], ['Netzadapter', 'PD-E2, PD-E1']], menu: 'network.usb-verbindungs-app-waehlen' },
  { id: 'hdmi', side: 'ports', fig: 2, nr: 20, name: 'HDMI-Ausgang', mark: 'HDMI OUT', short: 'Bild und Ton zum Fernseher',
    text: 'Zeigt Fotos und Movies auf einem Fernseher. Kamera und Fernseher ausschalten, bevor man das Kabel ein- oder aussteckt. Solange es steckt, reagiert der Touchscreen der Kamera nicht.',
    facts: [['Buchse', 'HDMI Typ A']], menu: ['setup.hdmi-aufloesung', 'shooting.hdmi-anzeige'] },

  { id: 'card1', side: 'grip', fig: 3, nr: 12, name: 'Kartensteckplatz 1', tag: 'Karte 1: CFexpress', mark: '{card1}', short: 'CFexpress Typ B, hinten',
    text: 'Der hintere Schacht nimmt nur CFexpress-Karten vom Typ B. Einige Movie-Einstellungen lassen sich nur auf so eine Karte aufnehmen. Zum Herausnehmen die graue Auswurftaste drücken.',
    facts: [['Karte', 'CFexpress 2.0, Typ B'], ['Größe', 'bis 8 TB'], ['Für Movies', 'am besten mit VPG400']], menu: ['setup.aufn-funkt-+karte-ordner-ausw', 'setup.karte-formatieren'] },
  { id: 'card2', side: 'grip', fig: 3, nr: 13, name: 'Kartensteckplatz 2', tag: 'Karte 2: SD', mark: '{card2}', short: 'SD, SDHC oder SDXC, vorn',
    text: 'Der vordere Schacht nimmt SD-Karten. Sie rasten beim Hineinschieben ein und kommen nach leichtem Drücken wieder heraus. Stecken zwei Karten, speichert die Kamera auf eine davon oder dasselbe Bild auf beide.',
    facts: [['Karte', 'SD, SDHC, SDXC'], ['Tempo', 'UHS-I und UHS-II'], ['Geht nicht', 'MMC']], menu: ['setup.aufn-funkt-+karte-ordner-ausw', 'setup.karte-formatieren'] },
];
