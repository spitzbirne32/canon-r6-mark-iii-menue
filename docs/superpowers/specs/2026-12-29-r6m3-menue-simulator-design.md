# Canon EOS R6 Mark III – Menü-Simulator: Design

## Absicht

Wer eine Einstellung der R6 Mark III sucht, soll sie eintippen und sofort sehen, wo sie
im Kameramenü liegt und mit welchen Bedienelementen man dorthin kommt. Dazu bildet eine
Webseite das vollständige Menü nach, das man auch frei durchklicken kann.

## Ziele

- Alle 8 Hauptregisterkarten mit allen Unterseiten in derselben Reihenfolge und mit
  denselben Bezeichnungen wie auf der Kamera, getrennt für Foto- und Movie-Modus.
- Untermenüs und Auswahlwerte sind bedienbar; geänderte Werte bleiben gespeichert.
- Suche über Menüpunkte, Untermenüs, Auswahlwerte, englische Bezeichnungen und
  Alltagsbegriffe („Augen-AF“, „Serienbild“, „Handy verbinden“). Ein Treffer springt im
  Simulator genau an die Stelle und markiert sie.
- Zu jedem Punkt: Wegbeschreibung mit den echten Bedienelementen, kurze Erklärung in
  eigenen Worten, Verfügbarkeit und Link zur passenden Seite im Canon-Handbuch.
- PC (Doppelklick, offline) und Handy (privater claude.ai-Link) aus einer Datei.

## Nicht-Ziele

- Keine Bildsimulation (kein Livebild, keine berechnete Belichtung).
- Keine Verbindung zur echten Kamera.
- Keine Übernahme von Canon-Grafiken oder Handbuchtexten. Bezeichnungen sind Fakten,
  Erklärungen werden selbst formuliert, Symbole selbst gezeichnet.

## Was ein Misserfolg wäre

Eine Bezeichnung, Reihenfolge oder Position, die nicht zur Kamera passt. Deshalb werden
die Menüdaten automatisiert gegen einen Auszug aus dem Handbuch geprüft.

## Quelle

Offizielles „Erweitertes Benutzerhandbuch“ der EOS R6 Mark III, gültig ab Firmware 1.1.0:
<https://cam.start.canon/de/C022/manual/html/index.html> (Deutsch) und die englische
Fassung unter `/en/`. Canon zeichnet Originaltexte des Kameramenüs in beiden Sprachen mit
derselben internen Kennung aus (`RSTR_…`), dadurch ist die Zuordnung Deutsch–Englisch eindeutig.

## Ansätze

1. **Eine eigenständige HTML-Datei aus kleinen Quellmodulen (gewählt).** Läuft offline per
   Doppelklick, lässt sich unverändert als privater Link veröffentlichen, keine Abhängigkeiten.
   Preis: ein kleiner eigener Build-Schritt.
2. React/Vite-App. Komfortabler für große Oberflächen, bringt hier aber Abhängigkeiten und
   braucht einen Server oder Sonderbehandlung für `file://`.
3. Screenshots des Handbuchs mit klickbaren Bereichen. Schnell, aber nicht durchsuchbar bis auf
   Optionsebene, nicht bedienbar und urheberrechtlich heikel.

Entscheidung lag laut Auftrag bei mir („entscheide eigenständig“); die Nutzung auf PC und Handy
hat der Auftraggeber gewählt.

## Aufbau

| Teil | Aufgabe |
|---|---|
| `src/data/*.mjs` | Menüdaten je Registerkarte: Seiten, Punkte, Untermenüs, Optionen, Erklärung |
| `src/lib/menu.mjs` | Reine Logik: Baum abfragen, Pfade, Zustand, Navigation |
| `src/lib/search.mjs` | Suchindex, Rangfolge, Tippfehlertoleranz |
| `src/lib/route.mjs` | Wegbeschreibung mit Bedienelementen |
| `src/ui/*` | Darstellung und Eingabe (Kameradisplay, Suche, Wegbeschreibung) |
| `data/manual-index.json` | Auszug aus dem Handbuch: Seitenaufbau und Menübezeichnungen DE/EN |
| `scripts/build.mjs` | Baut `dist/index.html` als eine Datei |
| `test/*` | Datenprüfung gegen das Handbuch, Logik- und Suchtests |

### Knotenarten

`choice` (eine Option), `multi` (Häkchen), `range` (Zahlenbereich), `menu` (Untermenü),
`action` (Vorgang mit Hinweis statt echter Wirkung), `info` (reine Anzeige).

### Herkunft jeder Bezeichnung

Jede Bezeichnung muss im Handbuchauszug vorkommen. Bezeichnungen, die nur auf einem
Handbuch-Screenshot stehen, werden im Datensatz als solche gekennzeichnet; der Test lässt
nichts anderes zu.

### Bedienung

- Kameradisplay im Original-Aufbau mit Registerfarben, Seitenzahl und Unterregistern.
- Tastatur: Pfeile, Enter = SET, Esc = MENU, `/` = Suche. Handy: Antippen und Wischen.
- Umschalter Foto/Movie wie an der Kamera. Liegt ein Suchtreffer nur im anderen Modus,
  schaltet der Simulator um und sagt das dazu.
- Menüsprache Deutsch/Englisch umschaltbar; Erklärungen bleiben Deutsch.

## Festlegungen

- Abgeblendete Punkte werden erklärt (Bedingung aus dem Handbuch), aber nicht gesperrt,
  damit man sich jede Einstellung ansehen kann.
- Motiv-Programme (A+, SCN) zeigen auf der Kamera weniger Punkte; der Simulator zeigt den
  vollen Umfang der Kreativ-Programme und weist darauf hin.
- Oberfläche Deutsch, Repository privat, keine externen Abfragen zur Laufzeit.
