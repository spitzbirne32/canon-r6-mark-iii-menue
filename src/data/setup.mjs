import { action, choice, info, menu, multi, page, range } from './dsl.mjs';

const offOn = '*Aus ; Ein', enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';

const recordFunc = menu('Aufn.funkt.+Karte/Ordner ausw', [
  choice('{still}/{mov} separat', disable, 'Bei „Aktivieren“ teilt die Kamera selbst auf: Movies auf Karte 1, Fotos auf Karte 2.', { note: 'Aufnahmeoptionen und Kartenwahl für Fotos und Movies darunter sind dann gesperrt.' }),
  choice('{still} Aufn.opt.', '*Standard = Nur auf die gewählte Karte. ; Auto.Kartenumsch. = Wechselt zur zweiten Karte, wenn die erste voll ist. ; Separate Aufzeich = Verschiedene Bildqualität je Karte, zum Beispiel RAW auf 1 und JPEG auf 2. ; Mehrfachaufzeichn = Gleiches Bild auf beide Karten.', 'Wie Fotos auf zwei Karten verteilt werden.', { tags: 'backup, sicherung, zweite karte, raw und jpeg trennen, spiegeln' }),
  choice('{mov} Aufn.opt.', '*Standard = Nur auf die gewählte Karte. ; Relay-Aufnahme = Läuft auf der zweiten Karte weiter, wenn die erste voll ist. ; ~{card1}Haupt {card2}Proxy|{card1}Main {card2}Proxy = Zusätzlich kleine Dateien für den Schnitt. ; ~{card1}Haupt {card2}Sub|{card1}Main {card2}Sub = RAW-Movie auf Karte 1, 4K-Movie auf Karte 2. ; Mehrfachaufzeichn = Gleicher Movie auf beide Karten.', 'Wie Movies auf zwei Karten verteilt werden.', { tags: 'proxy, relay, backup video' }),
  choice('{still} Aufn./Play', '~{card1}|{card1} ; *~{card2}|{card2}', 'Karte für Aufnahme und Wiedergabe von Fotos.', { tags: 'karte auswählen, kartenslot, slot, cfexpress, sd karte' }),
  choice('{mov} Aufn./Play', '~{card1}|{card1} ; *~{card2}|{card2}', 'Karte für Aufnahme und Wiedergabe von Movies.', { tags: 'karte auswählen, kartenslot, slot, cfexpress, sd karte' }),
  action('~{still}Ordner|{still}Folder', 'Ordner wählen, neu anlegen oder umbenennen. Der erste Ordner heißt 100EOSR6.', { tags: 'ordner erstellen, neuer ordner' }),
], 'Legt fest, auf welche der beiden Karten und in welchen Ordner gespeichert wird.', { man: '8_0030', tags: 'speicherkarte, zwei karten, dual slot, backup, karte wechseln, cfexpress, sd, ordner' });
const fileNumber = menu('{still}Datei-Nummer.', [
  choice('Nummerierung', '*Reihenauf. = Zählt über Karten und Ordner hinweg weiter. ; Auto reset = Beginnt bei jeder neuen Karte und jedem neuen Ordner bei 0001.', 'Wie Dateinummern vergeben werden.', { main: true }),
  action('Man. reset', 'Legt einen neuen Ordner an und beginnt wieder bei 0001.'),
], 'Vierstellige Nummer im Dateinamen von Fotos.', { man: '8_0040', tags: 'dateinummer, zähler, bildnummer, bildnummer zurücksetzen' });
const clipNumber = choice('{mov} Clip-Nummer', '*Reihenauf. ; Auto reset', 'Wie Movie-Dateien nummeriert werden.', { man: '8_0050' });
const fileName = menu('Dateiname', [
  menu('Fotos', [
    choice('Dateiname', '*~Werkseinstell.|Preset code ; ~Nutzereinst.1|User setting1 = Vier eigene Zeichen, ab Werk IMG_. ; ~Nutzereinst.2|User setting2 = Drei eigene Zeichen plus Bildgröße.', 'Anfang des Dateinamens.'),
    action('Änderung Nutzereinstellung1', 'Vier Zeichen festlegen.'),
    action('Änderung Nutzereinstellung2', 'Drei Zeichen festlegen, die Kamera ergänzt die Bildgröße.'),
  ], 'Namen von Fotodateien.'),
  menu('Movies', [
    info('Kameraindex', 'Zwei Zeichen, an denen sich mehrere Kameras unterscheiden lassen.', { value: 'A_' }),
    info('Rollennummer', 'Nummer der Karte, zählt bei jeder neuen Karte weiter.', { value: '0001' }),
    info('Clip-Nummer', 'Laufende Nummer des Movies.', { value: '001' }),
    info('Benutzerdefiniert', 'Bis zu fünf eigene Zeichen.', { value: 'CANON' }),
  ], 'Namen von Movie-Dateien.'),
], 'Ändert die ersten Zeichen der Dateinamen, zum Beispiel in die eigenen Initialen.', { man: '8_0060', tags: 'img_, umbenennen, initialen' });
const format = menu('Karte formatieren', [
  action('~{card1}|{card1}', 'Formatiert Karte 1 (CFexpress). Alle Daten gehen verloren, auch geschützte Bilder.', { id: 'setup.format.karte1', tags: 'karte 1 formatieren, cfexpress formatieren' }),
  action('~{card2}|{card2}', 'Formatiert Karte 2 (SD). Alle Daten gehen verloren, auch geschützte Bilder.', { id: 'setup.format.karte2', tags: 'karte 2 formatieren, sd formatieren' }),
], 'Löscht eine Speicherkarte vollständig und bereitet sie für die Kamera vor. Vorher Bilder sichern.', { man: '8_0070', note: 'Mit der Löschtaste lässt sich „Format niedriger Stufe“ ankreuzen: wenn die Karte langsam geworden ist oder alles gelöscht werden soll. Das dauert länger.', tags: 'speicherkarte formatieren, sd karte löschen, format, karte leeren' });
const autoRotate = choice('Autom. Drehen', '*Ein{still}{computer} = Dreht auf Kamera und Computer. ; Ein{computer} = Dreht nur am Computer. ; Aus', 'Zeigt Hochformatfotos automatisch aufrecht an.', { man: '8_0080', tags: 'hochformat, hochkant, rotieren' });
const rotateInfo = choice('{mov}Rot.info. hinz.', 'Aktivieren ; *Deaktiv.', 'Speichert in Movies, welche Seite oben ist, damit Hochkant-Videos am Handy richtig stehen.', { man: '8_0090', tags: 'hochkant video, vertikal, reels, tiktok' });

const dateTime = menu('Datum/Zeit/-zone', [
  action('^Datum und Uhrzeit|Date and time', 'Tag, Monat, Jahr, Stunde, Minute und Sekunde einstellen.', { tags: 'uhr stellen, uhrzeit, datum', via: 'direct' }),
  choice('^Datumsformat|Date format', '*~TT/MM/JJ|dd/mm/yy ; ~MM/TT/JJ|mm/dd/yy ; ~JJ/MM/TT|yy/mm/dd', 'Reihenfolge von Tag, Monat und Jahr.', { via: 'direct' }),
  choice('^Sommerzeit|Daylight saving time', offOn.replace('*Aus', '*~Aus|Off').replace('Ein', '~Ein|On'), 'Stellt die Uhr eine Stunde vor.', { tags: 'sommerzeit, winterzeit, zeitumstellung', via: 'direct' }),
  action('~Zone/Zeitunterschied|Zone/Time difference', 'Eigene Zeitzone wählen. Ist der Ort nicht dabei, lässt sich der Zeitunterschied zu UTC eingeben.', { tags: 'zeitzone, urlaub, reise', via: 'direct' }),
], 'Datum, Uhrzeit, Zeitzone und Sommerzeit.', { man: '8_0100', tags: 'uhrzeit, uhr, datum, zeit, datum einstellen, sommerzeit, zeitzone, winterzeit', quiet: true });
const language = choice('Sprache{language}', '~English|English ; *~Deutsch|Deutsch ; ~Français|Français', 'Sprache des Kameramenüs. Die Kamera bietet viele weitere Sprachen.', { man: '8_0110', partial: true, tags: 'language, englisch, deutsch' });
const systemFreq = choice('Systemfrequenz', '~59.94Hz:NTSC|59.94Hz:NTSC = Nordamerika, Japan. ; *~50.00Hz:PAL|50.00Hz:PAL = Europa.', 'Bestimmt, welche Bildraten beim Filmen wählbar sind: bei PAL 25, 50, 100, 150 und 24, bei NTSC rund 30, 60, 120, 180 sowie 24 und 23,98.', { man: '8_0120', tags: 'pal, ntsc, netzfrequenz, 50 hz, 60 hz, 60 fps, 30 fps, 120 fps, 60p, 120p, bildrate fehlt' });
const helpSize = choice('Hilfetextgröße', '*Klein ; Standard', 'Schriftgröße der Hilfe, die INFO im Menü öffnet.', { man: '8_0130#Set-up_0130_1', tags: 'schrift größer, schriftgröße' });
const explain = choice('Erläuterungen', '*Aktivieren ; Deaktivieren', 'Zeigt kurze Erklärungen, wenn der Aufnahmemodus gewählt oder die Schnelleinstellung benutzt wird.', { man: '8_0140', tags: 'modus guide, hinweise ausschalten, tipps' });

const beep = choice('Piep-Ton', enable, 'Signalton beim Scharfstellen, beim Selbstauslöser und bei Berührung.', { man: '8_0150', tags: 'piepton, ton aus, piepen ausschalten, lautlos, signalton, beep, töne aus, töne ausschalten' });
const vol = (name, def, desc, extra) => range(name, [0, 5, def], desc, extra);
const volume = menu('Lautstärke', [
  vol('Lautst.Auslöser', 2, 'Ton beim Auslösen. Mit INFO lässt sich „Immer Ton beim Auslösen“ ankreuzen, dann ertönt er bei jedem Auslöser-Modus.'),
  vol('Piepton Fokus', 2, 'Ton bei erreichter Schärfe.'), vol('Touch-Töne', 0, 'Ton beim Berühren des Bildschirms.', { tags: 'tastentöne' }),
  vol('Selbstausl.Ton', 2, 'Ton beim Herunterzählen.'), vol('Piepton pro {time-lapse}', 2, 'Ton bei jeder Zeitraffer-Aufnahme.'),
], 'Lautstärke aller Kameratöne einzeln.', { man: '8_0160', tags: 'ton, auslösegeräusch, piepton leiser, lautlos, töne, kameratöne' });
const chHead = '*~CH1/CH2|CH1/CH2 ; ~CH1/CH1|CH1/CH1 ; ~CH2/CH2|CH2/CH2 ; ~CH1+2/CH1+2|CH1+2/CH1+2 ; ~CH3/CH4|CH3/CH4 ; ~CH3/CH3|CH3/CH3';
const chHdmi = '*CH1/CH2 ; CH3/CH4';
const audioMonitor = menu('Audioüberwachung', [
  menu('Kopfhörer', [
    range('Tonpegel', [0, 15, 8], 'Lautstärke am Kopfhörer.', { tags: 'kopfhörerlautstärke' }),
    choice('Audioüberwachung|Audio monitoring', '*Echtzeit-Audio (ohne Rauschred.) ; Aufgen. Audio (mit Rauschred.) = Klingt wie die Datei, kommt aber leicht verzögert.', 'Ob der Ton sofort oder wie aufgenommen zu hören ist.'),
    choice('Aufn.-Überw. CH', chHead, 'Tonkanäle beim Aufnehmen (links/rechts).', { partial: true }),
    choice('Wiederg.überw. CH', chHead, 'Tonkanäle bei der Wiedergabe (links/rechts).', { partial: true }),
  ], 'Einstellungen für den Kopfhöreranschluss.'),
  menu('HDMI', [choice('Aufn.-Überw. CH', chHdmi, 'Tonkanäle über HDMI beim Aufnehmen.'), choice('Wiederg.überw. CH', chHdmi, 'Tonkanäle über HDMI bei der Wiedergabe.')], 'Tonkanäle für das HDMI-Signal.'),
], 'Ton über Kopfhörer oder HDMI mithören.', { man: '8_0170', tags: 'kopfhörer, mithören, monitoring' });

const screenBrightness = range('Bildschirmhelligkeit', [1, 7, 4], 'Helligkeit des Bildschirms.', { man: '8_0180', tags: 'display heller, display dunkler, monitor helligkeit' });
const vfBrightness = menu('Sucherhelligkeit', [
  choice('~Sucherhelligkeit|Viewfinder brightness', '*~Autom.|Auto ; ~Manuell|Manual', 'Automatik oder fester Wert.', { id: 'setup.sucherhelligkeit.art', via: 'direct' }),
  range('Manuell', [1, 5, 3], 'Fester Helligkeitswert.', { via: 'direct' }),
], 'Helligkeit des elektronischen Suchers.', { man: '8_0190', tags: 'evf helligkeit, sucher heller, sucher dunkler' });
const tone = choice('Bildschirm-/Sucherfarbton', '~1 ; *~2 = Standard ; ~3 ; ~4'.replace(/~(\d)/g, '~$1|$1'), 'Farbton von Bildschirm und Sucher. Fotos ändern sich dadurch nicht.', { man: '8_0200', note: 'Das Handbuch benennt nur Stufe 2: „Standard“.', tags: 'display farbe, monitor farbe, bildschirm farbe, sucher farbe, warm, kühl' });
const toneFine = menu('Sucherfarbton-Feinabstimmung', [range('^Verschiebung B–A|Shift B–A', [-7, 7, 0], 'Blau oder Bernstein betonen.', { via: 'direct' }), range('^Verschiebung M–G|Shift M–G', [-7, 7, 0], 'Magenta oder Grün betonen.', { via: 'direct' })], 'Gleicht Sucher und Bildschirm farblich genauer an.', { man: '8_0210', dash: true, note: 'Den Zahlenbereich nennt das Handbuch nicht; ±7 ist hier angenommen.' });
const screenVf = choice('Bildschirm-/Sucheranzeige', '*Auto 1 ({vari-angle}: nur Bildschirm) = Bei ausgeklapptem Bildschirm bleibt nur dieser an. ; Auto 2 ({vari-angle}: Auto-Umschalten) = Wechselt immer am Augensensor. ; Sucher ; Bildschirm', 'Wann Sucher oder Bildschirm benutzt wird.', { man: '8_0220', tags: 'augensensor, sucher umschalten, evf, sucher bleibt schwarz, display bleibt schwarz' });
const uiZoom = choice('UI-Vergrößerung', 'Aktivieren ; *Deaktiv.', 'Vergrößert Menüs per Doppeltipp mit zwei Fingern.', { man: '8_0230', tags: 'schrift größer, menü vergrößern, bedienungshilfe' });
const hdmiRes = choice('HDMI-Auflösung', '*Autom. ; 1080p ; 1080i', 'Auflösung für Fernseher oder Monitor.', { man: '8_0240', tags: 'fernseher, tv, externer monitor, kein bild hdmi, 4k über hdmi' });

const shutterOff = choice('Auslöser bei Abschaltung', '*Geschlossen = Schützt den Sensor beim Objektivwechsel vor Staub. ; Offen = Kamera ist beim Ein- und Ausschalten leiser.', 'Ob der Verschluss bei ausgeschalteter Kamera zu ist.', { man: '8_0250', tags: 'verschluss geschlossen, staub, objektivwechsel, sensor schützen' });
const cleaning = menu('Sensorreinigung', [
  choice('Autom.Reinigung{clean-now}', '*~Bei Aus|At pwr off ; ~Aktivieren|Enable = Beim Ein- und Ausschalten. ; ~Deaktiv.|Disable', 'Wann der Sensor sich selbst reinigt.'),
  action('Jetzt reinigen{clean-now}', 'Reinigt den Sensor sofort.'),
  action('Manuelle Reinigung|Clean manually', 'Öffnet den Verschluss, damit der Sensor mit einem Blasebalg gereinigt werden kann.', { note: 'Nur mit voll geladenem Akku.' }),
], 'Entfernt Staub vom Sensor.', { man: '8_0260', tags: 'staub, sensor reinigen, flecken' });
const password = menu('Kennwort verwalten', [
  choice('Kennwortabfr.', '*~Ein|On ; ~Aus|Off', 'Fragt beim Einschalten und nach automatischer Abschaltung nach einem Kennwort.', { note: 'Das Handbuch nennt keinen Standard. Seine Bilder zeigen „Ein“, dort ist schon ein Kennwort festgelegt.' }),
  action('Kennwort ändern', 'Neues Kennwort vergeben.'),
  action('Eingegebene Daten löschen', 'Setzt Kennwort sowie Aufnahme- und Menüeinstellungen zurück.'),
], 'Schützt die Kamera mit einem Kennwort.', { man: '8_0340', tags: 'passwort, pin, diebstahl, sperre, code' });
const power = menu('Stromsparmodus', [
  choice('Bildschirm-Dimmer', '*~10 Sek.|10 sec.', 'Wann der Bildschirm dunkler wird.', { partial: true }),
  choice('Bildschirm aus', '*~Deaktiv.|Disable', 'Wann der Bildschirm ausgeht.', { partial: true }),
  choice('Autom. Absch.', '*~30 Sek.|30 sec.', 'Wann sich die Kamera ausschaltet.', { partial: true, tags: 'automatische abschaltung, geht aus, schaltet sich aus' }),
  choice('Sucher aus', '*~1 Min.|1 min.', 'Wann der Sucher ausgeht.', { partial: true }),
], 'Schaltet Bildschirm, Sucher und Kamera bei Nichtgebrauch ab.', { man: '8_0270', tags: 'akku sparen, auto power off, automatische abschaltung, standby, energiesparen, kamera geht aus, display aus, display ausschalten, bildschirm ausschalten' });

const resetCam = menu('Kam. zurücks.', [
  action('Einz. Einstell. zurücksetzen', 'Setzt nur ausgewählte Bereiche zurück, zum Beispiel C1 bis C3.'),
  action('Auf Werkseinstellungen setzen', 'Setzt alle Einstellungen auf den Auslieferungszustand zurück.'),
], 'Setzt einzelne Bereiche oder die ganze Kamera zurück.', { man: '8_0280', tags: 'reset, werkseinstellungen, werkseinstellung, zurücksetzen' });
const customModes = menu('Indiv. Aufnahmemodus (C1-C3)', [
  menu('Einstellungen registrieren', ['C1', 'C2', 'C3'].map(c => action(`Individual-Aufnahmemodus: ${c}`, `Speichert die aktuellen Einstellungen auf ${c} am Modus-Wahlrad.`)), 'Aktuelle Einstellungen auf das Modus-Wahlrad legen.'),
  menu('Einstellungen löschen|Clear settings', ['C1', 'C2', 'C3'].map(c => action(`Individual-Aufnahmemodus: ${c}`, `Setzt ${c} auf den Auslieferungszustand zurück.`)), 'Speicherplatz leeren.', { tags: 'c1 zurücksetzen, c2 zurücksetzen, c3 zurücksetzen, c1 löschen, c2 löschen, c3 löschen' }),
  choice('Auto-Aktualisier.', disable, 'Übernimmt Änderungen, die im Modus C1 bis C3 gemacht werden, dauerhaft.'),
], 'Speichert komplette Kameraeinstellungen auf C1, C2 oder C3 am Modus-Wahlrad.', { man: '8_0290', tags: 'c1, c2, c3, custom modus, benutzereinstellung, eigene einstellungen speichern, preset, individualmodus' });
const camSettings = menu('Kam.-Einst.Karte speich./lad.', [action('Auf Karte speichern', 'Sichert Aufnahme- und Menüeinstellungen und Individualfunktionen als Datei.'), action('Von Karte laden', 'Übernimmt eine gesicherte Datei.')], 'Sichert die Kameraeinstellungen auf der Karte, zum Beispiel für bestimmte Motive oder eine zweite R6 Mark III.', { man: '8_0300', note: 'Nur zwischen Kameras desselben Modells. Dateien einer Kamera mit anderer Firmware-Version lassen sich möglicherweise nicht laden.', tags: 'backup, einstellungen sichern, exportieren' });

const battery = info('Info Akkuladung', 'Zeigt Ladezustand, Auslösungen seit dem Laden und Zustand des Akkus. Mehrere Akkus lassen sich mit INFO registrieren.', { man: '8_0310', tags: 'akku, akkustand, akkuanzeige, batterie, akkuzustand, lp-e6p, prozent' });
const copyright = menu('Copyright-Informationen', [
  info('Copyright-Info anzeigen', 'Zeigt die gespeicherten Angaben.'),
  action('Name des Autors eingeben', 'Name wird in jedes Bild geschrieben.'),
  action('Copyright-Detail eingeben', 'Zusätzlicher Text, zum Beispiel Website.'),
  action('Copyright-Info löschen', 'Entfernt die Angaben.'),
], 'Schreibt Name und Urheberhinweis in die Bilddaten.', { man: '8_0320', tags: 'urheber, name, exif, autor, fotograf' });
const more = [
  info('Protokoll anzeigen', 'Verlauf der Änderungen an Kennwort, Netzwerkdaten und anderen Einstellungen.', { man: '8_0330#Set-up_0330_1', tags: 'log, historie' }),
  info('URL für Handbuch/Software', 'QR-Code zum Handbuch und zu Canons Software.', { man: '8_0330#Set-up_0330_2', tags: 'handbuch, anleitung, qr code, bedienungsanleitung' }),
  info('Anzeige Zertifizierungs-Logo', 'Zeigt Prüf- und Zulassungszeichen.', { man: '8_0330#Set-up_0330_3', tags: 'ce' }),
  action('Firmware', 'Zeigt die Version von Kamera, Objektiv und Zubehör und startet Updates von der Karte oder über WLAN.', { man: '8_0330#Set-up_0330_4', tags: 'update, version, aktualisieren, firmware update' }),
];

export const pages = [
  page('Datei-/Karteneinstellung', [recordFunc, fileNumber, clipNumber, fileName, format, autoRotate, rotateInfo]),
  page('Land/Region/Hinweise', [dateTime, language, systemFreq, helpSize, explain]),
  page('Audioeinst.', [beep, volume, audioMonitor]),
  page('Anzeige anpassen', [screenBrightness, vfBrightness, tone, toneFine]),
  page('Anzeige anpassen', [screenVf, uiZoom, hdmiRes]),
  page('Versch. Einst.', [shutterOff, cleaning, password, power]),
  page('Zurücksetzen/Alle Einstellungen', [resetCam, customModes, camSettings]),
  page('Versch. Einst.', [battery, copyright, ...more]),
];
