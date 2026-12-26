# Risebrick Engine: Übergabe und Bauauftrag (Phase 5)

> **Veraltet.** Was noch gilt, steht in `engine/README.md` („Rules for systems and games“), der Plan in `PLAN.md`. Diese Datei nicht mehr als Auftrag benutzen.

Stand: 15.12.2026, Branch `claude/pensive-thompson-xc1jj1`.

Diese Datei hat zwei Teile:
- **Teil A:** der Prompt zum Reinkopieren für das Modell, das die Engine baut.
- **Teil B:** die vollständige technische Vorgabe, auf die der Prompt verweist.

Bei Widerspruch gilt `CLAUDE.md` (Phase 5 und Projektstand) vor dieser Datei.

---

## Teil A: Prompt zum Reinkopieren

```text
Du baust die Engine von Risebrick (Repo-Ordner trendforge, Paket engine/).
Risebrick ist ein SaaS für erwachsene Roblox-Entwickler: Aus einem Satz oder der
Mechanik eines Trend-Spiels entsteht ein komplettes, spielbares Roblox-Spiel in
jedem Genre (Horror mit Story, Cutscenes und Jumpscares, Tycoon, Obby, Fahrzeuge,
Flugzeuge, Kampf, Simulator …), mit Koop für Freunde, Shop und Monetarisierung.
Ein Bau darf mehrere Stunden dauern. Qualität geht vor Tempo.

LIES ZUERST, vollständig und in dieser Reihenfolge:
1. CLAUDE.md (Abschnitt „Phase 5“, „Regeln“ und „Projektstand“; verbindlich)
2. engine/HANDOFF.md (diese Vorgabe, Teil B)
3. engine/README.md
4. engine/src/*.ts, engine/runtime/*.luau, alle engine/library/*/*/ (system.json,
   shared/server/client.luau, test.luau), engine/examples/*.json
Fang erst an zu programmieren, wenn du den bestehenden Code verstanden hast.
Erfinde keine Roblox-APIs: prüfe jede Klasse, Eigenschaft und Methode im
Roblox-API-Dump (engine/roblox.yml bzw. dem Dump vom Roblox-CDN) und jede
Open-Cloud-Schnittstelle in der aktuellen offiziellen Doku. Was du nicht
belegen kannst, markierst du als „ungeprüft“ und baust es nicht als fertig ein.

KERNIDEE (nicht ändern):
- Genres werden NIE einzeln beigebracht. Es gibt ca. 30 genre-neutrale,
  getestete Grundbausteine. Jedes Spiel entsteht durch Kombination plus
  eigenen Code. Horror = Gegner + Wahrnehmung + Kamera + Sound + Licht +
  Auslöser + Story. Tycoon = Wirtschaft + Spawner + Förderband + Shop + Speichern.
- Agenten-Schleife nach dem Vorbild Voyager (arxiv.org/abs/2305.16291):
  planen → bauen → ausführen → prüfen → reparieren, bis alle Prüfungen grün
  sind oder ein Limit greift. Was besteht, kommt mit Tests und Herkunft in eine
  Fähigkeiten-Bibliothek, die beim nächsten Spiel per Suche wiederverwendet wird.
- Kein Slop: Ein Spiel gilt erst als fertig, wenn es gebaut, ausgeführt,
  automatisch geprüft UND in Roblox Studio angeschaut (Screenshots + Bewertung)
  wurde. Was der Test-Katalog nicht belegt, wird nicht als fertig bezeichnet.

HARTE REGELN:
- Von Trend-Spielen nur die Mechanik übernehmen, nie Namen, Assets, Texte, Map
  oder Code. Eigener Dreh ist Pflicht. Ähnlichkeits-Check vor dem Veröffentlichen.
- Im generierten Spiel: keine HTTP-Calls, DataStore nur über den Speicher-
  Baustein (Session-Locking), alles server-autoritativ, Clients sind nie
  vertrauenswürdig. ProcessReceipt idempotent. Inhalte nach Roblox-Richtlinien
  (Horror ja, Gore nur im erlaubten Maß). Keine Spielerdaten außerhalb von Roblox.
- Kosten loggen: Tokens (Ein/Aus), Modell, Laufzeit, Anzahl Reparaturrunden pro
  Bau und pro Agent. Festes Budget pro Bau und pro Nacht.
- Secrets nur in Env-Variablen (.env.example pflegen), nie im Code, nie im Log.
- Bausteinregel: shared.luau ist abhängigkeitsfrei (reines Luau + task) und wird
  mit Lune getestet; Roblox-Dienste nur in server.luau/client.luau. --!strict, Tabs.
- Jeder Baustein: system.json (summary so geschrieben, dass ein Agent ihn ohne
  Code-Lesen richtig benutzt), Config mit Grenzen (min/max/default), test.luau,
  Selene ohne Warnungen.
- Bestehende Bausteine und Gates nicht kaputt machen. Bevor du etwas umbaust,
  laufen lassen: cd engine && npm run check && npm test && npm run check-library.
- Am Ende jedes Meilensteins: alle Engine-Checks grün, `npm run build` im
  Hauptprojekt grün, CLAUDE.md „Projektstand“ und engine/README.md (Status-
  Tabelle) aktualisiert, kleine Commits mit klarer Nachricht.

REIHENFOLGE (Meilensteine M1–M7 mit Abnahmekriterien in HANDOFF.md, Teil B §12):
M1 Grundbausteine vollständig (Katalog in §4), Horror-Bausteine zuerst.
M2 Level-Bau (Map aus Räumen/Modulen) + Asset-Manifest.
M3 Agenten-Schleife + CLI `npm run engine -- "<prompt>"` + Kostenlog.
M4 Fähigkeiten-Bibliothek mit Suche + Test-Katalog (50+ Prompts).
M5 Headless-Tests auf echten Roblox-Servern (Open Cloud Luau Execution).
M6 Playtest-Farm in Roblox Studio (Windows/Mac des Owners), Koop-Tests.
M7 Worker für lange Bauten, Job-API fürs Dashboard, Nachtschicht.

Ziel-Testfall für M1–M6 (muss am Ende durchlaufen):
„Koop-Horror für 1–4 Spieler in einem verlassenen Krankenhaus: Intro-Cutscene
mit Story, dunkle Flure, Taschenlampe mit Batterie, ein Monster, das hört und
sieht und jagt, Verstecken in Schränken, Schlüssel und Türen, drei Kapitel mit
Zielen, zwei Jumpscares mit Schrei und Kamerawackeln, Wiederbeleben durch
Mitspieler, Finale-Cutscene, Shop mit Game Pass ‚Bessere Taschenlampe‘ und
Developer Product ‚Wiederbeleben‘.“
Danach als zweiter Beweis ein Tycoon und ein Flugzeug-Spiel.

ARBEITSWEISE:
- Arbeite in kleinen, geprüften Schritten. Nach jedem Baustein: Tests, Lint,
  Commit. Keine großen Würfe ohne Zwischenprüfung.
- Wenn etwas nur auf dem Rechner des Owners geht (Roblox Studio, Studio-MCP,
  Open-Cloud-Keys), bau es vollständig vor, dokumentiere die Schritte in
  engine/README.md und markiere es als „wartet auf Owner“.
- Berichte am Ende jedes Meilensteins ehrlich: was fertig und geprüft ist, was
  ungeprüft ist, was fehlt, was es gekostet hat.
- Frag den Owner, bevor du vom Plan abweichst oder Geld ausgibst (API-Budget,
  Server, Lizenzen).
```

---

## Teil B: Technische Vorgabe

### §1 Ziel und Qualitätsmaßstab

- **Eingabe:** ein Satz („Koop-Horror im Krankenhaus …“) oder ein Trend (Mechanik aus `lib/data/roblox-mechanics.json` bzw. später der Tabelle `mechanics`) plus eigener Dreh.
- **Ausgabe:**
  - eine `.rbxlx`, die sofort in Roblox Studio startet und spielbar ist;
  - ein Bericht: was gebaut wurde, welche Prüfungen grün sind, Screenshots, Kosten;
  - Vorschläge für Icon und Thumbnails aus echten Screenshots, ohne Bild-KI.
- **Qualitätsmaßstab:** Ein Spieler merkt nicht, dass es generiert ist. Das heißt:
  - keine Platzhalter-Texte, keine kaputten UIs, keine Fehler im Output;
  - Tempo und Belohnungen sind gezielt gesetzt;
  - die Map ist begehbar, beleuchtet und hat keine Lücken;
  - Koop funktioniert mit 1 bis N Spielern.
- **Ehrlichkeit:** Die Engine behauptet nichts, was nicht geprüft ist. Was nur durch Code-Prüfungen gelaufen ist, aber nicht in Studio angeschaut wurde, heißt im Bericht „ungesehen“.

### §2 Ist-Stand (was schon da ist)

| Teil | Datei(en) | Stand |
|---|---|---|
| Bauplan-Schema (GameSpec, zod) | `src/spec.ts` | fertig: meta, design, systems + config, monetization (gamePasses/products), custom-Module |
| Bibliotheksformat, Config-Prüfung, Abhängigkeitsreihenfolge | `src/library.ts` | fertig (Typen: number, integer, string, boolean, enum, color, vector3, list, object) |
| Runtime-Boot | `runtime/Boot*.luau` | fertig: Init/Start pro System, Fehler pro System sichtbar, `ctx.systems`, `ctx.shared` |
| Build | `src/build.ts` | Rojo-Projekt → `out/<slug>/game.rbxlx` |
| Gates | `src/gates.ts` | Selene (Roblox-Std aus `roblox.yml`), Rojo, Place-Struktur (`scripts/inspect-place.luau`), Bibliothek: Selene + Lune-Tests (`scripts/test-luau.luau`) |
| CLI | `src/cli.ts` | `build-game <spec.json>`, `check-library` |
| Bausteine | `library/core/signal`, `core/state`, `camera/sequence`, `world/atmosphere` | fertig, 16 Luau-Tests |
| Beispiele | `examples/horror-intro.json`, `horror-atmosphaere.json` | Intro-Cutscene, Kapitel, Jumpscare-Kleber als Custom-Modul |

**Werkzeuge:** `cargo install rojo selene lune --locked` (Rojo 7.x, Selene 0.33+, Lune 0.11+).

**Befehle** (in `engine/`):
```bash
npm install
npm run check           # TypeScript-Typen
npm test                # TypeScript-Tests
npm run check-library   # alle Bausteine: Selene + Luau-Tests
npm run build-game -- examples/horror-intro.json
```

**Bekannte Grenzen:**
- Noch nie in Roblox Studio geöffnet.
- In der Cloud-Umgebung sind GitHub-Downloads gesperrt. Deshalb ist `roblox.yml` eingecheckt.

### §3 Zielarchitektur

```
Prompt / Trend + Dreh
  → Designer      : Spielidee, Core Loop, Story-Beats, Kapitel, Ziele, Tempo
  → Architekt     : wählt Bausteine + Config, plant Custom-Module, Netzwerk-Fluss
  → Level-Bauer   : Map aus Modulen (Räume, Flure, Außenbereiche), Licht, Spawn,
                    Kamera-Punkte, Auslöser-Zonen, Verstecke, Pfade fürs NPC-Mesh
  → Programmierer : Custom-Luau (Kleber zwischen Bausteinen, Spezialmechaniken)
  → Asset-Kurator : Modelle, Animationen, Sounds aus dem Manifest (§8)
  → Build         : GameSpec → Rojo → .rbxlx
  → Gates (§6)    : Lint → Typen → Build → Struktur → Logik-Tests → Simulation
                    → Server-Tests → Playtest + Screenshots + Bewertung
  → Reparatur     : Befunde zurück an den zuständigen Agenten, neue Runde
  → Ergebnis      : .rbxlx + Bericht + Screenshots + Kostenlog
  → Bibliothek    : geprüfter neuer Code wird als Fähigkeit gespeichert (§7)
```

**GameSpec erweitern** (abwärtskompatibel, `version` hochzählen und migrieren):
- `world`: Module/Räume mit Verbindungen, Licht-Zonen, Spawn-Punkte, Kamera-Punkte, Zonen, Verstecke, Wegpunkte. Der Level-Bauer erzeugt daraus Parts und Modelle.
- `assets`: verwendete Asset-IDs aus dem Manifest, mit Lizenz und Herkunft.
- `story`: Kapitel → Ziele → Auslöser → Cutscenes → Dialoge, als Datenstruktur, nicht als Freitext.
- `multiplayer`: min/max Spieler und Sync-Regeln (z. B. „Cutscene für alle“, „Ziel zählt fürs Team“, „Tod → Zuschauer → Wiederbeleben“).
- `tests`: Abnahmekriterien dieses Spiels in maschinenprüfbarer Form (§9).

### §4 Baustein-Katalog (M1)

Jeder Baustein liegt in `library/<kategorie>/<name>/` und hat:
- `system.json`: id, title, summary, genres, dependsOn, config mit Grenzen;
- `shared.luau` (reine Logik, getestet), dazu `server.luau` und/oder `client.luau`;
- `test.luau`.

API-Konvention:
- **Server:** `ctx.systems[id]:Methode(...)`.
- **Client:** dasselbe Muster.
- **Ereignisse:** über `core/signal`.

**Netzwerk und Kern**

| id | Aufgabe |
|---|---|
| `core/signal` | fertig |
| `core/state` | fertig: Runden, Kapitel, Phasen |
| `core/net` | Remotes typisiert und gebündelt, Rate-Limit pro Spieler, Validierung aller Client-Eingaben, Server bestätigt |
| `core/save` | DataStore mit Session-Locking, Versionen/Migration, Autosave, Speichern beim Verlassen und beim Server-Ende, Retry/Backoff, keine Fremddaten |
| `core/party` | Team- und Koop-Zustand: wer lebt, wer zuschaut, gemeinsamer Fortschritt, Late-Join holt den Stand nach |

**Welt**

| id | Aufgabe |
|---|---|
| `world/atmosphere` | fertig: Presets (Horror, Tag, Nacht …) |
| `world/lighting-zones` | Licht pro Bereich, Flackern, Stromausfall, Tag-Nacht-Zyklus, Sonnenstand, Schatten (Future/ShadowMap, prüfen) |
| `world/triggers` | Auslöser-Zonen (betreten, verlassen, für alle/einen, einmalig/wiederholt) |
| `world/doors` | Türen, Schlösser, Schlüssel, Codes, Hebel, ProximityPrompts |
| `world/movers` | bewegte Teile, Förderbänder, Aufzüge, Plattformen (Obby) |
| `world/spawner` | Objekte/Gegner/Items erzeugen mit Limits, Pools, Respawn |
| `world/hiding` | Verstecke (Schrank, Bett): Kamera wechselt, Monster findet nur bei Fehlern |

**Spieler**

| id | Aufgabe |
|---|---|
| `player/abilities` | Sprint, Ausdauer, Ducken, Taschenlampe mit Batterie, Doppelsprung, Dash |
| `player/health` | Leben, Schaden, Tod, Zuschauen, Wiederbeleben durch Mitspieler, Checkpoints |
| `player/inventory` | Slots, Stapel, Ausrüsten, Benutzen, Speichern über `core/save` |
| `player/combat` | Nahkampf/Fernkampf, Trefferprüfung auf dem Server, Abklingzeiten |

**NPCs**

| id | Aufgabe |
|---|---|
| `npc/agent` | Wegfindung (PathfindingService), Zustände (patrouillieren, suchen, jagen, verlieren), Sicht (Kegel + Raycast + Licht), Gehör (Sprint/Türen/Schreie erzeugen Lärm), Schwierigkeit skaliert mit Spielerzahl, nie unfair (Fluchtweg, Vorwarnung) |
| `npc/dialogue` | Dialogbäume, Entscheidungen, Bedingungen, Story-Flags |

**Kamera, Sound, Story**

| id | Aufgabe |
|---|---|
| `camera/sequence` | fertig: Cutscenes, Wackeln, Untertitel |
| `camera/modes` | Ego, Schulter, Top-Down, feste Kamera, Fahrzeug-Kamera |
| `fx/jumpscare` | Auslöser + Monster/Bild + Schrei + Wackeln + Blitz, Abklingzeit, max. Häufigkeit |
| `audio/sound` | Ambient-Schichten, 3D-Sounds, Musik-Zustände (ruhig, Spannung, Jagd), Lautstärke-Ducking |
| `story/objectives` | Kapitel → Ziele → Fortschritt fürs Team, HUD-Anzeige, Hinweise nach Zeit |

**Wirtschaft und Monetarisierung**

| id | Aufgabe |
|---|---|
| `economy/currency` | Währungen, Einkommen, Multiplikatoren, Anti-Exploit |
| `economy/shop` | Shop-UI und -Logik für Items, Upgrades und Game Passes |
| `economy/tycoon` | Plots, Kaufknöpfe, Dropper, Upgrades, Rebirth |
| `monetization/passes` | Game Passes prüfen (MarketplaceService), Vorteile anwenden |
| `monetization/products` | Developer Products, `ProcessReceipt` idempotent, mit Kaufprotokoll in `core/save` |
| `meta/leaderboard` | Bestenlisten (OrderedDataStore), Ranglisten-Board in der Welt |

**Fahrzeuge**

| id | Aufgabe |
|---|---|
| `vehicle/car` | Fahrzeug mit Constraints, Steuerung PC/Handy/Controller, Netzwerkbesitz |
| `vehicle/aircraft` | Flugphysik (Auftrieb, Schub, Widerstand, Neigung) über VectorForce/AlignOrientation, Start/Landung |

**UI**

| id | Aufgabe |
|---|---|
| `ui/hud` | Leben, Ausdauer, Batterie, Währung, Ziel, Mitteilungen |
| `ui/menu` | Start, Einstellungen, Shop-Fenster; Handy-tauglich (Touch, Safe Area); Controller |
| `ui/notify` | Toasts, Kapitel-Titel, Untertitel-Stil einheitlich |

**Regeln für alle Bausteine:**
- Alles server-autoritativ, Client nur Anzeige und Eingabe.
- Funktioniert mit 1 bis 50 Spielern.
- Kein `wait()`, sondern `task.wait`. Kein `spawn`.
- Verbindungen werden aufgeräumt (Maid/Trove-Muster in `core/signal`).
- Performance-Budgets: keine Schleifen pro Frame auf dem Server ohne Grund; NPC-Updates gedrosselt.

**Reihenfolge in M1:** zuerst die Horror-Kette (`core/net`, `core/save`, `core/party`, `world/triggers`, `world/doors`, `world/hiding`, `world/lighting-zones`, `player/abilities`, `player/health`, `npc/agent`, `fx/jumpscare`, `audio/sound`, `story/objectives`, `npc/dialogue`, `ui/*`, `monetization/*`), dann der Rest.

### §5 Level-Bau (M2)

- **Modulare Map:** Räume, Flure und Außenstücke als Module mit Andockpunkten. Der Level-Bauer setzt einen Graphen aus Modulen zusammen und prüft:
  - alles erreichbar,
  - keine Überlappung,
  - Spawn sicher,
  - Wege fürs NPC-Mesh.
- **Zwei Quellen für Module:**
  - prozedural aus Parts (Wände, Böden, Türen, Licht) mit Material und Farbe nach Theme;
  - kuratierte Modelle aus dem Manifest (§8).
- **Pro Raum:** Licht-Zone, Sound-Zone, Auslöser, Verstecke, Kamera-Punkte für Cutscenes.
- **Prüfung ohne Studio:** Lune liest die `.rbxlx` und prüft Geometrie, Erreichbarkeit (Raster/Graph) und fehlende Referenzen.

### §6 Prüfstufen (Gates)

Reihenfolge von billig nach teuer. Jede Stufe liefert Befunde in einem Format, das der Reparatur-Agent versteht: Datei, Zeile, Regel, Text, Vorschlag.

1. **Selene** (fertig): Fehler blockieren, Warnungen sind Befunde.
2. **Luau-Typprüfung:** `luau-lsp analyze` oder `luau --!strict` mit Roblox-Typdefinitionen. Ob das offline geht, prüfen.
3. **Rojo-Build** (fertig).
4. **Place-Struktur** (fertig, erweitern): alle Bausteine vorhanden, Remotes, Spawn, keine leeren Skripte, Map-Prüfungen aus §5.
5. **Logik-Tests mit Lune:** `shared.luau` aller Bausteine plus Tests, die der Agent für Custom-Code mitschreibt.
6. **Simulation:**
   - Wirtschaft über N Stunden simulieren (Einkommen, Preise, Zeit bis Upgrade);
   - Story-Graph durchlaufen (jedes Kapitel lösbar, keine Sackgassen);
   - Monster-Fairness (Fluchtweg vorhanden).
7. **Server-Tests** (M5): Open Cloud Luau Execution API, Skript läuft auf einem echten Roblox-Server gegen die hochgeladene Place-Version. Laut Spec max. 5 min, nichts wird gespeichert. Endpunkte, Limits und Scopes in der aktuellen Doku prüfen.
8. **Playtest** (M6): Roblox Studio auf Windows/Mac, gesteuert über Studio-MCP (aktuellen Stand prüfen).
   - Bots: Start, Laufen, Ziele, Tod, Wiederbeleben, Kauf im Test-Modus.
   - Mehrere Clients für Koop.
   - Screenshots an festen Punkten. Ein Vision-Modell bewertet sie: dunkel genug, aber lesbar? UI überlappt? Map leer?
   - Fehler-Log aus der Ausgabe.

**Abbruchlimit:** max. Reparaturrunden pro Stufe und Gesamtbudget pro Bau (Tokens und Zeit) aus der Config. Bei Abbruch ist das Ergebnis ein ehrlicher Fehlbericht, kein halbes Spiel als „fertig“.

### §7 Agenten-Schleife und Fähigkeiten-Bibliothek (M3, M4)

**Modell-Aufrufe**
- Hinter einer eigenen Schnittstelle (`src/llm.ts`), damit das Modell austauschbar ist.
- Key aus Env, nie im Code. Variablennamen in `.env.example`.

**Werkzeuge der Agenten**
- `lookup_api(klasse|member)`: aus dem Roblox-API-Dump.
- `search_docs(thema)`: lokaler Index aus der Creator-Doku. Nur offizielle Quellen, mit Datum.
- `search_library(text)` und `search_skills(text)`: Bausteine und gelernte Fähigkeiten.
- `read_file`, `write_file` (nur im Projektordner des Baus), `run_gates(stufen)`.

**Ablauf**
- Jeder Agent bekommt nur, was er braucht: Ausschnitt der Spec, betroffene Dateien, Befunde.
- Keine riesigen Kontexte.

**Kostenlog** in `out/<slug>/cost.json` und als Zeilen-Log. Pro Aufruf:
- Agent, Modell, Tokens ein/aus, Dauer, Ergebnis.

Am Ende eine Summe. Das Format soll später 1:1 in die Supabase-Tabelle `generations` passen.

**CLI**
```bash
npm run engine -- "<prompt>" [--trend <universeId> --twist "<dreh>"] [--budget-usd 20] [--max-hours 4]
```

**Fähigkeiten-Bibliothek** (`skills/`)
- Jede Fähigkeit ist ein Ordner mit:
  - Code,
  - Beschreibung (wofür, Grenzen),
  - Tests,
  - Herkunft (welcher Bau, welcher Prompt, Datum),
  - Prüfstatus.
- Suche über Embeddings oder BM25 lokal, ohne externen Dienst, solange es reicht.
- Übernahme in `library/` erst nach Review durch einen Menschen.

**Lernen aus Fehlern:** Fehlerbilder mit Lösung speichern („Fehler X → Ursache → Fix“), damit dieselbe Reparatur nicht jedes Mal neu erfunden wird.

### §8 Assets: Modelle, Animationen, Sounds

**Manifest** `assets/manifest.json`. Pro Asset:
- id, Typ, Tags (Theme, Stimmung), Lizenz/Quelle, geprüft (ja/nein), Vorschaubild, Größe.

Nur Assets aus dem Manifest dürfen in Spiele.

**Quellen**
- Roblox-Standardanimationen und -sounds.
- Creator Store, mit Lizenz pro Asset prüfen.
- Eigene Uploads über die Open Cloud Assets API. Moderation, Rechte und Limits beachten.

**Animationen** (größter offener Punkt)
- Prüfen, ob Animationen automatisch hochgeladen werden können und wem sie gehören müssen (Ersteller/Gruppe des Spiels).
- Bis das geklärt ist:
  - prozedurale Bewegung per Code (Motor6D/CFrame, Tweens, IK-Controls),
  - Standard- und Store-Animationen,
  - Kamera-Arbeit statt Figuren-Animation in Cutscenes.

**Sounds**
- Schreie, Ambient und Musik aus der Store-Bibliothek, oder selbst erzeugt und hochgeladen.
- Lautheit normalisieren.

**3D-Modelle**
- Kuratierte Sets pro Theme.
- Roblox' 3D-Generierung (Cube) in der Playtest-Farm testen, bevor sie genutzt wird.

**Keine Assets von Trend-Spielen, nie.**

### §9 Test-Katalog (M4)

**Format:** `benchmark/<id>.json` mit Prompt, Genre-Tags und Abnahmekriterien. Die Kriterien sind maschinenprüfbar, wo möglich. Beispiele:
- „Kapitel 1 lösbar in < 10 min durch Bot“
- „Monster entdeckt Spieler mit Licht in 15 Studs Sicht in < 2 s“
- „Kauf ‚Wiederbeleben‘ zweimal mit derselben Receipt-ID → nur ein Effekt“
- „Cutscene startet für alle 4 Clients innerhalb von 0,5 s“
- Screenshot-Kriterien für die Vision-Bewertung.

**Mindestens 50 Prompts**, gleichmäßig verteilt:
- Horror (Story, Koop, Solo),
- Tycoon,
- Simulator,
- Obby,
- Rennen/Fahrzeuge,
- Flugzeug,
- Kampf/Arena,
- Rollenspiel,
- Rätsel,
- Überleben,
- Sport,
- Gemischtes.

**Wöchentlicher Lauf:** Erfolgsquote pro Genre und pro Kriterium, Kosten pro Bau, Trend über die Wochen. Ergebnisse in `benchmark/results/`.

### §10 Koop und Roblox-Logik

- Jedes Spiel wird mit 1, 2 und 4 Spielern getestet (Spieleranzahl laut Spec).
- **Regeln:**
  - Cutscenes für alle synchron oder pro Spieler, laut Spec.
  - Ziele zählen fürs Team.
  - Late-Join bekommt den aktuellen Stand.
  - Ein Spieler, der geht, blockiert nichts.
  - Tod → Zuschauen → Wiederbeleben oder Checkpoint.
- **Netzwerkbesitz** bei Fahrzeugen und physikalischen Objekten bewusst setzen.
- **Eingabe:** PC, Handy (Touch-Steuerung, Lesbarkeit) und Controller.
- **Leistung auf schwachen Handys:** Teile-Anzahl, Lichter und Partikel begrenzen. Budgets in der Config.

### §11 Lange Bauten, Worker, Dashboard (M7)

- Ein Bau kann Stunden dauern. Netlify-Funktionen sind dafür zu kurz. Deshalb ein **eigener Worker** (Node-Prozess auf VPS oder Rechner des Owners) mit Warteschlange.
- **Job-API:**
  - `POST /jobs` (Prompt/Trend, Dreh, Budget) → Job-ID;
  - `GET /jobs/:id` → Status, aktuelle Stufe, Fortschritt, Kosten, Logs, Screenshots;
  - Abbrechen.
- Status und Ergebnis später in Supabase (`generations`), mit Phase 3.
- Das Dashboard (`components/dashboard/BuildPanel.tsx`) zeigt heute eine Demo. Später zeigt es die echten Stufen aus dem Job.
- **Nachtschicht:** Aufträge aus echten Chart-Daten (`lib/data/`), festes Budget pro Nacht. Behalten, was besteht; Gescheitertes wird Auftrag der nächsten Nacht. Bericht am Morgen.

### §12 Meilensteine und Abnahme

| M | Inhalt | Abnahme (alles muss stimmen) |
|---|---|---|
| M1 | Bausteine §4 | Jeder Baustein mit system.json, Tests, Selene ohne Warnungen; `npm run check-library` grün; Beispiel-Specs für Horror, Tycoon und Flugzeug bauen ohne Gate-Fehler |
| M2 | Level-Bau + Asset-Manifest | Krankenhaus-Map aus Modulen, Erreichbarkeit geprüft, Licht/Sound/Verstecke gesetzt; Manifest mit Lizenzangaben |
| M3 | Agenten-Schleife + CLI + Kostenlog | `npm run engine -- "<Ziel-Testfall>"` erzeugt eine `.rbxlx`, die alle lokalen Gates besteht; cost.json vollständig |
| M4 | Bibliothek + Test-Katalog | 50+ Benchmark-Prompts, Lauf mit Ergebnis-Tabelle; Fähigkeiten werden beim zweiten Lauf wiedergefunden (messbar weniger Tokens/Runden) |
| M5 | Server-Tests | Ziel-Testfall läuft auf echtem Roblox-Server ohne Fehler; Receipt-Idempotenz bewiesen |
| M6 | Playtest-Farm | Ziel-Testfall in Studio mit 1 und 4 Spielern gespielt, Screenshots bewertet, Bericht „gesehen“ |
| M7 | Worker + Job-API + Nachtschicht | Bau über die API startbar, Fortschritt abrufbar, Nachtschicht läuft mit Budget und Bericht |

Nach jedem Meilenstein:
- `npm run build` im Hauptprojekt grün;
- CLAUDE.md-Projektstand und README-Statustabelle aktualisiert;
- ehrlicher Bericht an den Owner.

### §13 Was der Owner liefern muss

- **API-Key für das Sprachmodell** (ab M3), als Env-Variable.
- **Roblox Open Cloud API-Key** mit passenden Scopes und ein Test-Spiel (Universe + Place) für M5.
- **Windows- oder Mac-Rechner mit Roblox Studio** (und Studio-MCP) für M6.
- **Server für den Worker** (M7) und ein Budget pro Bau und pro Nacht.

### §14 Offene Fragen (vor dem Einbau in der aktuellen Doku prüfen)

1. Lassen sich Animationen per Open Cloud hochladen, und wem müssen sie gehören, damit das Spiel des Nutzers sie abspielen darf?
2. Open Cloud Luau Execution: aktuelle Endpunkte, Limits, Kosten, Scopes.
3. Können Game Passes und Developer Products per OAuth im Namen des Nutzers angelegt werden? Developer Products lassen sich nicht löschen.
4. Studio-MCP: aktueller Funktionsumfang (Play-Modus starten, mehrere Clients, Screenshots, Eingaben).
5. Cube / 3D-Generierung: Zugang, Qualität, Lizenz der Ergebnisse.
6. Roblox-Inhaltseinstufung für Horror mit Jumpscares: welche Angaben im Fragebogen.

### §15 Was nicht passieren darf

- Genre-Pakete („horror-engine“, „tycoon-template“) statt Bausteinen.
- Code, Namen, Texte, Bilder oder Maps eines Trend-Spiels übernehmen.
- Ein Spiel als fertig melden, das nicht alle Gates bestanden hat.
- Erfundene Roblox-APIs oder ungeprüfte Open-Cloud-Aufrufe als fertig einbauen.
- Secrets im Code, im Log oder im Repo.
- Bestehende, grüne Tests löschen oder abschwächen, damit etwas grün wird.
