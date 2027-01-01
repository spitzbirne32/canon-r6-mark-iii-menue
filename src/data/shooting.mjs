import { action, choice, info, menu, multi, page, range } from './dsl.mjs';

const onOff = 'Ein ; *Aus', offOn = '*Aus ; Ein', enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';

// ---------- Bildqualität und Größe ----------
const imageQuality = menu('Bildqualität', [
  choice('RAW|RAW', '*– ; {raw} = Volle Sensordaten für die Bearbeitung am Computer. ; {craw} = CRAW: kleinere Datei als RAW.', 'Wird mit dem Hauptwahlrad gewählt. „–“ speichert kein RAW.', { via: 'direct' }),
  choice('^JPEG/HEIF|JPEG/HEIF', '– ; *{fine}L = 32,3 Megapixel, feine Kompression. ; {normal}L = 32,3 Megapixel, stärkere Kompression. ; {fine}M ; {normal}M ; {fine}S1 ; {normal}S1 ; ~S2|S2 = Kleinste Bildgröße.', 'Wird mit Schnellwahlrad 1 gewählt. Bei eingeschaltetem HDR PQ entsteht statt JPEG eine HEIF-Datei.', { via: 'direct' }),
], 'Legt Dateiformat, Pixelanzahl und Kompression der Fotos fest. RAW und JPEG/HEIF lassen sich einzeln oder zusammen aufnehmen.', { man: '4_0070', tags: 'raw, craw, jpeg, jpg, heif, heic, auflösung, megapixel, dateiformat, bildgröße, foto format' });

const dualPixelRaw = choice('Dual Pixel RAW', disable, 'Speichert im RAW zusätzliche Informationen aus den geteilten Pixeln, die sich später in der Canon-Software auswerten lassen.',
  { man: '4_0080', note: 'Wirkt nur bei Aufnahme in RAW oder CRAW. Nicht zusammen mit schnellen Reihenaufnahmen, elektronischem Verschluss, Mehrfachbelichtung, Fokus-Bracketing oder HDR-Modus.', tags: 'dpraw, schärfe nachträglich' });

const cropAspect = menu('{still}Ausschnitt-/Seitenverhältnis', [
  choice('^Format|Format', '*Vollformat = Ganze Sensorfläche, 3:2. ; 1,6x (Ausschnitt) = Mittlerer Bereich wie bei einer APS-C-Kamera. ; 1:1 (Seitenverhältnis) = Quadrat ; 4:3 (Seitenverhältnis) ; 16:9 (Seitenverhältnis)', 'Auswahl von Bildausschnitt oder Seitenverhältnis.', { via: 'direct' }),
  choice('Aufnahmebereich', '*Maskiert = Bereich außerhalb wird schwarz. ; Umrandet = Bereich außerhalb bleibt sichtbar, der Bildrand wird als Linie gezeigt.', 'Mit INFO erreichbar: bestimmt, wie der nicht aufgenommene Bereich angezeigt wird.', { via: 'info', tags: 'hilfslinien seitenverhältnis, bildrand anzeigen' }),
], 'Wählt, welcher Teil des Sensors aufgenommen wird: Vollformat, 1,6-facher Ausschnitt oder ein anderes Seitenverhältnis.',
  { man: '4_0110', note: 'Mit RF-S- und EF-S-Objektiven gilt automatisch der 1,6-fache Ausschnitt.', tags: 'crop, aps-c, quadratisch, 16:9, 4:3, 1:1, bildformat, zuschneiden, zuschnitt, aspect ratio' });

const teleconverter = choice('Digital-Telekonv.', '*Aus ; ~2.0x|2.0x ; ~4.0x|4.0x', 'Vergrößert die Bildmitte digital auf das Zwei- oder Vierfache. Stärkere Vergrößerung mindert die Bildqualität.',
  { man: '4_0130', note: 'Nicht mit RAW-Aufnahme. Beim 1,6-fachen Ausschnitt gelten andere Stufen.', tags: 'digitalzoom foto, telekonverter, vergrößerung, zoom, mehr brennweite, brennweite verlängern' });

// ---------- Belichtung ----------
const aeb = menu('Beli.korr./AEB', [
  range('^Belichtungskorrektur|Exposure compensation', [-3, 3, 0, 1 / 3], 'Mit Schnellwahlrad 1 dunkler oder heller stellen.', { unit: 'Stufen', via: 'direct', main: true }),
  range('^AEB-Bereich|AEB range', [0, 3, 0, 1 / 3], 'Mit dem Hauptwahlrad den Abstand der Belichtungsreihe festlegen. 0 bedeutet keine Reihe.', { unit: '± Stufen', via: 'direct' }),
], 'Hellt Fotos auf oder dunkelt sie ab (bis ±3 Stufen) und stellt Belichtungsreihen ein, bei denen dasselbe Motiv unterschiedlich hell aufgenommen wird.',
  { man: '4_0160', tags: 'belichtungskorrektur, belichtungsreihe, bracketing, aeb, heller, dunkler, ev' });

const isoStill = menu('{still}ISO-Empfindl. Einstellungen', [
  choice('ISO-Empfindlichk.', '*~Automatisch|Auto ; ~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; ~25600|25600 ; ~51200|51200 ; ~64000|64000', 'Fester ISO-Wert oder Automatik. Hier in ganzen Stufen, auf der Kamera auch in Dritteln.', { tags: 'iso einstellen' }),
  menu('ISO-Bereich', [
    choice('Minimum', '~L(50)|L(50) ; *~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; ~25600|25600 ; ~51200|51200', 'Kleinster Wert, der manuell gewählt werden kann.', { via: 'direct' }),
    choice('Maximum', '~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; ~25600|25600 ; ~51200|51200 ; *~64000|64000 ; ~H(102400)|H(102400)', 'Größter Wert, der manuell gewählt werden kann. H erweitert den Bereich.', { via: 'direct' }),
  ], 'Grenzen für die manuell einstellbaren ISO-Werte. Standard ist 100 bis 64000, erweiterbar auf 50 und 102400.', { tags: 'iso erweitern, höchste iso, iso 50, iso 102400' }),
  menu('Auto-Bereich', [
    choice('Minimum', '*~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; ~25600|25600 ; ~51200|51200', 'Untere Grenze der ISO-Automatik.', { via: 'direct' }),
    choice('Maximum', '~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; *~12800|12800 ; ~25600|25600 ; ~51200|51200 ; ~64000|64000', 'Obere Grenze der ISO-Automatik. Ein kleinerer Wert hält das Rauschen niedrig.', { tags: 'auto iso limit, max iso', via: 'direct' }),
  ], 'Grenzen, in denen die ISO-Automatik wählen darf. Standard ist 100 bis 12800.', { tags: 'auto iso, iso automatik begrenzen, iso limit' }),
  menu('Längste Verschl.zeit', [
    range('Auto', [-3, 3, 0], 'Kamera richtet sich nach der Brennweite; hier lässt sie sich langsamer (−) oder schneller (+) einstellen.', { unit: 'Stufen' }),
    choice('Manuell', '~1/8000|1/8000 ; ~1/4000|1/4000 ; ~1/2000|1/2000 ; ~1/1000|1/1000 ; ~1/500|1/500 ; ~1/250|1/250 ; *~1/125|1/125 ; ~1/60|1/60 ; ~1/30|1/30 ; ~1/15|1/15 ; ~1/8|1/8 ; ~1/4|1/4 ; ~0"5|0"5 ; ~1"|1"', 'Feste Grenze: Bei ISO-Automatik wird möglichst nicht länger belichtet als hier eingestellt.', { note: 'Der vorgewählte Wert ist ein Beispiel; das Handbuch nennt keinen Standardwert.' }),
  ], 'Verhindert, dass bei ISO-Automatik in P und Av zu lange Verschlusszeiten entstehen.', { tags: 'mindestverschlusszeit, minimale verschlusszeit, längste belichtungszeit, min shutter speed' }),
], 'Alle ISO-Einstellungen für Fotos: Wert, erlaubter Bereich, Grenzen der Automatik und längste Verschlusszeit.', { man: '4_0180', tags: 'iso, auto iso, iso auto, iso automatik, lichtempfindlichkeit, rauschen' });

const antiFlicker = choice('Anti-Flacker-Aufn', disable, 'Löst bei flackerndem Kunstlicht in Momenten aus, in denen das Flackern Helligkeit und Farbe weniger stört.', { man: '4_0210', note: 'Für 100 oder 120 Hz Flackern (übliche Leuchtstofflampen). Gegen schnell flackernde LED hilft die HF-Anti-Flacker-Aufnahme.', tags: 'flimmern, flackern, kunstlicht, leuchtstoffröhre, sporthalle, banding' });

const hfAntiFlicker = menu('HF-Anti-Flacker-Aufnahme', [
  choice('HF-Anti-Flacker-Aufnahme', disable, 'Erlaubt sehr feine Schritte der Verschlusszeit, damit Streifen durch LED-Licht verschwinden.'),
  action('Empf. Tv-Einst.', 'Kamera misst das Licht und schlägt eine passende Verschlusszeit vor.'),
  action('Manuelle Einstellung', 'Verschlusszeit selbst fein einstellen, von 1/50,0 bis 1/8192,0 Sekunde.'),
], 'Vermeidet Streifen und Helligkeitsschwankungen bei schnell flackernden Lichtquellen wie LED-Wänden.', { man: '4_0220', note: 'Nur in den Modi Tv und M wählbar, sonst abgeblendet.', tags: 'led, banding, streifen, flackern, flimmern, led wand, hochfrequent' });

// ---------- Blitz ----------
const flash = menu('Steuerung externes Speedlite', [
  choice('Blitzzündung', enable, 'Schaltet den Aufsteckblitz ein oder aus. Bei „Deaktiv.“ bleibt nur das AF-Hilfslicht des Blitzes nutzbar.', { tags: 'blitz ausschalten, blitz aus' }),
  choice('E-TTL-Balance', 'Prior. Umgebung = Weniger Blitz, natürliche Lichtstimmung. ; *Standard ; Priorität Blitz = Blitz ist Hauptlicht, weniger Schatten.', 'Verhältnis zwischen Umgebungslicht und Blitz.'),
  choice('E-TTL II Mess.', '*Mehrf (Gesicht) ; Mehrfeld ; Integral = Mittelt über das ganze Bild.', 'Messverfahren für die automatische Blitzbelichtung.'),
  choice('Kontin.Blitzstrg', '*E-TTL jede Aufn. = Für jedes Bild der Serie neu messen. ; E-TTL 1. Aufn. = Nur vor dem ersten Bild messen, gut bei unverändertem Ausschnitt.', 'Blitzmessung bei Reihenaufnahmen.'),
  choice('Geschw.-Prior. synch.', disable, 'Erlaubt eine kürzere Synchronzeit als sonst: 1/320 Sekunde bei Vollformat, 1/400 beim 1,6-fachen Ausschnitt.', { note: 'Wirkt nicht beim Auslöser-Modus „Mechanisch“. Nur mit Blitzgeräten, die diese Funktion unterstützen, im Blitzmodus E-TTL II und bei manchen auch bei manuellem Blitz.', tags: 'blitzsynchronzeit' }),
  choice('Langzeitsyncr.', '1/250-30Sek. automatisch = Hintergrund wird mitbelichtet, Stativ sinnvoll. ; *1/250-1/60Sek. automatisch = Verhindert Verwackeln. ; 1/250 Sek. (fest) = Immer kürzeste Synchronzeit.', 'Verschlusszeit bei Blitzaufnahmen in Av und P.', { tags: 'blitzsynchronzeit, synchronzeit, slow sync' }),
  menu('Blitzfunktion Einstellungen', [
    choice('Blitzmodus', '*E-TTL II-Blitzmessung = Automatische Blitzleistung. ; Manueller Blitz ; ~MULTI (Stroboskopblitz)|MULTI (Stroboscopic flash)', 'Betriebsart des Blitzes. Je nach Blitzgerät kommen weitere Modi dazu.', { partial: true }),
    choice('Drahtlosfunktionen', '*~Drahtlos: Aus|Wireless:Off ; ~Drahtlos: Funk|Wireless: Radio ; ~Drahtlos: Optisch|Wireless: Optical', 'Entfesselt blitzen per Funk oder Lichtsignal.', { tags: 'entfesselt blitzen, master, slave' }),
    choice('~Zoomblitz|Flash zoom', '*~AUTO|AUTO ; ~20mm|20mm ; ~24mm|24mm ; ~28mm|28mm ; ~35mm|35mm ; ~50mm|50mm ; ~70mm|70mm ; ~80mm|80mm ; ~105mm|105mm ; ~135mm|135mm ; ~200mm|200mm', 'Leuchtwinkel des Blitzreflektors.', { tags: 'leuchtwinkel, blitzzoom' }),
    choice('Verschluss-Synchronisation', '*~Synchronisation 1. Verschluss|First-curtain synchronization ; ~Synchronisation 2. Verschluss|Second-curtain synchronization = Lichtspuren liegen hinter dem Motiv. ; Hi-Speed-Synchronisation = Blitzen mit kürzeren Zeiten als der Synchronzeit.', 'Zeitpunkt der Blitzzündung.', { tags: 'hss, high speed sync, zweiter vorhang, kurzzeitsynchronisation' }),
    range('Blitzbelichtungskorrektur', [-3, 3, 0, 1 / 3], 'Blitz stärker oder schwächer stellen, ohne die übrige Belichtung zu ändern.', { unit: 'Stufen' }),
    range('Blitzbelichtungs-Bracketing', [0, 3, 0, 1 / 3], 'Drei Aufnahmen mit unterschiedlicher Blitzleistung.', { unit: '± Stufen' }),
  ], 'Einstellungen des aufgesteckten Blitzgeräts. Anzeige und Umfang hängen vom Blitz ab.', { note: 'Nur sichtbar, wenn ein passendes Speedlite aufgesteckt und eingeschaltet ist.' }),
  action('Blitz C.Fn Einstellungen', 'Individualfunktionen des Speedlite. Inhalt hängt vom Blitzgerät ab.', { note: 'Nur mit eingeschaltetem Speedlite.' }),
  menu('Einstell. löschen', [
    action('Blitzeinstellungen löschen', 'Setzt die Blitzfunktionen auf Standard zurück.'),
    action('Alle Speedlite C.Fn´s lösch.', 'Setzt die Individualfunktionen des Blitzes zurück.'),
  ], 'Blitzeinstellungen zurücksetzen.'),
], 'Alle Einstellungen für einen aufgesteckten Canon-Blitz.', { man: '4_0820', tags: 'blitz, speedlite, aufsteckblitz, flash, ettl, hss' });

const metering = choice('Messmethode', '*Mehrfeldmessung = Universell, auch für Motive im Gegenlicht. ; Selektivmessung = Misst einen kleinen Bereich in der Bildmitte. ; Spotmessung = Misst einen sehr kleinen Punkt in der Mitte. ; Mittenbetonte Messung = Mittelt das ganze Bild, die Mitte zählt stärker.',
  'Bestimmt, welcher Bereich des Bildes für die automatische Belichtung zählt.', { man: '4_0230', tags: 'belichtungsmessung, spotmessung, messfeld' });

const detectPriorityAe = choice('Erkenn. Prio. AE während AF', 'Deaktiv. ; *Aktivieren', 'Belichtet bevorzugt auf das erkannte Motiv, zum Beispiel ein Gesicht.', { man: '4_0240', note: 'Bei Fotos nur mit Mehrfeldmessung.', tags: 'gesicht belichten, belichtung gesicht' });

// ---------- Farbe ----------
const styleDetails = [
  menu('Schärfe', [
    range('Stärke', [0, 7, 4], 'Wie stark Konturen betont werden.'),
    range('Feinheit', [1, 5, 2], 'Wie fein die Konturen sind, die geschärft werden. Kleiner Wert = feiner.', { note: 'Nicht für Movies.' }),
    range('Schwelle', [1, 5, 4], 'Ab welchem Kontrast eine Kontur geschärft wird.', { note: 'Nicht für Movies.' }),
  ], 'Drei Regler für die Konturenschärfe. Standardwerte hängen vom Bildstil ab.'),
  range('Kontrast', [-4, 4, 0], 'Unterschied zwischen hellen und dunklen Bereichen.'),
  range('Farbsättigung', [-4, 4, 0], 'Wie kräftig Farben wirken.'),
  range('Farbton', [-4, 4, 0], 'Hauttöne: Minus wirkt rötlicher, Plus gelblicher.'),
  choice('Filtereffekt', '*N:Kein ; Ye:Gelb ; Or:Orange ; R:Rot ; G:Grün', 'Wirkt wie ein Farbfilter vor dem Objektiv bei Schwarzweiß.', { note: 'Nur beim Bildstil Monochrom.' }),
  choice('Tonungseffekt', '*N:Kein ; S:Sepia ; B:Blau ; P:Violett ; G:Grün', 'Färbt Schwarzweißbilder ein.', { note: 'Nur beim Bildstil Monochrom.' }),
];

const cpParam = (name, min, max, def, desc) => range(name, [min, max, def], desc);
const cpNote = { note: 'Das Handbuch nennt für diesen Wert keinen Standard; hier steht die Mitte.' };
const cpArea = area => [
  range(`Area ${area} Setting Phase`, [0, 31, 16], `Farbphase des Bereichs ${area}.`, cpNote),
  range(`Area ${area} Setting Chroma`, [0, 31, 16], `Farbsättigung des Bereichs ${area}.`, cpNote),
  range(`Area ${area} Setting Area`, [0, 31, 16], `Farbumfang des Bereichs ${area}.`, cpNote),
  range(`Area ${area} Setting Y Level`, [0, 31, 16], `Helligkeit des Bereichs ${area}.`, cpNote),
  cpParam(`Area ${area} Revision Level`, -50, 50, 0, `Korrektur der Farbsättigung im Bereich ${area}.`),
  cpParam(`Area ${area} Revision Phase`, -18, 18, 0, `Korrektur der Farbphase im Bereich ${area}.`),
];
const customPictureEdit = menu('Datei {CP} bearb.', [
  action('Umbenennen', 'Gibt der Datei einen eigenen Namen.'),
  choice('Schützen', 'Schutz aufh. ; *Schützen', 'Geschützte Dateien lassen sich nicht ändern. Zum Bearbeiten erst den Schutz aufheben.'),
  action('Zurücksetzen', 'Setzt die gewählte Datei auf den Auslieferungszustand zurück.'),
  choice('Gamma/Color Space', '*Canon 709 / BT.709 ; BT.709 Standard / BT.709 ; Canon Log 2 / C.Gamut ; Canon Log 3 / C.Gamut ; PQ / BT.2020 ; HLG / BT.2020', 'Gammakurve und Farbraum. Log-Kurven brauchen eine Farbkorrektur im Schnittprogramm.', { partial: true, tags: 'clog, c-log, c.log 2, c.log 3, log, gamma' }),
  choice('Color Matrix', '*Neutral = Originalgetreu. ; Production Camera = Filmisch. ; Video = Kontrastreich wie im Fernsehen.', 'Grundcharakter der Farben.'),
  choice('Look-Datei', '*Aus ; Ein', 'Wendet eine registrierte LUT auf das Bild an.', { tags: 'lut, cube, look' }),
  menu('Look File einrichten', [
    action('Registr.', 'Lädt eine LUT im Format .cube von der Karte.'),
    action('Löschen', 'Entfernt die registrierte LUT.'),
  ], 'LUT-Dateien auf die Kamera holen.', { tags: 'lut laden, lut importieren, cube' }),
  choice('HLG Color', '*BT.2100 ; Vivid = Farben nach der „traditional color“ aus ITU-R BT.2390.', 'Farbwiedergabe bei HLG.', { note: 'Nur bei HLG mit BT.2020.' }),
  menu('Black', ['Master Pedestal', 'Master Black Red', 'Master Black Green', 'Master Black Blue'].map((n, i) => cpParam(n, -50, 50, 0, i ? 'Gleicht einen Farbstich im Schwarz aus.' : 'Hebt oder senkt den Schwarzwert.')), 'Schwarzwert.', { note: 'Nicht bei Canon Log 3.' }),
  menu('Black Gamma', [cpParam('Level', -50, 50, 0, 'Höhe der unteren Gammakurve.'), cpParam('Range', -20, 50, 0, 'Breite des Bereichs um den Punkt.'), range('Point', [-20, 50, 0], 'Lage des Scheitelpunkts.', { note: 'Zahlenbereich im Handbuch nicht eindeutig angegeben.' })], 'Formt die Gammakurve in den Schatten.', { note: 'Nur bei BT.709 Standard.' }),
  menu('Low Key Saturation', [choice('Activate', '*~Off|Off ; ~On|On', 'Schaltet die Anpassung ein.'), cpParam('Level', -50, 50, 0, 'Stärke der Anpassung.')], 'Farbsättigung in dunklen Bereichen.'),
  menu('Knee', [choice('Activate', '~Off|Off ; *~On|On', 'Schaltet die Anpassung ein.'), cpParam('Slope', -35, 50, 0, 'Neigung oberhalb des Kniepunkts.'), range('Point', [50, 109, 80], 'Lage des Kniepunkts.', cpNote), cpParam('Saturation', -10, 10, 0, 'Farbsättigung in hellen Bereichen.')], 'Bewahrt Zeichnung in den Lichtern.', { note: 'Nur bei BT.709 Standard.' }),
  menu('Sharpness', [cpParam('Level', -10, 50, 0, 'Stärke der Kantenschärfe.'), cpParam('Detail Frequency', -8, 8, 0, 'Feinheit der geschärften Kanten.'), cpParam('Coring Level', -30, 50, 0, 'Unterdrückt das Schärfen von Rauschen.'), cpParam('Limit', -50, 50, 0, 'Begrenzt die Kantenschärfung.')], 'Schärfe des Videobilds.'),
  menu('Noise Reduction', [choice('Automatic', '~Off|Off ; *~On|On', 'Kamera regelt die Rauschminderung selbst.'), range('Spatial Filter', [0, 12, 0], 'Weichzeichnender Rauschfilter, 0 = aus.'), range('Frame Correlation', [0, 3, 0], 'Vergleicht aufeinanderfolgende Bilder, 0 = aus. Bewegte Motive können nachziehen.')], 'Rauschminderung im Video.'),
  menu('Skin Detail', [choice('Effect Level', '*~Off|Off ; ~Low|Low ; ~Middle|Middle ; ~High|High', 'Stärke der Hautglättung.'), cpParam('Hue', -16, 16, 0, 'Farbton der erkannten Haut.'), ...[['Chroma', 'Sättigung'], ['Area', 'Farbumfang'], ['Y Level', 'Helligkeit']].map(([n, what]) => range(n, [0, 31, 16], `${what} des Hauttons, der erkannt werden soll.`, cpNote))], 'Glättet Haut im Video.', { tags: 'hautglättung video, beauty' }),
  menu('Color Matrix Tuning', [cpParam('Gain', -50, 50, 0, 'Farbintensität.'), cpParam('Phase', -18, 18, 0, 'Farbton insgesamt.'), ...['R-G', 'R-B', 'G-R', 'G-B', 'B-R', 'B-G'].map(n => cpParam(n, -50, 50, 0, 'Verschiebt einzelne Farbtöne gegeneinander.'))], 'Feinabstimmung der Farben.'),
  menu('Color Correction', [choice('Select Area', '*~Off|Off ; ~Area A|Area A ; ~Area B|Area B ; ~Area A&B|Area A&B', 'Welche Farbbereiche korrigiert werden.'), ...cpArea('A'), ...cpArea('B')], 'Korrigiert gezielt zwei Farbbereiche.'),
  menu('Other Functions', [choice('Over 100%', '*Through = Unverändert ausgeben. ; Press = Auf 100 % stauchen. ; Clip = Abschneiden.', 'Umgang mit Signalen über 100 %.')], 'Weitere Signalverarbeitung.', { note: 'Nur bei BT.709 Standard.' }),
], 'Alle Bildparameter der gewählten Custom-Picture-Datei. Die Bezeichnungen sind auf der Kamera auch im deutschen Menü englisch.', { note: 'Geschützte Dateien erst über „Schützen“ freigeben. Das Handbuch zeigt C1 bis C4 mit Schutzsymbol.' });

const cpFiles = ['C1: Canon 709', 'C2: Canon Log 2', 'C3: Canon Log 3', 'C4: PQ', 'C5: HLG', 'C6: BT.709 Standard', ...Array.from({ length: 14 }, (_, i) => `C${i + 7}: User${String(i + 7).padStart(2, '0')}`)]
  .map((name, i) => `${i ? '' : '*'}~${name}|${name}`).join(' ; ');
const colorMode = menu('Farbmodus', [
  menu('Bildstil', [
    choice('~Bildstil|Picture Style', '*Auto = Passt den Look an die Szene an. ; Standard ; Porträt = Weiche Haut. ; Landschaft = Kräftiges Blau und Grün. ; Feindetail ; Neutral = Zurückhaltend, gut zum Bearbeiten. ; Natürlich ; Monochrom = Schwarzweiß. ; Anw. Def. 1 ; ~Anw. Def. 2|User Def. 2 ; Anw. Def. 3', 'Grundlook für Fotos und Movies.', { id: 'shooting.farbmodus.bildstil.stil', tags: 'schwarzweiß, schwarz weiß, sw, look', via: 'direct' }),
    menu('Detaileinst.', styleDetails, 'Mit INFO erreichbar: Schärfe, Kontrast, Sättigung und Farbton des gewählten Bildstils.', { tags: 'schärfe, kontrast, sättigung', via: 'info' }),
  ], 'Fertige Looks, die sich im Detail anpassen lassen.', { enter: 'info', tags: 'picture style, picture styles, fotostil' }),
  menu('Farbfilter', [
    choice('~Farbfilter|Color filter', '*StoryTeal&Orange ; StoryMagenta ; StoryBlue ; PaleTeal&Orange ; RetroGreen ; Sepiatone ; AccentRed ; TastyWarm ; TastyCool ; BrightAmber ; BrightWhite ; ClearLightBlue ; ClearPurple ; ClearAmber', '14 vorgefertigte Farbstimmungen.', { id: 'shooting.farbmodus.farbfilter.filter', via: 'direct' }),
  ], 'Stilisierte Farbstimmungen für Fotos und Movies.', { enter: 'info', tags: 'filter, look, teal orange' }),
  menu('Custom Picture', [
    choice('Datei {CP} auswählen', cpFiles, 'Sechs Vorgaben (Canon 709, Canon Log 2 und 3, PQ, HLG, BT.709) und 14 freie Plätze.', { tags: 'clog, c-log, canon log, log, hlg, pq' }),
    customPictureEdit,
    menu('Datei {CP} speichern', [action('Auf Karte speichern', 'Schreibt die Datei auf die Speicherkarte.'), action('Von Karte laden', 'Lädt eine Custom-Picture-Datei von der Karte.')], 'Einstellungen sichern oder auf eine andere R6 Mark III übertragen.'),
    info('Status', 'Zeigt die Einstellungen der gewählten Datei.'),
  ], 'Bildeinstellungen wie bei Canons Cinema-Kameras, einschließlich Canon Log 2 und 3.', { enter: 'info', tags: 'clog, c-log, canon log, canon log 2, canon log 3, log, cinema, color grading' }),
], 'Wählt, wie Farben entstehen: über Bildstil, Farbfilter oder Custom Picture. INFO öffnet die Details der gewählten Art.', { man: '4_0260', tags: 'bildstil, picture style, farbfilter, custom picture, canon log, c-log, log, look, schwarzweiß' });

const colorSpace = choice('Farbraum', '*sRGB ; Adobe RGB = Größerer Farbumfang für Druckvorstufe, wirkt ohne Farbmanagement blass.', 'Umfang der darstellbaren Farben in JPEG-Fotos.', { man: '4_0270', tags: 'srgb, adobe rgb' });
const clarity = range('Klarheit', [-4, 4, 0], 'Kontrast an Kanten: Minus wirkt weicher, Plus knackiger.', { man: '4_0280', tags: 'clarity, mikrokontrast' });
const hdrPq = choice('{pic-style}HDR-Aufnahme (PQ)', '*Deaktiv. ; HDR PQ', 'Nimmt Fotos und Movies mit PQ-Gammakurve für HDR-Bildschirme auf.', { man: '4_0290', note: 'Bei Movies nicht mit XF-AVC S YCC420 8 bit.', tags: 'hdr, pq, heif' });
const limitBrightness = desc => choice('Limit max.Helligk.', '*Deaktiv. ; 1000 Nits', desc, { note: 'Nur bei eingeschaltetem HDR PQ.' });

const dynOnly = { note: 'Nur bei „Dyn. Bereich“.' };
const hdrMode = menu('{hdr-mode}HDR-Modus', [
  choice('{hdr-mode}HDR-Mod.-Aufn.', '*Aus ; Beweg. Motiv = Für Motive in Bewegung. ; Dyn. Bereich = Für Landschaft und Stillleben, verbindet drei verschieden helle Aufnahmen.', 'Art der HDR-Aufnahme.', { main: true }),
  choice('Dynamikbereich', '*Autom. = Richtet sich nach dem Motiv.', 'Wie stark der Dynamikumfang erweitert wird.', { ...dynOnly, partial: true }),
  limitBrightness('Begrenzt die maximale Helligkeit auf etwa 1000 Nits.'),
  choice('HDR fortsetzen', '*Nur 1 Aufn. = Danach schaltet sich HDR ab. ; Jede Aufn.', 'HDR für ein Bild oder dauerhaft.', dynOnly),
  choice('Auto Bildabgleich', enable, 'Richtet freihändig aufgenommene Bilder aneinander aus.', dynOnly),
  choice('Quellbild. speich', 'Alle Bilder ; *Nur HDR-Bld.', 'Ob die Einzelbilder ebenfalls gespeichert werden.', dynOnly),
], 'Verbindet mehrere Belichtungen zu einem Foto mit mehr Zeichnung in Lichtern und Schatten.', { man: '4_0310', note: 'Nicht zusammen mit Dual Pixel RAW und einigen anderen Funktionen.', tags: 'hdr, dynamikumfang' });

const hdrMovie = menu('{hdr-movie-shooting}HDR-Movie-Modus', [
  choice('HDR-Movie-Aufn.', disable, 'Schaltet HDR-Movies ein.', { main: true }),
  choice('Schattenausgleich', '^OFF|OFF ; *~Standard|Standard ; ^Hoch|High', 'Hellt dunkle Bereiche auf.'),
  range('Farbsättigung', [0, 4, 0], 'Gesamte Farbintensität.'),
  limitBrightness('Begrenzt die maximale Helligkeit auf etwa 1000 Nits.'),
], 'Movies mit erhaltener Zeichnung in kontrastreichen Szenen.', { man: '4_0300', note: 'ISO wird dabei automatisch zwischen 400 und 12800 gewählt.', tags: 'hdr video, dynamikumfang' });

const alo = menu('Autom. Belichtungsoptimierung', [
  choice('~Stärke|Level', 'Deaktiv. ; Gering ; *Standard ; ~Stark|High', 'Stärke der Korrektur.', { id: 'shooting.alo.staerke', via: 'direct' }),
  choice('~Deakt. im Modus: M o. B|Disabled in M or B modes', '~Nein|No ; *~Ja|Yes', 'Mit INFO umschaltbar: schaltet die Optimierung in M und B automatisch ab.', { via: 'info' }),
], 'Korrigiert zu dunkle Bilder und Bilder mit zu geringem oder zu hohem Kontrast automatisch.', { man: '4_0320', tags: 'alo, auto lighting optimizer, schatten aufhellen', id: 'shooting.alo' });

const highlightTone = menu('Tonwert Priorität', [
  choice('~Tonwert Priorität|Highlight tone priority', '*Deaktiv. ; Aktivieren = D+ ; Erweitert = D+2, noch stärker.', 'Stärke des Lichterschutzes.', { id: 'shooting.tonwert.stufe', via: 'direct' }),
  choice('~Für HDR PQ: D+ verwend.|For HDR PQ, use D+', '~Nein|No ; *~Ja|Yes', 'Nutzt D+ automatisch bei HDR PQ.', { via: 'quick' }),
], 'Bewahrt Zeichnung in hellen Bereichen, zum Beispiel in Wolken oder Hochzeitskleidern.', { man: '4_0330', note: 'Kleinster ISO-Wert ist dann 200.', tags: 'htp, lichter schützen, ausgefressene lichter, d+', id: 'shooting.tonwert' });

// ---------- Weißabgleich und Korrekturen ----------
const wbOptions = '*Auto: Priorität Umgeb. = Behält warmes Kunstlicht etwas bei. ; Auto: Priorität Weiß = Neutrales Weiß auch bei Kunstlicht. ; Tageslicht = ca. 5200 K ; Schatten = ca. 7000 K ; Wolkig = ca. 6000 K ; Kunstlicht = ca. 3200 K ; Leuchtstoff = ca. 4000 K ; ~Blitz|Flash = Richtet sich nach dem Blitzgerät. ; ~Manuell|Custom = Nutzt das mit „Custom WB“ gemessene Weiß. ; ~Farbtemperatur1|Color temp1 = 2500–10000 K ; ~Farbtemperatur2|Color temp2 = 2500–10000 K ; ~Farbtemperatur3|Color temp3 = 2500–10000 K ; ~Farbtemperatur4|Color temp4 = 2500–10000 K';
const whiteBalance = choice('Weißabgleich', wbOptions, 'Gleicht die Lichtfarbe aus, damit Weiß weiß wirkt.', { tags: 'awb, kelvin, farbtemperatur, lichtfarbe', main: true });
const customWb = action('Custom WB', 'Foto einer weißen oder grauen Fläche wählen; die Kamera übernimmt daraus den Weißabgleich.', { tags: 'manueller weißabgleich, graukarte' });
const wbShift = [
  range('^Verschiebung B–A|Shift B–A', [-9, 9, 0], 'Blau (B) oder Bernstein (A) betonen.', { via: 'direct' }),
  range('^Verschiebung M–G|Shift M–G', [-9, 9, 0], 'Magenta (M) oder Grün (G) betonen.', { via: 'direct' }),
];
const wbExtra = { man: '4_0340', tags: 'wb, awb, kelvin, farbtemperatur, farbstich, graukarte, manueller weißabgleich' };
const wbStill = menu('Weißabgleich-Einstellung', [whiteBalance, customWb,
  menu('WB-Korr.einst.', [...wbShift, range('^Bracketing|Bracketing', [0, 3, 0], 'Drei Bilder mit verschiedener Farbabstimmung aus einer Aufnahme.', { via: 'direct' })], 'Feinkorrektur und Weißabgleichsreihe.', { man: '4_0350' }),
], 'Alles rund um den Weißabgleich: Voreinstellungen, Messung einer weißen Fläche und Feinkorrektur.', wbExtra);
const wbMovie = menu('Weißabgleich-Einstellung', [whiteBalance, customWb,
  menu('WB-Korrektur', wbShift, 'Feinkorrektur für Movies.', { man: '4_0350' }),
  choice('Shockless WB', offOn, 'Blendet sanft über, wenn der Weißabgleich während der Aufnahme geändert wird.'),
  choice('AWB-Reaktion', 'Niedrig ; *Normal ; Hoch', 'Wie schnell der automatische Weißabgleich beim Filmen folgt.'),
], 'Weißabgleich für Movies, dazu sanfte Übergänge und Tempo der Automatik.', wbExtra);

const dloOff = { note: 'Nur sichtbar, wenn die digitale Objektivoptimierung aus ist.' };
const lensCorrection = still => menu('ObjektivAberrationskorrektur', [
  choice('Vignettierungskorr.', enable, 'Hellt abgedunkelte Bildecken auf.', { tags: 'vignette, dunkle ecken' }),
  choice('Verzeichnungskorr.', disable, 'Begradigt gebogene Linien. Der Bildausschnitt kann etwas kleiner werden.', { tags: 'verzerrung, distortion' }),
  still
    ? choice('Dig. Objektivoptimierung', 'Deaktiv. ; *Standard ; Hoch = Stärker, dafür langsamer.', 'Rechnet Abbildungsfehler, Beugung und den Einfluss des Tiefpassfilters heraus.', { tags: 'dlo' })
    : choice('Focus-Breathing-Korrektur', disable, 'Hält den Bildausschnitt konstant, wenn sich der Fokus verlagert.', { note: 'Erfordert eingeschaltete Verzeichnungskorrektur und ein unterstütztes Objektiv.', tags: 'focus breathing, fokus atmen' }),
  choice('Farbfehlerkorrektur', enable, 'Entfernt Farbsäume an Kanten.', { ...(still && dloOff), tags: 'farbsaum, chromatische aberration, farbsäume' }),
  choice('Beugungskorrektur', enable, 'Gewinnt bei stark geschlossener Blende Schärfe zurück.', { ...(still && dloOff) }),
], 'Gleicht typische Objektivfehler in der Kamera aus.', { man: '4_0360', tags: 'vignettierung, verzeichnung, objektivkorrektur, dlo' });

const longNoise = choice('Rauschred. bei Langzeitbel.', '*Deaktiv. ; Autom. = Nur wenn Rauschen erkannt wird. ; Aktivieren = Immer ab 1 Sekunde.', 'Vermindert Bildrauschen bei Belichtungen ab 1 Sekunde. Die Verarbeitung dauert etwa so lange wie die Belichtung.', { man: '4_0370', tags: 'bildrauschen, rauschen bei langzeitbelichtung, dunkelbild, hot pixel, astro, nachtaufnahme' });
const highIso = choice('High ISO Rauschreduzierung', 'Deaktiv. ; Gering ; *Standard ; ~Stark|High', 'Mindert Rauschen, vor allem bei hohen ISO-Werten.', { man: '4_0380', tags: 'rauschen, bildrauschen verringern, bildrauschen reduzieren, entrauschen, nr, rauschunterdrückung' });
const dustData = action('Staublöschungsdaten', 'Fotografiert eine weiße Fläche und merkt sich Staubflecken auf dem Sensor, damit Canons Software sie entfernen kann.', { man: '4_0390', tags: 'staub, sensorfleck, flecken' });

// ---------- Mehrfachbelichtung, Bracketing ----------
const multiExposure = menu('Mehrfachbelichtg.', [
  choice('Mehrfachbelichtg.', '*Deaktiv. ; Ein:Fkt/Strg = In Ruhe Bild für Bild prüfen. ; Ein:Reih.aufn = Für Serien bewegter Motive.', 'Schaltet die Mehrfachbelichtung ein.'),
  choice('Mehrfachbel. Strg', '*Additiv ; Durchschn. ; Hell ; Dunkel', 'Wie die Bilder überlagert werden.'),
  range('Anzahl Belichtg.', [2, 9, 2], 'Wie viele Bilder übereinandergelegt werden.'),
  choice('Quellbild. speich', '*Alle Bilder ; Nur Ergebnis', 'Ob die Einzelbilder ebenfalls gespeichert werden.'),
  choice('Mehrf.bel. forts.', '*Nur 1 Aufn. ; Fortlaufend', 'Einmalig oder dauerhaft.'),
  action('Bildauswahl Mehrfachbelichtung', 'Ein vorhandenes JPEG-Bild von der Karte als erstes Bild verwenden.', { note: 'Nicht wählbar: RAW, HEIF, JPEG in M, S1 oder S2, Bilder mit anderem Seitenverhältnis als Vollformat oder 1,6x und Bilder anderer Kameras.' }),
], 'Legt zwei bis neun Aufnahmen zu einem Bild übereinander.', { man: '4_0440', tags: 'doppelbelichtung, multiple exposure' });

const focusBracketing = menu('Fokus-Bracketing', [
  choice('Fokus-Bracketing', 'Aktivieren ; *Deaktiv.', 'Schaltet die Fokusreihe ein.'),
  range('Anzahl der Bilder', [2, 999, 100], 'Anzahl der Aufnahmen pro Auslösung.'),
  range('Fokus-Abstufung', [1, 10, 4], 'Abstand der Schärfeebenen, 1 = eng, 10 = weit.'),
  choice('Belichtungsglättung', enable, 'Gleicht Helligkeitsänderungen durch die wandernde Fokusebene aus.'),
  choice('Tiefenkombinaton', 'Aktivieren ; *Deaktiv.', 'Setzt die Reihe direkt in der Kamera zu einem durchgehend scharfen Bild zusammen.', { tags: 'focus stacking, fokus stacking, tiefenkombination, depth compositing' }),
  choice('Tiefenkomb.Schnitt', enable, 'Schneidet Bilder mit zu kleinem Bildwinkel vor dem Zusammensetzen passend zu.'),
], 'Nimmt mit einer Auslösung eine Reihe mit wandernder Schärfe auf, zum Beispiel für Makros.', { man: '4_0450', tags: 'focus stacking, fokus stacking, stacking, makro, schärfentiefe erweitern, tiefenkombination, fokusreihe' });

// ---------- Auslösung ----------
const driveMode = choice('Betriebsart', '*Einzelbildaufnahmen ; Reihenaufnahme mit hoher Geschwindigkeit + = Bis ca. 12 Bilder/s mechanisch oder mit elektronischem 1. Vorhang, ca. 40 Bilder/s elektronisch. ; Reihenaufnahme mit hoher Geschwindigkeit = Ca. 6,2 / 8,2 / 20 Bilder/s, je nach Auslöser-Modus. ; Reihenaufnahme mit geringer Geschwindigkeit = Ca. 3 / 3 / 5 Bilder/s, je nach Auslöser-Modus. ; Selbstauslöser: 10 Sek. ; Selbstauslöser: 2 Sek. ; Selbstauslöser: Reihenaufnahme = 2 bis 10 Bilder nach 10 Sekunden.',
  'Einzelbild, Serie oder Selbstauslöser.', { man: '4_0460', tags: 'serienbild, serienbilder, serienaufnahme, dauerfeuer, burst, selbstauslöser, timer, einzelbild, bilder pro sekunde, fps, drive' });

const preShooting = choice('Voraufnahme', disable, 'Speichert bei schnellen Serien auch Bilder, die kurz vor dem vollen Durchdrücken entstanden sind.', { man: '4_0410', note: 'Nur mit Reihenaufnahme „hohe Geschwindigkeit +“, elektronischem Verschluss und ohne Blitz.', tags: 'pre capture, pre-shooting, vorher aufnehmen, raw burst' });

const intervalTimer = menu('Intervall-Timer', [
  choice('Intervall-Timer', disable, 'Schaltet den Timer ein.', { via: 'direct' }),
  menu('~Interv./Aufn. einst.|Adjust interval/shots', [
    info('Intervall', 'Abstand zwischen den Aufnahmen, von 00:00:01 bis 99:59:59. Standard ist 00:00:10.', { value: '00:00:10', id: 'shooting.intervall-timer.intervall' }),
    info('Anzahl Aufn.', 'Anzahl der Aufnahmen, 1 bis 9999 oder unbegrenzt (Standard).', { value: 'Unbegrenzt', id: 'shooting.intervall-timer.anzahl-aufn' }),
  ], 'Mit INFO erreichbar: Abstand und Anzahl der Aufnahmen, beides auf einem Bildschirm.', { via: 'info', needs: 'Aktivieren' }),
], 'Löst in festen Abständen automatisch aus. Abstand und Anzahl öffnet INFO, sobald „Aktivieren“ ausgewählt ist.', { man: '4_0470', tags: 'zeitraffer foto, timelapse, intervallaufnahme, astro' });

const bulbTimer = menu('Langzeitb.-Timer', [
  choice('Langzeitb.-Timer', disable, 'Schaltet den Timer ein.', { via: 'direct' }),
  info('Belicht.zeit', 'Gewünschte Belichtungsdauer in Stunden, Minuten und Sekunden.', { value: '00:00:01', via: 'info', needs: 'Aktivieren' }),
], 'Stellt die Dauer einer Langzeitbelichtung vorher ein, ohne den Auslöser zu halten. Die Zeit öffnet INFO, sobald „Aktivieren“ ausgewählt ist.', { man: '4_0480', note: 'Nur im Modus B (Bulb), sonst abgeblendet.', tags: 'bulb, langzeitbelichtung, nachtaufnahme, astro' });

const silentShutter = choice('Funktion Leiser Auslöser', onOff, 'Schaltet Auslösegeräusch, Piepton, Blitz und AF-Hilfslicht gemeinsam ab.', { man: '4_0490', note: 'Nutzt den elektronischen Verschluss; schnelle Bewegungen können verzerrt erscheinen.', tags: 'lautlos, geräuschlos, leise, stumm, silent' });
const shutterMode = choice('Auslöser-Modus', 'Mechanisch ; *Elek.1.Verschl. = Kann Verwacklungen durch Erschütterung mindern, erlaubt eine kürzere Blitzsynchronzeit. ; Elektronisch{es} = Leiser und erschütterungsärmer, erlaubt die kürzesten Zeiten. Bewegungen können sich verzerren.', 'Wie der Verschluss arbeitet.', { man: '4_0500', tags: 'mechanischer verschluss, elektronischer verschluss, efcs, verschluss, rolling shutter, lautlos' });
const releaseNoCard = choice('Auslöser ohne Karte betätigen', enable, 'Bei „Deaktiv.“ löst die Kamera ohne Speicherkarte nicht aus. So fällt eine vergessene Karte sofort auf.', { man: '4_0510', tags: 'ohne speicherkarte, karte vergessen' });

// ---------- Assistenz ----------
const digitalIs = (extra = {}) => choice('{mov} Digital-IS', '*Aus ; Ein ; Erweitert = Stärker, mit deutlichem Beschnitt.', 'Zusätzliche elektronische Stabilisierung für Movies.', { note: 'Beschneidet das Bild. Nicht mit RAW-Movies.', tags: 'digital is, videostabilisierung', ...extra });
const isMode = still => menu('IS (Bildstabilisator) Modus', [
  choice('IS Modus', '*Ein ; Aus', 'Schaltet den Bildstabilisator im Objektiv ein oder aus.', { note: 'Erscheint nur mit IS-Objektiven ohne IS-Schalter. Hat das Objektiv einen Schalter, gilt dieser.' }),
  digitalIs(),
  ...(still
    ? [choice('Foto-Stabilisierung', '*Immer ; Nur Aufnahme = Nur während der Belichtung.', 'Wann beim Fotografieren stabilisiert wird.')]
    : [choice('Motivnachf. IS', offOn, 'Hält das verfolgte Motiv ruhig im Bild.', { tags: 'subject tracking is' }), choice('^Position|Position', '*Bildsch.mitte ; Pos. ausw.', 'Wo das verfolgte Motiv gehalten wird.')]),
  range('Brennweite', [1, 1000, 50], 'Brennweite eintragen, wenn das Objektiv keine Daten an die Kamera meldet.', { unit: 'mm', tags: 'manuelles objektiv, altglas, adapter' }),
], 'Gleicht Verwacklungen aus. Für Movies gibt es zusätzlich die digitale Stabilisierung.', { man: '4_0530', tags: 'bildstabilisator, stabilisierung, verwackeln, ibis, stabi' });

const meteringTimer = choice('Messtimer', '4 Sek. ; *8 Sek. ; 16 Sek. ; 30 Sek. ; 1 Min. ; 10 Min. ; 30 Min.', 'Wie lange Belichtungswerte nach dem Antippen des Auslösers angezeigt bleiben.', { man: '4_0580', tags: 'belichtungsmessung dauer' });
const imageReview = menu('Bildrückschau', [
  choice('Rückschauzeit', '~Aus|Off ; *2 Sek. ; 4 Sek. ; 8 Sek. ; Halten = So lange, bis der Bildschirm nach der Zeit im Stromsparmodus ausgeht.', 'Wie lange ein Foto nach der Aufnahme gezeigt wird.'),
  choice('Sucheranzeige', disable, 'Zeigt die Rückschau auch im Sucher.'),
], 'Zeigt das Foto direkt nach der Aufnahme an.', { man: '4_0590', tags: 'bild nach aufnahme anzeigen, vorschau, review, rückschau ausschalten' });
const highSpeedDisplay = choice('{shooting-high2}Schnellanzeige', 'Aktivieren ; *Deaktiv.', 'Wechselt bei schnellen Serien zwischen aufgenommenem Bild und Livebild, damit sich Motive leichter verfolgen lassen.', { man: '4_0600', note: 'Nur mit Reihenaufnahme „hohe Geschwindigkeit“ und nicht mit elektronischem Verschluss. Nicht mit simuliertem optischem Sucher und nur bei bestimmten Einstellungen von „Simulation anzeigen“.', tags: 'flüssige anzeige bei serienbild' });
const simulation = choice('Simulation anzeigen', 'Belichtung + Schärfentiefe ; *Belichtung = Livebild zeigt die spätere Helligkeit (Exp.SIM). ; Aufn. nur bei {dof} Schärfentiefe = Simulation nur, solange die Taste gedrückt ist. ; Deaktiv. = Livebild immer gut sichtbar hell, praktisch mit Studioblitz.', 'Ob das Livebild Belichtung und Schärfentiefe der Aufnahme zeigt.', { man: '4_0610', tags: 'belichtungssimulation, exp sim, livebild zu dunkel, studioblitz' });
const ovfSim = choice('Opt.Sucher simul.', onOff, 'Zeigt im Sucher und auf dem Bildschirm ein natürliches Bild wie bei einem optischen Sucher.', { man: '4_0620', note: 'Belichtung und Farben weichen dann von der Aufnahme ab.', tags: 'ovf, optischer sucher, spiegelreflex, sucher wie spiegelreflex' });
const viewAssist = menu('{still}{mov}{playback} HDR/C.Log View Assist.', [
  choice('{monitor}/{viewfinder}', '*Aus ; ~Ein (BT.709 während {CP})|On (BT.709 during {CP}) ; ~Ein (HDR Assist während {CP})|On (HDR Assist during {CP})', 'Anzeige auf Bildschirm und Sucher.', { id: 'shooting.viewassist.bildschirm' }),
  choice('HDMI', offOn, 'Anzeige auf einem angeschlossenen Monitor.', { id: 'shooting.viewassist.hdmi' }),
], 'Zeigt flaches Log- oder HDR-Material mit normalem Kontrast an. Die Aufnahme selbst ändert sich nicht.', { man: '4_0630', tags: 'c-log anzeige, log vorschau, view assist, lut anzeige, flaches bild', id: 'shooting.viewassist' });

const shootingInfo = still => menu('Anzeige Aufn.info', [
  multi('Bilds.-Info-Einst', '*~Bildschirm 1|Screen 1 ; *~Bildschirm 2|Screen 2 ; *~Bildschirm 3|Screen 3 ; *~Bildschirm 4|Screen 4 ; *~Bildschirm 5|Screen 5', 'Welche Info-Ansichten die INFO-Taste auf dem Bildschirm durchschaltet. Jede Ansicht lässt sich bearbeiten.', { tags: 'infoanzeige, display anzeige, wasserwaage einblenden' }),
  multi('Sucher-Info/Einstellungen ändern', '*~Sucher 1|Viewfinder 1 ; *~Sucher 2|Viewfinder 2 ; *~Sucher 3|Viewfinder 3', 'Welche Info-Ansichten die INFO-Taste im Sucher durchschaltet.'),
  ...(still ? [choice('Sucher: Vert. Anz.', '*Ein ; Aus', 'Dreht die Angaben im Sucher bei Hochformat mit.')] : []),
  choice('Gitteranzeige', '*Aus ; ~3x3{grid-3x3}|3x3{grid-3x3} ; ~6x4{grid-6x4}|6x4{grid-6x4} ; ~3x3+diag{grid-diag}|3x3+diag{grid-diag}', 'Hilfslinien für Bildaufbau und gerade Linien.', { tags: 'gitter, raster, drittelregel, hilfslinien, gitternetz' }),
  menu('Helligkeits-Info', [
    choice('Hell.-Info-Format', '*Histogramm ; Wf.-Monitor = Nur für Movies.', 'Histogramm oder Waveform.', { tags: 'waveform, wellenform' }),
    menu('Histogramm-Einstellung', [
      choice('~Helligkeit/RGB|Brightness/RGB', '*Helligkeit ; RGB', 'Ein Helligkeitsverlauf oder drei Farbkanäle.'),
      choice('~Anzeigegröße|Display size', '*Groß ; Klein', 'Größe des Histogramms.'),
    ], 'Art und Größe des Histogramms.', { tags: 'rgb histogramm' }),
    menu('Waveform-Einstellung', [
      choice('~Waveform-Typ|Waveform type', '*Linie ; RGB', 'Eine Linie oder getrennte Farbkanäle.', { tags: 'wellenform' }),
    ], 'Art des Waveform-Monitors.', { note: 'Nur für Movies.', tags: 'waveform, wellenform' }),
  ], 'Welche Helligkeitsanzeige beim Aufnehmen erscheint.', { tags: 'histogramm, waveform, wellenform' }),
  choice('El.Wasserw. Größe', '*Groß ; Klein', 'Größe der elektronischen Wasserwaage.', { tags: 'wasserwaage, horizont' }),
  ...(still
    ? [choice('Fr. Sp.platz Karte (%) Anz.', offOn, 'Zeigt freien Kartenspeicher in Prozent.', { note: 'Beim Fotografieren und beim Schreiben auf die Karte steht dort stattdessen die Zahl der möglichen Aufnahmen.', tags: 'speicherplatz, restspeicher' })]
    : [choice('Aufn.schwerpunkt', '*Ein ; Aus', 'Roter Rahmen während der Movie-Aufnahme.', { tags: 'roter rahmen, rec rahmen' }),
      menu('Seitenverh.marker-Einstell.', ['Marker 1', 'Marker 2'].map(n => choice(n, '*Aus ; ~1:1|1:1 ; ~4:5|4:5 ; ~5:4|5:4 ; ~9:16|9:16 ; ~4:3|4:3', 'Rahmen für das spätere Bildformat, zum Beispiel 9:16 für Hochkant-Videos.', { partial: true })), 'Bis zu zwei Hilfsrahmen für den späteren Zuschnitt.', { tags: 'hochkant, reels, tiktok, 9:16, marker' })]),
  menu('Objektiv-Info anzg.', [
    choice('Fokusentfern.anzg.', '*~Im MF-Modus|In MF mode', 'Entfernungsskala bei RF- und RF-S-Objektiven.', { partial: true, tags: 'entfernungsskala, fokusdistanz' }),
    choice('Brennweite anzeig.', enable, 'Zeigt die eingestellte Brennweite.'),
    info('Variab. SA-Betrag', 'Korrekturwert bei Objektiven mit Steuerung der sphärischen Aberration.', { note: 'Nur mit passendem Objektiv, sonst abgeblendet.' }),
  ], 'Angaben zum Objektiv einblenden.'),
  action('Zurücksetzen', 'Setzt alle Anzeigeeinstellungen zurück.'),
], 'Bestimmt, welche Informationen, Gitter und Hilfen beim Aufnehmen eingeblendet werden.', { man: '4_0660', tags: 'histogramm, gitter, wasserwaage, infos einblenden, display' });

const quickEdit = (name, mode) => menu(name, [
  action('Layout bearbeiten', 'Elemente entfernen, hinzufügen und verschieben.'),
  action('Einstellungen zurücksetzen', 'Stellt Auswahl und Anordnung ab Werk wieder her.'),
  action('Alle Elemente löschen', 'Leert den Schnelleinstellungsbildschirm.', { note: 'Danach zeigt die Taste Q nichts mehr an.', tags: 'schnelleinstellung leeren' }),
], `Passt an, was die Taste Q beim ${mode} zeigt.`, { man: '4_0680', tags: 'q taste, q-menü, quick menü, schnellmenü, quick control' });

const displayRate = menu('{display-slash-finder} Display-Bildr. einst.', [
  choice('{display-slash-finder} Display-Bildr. einst.', '*Stromsparend ; Flüssig = Höhere Bildrate, höherer Verbrauch.', 'Sparsame oder hohe Bildrate.', { via: 'direct' }),
  choice('Geringere Bildrate verm.', '*~Nein|No ; ~Ja|Yes', 'Mit INFO umschaltbar: hält die Bildrate auch bei wenig Licht hoch.', { via: 'info', needs: 'Flüssig', note: 'Dazu erst „Flüssig“ wählen. Kostet Akku und kann bei wenig Licht das Anzeigebild abdunkeln sowie Autofokus, Belichtungsmessung und Motiverkennung verschlechtern.' }),
], 'Bildrate von Bildschirm und Sucher beim Fotografieren.', { man: '4_0690', tags: '120 fps sucher, sucher bildrate, flüssige anzeige, akku sparen' });
const vfFormat = choice('Sucher-Anz.format', '*Anzeige 1 ; Anzeige 2', 'Wählt eine von zwei Anordnungen für Bild und Angaben im Sucher.', { man: '4_0700', tags: 'brille, sucher kleiner, sucheranzeige', quiet: true });
const mirror = choice('Display spiegeln', '*Ein ; Aus', 'Spiegelt das Bild, wenn der Bildschirm nach vorn gedreht ist.', { man: '4_0710', tags: 'selfie, vlog, spiegelverkehrt' });
const autoOffTemp = choice('Autom.Absch.Temp.', '*Standard ; Hoch = Längere Aufnahmen möglich, Gehäuse kann heiß werden.', 'Temperatur, bei der sich die Kamera zum Schutz abschaltet.', { man: '4_0720', note: 'Bei „Hoch“ die Kamera auf ein Stativ stellen und nicht dauerhaft in der Hand halten.', tags: 'überhitzung, überhitzen, hitze, temperatur, abschalten' });

// ---------- Movie ----------
const movieSize = menu('Movie-Aufn.größe', [
  choice('^Auflösung|Resolution', '~4K-D Fine|4K-D Fine = Aus Übertastung, höchste Detailtreue. ; ~4K-D|4K-D = 4096×2160 ; ~4K-U Fine|4K-U Fine = Aus Übertastung, höchste Detailtreue. ; ~4K-U|4K-U = 3840×2160 ; ~2K-D|2K-D = 2048×1080 ; *~FHD|FHD = 1920×1080', 'Bildgröße des Movies. Bei RAW stattdessen 6960×3672.', { note: 'Fine-Formate nicht mit „Movie beschneiden“ und nicht mit RF-S-/EF-S-Objektiven.', tags: '4k, 7k, full hd, uhd, auflösung', via: 'direct' }),
  choice('^Bildrate|Frame rate', '~150.0P|150.0P ; ~100.0P|100.0P ; ~50.00P|50.00P ; *~25.00P|25.00P ; ~24.00P|24.00P', 'Bilder pro Sekunde bei Systemfrequenz PAL. Bei NTSC: 179.8, 119.9, 59.94, 29.97, 24.00 und 23.98.', { note: 'Welche Bildrate möglich ist, hängt von Auflösung und Format ab.', tags: 'fps, 24p, 50p, 25p, 100p, 60p, 120p, 150p, 180p, zeitlupe', via: 'direct' }),
  choice('^Kompression|Compression', '~Intra High|Intra High ; ~Intra Standard|Intra Standard ; ~Intra Light|Intra Light ; *~Standard Long GOP|Standard Long GOP ; ~Light Long GOP|Light Long GOP', 'Intra lässt sich leichter schneiden, Long GOP spart Speicherplatz.', { tags: 'bitrate, all-i, ipb', via: 'direct' }),
], 'Auflösung, Bildrate und Kompression von Movies.', { man: '4_0050', tags: '4k, 7k, full hd, uhd, fps, bildrate, auflösung, video qualität, 24p, 50p, 25p, 100p, 60p, 120p, 150p, 180p, 23.98, 29.97, 59.94, 119.9, 179.8, 24 fps, 25 fps, 50 fps, 60 fps, 100 fps, 120 fps' });
const movieFormat = choice('Movie-Aufn.format', 'RAW = 7K-Rohdaten, sehr große Dateien. ; XF-HEVC S YCC422 10bit = H.265, viel Spielraum für Farbkorrektur. ; XF-HEVC S YCC420 10bit ; XF-AVC S YCC422 10bit = H.264, 10 bit. ; *XF-AVC S YCC420 8bit = H.264, läuft auf fast allen Geräten.', 'Dateiformat und Farbtiefe von Movies.', { man: '4_0060', note: 'RAW nicht mit Digital-IS, „Movie beschneiden“, USB-Streaming oder RF-S-/EF-S-Objektiven. 8 bit nicht mit HDR PQ.', tags: 'codec, h.264, h.265, hevc, mp4, 10 bit, 422, raw video, cinema raw light' });
const soundRecording = choice('Tonaufnahme', '*Ein ; Aus', 'Nimmt zu Movies Ton auf.', { man: '4_0140#Shooting_0140_1', tags: 'ton, audio, ton aus, stumm' });
const audioFormat = choice('Audioformat', 'LPCM/24bit/4CH ; *AAC/16bit/2CH', 'Unkomprimierter Vierkanalton oder komprimierter Stereoton.', { man: '4_0140#Shooting_0140_2', tags: 'lpcm, aac, 4 kanal, ton' });
const recMode = def => choice('Aufnahme mod.', '*Automatisch ; Manuell', def ?? 'Pegel automatisch oder von Hand.');
const recLevel = range('Aufnahmepegel', [0, 63, 32], 'Empfindlichkeit der Tonaufnahme. Spitzen sollten bei etwa −12 dB liegen.', { note: 'Nur bei Aufnahmemodus „Manuell“. Zahlenwerte dienen hier als Skala, die Kamera zeigt nur einen Regler.' });
const audioSettings = menu('Audioeinst.', [
  menu('Internes Mikrofon', [recMode(), recLevel,
    choice('Windfilter', '*Automatisch ; Aus', 'Mindert Windgeräusche im Freien.', { tags: 'wind, windgeräusche' }),
    choice('Audio-Rauschreduz.', 'Deaktiv. ; *Aktivieren ; Hoch', 'Mindert mechanische Geräusche des Objektivs.')], 'Eingebautes Mikrofon.'),
  menu('Externes Mikrofon', [recMode(), recLevel], 'Mikrofon an der Klinkenbuchse.', { tags: 'mikro, ansteckmikrofon, mic' }),
  menu('Hot Shoe Eingang', [recMode(), recLevel,
    choice('Windfilter', offOn, 'Mindert Windgeräusche.'),
    choice('Dämpfung', offOn, 'Verhindert Übersteuern bei lautem Ton.'),
    choice('Mikrofonrichtung', '*~STEREO 90°|STEREO 90°', 'Richtcharakteristik des Mikrofons.', { partial: true })], 'Mikrofon am Multifunktions-Zubehörschuh.', { note: 'Nur mit passendem Mikrofon, zum Beispiel dem DM-E1D.', tags: 'blitzschuh mikrofon, dm-e1d' }),
], 'Pegel, Wind- und Rauschfilter für jede Mikrofonquelle.', { man: '4_0140#Shooting_0140_3', tags: 'mikrofon, tonpegel, aufnahmepegel, windfilter, lautstärke aufnahme, mic, gain' });
const audioStatus = info('Audiostatus', 'Zeigt unter anderem das aktive Mikrofon, die Kanäle und die Lautstärke am Kopfhörer.', { man: '4_0140#Shooting_0140_10' });

const isoMovie = menu('{mov}ISO-Empfindl. Einstellungen', [
  choice('ISO-Empfindlichk.', '*~Automatisch|Auto ; ~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; ~25600|25600', 'Fester ISO-Wert oder Automatik.', { note: 'Nur in den Movie-Modi M und S&F M, sonst abgeblendet.' }),
  menu('ISO-Bereich', [
    choice('Minimum', '*~100|100 ; ~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800', 'Kleinster manuell wählbarer Wert.', { via: 'direct' }),
    choice('Maximum', '~200|200 ; ~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; ~12800|12800 ; *~25600|25600 ; ~H(51200)|H(51200) ; ~H(102400)|H(102400)', 'Größter manuell wählbarer Wert.', { via: 'direct' }),
  ], 'Grenzen für manuell einstellbare ISO-Werte. Standard ist 100 bis 25600.'),
  choice('Max. für Auto', '~6400|6400 ; ~12800|12800 ; *~25600|25600 ; ~H(51200)|H(51200) ; ~H(102400)|H(102400)', 'Obere Grenze der ISO-Automatik bei Movies.', { tags: 'auto iso limit video' }),
  choice('{time-lapse}Max. für Auto', '~400|400 ; ~800|800 ; ~1600|1600 ; ~3200|3200 ; ~6400|6400 ; *~12800|12800 ; ~25600|25600', 'Obere Grenze der ISO-Automatik bei Zeitraffer-Movies.'),
], 'ISO-Einstellungen für Movies.', { man: '4_0170', tags: 'iso, iso video, auto iso' });
const slowShutter = choice('{mov} Langzeitautomatik', enable, 'Verlängert bei wenig Licht die Verschlusszeit automatisch. Das Bild wird heller, Bewegungen verwischen stärker.', { man: '4_0200', note: 'Wirkt bei Movie-Automatik und Movie Av mit Bildraten von 50 oder 59,94 Bildern/s.', tags: 'slow shutter, dunkel filmen' });
const autoLevel = choice('{mov}Aut.Wass.w.', 'Aktivieren ; *Deaktiv.', 'Hält den Horizont beim Filmen automatisch gerade.', { man: '4_0540', note: 'Digital-IS muss auf „Aus“ stehen.', tags: 'horizont, wasserwaage video, schiefes bild, horizontausgleich, auto level' });

const keepAssist = choice('Kreativass.-Daten behalten', disable, 'Merkt sich die Effekte des Kreativassistenten für die nächsten Aufnahmen.', { man: '4_0780', only: 'A+', note: 'Erscheint nur, wenn das Modus-Wahlrad auf A+ steht. Sonst fehlt der Punkt im Kameramenü.', tags: 'vollautomatik, automatik, a+, kreativassistent speichern, look beibehalten' });
const recordingMode = choice('Aufnahmemodus', '~Movie mit glatter Haut|Smooth skin movie ; ~Movie für Nahaufnahme-Demos|Movie for close-up demos = Stellt auf Gegenstände scharf, die in die Kamera gehalten werden. ; ~Movie-IS-Modus|Movie IS mode ; ~HDR-Movie|HDR Movie ; *~{sf} Autom. Videobeli.|{sf} Movie auto exposure = Zeitlupe und Zeitraffer mit Automatik. ; ~S&F Tv|S&F Tv ; ~S&F Av|S&F Av ; ~S&F M|S&F M', 'Wählt das Motivprogramm (Wahlrad auf SCN) oder die Belichtungsart für Slow & Fast Motion (Wahlrad auf S&F).', { man: '4_0040', note: 'Nur wählbar, wenn das Modus-Wahlrad auf SCN oder S&F steht, sonst abgeblendet.', tags: 'zeitlupe, slow motion, slow and fast, s&f, scn', quiet: true });
const openGate = choice('Open Gate', offOn, 'Filmt die ganze Sensorfläche im Format 3:2. Ideal, wenn später Quer- und Hochformat entstehen sollen.', { man: '4_0090', note: 'Formate RAW oder XF-HEVC S. Nicht mit beschnittenem Movie, HDMI-RAW, USB-Streaming oder RF-S-/EF-S-Objektiven.', tags: '3:2 video, 7k open gate, hochkant, ganzer sensor' });
const movieCrop = choice('Movie beschneiden', disable, 'Filmt nur die Sensormitte; das Bild wirkt wie mit längerer Brennweite.', { man: '4_0100', tags: 'crop video, zuschnitt video, aps-c video, super 35' });
const digitalZoom = choice('Digitalzoom', offOn, 'Stufenloser digitaler Zoom von 1- bis 10-fach beim Filmen.', { man: '4_0120', note: 'Nur in Full HD mit 29,97 und 23,98 (NTSC) oder 25 Bildern/s (PAL).', tags: 'zoom video, 10x' });
const exposureComp = range('Belichtungskorr.', [-3, 3, 0, 1 / 3], 'Macht Movies heller oder dunkler.', { man: '4_0150', unit: 'Stufen', tags: 'belichtungskorrektur, heller, dunkler' });
const av18 = choice('{mov}Av 1/8-Einst.stuf.', disable, 'Stellt die Blende in feinen Achtelstufen ein, damit Helligkeitssprünge beim Filmen nicht auffallen.', { man: '4_0190', note: 'Mit RF-Objektiven in den Movie-Modi M, Av, S&F M und S&F Av.', tags: 'blende stufenlos, achtel' });
const preRecording = menu('Voraufnahmeeinst.', [
  choice('Voraufnahme|Pre-recording', offOn, 'Nimmt ständig einige Sekunden im Voraus auf.', { main: true }),
  choice('Aufnahmezeit|Recording time', '3 Sek. ; *5 Sek.', 'Wie viele Sekunden vor dem Start mitgespeichert werden.'),
], 'Der Movie beginnt 3 oder 5 Sekunden, bevor die Aufnahmetaste gedrückt wurde.', { man: '4_0400', tags: 'pre recording, vorher aufnehmen, vorlauf' });
const timelapse = menu('Zeitraffer-Movie', [
  choice('Zeitraffer', disable, 'Schaltet den Zeitraffer ein.', { main: true }),
  info('Intervall', 'Abstand zwischen den Bildern.', { value: '00:00:03' }),
  range('Anzahl Aufn.', [2, 3600, 300], 'Anzahl der Einzelbilder; daraus ergibt sich die Länge des Movies.'),
  choice('Movie-Aufn.größe', '~4K-U|4K-U ; *~FHD|FHD', 'Auflösung des Zeitraffers.', { partial: true }),
  info('Movie-Aufn.format', 'Dateiformat des Zeitraffers.', { value: 'XF-AVC S YCC420 8bit' }),
  choice('Autom. Belicht.', '*Fest 1. Bild ; Jedes Bild = Belichtung wird für jedes Bild neu gemessen, gut für Sonnenuntergänge.', 'Belichtung einmal oder für jedes Bild messen.'),
  choice('Auto.Absch.Bilds.', disable, 'Schaltet den Bildschirm während des Zeitraffers ab.'),
  range('Piepton pro {time-lapse}', [0, 5, 2], 'Lautstärke des Tons bei jeder Aufnahme.'),
], 'Fügt Einzelbilder in der Kamera automatisch zu einem Zeitraffer-Movie zusammen.', { man: '4_0420', tags: 'timelapse, time lapse, zeitraffer' });
const movieSelfTimer = choice('Movie-Selbstausl.', '*Aus ; 10 Sekunden ; 2 Sekunden', 'Startet die Movie-Aufnahme verzögert.', { man: '4_0430', tags: 'selbstauslöser video, timer' });
const tally = choice('Tally-Lampe', 'Aus ; *Ein', 'Lampe leuchtet während der Movie-Aufnahme. Sie blinkt schnell, wenn Akku, Kartenplatz oder Wärme keine Aufnahme mehr zulassen, und langsam, wenn höchstens noch 6 Minuten möglich sind.', { man: '4_0520', tags: 'aufnahmelampe, rotes licht, rec lampe' });
const magnifyRec = choice('Aufn.anzeige vergr.', '*Aus ; ~Ein ({monitor}/{viewfinder})|On ({monitor}/{viewfinder})', 'Erlaubt das Vergrößern des Bilds während der Movie-Aufnahme, um die Schärfe zu prüfen.', { man: '4_0570', tags: 'fokuslupe, lupe, vergrößerung video, lupe beim filmen' });
const metadata = menu('Metadaten', [
  choice('News Metad. hinzuf.', offOn, 'Schreibt Nachrichten-Metadaten in Movies.'),
  action('News Metadaten', 'Lädt eine XML-Datei aus dem Ordner XMLTAG der Karte.'),
  action('Metadateneinst. löschen', 'Entfernt geladene Metadaten aus der Kamera.'),
  info('News Metadaten-Status', 'Zeigt die geladenen Metadaten.'),
  choice('Datei {CP} hinzuf.', offOn, 'Bettet die Custom-Picture-Datei in den Movie ein.', { note: 'Auf den Handbuchbildern teils abgeblendet; wann der Punkt wählbar ist, nennt das Handbuch nicht.' }),
], 'Zusatzangaben in Movie-Dateien, vor allem für Nachrichtenproduktionen.', { man: '4_0550', tags: 'xml, news' });
const timecode = menu('Timecode', [
  choice('~Zählung|Count up', '*Record Run|Rec run = Zählt nur während der Aufnahme. ; Free Run|Free run = Läuft immer weiter.', 'Wann der Timecode zählt.', { tags: 'rec run, free run' }),
  menu('Startzeit-Einstellung', [
    action('Manuelle Einstellung', 'Stunde, Minute, Sekunde und Bild selbst eingeben.'),
    action('Zurücksetzen', 'Setzt auf 00:00:00 zurück.'),
    action('Auf Kamerazeit', 'Übernimmt die Uhrzeit der Kamera.'),
  ], 'Startwert des Timecodes.'),
  choice('Movie Aufn-Zähler', '*Aufnahmezeit ; Timecode', 'Anzeige während der Aufnahme.'),
  choice('Movie Wg.-Zähler', '*Aufnahmezeit ; Timecode', 'Anzeige während der Wiedergabe.', { id: 'shared.movie-wg-zaehler' }),
  menu('HDMI', [
    choice('Timecode', '*~Aus|Off ; ~Ein|On', 'Gibt den Timecode über HDMI aus.'),
    choice('Aufnahmebefehl', offOn, 'Startet und stoppt einen externen Rekorder zusammen mit der Kamera.', { note: 'Nur sichtbar, wenn Timecode auf „Ein“ steht.', tags: 'externer rekorder, atomos, ninja' }),
  ], 'Timecode und Startsignal für externe Rekorder.'),
  choice('Drop Frame', enable, 'Gleicht bei NTSC-Bildraten die Abweichung zur echten Zeit aus.', { note: 'Nur bei 119,9, 59,94 und 29,97 Bildern/s.' }),
  choice('Anwender Bit-Typ', '*Man. Einst. ; Uhrzeit ; Datum', 'Acht zusätzliche Zeichen, die mit dem Movie gespeichert werden.'),
], 'Zeitstempel zum Synchronisieren mehrerer Kameras und Tonrekorder.', { man: '4_0560', tags: 'tc, synchronisieren' });
const falseColor = menu('Falschfarb.Einst.', [
  choice('Falschfarben', onOff, 'Färbt Helligkeitsbereiche beim Filmen ein.', { note: 'Dann nicht verfügbar: Zebra, Farbfilter, automatische Belichtungsoptimierung, View Assist, HDR-Movie, MF-Peaking.', main: true }),
  info('Falschfarbenindex', 'Rot: überstrahlt. Gelb: knapp darunter. Rosa: eine Stufe über 18 % Grau. Grün: 18 % Grau. Blau: knapp über Schwarz. Violett: abgesoffen.'),
], 'Zeigt die Belichtung als Farbkarte, um Lichter und Hauttöne genau einzustellen.', { man: '4_0640', tags: 'false color, belichtung prüfen' });
const zebra = menu('Zebra-Einstellungen', [
  choice('Zebra', offOn, 'Schaltet das Streifenmuster ein.', { main: true }),
  choice('Zebra-Muster', '*Zebra 1 = Streifen bei einer bestimmten Helligkeit. ; Zebra 2 = Streifen ab einer Helligkeit. ; Zebra 1+2', 'Welches Muster angezeigt wird.'),
  range('Zebra-1-Stufe', [5, 95, 70, 5], 'Helligkeit für Zebra 1, jeweils ±5 %.', { unit: '%', note: 'Den Zahlenbereich nennt das Handbuch nicht; 5 bis 95 % in 5er-Schritten sind hier angenommen.' }),
  range('Zebra-2-Stufe', [50, 100, 100, 5], 'Schwelle für Zebra 2.', { unit: '%', note: 'Den Zahlenbereich nennt das Handbuch nicht; 50 bis 100 % in 5er-Schritten sind hier angenommen.' }),
], 'Streifenmuster auf Bereichen, die eine gewählte Helligkeit erreichen.', { man: '4_0650', tags: 'überbelichtung video, streifen, zebra' });
const quickScreens = multi('Schnellsteuerung', '*~Anzeige 1 ({q1})|Display 1 ({q1}) ; ~Anzeige 2 ({q2})|Display 2 ({q2})', 'Welche Schnelleinstellungs-Anzeigen die Taste Q beim Filmen bietet.', { quiet: true, man: '4_0670', note: 'Mindestens eine Anzeige muss ausgewählt bleiben.', tags: 'q taste, quick control' });
const lowRes = choice('Standby: Low Res', 'Aus ; *Ein', 'Zeigt im Standby ein geringer aufgelöstes Livebild. Das spart Strom und hält die Kamera kühler.', { man: '4_0730', tags: 'überhitzung, hitze, akku sparen' });
const offWarning = choice('Ausschaltwarnhinweis', 'Aus ; *Ein', 'Zeigt beim Einschalten einen Hinweis, wenn sich die Kamera mit den gewählten Movie-Einstellungen wegen Hitze automatisch abschalten könnte.', { man: '4_0740', tags: 'überhitzung, hitze, warnung' });
const hdmiDisplay = choice('HDMI-Anzeige', '*^Kamera + Monitor, Menü auf der Kamera|Camera + monitor, menu on camera ; ^Kamera + Monitor, Menü auf dem Monitor|Camera + monitor, menu on monitor ; ^Nur Monitor|Monitor only = Kamerabildschirm bleibt dunkel.', 'Wo Livebild, Wiedergabe und Menü bei angeschlossenem HDMI-Gerät erscheinen.', { man: '4_0750', tags: 'externer monitor, hdmi ausgabe, clean hdmi, atomos' });
const hdmiRaw = choice('HDMI-RAW-Ausgabe', offOn, 'Gibt RAW-Video an einen kompatiblen externen Rekorder aus.', { man: '4_0760', tags: 'prores raw, atomos, ninja, externer rekorder' });
const hdmiRange = choice('HDMI-Ausgabeber. f. C. Log', '*Vollen Bereich priorisieren ; Enger Bereich', 'Signalpegel bei Canon Log über HDMI. Muss zur Einstellung des Rekorders passen.', { man: '4_0770', tags: 'full range, video range' });

export const photo = [
  page('Bildqual./-größe', [imageQuality, dualPixelRaw, cropAspect, teleconverter]),
  page('Belichtung', [aeb, isoStill, antiFlicker, hfAntiFlicker, flash, metering, detectPriorityAe]),
  page('Farbe/Farbton/Dynam. Bereich', [colorMode, colorSpace, clarity, hdrPq, hdrMode, alo, highlightTone]),
  page('Weißabgleich/Qualitätskorrektur', [wbStill, lensCorrection(true), longNoise, highIso, dustData]),
  page('Verschied. Aufn.', [multiExposure, focusBracketing]),
  page('Blendensteuerung', [driveMode, preShooting, intervalTimer, bulbTimer, silentShutter, shutterMode, releaseNoCard]),
  page('Aufnahme-Assist.', [isMode(true), meteringTimer, imageReview, highSpeedDisplay, simulation, ovfSim, viewAssist]),
  page('Aufnahme-Assist.', [shootingInfo(true), quickEdit('{still}Anpassung Schnelleinstellung', 'Fotografieren'), displayRate, vfFormat, mirror, autoOffTemp, keepAssist]),
  page('Movie', [movieSize, movieFormat, soundRecording, audioFormat, audioSettings, audioStatus]),
  page('Movie', [isoMovie, slowShutter, autoLevel]),
];

export const movie = [
  page('Aufnahmemodus/Bildqual./-größe', [recordingMode, movieSize, movieFormat, openGate, movieCrop, digitalZoom]),
  page('Tonaufnahmeeinst.', [soundRecording, audioFormat, audioSettings, audioStatus]),
  page('Belichtung', [exposureComp, isoMovie, hfAntiFlicker, av18, slowShutter, detectPriorityAe]),
  page('Farbe/Farbton/Dynam. Bereich', [colorMode, clarity, hdrPq, hdrMovie, alo, highlightTone]),
  page('Weißabgleich/Qualitätskorrektur', [wbMovie, lensCorrection(false), highIso]),
  page('Verschied. Aufn./Blendensteuerung', [preRecording, timelapse, movieSelfTimer]),
  page('Aufnahme-Assist.', [tally, isMode(false), autoLevel, magnifyRec, meteringTimer]),
  page('Aufnahme-Assist.', [metadata, timecode, viewAssist, falseColor, zebra]),
  page('Aufnahme-Assist.', [shootingInfo(false), quickScreens, quickEdit('{mov}Anpassung Schnelleinstellung{q1}', 'Filmen'), vfFormat, mirror]),
  page('Aufnahme-Assist./HDMI', [autoOffTemp, lowRes, offWarning, hdmiDisplay, hdmiRaw, hdmiRange]),
];
