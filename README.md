# Menüfinder für die Canon EOS R6 Mark III

Eine Webseite, die das Kameramenü nachbildet und zu jeder Einstellung zeigt, wo sie liegt und wie man an der Kamera dorthin kommt.

**[Menüfinder öffnen](https://spitzbirne32.github.io/canon-r6-mark-iii-menue/)** · **[Kamera in 3D öffnen](https://spitzbirne32.github.io/canon-r6-mark-iii-menue/kamera.html)**

Inoffizielle Hilfe, kein Angebot von Canon.

- **Menü zum Durchklicken:** alle acht Registerkarten im Foto- und im Movie-Modus, mit Untermenüs, Auswahllisten und Reglern. Bedienung per Antippen, mit den Rädern und Tasten der Kamera oder mit der Tastatur.
- **Suche:** findet Einstellungen über ihre deutsche oder englische Bezeichnung, über Alltagswörter („Augen-AF“, „Karte löschen“, „C-Log“) und auch mit Tippfehlern. Ein Treffer springt direkt in das richtige Untermenü. Der gewählte Punkt steht danach in der Adresse und lässt sich als Link verschicken.
- **Weg an der Kamera:** Schritt für Schritt, welche Taste oder welches Rad an der Reihe ist. „Weg abspielen“ führt es auf dem Bildschirm vor.
- **Menüsprache:** Deutsch oder Englisch, je nachdem, wie die Kamera eingestellt ist.
- **Kamera in 3D:** ein drehbares Modell auf einer eigenen Seite. Zoomen geht mit dem Mausrad, auf dem Touchpad, mit zwei Fingern oder über die Knöpfe Plus und Minus. Antippen zeigt den Namen einer Taste, was sie macht, womit sie ab Werk belegt ist und wo sich das im Menü ändern lässt, nochmaliges Antippen wählt sie wieder ab. Der Schalter „Alle Beschriftungen“ beschriftet alles, was gerade zu sehen ist.
- **Anschlüsse und Speicherkarten in 3D:** In den Ansichten „Griffseite“ und „Anschlüsse“ stehen die Klappen offen, sonst öffnet sie ein eigener Knopf oder Antippen. Dahinter liegen Mikrofon, Kopfhörer, Fernbedienung, USB-C und HDMI sowie die Schächte für CFexpress Typ B und SD, jeweils mit technischen Daten und dem passenden Menüpunkt.
- **Anzeige nach Geräteeinstellung:** Beide Seiten folgen dem Gerät bei heller oder dunkler Ansicht, Schriftgröße, stärkerem Kontrast und reduzierter Bewegung.

## Benutzen

Die [Webseite](https://spitzbirne32.github.io/canon-r6-mark-iii-menue/) läuft am PC und am Handy. Ohne Internet geht es auch: [dist/index.html](dist/index.html) und [dist/kamera.html](dist/kamera.html) in denselben Ordner herunterladen und mit einem Doppelklick öffnen. Ausgewählte Werte merkt sich nur der eigene Browser.

## Was die Seite nicht kann

- Sie zeigt das volle Menü der Kreativ-Programme (P, Tv, Av, M, C1 bis C3). In A+ und SCN blendet die Kamera einen Teil der Punkte aus.
- Punkte, die die Kamera je nach Objektiv, Karte oder anderen Einstellungen abblendet, sind hier immer wählbar. Die Bedingung steht unter „Zu beachten“.
- Vorgänge wie Formatieren oder WLAN-Verbindungen werden nur bis zu ihrem Start gezeigt.
- Das 3D-Modell ist nachgezeichnet, ohne Objektiv und mit eingeklapptem Bildschirm. Die Außenmaße stammen aus dem Handbuch, die Lage der Tasten und Anschlüsse kann um ein paar Millimeter abweichen. Die Gummiklappen schwingen hier zur Seite, an der Kamera hängen sie an einer Lasche. Die Karten ragen weiter heraus als in Wirklichkeit, damit man sie erkennt.
- Aufbau und Bezeichnungen sind mit dem Handbuch abgeglichen, aber nicht an einer echten Kamera überprüft. Stimmt etwas nicht, hilft ein [Hinweis](https://github.com/spitzbirne32/canon-r6-mark-iii-menue/issues) mit Registerkarte und Seite.

## Weiterentwickeln

Voraussetzung ist Node.js ab Version 22, weitere Pakete sind nicht nötig.

```
npm test        # alle Prüfungen
npm run build   # baut dist/index.html und dist/kamera.html aus src/
```

| Ordner | Inhalt |
| --- | --- |
| `src/data/` | Menüdaten, eine Datei je Registerkarte. Die Kurzschreibweise erklärt der Kopf von `dsl.mjs`. Tasten, Anschlüsse und Kartenschächte stehen in `keys.mjs`. |
| `src/lib/` | Menülogik, Suche, Wegbeschreibung, Werte. Für das Modell Gehäuseform, Lage der Tasten, Klappen und Beschriftung. Läuft ohne Browser. |
| `src/ui/` | Kamerabildschirm, Zettel, Suchfeld, Symbole, Gestaltung. Die 3D-Seite besteht aus `kamera.mjs`, `model.mjs`, `flaps.mjs`, `kit.mjs` und `keylist.mjs`. |
| `src/vendor/` | three.js, auf die benötigten Teile gekürzt, mit Lizenz (MIT). Nur die 3D-Seite enthält es. |
| `scripts/` | `build.mjs` baut die Seite, `extract-manual.mjs` gleicht Bezeichnungen mit einer lokalen Kopie des Handbuchs ab, `vendor-three.mjs` erneuert three.js. |
| `data/` | Seitenaufbau und Bezeichnungen aus dem Handbuch. Damit vergleichen die Tests die Menüdaten. |

Nach jeder Änderung `npm run build` ausführen. Ein Test meldet, wenn die Dateien in `dist/` nicht mehr zum Quelltext passen. Was auf `main` landet, geht nach bestandenen Tests von selbst online.

## Quelle

Aufbau und Bezeichnungen folgen dem [Benutzerhandbuch der EOS R6 Mark III](https://cam.start.canon/de/C022/manual/html/index.html) (ab Firmware 1.1.0). Erklärungen und Zeichnungen sind eigene. Canon und EOS sind Marken von Canon.
