import { action, choice, menu, multi, page, range } from './dsl.mjs';

const offOn = '*Aus ; Ein', onOff = 'Ein ; *Aus', enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';

const afOperation = choice('AF-Betrieb', '*One-Shot AF = Stellt einmal scharf, für ruhige Motive. ; AI Focus AF = Wechselt zu Servo, sobald sich das Motiv bewegt. ; Servo-AF = Verfolgt bewegte Motive ständig.', 'Ob einmal oder fortlaufend scharf gestellt wird.', { man: '5_0040', tags: 'one shot, servo, ai servo, autofokus modus, bewegte motive, sport, scharfstellen' });

const areas = ['Spot-AF', 'Einzelfeld AF', '~AF-Bereich erweitern:{area-cross}|Expand AF area:{area-cross}', '~AF-Bereich erweit.:Umgebg|Expand AF area: Around', 'AF flexible Zone 1', 'AF flexible Zone 2', 'AF flexible Zone 3', 'AF gesamter Bereich'];
const noDetect = ['~{non-detect} Spot-AF|{non-detect} Spot AF', '~{non-detect} Einzelfeld AF|{non-detect} 1-point AF', '~{non-detect} AF-Ber. erweit.:{area-cross}|{non-detect} Expand AF area:{area-cross}', '~{non-detect} AF-Ber. erweit.:Umgb.|{non-detect} Expand AF area: Around'];
const areaDesc = ['Sehr kleines Feld für präzises Arbeiten.', 'Ein frei verschiebbares Feld.', 'Einzelfeld und die Bereiche darüber, darunter, links und rechts.', 'Einzelfeld und der Bereich rundherum.', 'Zone, deren Größe sich anpassen lässt.', 'Zone, ab Werk hochkant.', 'Zone, ab Werk quer.', 'Kamera sucht das Motiv im ganzen Bild.'];
const areaOptions = [...areas.map((a, i) => `${a} = ${areaDesc[i]}`), ...noDetect.map(a => `${a} = Ohne Motiverkennung.`)];
const afArea = choice('AF-Bereich', areaOptions.map(a => (a.startsWith('AF gesamter') ? '*' : '') + a).join(' ; '), 'Größe und Form des Bereichs, in dem scharf gestellt wird.', { man: '5_0060#AF-Drive_0060_1', tags: 'fokusfeld, messfeld, af feld, spot, zone, fokuspunkt, af area, flexible zone' });
const wholeArea = choice('Nachf. ges. Ber. Servo-AF', '*Ein = Motiv wird ab dem AF-Bereich im ganzen Bild weiterverfolgt. ; Aus = Verfolgung nur innerhalb des AF-Bereichs.', 'Verfolgt Motive bei Servo-AF über den gewählten Bereich hinaus.', { man: '5_0060#AF-Drive_0060_3', tags: 'tracking, verfolgung, whole area tracking, motiv im ganzen bild verfolgen' });
const focusMode = choice('Fokussiermodus', '*AF ; MF', 'Automatisch oder von Hand scharf stellen.', { man: '5_0060#AF-Drive_0060_7', note: 'Nur bei Objektiven ohne AF/MF-Schalter, sonst gilt der Schalter am Objektiv.', tags: 'manueller fokus, mf, autofokus ausschalten, manuell fokussieren' });
const movieServo = menu('Movie-Servo-AF', [
  choice('Movie-Servo-AF', enable, 'Stellt beim Filmen ständig scharf, auch ohne halb gedrückten Auslöser.'),
  choice('Motiverkennung AF', '*Erkenn. Prio. = Bevorzugt erkannte Motive, fokussiert sonst auf den AF-Bereich. ; Nur Erkenn. = Fokussiert nur, solange ein solches Motiv erkannt wird.', 'Ob weiter scharf gestellt wird, wenn das unter „Motiv z. Erkennen“ gewählte Motiv nicht erkannt wird.'),
], 'Kontinuierlicher Autofokus für Movies.', { man: '5_0050', tags: 'video autofokus, autofokus filmen, autofokus movie, dauerfokus, kontinuierlicher autofokus, ständig fokussieren, dauernd scharfstellen' });

const subject = choice('Motiv z. Erkennen', 'Automatisch = Wählt selbst zwischen den Motivarten. ; *Personen ; Tiere = Hunde, Katzen, Vögel und Pferde, danach Menschen. ; Fahrzeuge = Sportwagen, Motorräder, Flugzeuge und Züge. INFO schaltet hier die Spot-Erkennung für wichtige Fahrzeugdetails ein oder aus. ; Keine = Keine Motiverkennung.', 'Welche Motive der Autofokus erkennt und bevorzugt.', { man: '5_0060#AF-Drive_0060_4', tags: 'motiverkennung, gesichtserkennung, tierauge, tiere, vögel, hund, katze, auto, flugzeug, zug, subject detection, autos, spoterkennung' });
const eye = choice('Augenerkennung', 'Deaktiv. ; *Auto = Kamera wählt das Auge selbst. ; Rechtes Auge ; Linkes Auge', 'Stellt auf die Augen von Menschen oder Tieren scharf.', { man: '5_0060#AF-Drive_0060_5', tags: 'augen af, augen-af, augenautofokus, augenfokus, eye af, eye detection, porträt' });
const people = menu('Pers.-Priorität registrieren', [
  choice('Pers.-Priorität registrieren', 'Aktivieren ; *Deaktiv.', 'Bevorzugt registrierte Personen beim Fokussieren.'),
  action('Pers. fotografieren und reg.', 'Gesicht jetzt aufnehmen und speichern.'),
  action('Pers. auf Bild auf Karte reg', 'Gesicht aus einem vorhandenen Bild übernehmen.'),
  action('Prio. reg. Pers. ändern/löschen', 'Reihenfolge der Personen festlegen oder einzelne entfernen.', { tags: 'reihenfolge der personen, wichtigste person' }),
  action('Alle reg. Personen löschen', 'Entfernt alle gespeicherten Gesichter.'),
  menu('Reg.-Daten auf Karte speichern/lad.', [
    action('Reg.-Daten auf Karte speichern', 'Sichert die registrierten Personen.'),
    action('Von Karte laden (überschr.)', 'Ersetzt die vorhandenen Personen.'),
    action('Von Karte laden (hinzufügen)', 'Ergänzt die vorhandenen Personen.'),
  ], 'Personen sichern oder auf eine andere Kamera übertragen.'),
], 'Speichert Gesichter von Personen, auf die bevorzugt scharf gestellt wird.', { man: '5_0080', note: 'Gilt, wenn unter „Motiv z. Erkennen“ „Personen“ gewählt ist. Sonst hat das dort gewählte Motiv Vorrang.', tags: 'gesicht registrieren, gesichter, hochzeit, person bevorzugen, register people priority', quiet: true });
const switching = range('Motiv-Umschaltempfindlichkeit', [1, 5, 3], 'Wie leicht der Fokus beim Filmen auf ein anderes Motiv wechselt. 1 bleibt am längsten dran, 5 wechselt am leichtesten.', { man: '5_0100#AF-Drive_0100_9-1', tags: 'fokus springt, motivwechsel' });

const caseAuto = menu('Case Auto', [
  range('Case Auto Charakter.', [-1, 1, 0], 'Reaktion insgesamt langsamer (−) oder schneller (+).', { man: '5_0090#AF-Drive_0090_1-1' }),
], 'Kamera passt die Nachführung selbst an die Bewegung des Motivs an. Diese Karte ist ab Werk aktiv.', { man: '5_0090#AF-Drive_0090_1', enter: 'color', cases: true, tags: 'servo case, nachführung, sport, case a' });
const caseManual = menu('Case Manuell', [
  range('AI Servo Reaktion', [-2, 2, 0], 'Minus hält am Motiv fest, wenn etwas davor vorbeizieht. Plus wechselt schnell auf ein neues Motiv.', { man: '5_0090#AF-Drive_0090_2-1', tags: 'tracking sensitivity, ai servo empfindlichkeit, fokus bleibt nicht, hindernis vor dem motiv' }),
  range('Nachführ Beschl/Verzög', [-2, 2, 0], 'Plus für Motive, die plötzlich starten, stoppen oder die Richtung wechseln.', { man: '5_0090#AF-Drive_0090_2-2', tags: 'accel decel, beschleunigung' }),
], 'Reaktion und Nachführung der Servo-Verfolgung selbst einstellen.', { man: '5_0090#AF-Drive_0090_2', enter: 'color', cases: true, tags: 'servo case, nachführung, sport, case m' });
const closeUp = choice('AF für Nahaufnahme-Demos', offOn, 'Stellt auf Gegenstände scharf, die nah vor die Kamera gehalten werden.', { man: '5_0100#AF-Drive_0100_10-2', tags: 'produktvideo, vlog, review, gegenstand' });
const servoSpeed = range('Movie-Servo-AF Geschwind.', [1, 10, 7], 'Wie schnell der Fokus beim Filmen wechselt. Kleine Werte ergeben langsame Schärfeverlagerungen.', { man: '5_0100#AF-Drive_0100_10-1', note: 'Wirkt nur, wenn Movie-Servo-AF auf „Aktivieren“ steht, und nur mit passenden Objektiven.', tags: 'fokusgeschwindigkeit, schärfeverlagerung' });

const firstImage = choice('Servo Priorität 1. Bild', 'Auslösung = Löst sofort aus, auch wenn die Schärfe noch nicht sitzt. ; *Gleiche Priorität ; Fokus = Löst erst bei erreichter Schärfe aus.', 'Was beim ersten Bild einer Serie mit Servo-AF wichtiger ist.', { man: '5_0100#AF-Drive_0100_2-1', tags: 'auslösepriorität, schärfepriorität, unscharf auslösen' });
const oneShot = choice('One-Shot AF Prior.Auslösung', 'Auslösung = Löst auch ohne Schärfe aus. ; *Fokus = Löst erst bei erreichter Schärfe aus.', 'Was bei One-Shot AF wichtiger ist.', { man: '5_0100#AF-Drive_0100_2-2', tags: 'kamera löst nicht aus, auslösepriorität, unscharf auslösen, auslösen obwohl unscharf' });
const previewAf = choice('Vorschau AF', 'Aktivieren ; *Deaktiv.', 'Hält das Motiv schon vor dem Antippen des Auslösers grob scharf. Verbraucht mehr Strom.', { man: '5_0100#AF-Drive_0100_2-3', tags: 'preview af, dauer-af, ständig fokussieren, dauernd scharfstellen' });
const search = choice('Schärfens. wenn AF unmögl.', '*Schärfensuche fortfahren ; Schärfensuche stoppen = Verhindert, dass starke Teleobjektive den ganzen Bereich absuchen.', 'Verhalten, wenn der Autofokus nichts findet.', { man: '5_0100#AF-Drive_0100_1-1', tags: 'pumpen, fokus pumpt, lens drive' });
const assist = choice('AF-Hilfslicht Aussendung', enable, 'Lampe, die im Dunkeln beim Fokussieren hilft.', { man: '5_0100#AF-Drive_0100_2-4', tags: 'hilfslicht, oranges licht, lampe aus, af lampe' });

const limitAreas = multi('AF-Ber. begrenzen', [...areas, ...noDetect].map(a => '*' + a).join(' ; '), 'Nur angehakte AF-Bereiche stehen zur Wahl. Das macht das Umschalten schneller.', { man: '5_0100#AF-Drive_0100_3-1', tags: 'af bereiche ausblenden, af bereiche einschränken' });
const orientation = choice('AF-Messfeld Ausrichtung', '*Dasselbe für vertik./horiz. ; Separ.AF-Fld:Bereich+Feld ; Separ. AF-Feld: nur Feld', 'Merkt sich für Hoch- und Querformat getrennte AF-Felder.', { man: '5_0100#AF-Drive_0100_4-1', tags: 'hochformat, af feld hochkant' });
const limitSubjects = multi('Zu erkenn. Motiv eingrenzen', '*Automatisch ; *Personen ; *Tiere ; *Fahrzeuge ; *Keine', 'Nur angehakte Motivarten stehen zur Wahl.', { man: '5_0100#AF-Drive_0100_3-2', tags: 'motiverkennung einschränken, motivarten ausblenden' });
const limitEyes = multi('L/R Augenerkenn.', '*Deaktiv. ; *Auto ; *Rechtes Auge ; *Linkes Auge', 'Nur angehakte Einstellungen der Augenerkennung stehen zur Wahl.', { man: '5_0100#AF-Drive_0100_3-3' });

const peaking = menu('Einst. für MF Peaking', [
  choice('Peaking', onOff, 'Schaltet die farbigen Kanten ein.', { main: true }),
  choice('Empfindlichkeit', '*~Hoch|High', 'Wie leicht eine Kante als scharf gilt.', { partial: true }),
  choice('Farbe', '*~Rot|Red', 'Farbe der Markierung.', { partial: true }),
], 'Färbt scharfe Kanten beim manuellen Fokussieren ein.', { man: '5_0070#AF-Drive_0070_1', tags: 'focus peaking, kantenanhebung, manueller fokus' });
const focusGuide = choice('Fokusassistent', onOff, 'Zeigt mit einem Rahmen, in welche Richtung und wie weit gedreht werden muss.', { man: '5_0070#AF-Drive_0070_2', tags: 'focus guide, fokushilfe, manueller fokus' });
const electronicMf = choice('Objektiv Electronic MF', 'Aus|Disable ; *Nach One-Shot deaktivieren ; One-Shot→aktiviert ; One-Shot→aktiv. (vergröß.) ; An (Tatsächliche Größe) ; An (One-Shot→vergrößern)', 'Ob der Fokusring nach oder während des Autofokus eingreifen darf.', { man: '5_0100#AF-Drive_0100_5-1', note: 'Nur bei Objektiven mit elektronischem Fokusring.', tags: 'fokusring, nachfokussieren, full-time manual, dmf' });
const cancelMagnify = choice('{shutterbtn-halfpress}-Taste: MF-Vergröß. löschen', onOff, 'Beendet die Lupe beim manuellen Fokussieren, wenn der Auslöser halb gedrückt wird.', { man: '5_0100#AF-Drive_0100_6-1', tags: 'fokuslupe, vergrößerung beim auslösen' });
const afterFocus = choice('Motivverfolgung nach Fokus.', '*Ein (Nachführrahmen) ; Ein (kein Nachführrahmen) ; Aus', 'Beim Filmen mit Autofokus: Drehen am Fokusring wechselt das Motiv, das danach verfolgt wird.', { man: '5_0100#AF-Drive_0100_7-1' });
const registerAf = menu('Registr./abr. AF-Einstellungen', [
  menu('Einstellungen registrieren', ['SET1', 'SET2', 'SET3', 'SET4', 'SET5', 'SET6'].map(s => action(`~${s}|${s}`, 'Speichert die aktuellen AF-Einstellungen auf diesem Platz. INFO vergibt einen Namen.')), 'Sechs Speicherplätze für AF-Einstellungen.'),
  action('Abrufen', 'Lädt einen gespeicherten Satz AF-Einstellungen.', { note: 'Abgeblendet, bis etwas registriert wurde.' }),
], 'Speichert AF-Einstellungen als Satz, zum Beispiel für Sport und Porträt.', { note: 'Nicht gespeichert werden Priorität bei One-Shot AF, Vorschau AF, AF-Hilfslicht, MF-Peaking und Fokusassistent.', man: '5_0100#AF-Drive_0100_8-1', tags: 'af speichern, af set, preset' });

export const photo = [
  page('AF-Funkt./-Bereich', [afOperation, afArea, wholeArea, focusMode, movieServo]),
  page('Motiverkennung', [subject, eye, people]),
  page('Servo-AF-Charakt.', [caseAuto, caseManual]),
  page('AF-Funkt. anpassen', [firstImage, oneShot, previewAf, search, assist]),
  page('Angep. Bedienelem.', [limitAreas, orientation, limitSubjects, limitEyes]),
  page('In Bezug auf MF', [peaking, focusGuide, electronicMf, cancelMagnify]),
  page('Versch. Einst.', [registerAf]),
];
export const movie = [
  page('AF-Funkt./-Bereich', [movieServo, afArea, focusMode]),
  page('Motiverkennung', [subject, eye, people, switching]),
  page('Servo-AF-Charakt.', [closeUp, servoSpeed]),
  page('AF-Funkt. anpassen', [search]),
  page('Angep. Bedienelem.', [limitAreas, limitSubjects, limitEyes]),
  page('In Bezug auf MF', [peaking, focusGuide, electronicMf, afterFocus]),
];
