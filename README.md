# Menüfinder für die Canon EOS R6 Mark III

Eine Webseite, die das Kameramenü nachbildet und zu jeder Einstellung zeigt, wo sie liegt und wie man an der Kamera dorthin kommt.

- **Menü zum Durchklicken:** alle acht Registerkarten im Foto- und im Movie-Modus, mit Untermenüs, Auswahllisten und Reglern. Bedienung per Antippen, mit den Rädern und Tasten der Kamera oder mit der Tastatur.
- **Suche:** findet Einstellungen über ihre deutsche oder englische Bezeichnung, über Alltagswörter („Augen-AF“, „Karte löschen“, „C-Log“) und auch mit Tippfehlern. Ein Treffer springt direkt in das richtige Untermenü.
- **Weg an der Kamera:** Schritt für Schritt, welche Taste oder welches Rad an der Reihe ist. „Weg abspielen“ führt es auf dem Bildschirm vor.
- **Menüsprache:** Deutsch oder Englisch, je nachdem, wie die Kamera eingestellt ist.

## Benutzen

[dist/index.html](dist/index.html) herunterladen und mit einem Doppelklick öffnen. Die Datei enthält alles, braucht kein Internet und keine Installation. Ausgewählte Werte merkt sich nur der eigene Browser.

## Was die Seite nicht kann

- Sie zeigt das volle Menü der Kreativ-Programme (P, Tv, Av, M, C1 bis C3). In A+ und SCN blendet die Kamera einen Teil der Punkte aus.
- Punkte, die die Kamera je nach Objektiv, Karte oder anderen Einstellungen abblendet, sind hier immer wählbar. Die Bedingung steht unter „Zu beachten“.
- Vorgänge wie Formatieren oder WLAN-Verbindungen werden nur bis zu ihrem Start gezeigt.

## Weiterentwickeln

Voraussetzung ist Node.js ab Version 22, weitere Pakete sind nicht nötig.

```
npm test        # alle Prüfungen
npm run build   # baut dist/index.html aus src/
```

| Ordner | Inhalt |
| --- | --- |
| `src/data/` | Menüdaten, eine Datei je Registerkarte. Die Kurzschreibweise erklärt der Kopf von `dsl.mjs`. |
| `src/lib/` | Menülogik, Suche, Wegbeschreibung, Werte. Läuft ohne Browser. |
| `src/ui/` | Kamerabildschirm, Zettel, Suchfeld, Symbole, Gestaltung. |
| `scripts/` | `build.mjs` baut die Seite, `extract-manual.mjs` gleicht Bezeichnungen mit einer lokalen Kopie des Handbuchs ab. |
| `docs/superpowers/` | Entwurf und Umsetzungsplan. |

Nach jeder Änderung `npm run build` ausführen. Ein Test meldet, wenn `dist/index.html` nicht mehr zum Quelltext passt.

## Quelle

Aufbau und Bezeichnungen folgen dem [Benutzerhandbuch der EOS R6 Mark III](https://cam.start.canon/de/C022/manual/html/index.html) (ab Firmware 1.1.0). Erklärungen und Zeichnungen sind eigene. Die Seite ist eine inoffizielle Hilfe und kein Angebot von Canon.
