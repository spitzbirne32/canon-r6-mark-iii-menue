# R6 Mark III Menü-Simulator – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine einzelne HTML-Datei, die das komplette Menü der Canon EOS R6 Mark III bedienbar nachbildet und per Suche an jede Einstellung springt.

**Architecture:** Menüdaten liegen als reine Datenmodule vor und werden von UI-freier Logik (Baum, Suche, Wegbeschreibung) gelesen; eine dünne DOM-Schicht zeichnet das Kameradisplay. Ein Node-Skript bündelt alles zu `dist/index.html`. Ein aus dem Handbuch erzeugter Index ist die Prüfgrundlage der Daten.

**Tech Stack:** Vanilla JavaScript (ES-Module), CSS, Node ≥ 22 (`node --test`), keine npm-Abhängigkeiten.

**Spec:** `docs/superpowers/specs/2026-12-29-r6m3-menue-simulator-design.md`

## Global Constraints

- Keine Canon-Grafiken, keine kopierten Handbuchsätze im Repository; Erklärungen selbst formuliert.
- Jede Bezeichnung steht im Handbuchauszug oder ist als `shot` (nur auf Handbuch-Screenshot sichtbar) gekennzeichnet.
- Oberfläche Deutsch; Menübezeichnungen DE/EN umschaltbar.
- `dist/index.html` lädt zur Laufzeit nichts nach und läuft unter `file://`.
- Handbuchstand: Firmware ab 1.1.0, Basis-URL `https://cam.start.canon/{de|en}/C022/manual/html/`.
- Bedienbar ab 360 px Breite, vollständig per Tastatur, Kontrast mindestens 4,5:1.

## Review Focus

1. Suche mit Umlaut-Ersatz, Bindestrich oder Tippfehler („weissabgleich“, „augen af“, „bilstabilisator“) findet den Punkt trotzdem. → Task 3
2. Einstellung existiert nur in einem Modus („Zebra“ im Fotomodus gesucht): Treffer schaltet den Modus um und benennt das. → Task 3 und 4
3. Gleichnamige Punkte (Multifunktionssperre in Foto und Movie, „ISO-Empfindl. Einstellungen“ zweimal): Treffer unterscheidbar, Sprung landet am richtigen. → Task 3
4. Gespeicherter Zustand aus einer älteren Fassung oder gesperrter Speicher (`localStorage` wirft): Seite startet mit Standardwerten. → Task 2
5. Leere oder treffer­lose Suche: verständlicher Hinweis statt leerer Fläche. → Task 3 und 5

---

### Task 1: Handbuchindex und Menüdaten

**Files:** Create `scripts/extract-manual.mjs`, `data/manual-index.json`, `src/data/{shooting,af,playback,network,setup,customize,custom,mymenu,index}.mjs`, `test/data.test.mjs`

**Interfaces – Produces:**
- `manual-index.json`: `{ firmware, pages: [{ mode:'photo'|'movie'|'both', tab, no, de, en, items:[{ de, en, page }] }], terms: { [de]: en }, files: string[] }`
- `src/data/index.mjs`: `TABS: {id, de, en, color}[]`, `MENU: { photo: Page[][], movie: Page[][] }` (Index = Registerkarte)
- `Page = { de, en, items: Node[] }`
- `Node = { id, de, en, type:'choice'|'multi'|'range'|'menu'|'action'|'info', options?: Option[], def?, min?, max?, step?, children?: Node[], desc, note?, man, tags?: string[], shot?: true }`
- `Option = { de, en, desc?, shot?: true }`

- [ ] Test `Seitenaufbau entspricht dem Handbuch`: für jede Seite in `manual-index.json` stimmen Titel, Anzahl, Reihenfolge und DE/EN-Bezeichnung aller Punkte exakt; Seitenzahlen Foto 10/7/5/4/8/5/3/1, Movie 10/6/5/4/8/5/3/1.
- [ ] Test `jede Bezeichnung ist belegt`: jede Bezeichnung in Untermenüs und Optionen ist Schlüssel in `terms` oder trägt `shot`.
- [ ] Test `Knoten sind vollständig`: eindeutige `id` je Modus, nicht leere `desc`, `man` in `files`, `def` zeigt auf vorhandene Option, `min ≤ def ≤ max`.
- [ ] `node --test test/data.test.mjs` schlägt fehl (Module fehlen).
- [ ] Extraktor schreiben (liest lokal geladene Handbuchseiten, gibt nur Bezeichnungen aus), Index erzeugen.
- [ ] Datenmodule je Registerkarte aus Handbuchseite und Screenshot schreiben, nach jeder Registerkarte testen und committen.

### Task 2: Menülogik

**Files:** Create `src/lib/menu.mjs`, `test/menu.test.mjs`

**Interfaces – Consumes:** `TABS`, `MENU`. **Produces:**
- `createState(menu, storage?) -> State` mit `mode, tab, page, row, stack: string[], values`
- `move(state, dir:'tab+'|'tab-'|'page+'|'page-'|'row+'|'row-')`, `open(state)`, `back(state)`, `jump(state, path)`
- `getValue(state, node)`, `setValue(state, node, value)`, `resetAll(state)`, `isChanged(state, node)`
- `Path = { mode, tab, page, row, sub: string[] }`

- [ ] Tests: Registerkarten und Seiten laufen am Ende um; `page+` auf der letzten Seite springt zur ersten Seite der nächsten Registerkarte; `open` auf `menu` legt auf den Stapel, `back` nimmt ihn weg; Moduswechsel behält die Registerkarte und begrenzt Seite und Zeile; `createState` mit defektem JSON, unbekannter Option und werfendem Speicher liefert Standardwerte.
- [ ] Fehlschlag sehen, umsetzen, Tests grün, Commit.

### Task 3: Suche

**Files:** Create `src/lib/search.mjs`, `test/search.test.mjs`

**Interfaces – Produces:** `buildIndex(tabs, menu) -> Index`, `search(index, query, {mode, limit}) -> Hit[]`, `Hit = { path: Path, node, option?, trail: string[], modes: ('photo'|'movie')[], score }`, `normalize(text) -> string`

- [ ] Tests: `weissabgleich`, `Weißabgleich`, `white balance` → erster Treffer „Weißabgleich-Einstellung“; `augen af` → „Augenerkennung“; `serienbild` → „Betriebsart“; `bilstabilisator` → „IS (Bildstabilisator) Modus“; `zebra` im Fotomodus → Treffer mit `modes: ['movie']`; `iso` liefert Foto- und Movie-Punkt getrennt; `''` und `xyzxyz` → `[]`; **jeder** Knoten findet sich über seine eigene deutsche und englische Bezeichnung unter den ersten fünf Treffern.
- [ ] Fehlschlag sehen, umsetzen (Wortanfang > Wortteil > Editierabstand 1–2, Titel > Schlagwort > Option > Pfad), Tests grün, Commit.

### Task 4: Wegbeschreibung

**Files:** Create `src/lib/route.mjs`, `test/route.test.mjs`

**Interfaces – Produces:** `route(tabs, menu, path, currentMode, lang) -> Step[]`, `Step = { control:'switch'|'menu'|'dial2'|'main'|'dial1'|'set', text }`

- [ ] Tests: Foto „Betriebsart“ → MENU, Registerkarte 1, Seite 6 von 10, Zeile 1, SET; Movie-Punkt aus dem Fotomodus beginnt mit Schritt `switch`; Untermenüpunkt endet mit je einem `dial1`/`set`-Paar pro Ebene.
- [ ] Fehlschlag sehen, umsetzen, Tests grün, Commit.

### Task 5: Oberfläche und Build

**Files:** Create `src/index.html`, `src/ui/{app,screen,searchbox,panel,icons}.mjs`, `src/ui/style.css`, `scripts/build.mjs`, `dist/index.html`, `test/build.test.mjs`, `README.md`

- [ ] Tests: Build enthält weder `import`-Anweisungen noch externe `src`/`href` außer Links ins Handbuch; Build ist aktuell (erneuter Build ergibt dieselbe Datei).
- [ ] Gestaltung mit der Skill `hallmark` festlegen, dann umsetzen: Kameradisplay, Bedienelemente, Suche mit Trefferliste, Wegbeschreibung, Moduswechsel, Sprache.
- [ ] Im Browser prüfen: 1440, 768, 375 px; Tastaturbedienung; Suche → Sprung → Markierung; Konsole ohne Fehler.
- [ ] Commit.

### Task 6: Gesamtprüfung

- [ ] Alle Seiten des Simulators mit den Handbuch-Screenshots abgleichen (Reihenfolge, Standardwerte).
- [ ] Skill `superpowers:verification-before-completion`: `node --test`, Build, Browserdurchlauf aller Seiten in beiden Modi.
- [ ] Code-Review, Befunde beheben, Push, privater Link fürs Handy.
