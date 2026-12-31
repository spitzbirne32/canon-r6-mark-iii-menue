import { action, choice, menu, multi, page, range } from './dsl.mjs';

const offOn = '*Aus ; Ein', enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';
const acts = (...list) => list.map(([name, desc, tags]) => action(name, desc, { tags }));

const protect = menu('Bilder schützen', acts(
  ['Bilder auswählen', 'Einzelne Bilder mit SET schützen oder freigeben.'],
  ['Bereich auswählen', 'Erstes und letztes Bild wählen, alles dazwischen wird geschützt.'],
  ['Alle Bilder im Ordner', 'Schützt einen ganzen Ordner.'],
  ['Alle Bild.im Ordner ungeschützt', 'Hebt den Schutz im Ordner auf.', 'schutz aufheben, schreibschutz entfernen'],
  ['Alle Bilder auf Karte', 'Schützt die ganze Karte.'],
  ['Alle Bild.auf Karte ungeschützt', 'Hebt den Schutz auf der Karte auf.', 'schutz aufheben, schreibschutz entfernen'],
), 'Bewahrt Bilder vor versehentlichem Löschen. Formatieren löscht auch geschützte Bilder.', { man: '6_0100', tags: 'schreibschutz, schlüssel, protect, sperren' });
const erase = menu('Bilder löschen', acts(
  ['Bilder auswählen und löschen', 'Einzelne Bilder anhaken und zusammen löschen.'],
  ['Bereich auswählen', 'Erstes und letztes Bild wählen, alles dazwischen wird gelöscht.'],
  ['Alle Bilder im Ordner', 'Löscht alle ungeschützten Bilder des Ordners.'],
  ['Alle Bilder auf Karte', 'Löscht alle ungeschützten Bilder der Karte.'],
), 'Löscht mehrere Bilder auf einmal. Geschützte Bilder bleiben erhalten.', { man: '6_0110', tags: 'bild löschen, foto löschen, delete, entfernen, papierkorb' });
const rotate = action('Fotos drehen', 'Dreht ein Foto bei jedem Druck auf SET weiter: 90°, 270°, 0°.', { man: '6_0120', tags: 'hochkant, rotieren, bilder drehen, bild drehen' });
const rotateMovie = action('Movie-Rot.info ändern', 'Ändert, welche Seite eines Movies am Handy oder Computer oben ist.', { man: '6_0130', tags: 'video drehen, hochkant video' });
const rating = menu('Bewertung', acts(
  ['Bilder auswählen', 'Einzelnen Bildern Sterne geben.'],
  ['Bereich auswählen', 'Mehrere aufeinanderfolgende Bilder gleich bewerten.'],
  ['Alle Bilder im Ordner', 'Bewertet einen ganzen Ordner.'],
  ['Alle Bilder auf Karte', 'Bewertet die ganze Karte.'],
), 'Vergibt ein bis fünf Sterne, um Favoriten später leichter zu finden.', { man: '6_0140', tags: 'sterne, rating, favoriten' });
const protectRated = menu('Schützen beim Bewerten', [
  choice('Schützen beim Bewerten', offOn, 'Schaltet die Funktion ein.', { via: 'direct' }),
  multi('Detaileinstellungen', '*^1 Stern|1 star ; *^2 Sterne|2 stars ; *^3 Sterne|3 stars ; *^4 Sterne|4 stars ; *^5 Sterne|5 stars', 'Mit INFO erreichbar: bei welchen Bewertungen der Schutz gesetzt wird.', { via: 'info' }),
], 'Schützt Bilder automatisch, sobald sie bewertet werden.', { man: '6_0150' });
const copy = menu('{still} Bildkopie', acts(
  ['Bildwahl', 'Einzelne Bilder kopieren.'], ['Bereich', 'Mehrere aufeinanderfolgende Bilder kopieren.'],
  ['Wahl{folder}', 'Einen Ordner kopieren.'], ['Alle Aufn.', 'Alle Bilder der Karte kopieren.'],
), 'Kopiert Bilder von einer Karte auf die andere.', { man: '6_0160', note: 'Zwei eingelegte Karten nötig. Movies dieser Kamera lassen sich nicht kopieren.', tags: 'karte kopieren, backup, sichern' });
const print = menu('Druckauftrag', [
  action('Bildwahl', 'Einzelne Bilder und Stückzahl für den Druck wählen.'),
  menu('Mehrere', acts(
    ['Bereich auswählen', 'Mehrere aufeinanderfolgende Bilder.'], ['Alle im Ordner markieren', 'Ganzer Ordner.'], ['Alle im Ordner löschen', 'Auftrag für den Ordner aufheben.'],
    ['Alle auf Karte markieren', 'Ganze Karte.'], ['Alle auf Karte löschen', 'Auftrag für die Karte aufheben.']), 'Viele Bilder auf einmal zum Druck vormerken.'),
  menu('Setup', [
    choice('Drucklayout', '*Standard ; Index ; Beide', 'Einzelbilder, Kontaktabzug oder beides.'),
    choice('Datum', offOn, 'Druckt das Aufnahmedatum mit.'),
    choice('Datei-Nr.', offOn, 'Druckt die Dateinummer mit.'),
  ], 'Angaben für den Ausdruck.'),
], 'Merkt Bilder für den Druck vor (DPOF).', { man: '6_0170', note: 'Nur JPEG. RAW, HEIF und Movies lassen sich nicht vormerken.', tags: 'dpof, drucken, drucker' });

const rawEdit = menu('RAW-Bildbearbeitung', [action('Bilder auswählen', 'Ein oder mehrere RAW-Bilder wählen, danach Helligkeit, Weißabgleich, Bildstil und mehr anpassen und als JPEG oder HEIF speichern.'), action('Bereich auswählen', 'Mehrere aufeinanderfolgende RAW-Bilder gemeinsam entwickeln.')],
  'Entwickelt RAW-Fotos in der Kamera zu JPEG oder HEIF. Das RAW bleibt unverändert.', { man: '6_0180', note: 'Nur für RAW- und CRAW-Fotos, nicht für RAW-Movies.', tags: 'raw entwickeln, raw konvertieren, raw zu jpeg' });
const creative = action('Kreativassistent', 'Wendet fertige Looks mit wenigen Reglern auf ein RAW an und speichert ein JPEG.', { man: '6_0190', tags: 'filter, bildfilter, filter auf foto, look, effekte' });
const quickRaw = choice('Schnelleinst. RAW-Verarbeit.', '*Kreativassistent ; RAW-Bildbearbeitung', 'Welche Art der RAW-Entwicklung die Taste Q bei der Wiedergabe anbietet.', { man: '6_0200', quiet: true });
const resize = action('Größe ändern', 'Speichert eine kleinere Kopie eines JPEG oder HEIF.', { man: '6_0210', tags: 'bild verkleinern, foto verkleinern, resize' });
const crop = action('Ausschnitt', 'Schneidet ein JPEG oder HEIF zu und speichert es als neues Bild. Neigung lässt sich um bis zu 10° korrigieren.', { man: '6_0220', tags: 'zuschneiden, zuschnitt, crop, begradigen' });
const heif = menu('Umwandlung HEIF→JPEG', acts(['Bilder auswählen', 'Einzelne HEIF-Bilder umwandeln.'], ['Bereich auswählen', 'Mehrere aufeinanderfolgende HEIF-Bilder umwandeln.']), 'Erzeugt aus HEIF-Bildern JPEG-Kopien.', { man: '6_0230', tags: 'heic in jpg, heif in jpg, konvertieren' });
const slideshow = menu('Diaschau', [
  menu('Einstellung', [
    choice('Anzeigedauer', '*1 Sek. ; 2 Sek. ; 3 Sek. ; 5 Sek. ; ~10 Sek.|10 sec. ; ~20 Sek.|20 sec.', 'Wie lange jedes Foto gezeigt wird.'),
    choice('Wiederholen', enable, 'Beginnt nach dem letzten Bild von vorn.', { tags: 'diashow endlos, endlosschleife' }),
  ], 'Tempo und Wiederholung.'),
  action('Start', 'Startet die Diaschau.'),
], 'Zeigt die Bilder der Karte nacheinander an.', { man: '6_0240', tags: 'slideshow, präsentation, diashow' });
const searchCond = menu('Suchkrit. f. Bilder festlegen', [
  action('Bewertung', 'Nur Bilder mit bestimmten Sternen.'), action('Datum', 'Nur Bilder eines Tages.'), action('Ordner', 'Nur Bilder eines Ordners.'), action('Schützen', 'Nur geschützte oder ungeschützte Bilder.'),
  action('Dateityp (1)', 'Nur Bilder einer Dateiart.', { tags: 'nur raw anzeigen, nur jpeg anzeigen, nur jpg anzeigen, nur fotos anzeigen, nur videos anzeigen, nur movies anzeigen' }), action('Dateityp (2)', 'Weitere Auswahl nach Dateiart.'),
], 'Filtert die Wiedergabe. Nur passende Bilder werden gezeigt und zum Beispiel gelöscht oder geschützt.', { man: '6_0250', tags: 'bilder suchen, filtern, bildsuche' });
const resume = choice('Anz.v. Betrachtet', '*Aktivieren = Beginnt beim zuletzt angesehenen Bild. ; Deaktiv. = Beginnt beim neuesten Bild.', 'Mit welchem Bild die Wiedergabe beginnt.', { man: '6_0260', tags: 'zuletzt angesehenes bild, zuletzt gesehenes bild' });
const magnify = menu('Vergrößerung', [
  choice('Vergrößerung(ca.)', '*~2x|2x ; ~4x|4x ; ~8x|8x ; ~10x|10x ; ~Tats. Größe|Actual size = Pixelgenau, ideal zur Schärfekontrolle. ; ~Wie letzte|Same as last', 'Startvergrößerung der Lupe.'),
  choice('Vergrößerte Position', 'Von Mitte ; *Vom Fokuspkt.', 'Wo die Lupe ansetzt.'),
  choice('Position halten', 'Aktivieren ; *Deaktiv.', 'Behält den Ausschnitt beim Blättern bei.', { tags: 'zoomposition beibehalten, zoom beim blättern' }),
], 'Wie stark und an welcher Stelle Bilder bei der Wiedergabe vergrößert werden.', { man: '6_0040', tags: 'zoom, lupe, schärfe prüfen, 100 prozent, reinzoomen' });

const infoScreens = menu('Auf d. Infobildschirm wiedergeb.', [
  multi('^Ansichten|Screens', Array.from({ length: 10 }, (_, i) => `*~Ansicht ${i + 1}|Screen ${i + 1}`).join(' ; '), 'Welche Ansichten die INFO-Taste bei der Wiedergabe durchschaltet.', { via: 'direct' }),
  choice('Histogramm', '*Helligkeit ; RGB', 'Mit INFO umschaltbar: Art des Histogramms.', { via: 'info' }),
], 'Bestimmt, welche Informationen bei der Wiedergabe angezeigt werden.', { man: '6_0270', tags: 'histogramm wiedergabe, bildinfos, exif' });
const highlight = choice('Überbelicht.warn.', disable, 'Lässt überbelichtete Bereiche bei der Wiedergabe blinken.', { man: '6_0280', tags: 'highlight alert, blinken, ausgefressene lichter, überbelichtung, blinkies' });
const afDisplay = choice('AF-Feldanzeige', disable, 'Zeigt bei der Wiedergabe in Rot, worauf scharf gestellt wurde.', { man: '6_0290', tags: 'fokuspunkt anzeigen, rotes feld' });
const grid = choice('Wiedergaberaster', '*Aus ; ~3x3{grid-3x3}|3x3{grid-3x3} ; ~6x4{grid-6x4}|6x4{grid-6x4} ; ~3x3+diag{grid-diag}|3x3+diag{grid-diag}', 'Hilfslinien bei der Wiedergabe.', { man: '6_0300', tags: 'gitter, raster' });
const playCount = choice('Movie Wg.-Zähler', '*Aufnahmezeit ; Timecode', 'Was bei der Movie-Wiedergabe als Zeit angezeigt wird.', { man: '6_0310', id: 'shared.movie-wg-zaehler' });

export const pages = [
  page('Dateifunktion', [protect, erase, rotate, rotateMovie, rating, protectRated]),
  page('Dateifunktion', [copy, print]),
  page('Bildverarbeitung', [rawEdit, creative, quickRaw, resize, crop, heif]),
  page('Wiederg.meth.', [slideshow, searchCond, resume, magnify]),
  page('Versch. Einst.', [infoScreens, highlight, afDisplay, grid, playCount]),
];
