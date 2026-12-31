# Risebrick: Gesamtplan bis zum besten KI-Studio für Roblox

Stand 23.12.2026, geschrieben für die nächste Claude-Sitzung und für den Owner.

**So benutzt du diese Datei:** Kapitel 1 bis 3 einmal lesen. Danach pro Sitzung **eine** Etappe aus Kapitel 5 nehmen, nur deren Abschnitt lesen, bauen, prüfen, Haken setzen, pushen. Bei Widerspruch gelten zuerst die neuesten Worte des Owners, dann `CLAUDE.md`, dann diese Datei. Zahlen als Ziel („mindestens 4 von 5“) sind Vorschläge von Claude, keine Vorgaben des Owners. 

Inhalt: 1 Ziel · 2 Ehrlicher Stand · 3 So soll es für den Kunden laufen · 4 Reihenfolge · 5 Etappen · 6 Was ein gutes Spiel ausmacht · 7 Aufgaben des Owners · 8 Offene Entscheidungen · 9 Risiken und Plan B · 10 Was wir nicht machen · 11 Technik für den Start einer Sitzung · 12 Fertige Aufträge zum Reinkopieren

---

## 1 Ziel

Der Owner will die beste Web-App der Welt, mit der erwachsene Entwickler Roblox-Spiele bauen. Seine Worte: Roblox „besteht aus Gedanken, Intelligenz und Design und dass den User gefällt“. Es soll ein komplettes Spiel entstehen, mit Modellen, Animationen, Kamera, Cutscene und Shop, und kein Prototyp aus Blöcken.

**Das KI-Entwicklerstudio** ist die Antwort darauf. Risebrick arbeitet wie ein gutes Studio: klein bauen, spielen, merken was nervt, verbessern. Der Satz des Kunden ist der Anfang eines Gesprächs, nicht die ganze Bestellung.

| Wer | Aufgabe |
|---|---|
| Claude (Designer) | Entscheidet, was Spaß macht, was besonders ist, wie es aussieht und warum man wiederkommt |
| Kunde (Chef) | Wählt das Konzept, spielt, sagt was stört, gibt frei |
| Engine (Werkstatt) | Baut, prüft, findet Fehler. Trifft keine Designentscheidungen |
| Claude (Kritiker) | Sieht sich Bilder und Messwerte des Baus an und verlangt Verbesserungen |
| Echte Spieler | Zeigen, ob es wirklich gefällt |

**Womit Risebrick gewinnen soll.** „KI baut ein Spiel“ allein reicht nicht, das bieten andere schon an, Roblox selbst kostenlos (Quellen in `reports/Risebrick Produktcheck Trend nachbauen.md`). Drei Dinge zusammen hat laut dieser Recherche niemand gut:
1. Der ganze Kreis: steigende Mechanik → eigenes Spiel → veröffentlichen → messen → Montags-Ansage → Update.
2. Sichtbar bessere Qualität, weil jedes Spiel mehrere Verbesserungsrunden und einen echten Test durchläuft.
3. Gesammeltes Wissen darüber, welche Änderung Spieler länger im Spiel hält. Das wächst mit jedem Spiel und ist schwer nachzumachen.

---

## 2 Ehrlicher Stand

### Was da ist und lokal geprüft wurde
- **Bausteine:** `engine/library/` mit Speichern, Shop, Kamera, Story, Kampf, NPC, Fahrzeugen, Werfen, Sammeln, „+1 Speed“, Ton, Anzeigen und mehr.
- **Bauweg ohne KI:** `src/world-plan.ts` (`compileWorld`) macht aus einem Satz nach Wortregeln ein ganzes Spiel.
- **Bauweg mit KI:** `src/pipeline.ts` mit Rollen, Werkzeugen, Reparaturrunden und Kostenlog. Noch nie mit einem bezahlten Modell gelaufen, einmal mit einem Claude-Helfer über Dateien.
- **Wissen:** `engine/research/games.json` mit 500 echten Spielen (`src/brain.ts`, `npm run brain`), Recherche zu Vorbildern (`src/study.ts`), Rückfragen (`src/interview.ts`).
- **Selbst lernen:** `src/invent.ts` lässt fehlende Mechaniken schreiben, prüft sie in zwei Spielen und behält sie in `engine/abilities/`.
- **Prüfungen:** nachgebauter Roblox-Server und -Spieler (`scripts/emulator.luau`, `client.luau`), 270 Node-Tests plus der neue Test für `desk`, Luau-Tests, fünf Beispielspiele.
- **Website, Konten, Aufträge, Stripe, Roblox-Login, Veröffentlichen, Messen, Montags-Mail:** Code fertig und gegen nachgebaute Dienste geprüft.
- **Live:** risebrick.com mit Warteliste.

### Was nicht bewiesen ist oder fehlt
| Lücke | Warum sie zählt |
|---|---|
| Kein Spiel wurde je in Roblox Studio gesehen | Physik, Aussehen, Ton, Handy-Leistung und Spielgefühl sind unbekannt |
| Die KI entwirft nicht, sobald die Wortregeln greifen | Spiele wirken zusammengesetzt statt ausgedacht |
| Alles besteht aus selbst gebauten Formen | Sieht schnell nach Blöcken aus |
| Der eigenständige Entwickler lief nur mit einem Skript statt einem Modell | Ob seine Entscheidungen gut sind, weiß niemand |
| Kein bezahlter KI-Lauf | Echte Kosten, Dauer und Qualität sind unbekannt |
| Änderungen in eigenen Worten gehen auf der Website über „Update bauen“, brauchen aber ein Modell | Ohne bezahlten Lauf hat das noch kein Kunde benutzt |
| Nur 42 % der 500 Hauptspiele sind ohne Modell planbar | Es fehlen vor allem Kämpfen, Verfolgen, Treffpunkte, Verstecken |
| Supabase, Stripe, Google, Roblox-Login nicht angeschlossen | Kein Kunde kann etwas kaufen oder bauen |
| Keine echten Spieler, keine Zahlen | Niemand weiß, ob ein Spiel gefällt |

„Alle Tests grün“ heißt nur: Der Code läuft im nachgebauten Server. Es heißt nicht: Das Spiel ist gut.

---

## 3 So soll es für den Kunden laufen

1. **Idee oder Trend.** Der Kunde schreibt einen Satz oder wählt eine steigende Mechanik.
2. **Kurzes Gespräch.** Höchstens fünf Fragen, jede mit Vorschlägen, eigener Antwort und „Entscheide du“. Nie fragen „eigenes Spiel oder nachbauen?“ (Entscheidung des Owners).
3. **Drei Konzepte.** Wirklich verschieden, nicht dreimal dasselbe in anderer Farbe. Der Kunde wählt, mischt oder verlangt drei neue.
4. **Spielbarer Kern.** Nur das, was Spaß machen muss. Der Kunde probiert ihn aus.
5. **Gespräch über den Kern.** „Der Wurf ist zu langsam.“ Claude ändert nur das und zeigt Vorher und Nachher.
6. **Ausbau.** Karte, Figuren, Shop, Fortschritt, Kamerafahrt, Ton, Icon und Thumbnail.
7. **Prüfung.** Automatisch, dann in echtem Roblox, dann der Kunde selbst.
8. **Veröffentlichen.** Erst nach seiner Freigabe und dem Ähnlichkeits-Check.
9. **Jeden Montag eine Ansage** mit Grund und einem Knopf, der die Änderung baut.

---

## 4 Reihenfolge

**Vorrang seit 31.12.:** der eigenständige Entwickler (`engine/README.md`, „The developer“). Er ersetzt im bezahlten Weg die festen Rollen der Etappen 1, 2 und 4 und bringt Etappe 3 („Änderungen in eigenen Worten“) über „Update bauen“ auf die Website. Offen: ein bezahlter Lauf (Etappe 9).

| Etappe | Was | Braucht Studio-PC | Braucht Geld oder Konten |
|---|---|---|---|
| 0 | Aufräumen, Sitzungen billiger machen | nein | nein |
| 1 | Drei Konzepte | nein | nein |
| 2 | Claude führt den Bau | nein | nein |
| 3 | Kern zuerst, Änderungen in eigenen Worten | nein | nein |
| 4 | Claude sieht Bilder an und verbessert | nein | nein |
| 5 | Echtes Roblox Studio | **ja** | nein |
| 6 | Echte Modelle, Animationen, Sounds | zum Ansehen ja | Rechte prüfen |
| 7 | Ein Spiel richtig gut machen, fremde Tester | **ja** | nein |
| 8 | Fehlende Spielarten | nein | nein |
| 9 | Echter KI-Betrieb mit Key | nein | **ja, Freigabe des Owners** |
| 10 | Backend live | nein | **ja, Konten** |
| 11 | Dashboard als Studio | nein | nein |
| 12 | Veröffentlichen und messen | **ja** | Roblox-App |
| 13 | Montags-Ansage und Lernen | nein | echte Spiele |
| 14 | Verkaufen | nein | **ja, Recht und Stripe** |

- **Strenge Kette:** 1 → 2 → 3 → 4 → 7. Das ist der Kern des Produkts.
- **Sobald ein PC da ist:** Etappe 5 sofort vorziehen. Was dort auffällt, ist wichtiger als jede neue Funktion.
- **Ohne PC:** 0 bis 4, dann 8 und 11 sind trotzdem möglich.
- **Nicht vor Etappe 7:** viele Genres, Nachtschicht im großen Stil, Werbung mit Spielqualität.

---

## 5 Etappen

Jede Etappe endet mit: Typprüfung, Tests, Beispielbauten, Website-Build falls berührt, kurzer Eintrag in `CLAUDE.md`, Commit, Push, ehrlicher Bericht in einfachem Deutsch.

### Etappe 0 – Aufräumen und Sitzungen billiger machen
**Erledigt am 23.12.2026.** `CLAUDE.md` von 89 auf 19 KB. Sie wird in jeder Sitzung komplett geladen, deshalb unter 25 KB halten.

- [x] Projektstand in `CLAUDE.md` stark kürzen. Behalten: alle Regeln, alle Entscheidungen des Owners, alles mit „nicht wiederbringen“ oder „verworfen“, Fallen bei Performance und E-Mail. Raus: Testzahlen alter Pakete, Verläufe, Doppeltes. Der Text bleibt in der Git-Historie. Ziel unter 25 KB.
- [x] `PRODUCT.md` auf heutigen Stand bringen (heißt dort noch Trendforge, alte Preise, „nur Tycoon“).
- [x] `engine/HANDOFF.md`: noch gültige technische Vorgaben stehen in `engine/README.md` unter „Rules for systems and games“. Die alte Datei bleibt liegen, als veraltet markiert (Owner, 23.12.).
- [x] Prüfskript ins Projekt: ein Befehl, der die Prüfungen aus Kapitel 11 parallel startet und am Ende nur die Ergebnisse zeigt. → `npm run check:all`
- [x] Setup-Skript für die Cloud-Umgebung, damit Rojo, Selene, Lune, luau-lsp und die Typen in jeder Sitzung da sind (Kapitel 11). Vom Owner freigegeben am 23.12., in einer frischen Sitzung noch nicht bestätigt.

**Fertig, wenn** eine neue Sitzung mit einem Befehl alle Werkzeuge hat und `CLAUDE.md` klein ist, ohne dass eine Regel verloren ging.

### Etappe 1 – Drei Konzepte
**Warum:** Hier entstehen Idee und Seele des Spiels. Heute fehlt dieser Schritt ganz.

- [x] Format `Concept` (Zod, neue Datei `src/concept.ts`):
  - Arbeitstitel, ein Satz, für wen
  - Kernhandlung: Was tut man alle paar Sekunden, und warum fühlt es sich gut an?
  - Erste 30 Sekunden, Schritt für Schritt
  - Das Besondere: ein Satz, den man einem Freund erzählt
  - Überraschung: der Moment, den man filmen würde
  - Grund wiederzukommen: heute, morgen, nächste Woche
  - Was Spieler miteinander erleben
  - Aussehen: Ort, Licht, drei Farben, Hauptfigur oder Hauptobjekt, was man auf dem Icon sieht
  - Verkauf: was, warum fair, kein Pay-to-win
  - Abstand zum Vorbild: was übernommen wird, was neu ist
  - Größtes Risiko und wie man es früh testet
  - Was die Engine schon kann und was neu geschrieben werden muss
- [x] Rolle „Konzept-Designer“. Eingang: Satz des Kunden, Antworten aus `interview.ts`, Lehren aus `brain.ts` ohne Spielnamen, Befunde aus `study.ts`, Liste der Bausteine.
- [x] Verschiedenheit erzwingen: Kernhandlung, Kamera oder Verhältnis der Spieler zueinander muss sich zwischen den drei unterscheiden. Eine Prüfung weist drei Varianten derselben Idee zurück.
- [x] Selbstkritik in einem zweiten Schritt: Claude bewertet jedes Konzept gegen Kapitel 6, streicht das schwächste und ersetzt es einmal.
- [x] Keine Floskeln: „spannende Abenteuer“ und Ähnliches gilt als Fehler. Jeder Punkt muss konkret und baubar sein.
- [x] Auswahl in der CLI: Nummer, „mische 1 und 3“, „drei neue, aber gruseliger“.
- [x] Ohne KI (kein Key, kein `desk`): ehrlich melden, dass Konzepte ein Modell brauchen. Keine Schablonen als Konzepte ausgeben.
- [x] Tests: Format, Verschiedenheit, Wunsch des Kunden bleibt immer erhalten („ohne Shop“, „kein Horror“), keine Namen echter Spiele.

**Ausprobieren** mit fünf sehr verschiedenen Ideen über `npm run desk`, zum Beispiel Wurfspiel, Horror zu zweit, ruhiges Café, Flugspiel, etwas völlig Verrücktes.
**Fertig, wenn** der Owner bei mindestens vier von fünf Ideen sagt: „Eins davon würde ich spielen.“

**Stand 23.12.2026:** Gebaut und getestet (`npm run concepts`, Beschreibung in `engine/README.md` unter „Three concepts before a build“). Fünf Ideen mit je drei Konzepten liegen in `engine/concepts/`. Claude hat sie von Hand über `desk` geschrieben und selbst kritisiert, ohne bezahlten Lauf. Kein Spiel gebaut.
- [x] Welche zuerst: „Das Sofa muss ans Meer“, auf Vorschlag von Claude (Owner, 24.12.: „mach alles einfach nächster step“).
- [ ] **Offen: Urteil des Owners** zu den fünf Ideen (mindestens 4 von 5 „würde ich spielen“).
- [ ] Offen: Dieselben fünf Ideen einmal mit einem bezahlten Modell, sobald es Budget gibt. Erst das zeigt, wie gut die Rolle ohne Hilfe ist.

### Etappe 2 – Claude führt den Bau
**Warum:** Heute entscheidet eine Wortregel über Karte, Preise und Tempo. Künftig entscheidet das gewählte Konzept.

- [x] In `src/pipeline.ts` die Reihenfolge drehen: Konzept → Bauplan von Claude → Engine baut. `compileWorld` bleibt als Werkzeug, das Claude benutzen darf (Grundriss, Wurfkarte, Etappen), und als Weg für Tests. Es ersetzt den Entwurf nicht mehr.
- [x] Bestehende Rollen und Reparaturen weiterverwenden, keine zweite Pipeline daneben bauen.
- [x] Bauplan mit Begründung: Zu jeder größeren Entscheidung steht, welchem Punkt des Konzepts sie dient. Was keinem Punkt dient, fliegt raus.
- [x] Zahlen als eigener Entwurf: Preise, Tempo, Belohnungen und Zeit bis zum nächsten Ziel als Tabelle, von der Simulation geprüft (erste Belohnung, längste Durststrecke, Tag 1 bis 7).
- [x] Fähigkeiten, die fehlen: weiter über `src/invent.ts` schreiben, prüfen und behalten lassen.
- [x] Abgleich am Ende: Claude liest das Konzept und den fertigen Plan und nennt, was verloren ging. Fehlt das Besondere, gilt der Bau als nicht fertig.
- [x] Bestehende Tests und Beispiele bleiben unverändert grün.

**Fertig, wenn** zwei Konzepte aus derselben Idee zwei Spiele ergeben, die sich auf der Karte, im Ablauf und im Aussehen klar unterscheiden, und das Besondere in beiden nachweisbar eingebaut ist.

**Stand 24.12.2026:** Gebaut und getestet (Beschreibung in `engine/README.md` unter „From a concept to a game“). Aus dem Satz „Ein Wurfspiel, bei dem man etwas ganz weit wirft“ sind zwei Spiele entstanden: „Das Sofa muss ans Meer“ (zusammen werfen, 1,7 km Land) und „Hier war ich“ (gegeneinander, Wiese von der Seite). Gemeinsamkeiten laut Messung: Karte 4 %, Ablauf 13 %, Aussehen 32 %. Das Besondere läuft in beiden als Szenario. Bauplan, Spiel und Abgleich liegen in `engine/concepts/wurf/spiele/`. Claude hat alle Rollen über `desk` selbst gespielt, 0 USD. Der Abgleich ist deshalb nicht unabhängig.
- **Rückmeldung des Owners (24.12.):** Modelle „blank“, „voll, aber trotzdem noch so leer“, „Geometrie-Vibe“ statt Roblox. Die Sofa-Idee leuchtet ihm nicht ein, sie wird nicht weiter ausgebaut und bleibt nur als Testfall liegen.
- [x] Daraufhin aus Etappe 4 vorgezogen: Noppen (`world/studs`), Modellbaukasten (`src/kit.ts`), Prüfung auf kahle Wände und einsame Gebäude (`src/plain.ts`), Bilder mit Licht (`scripts/look.py`). „Hier war ich“ hat die neue Karte, Vorher und Nachher in `engine/concepts/wurf/spiele/vorher-nachher.jpg`.
- [ ] Offen: Gefällt dem Owner der neue Look?
- [x] Auftrag des Owners (24.12.): „Throw an Egg komplett nachbauen“, Claude als KI über `desk`. Ergebnis: „Egg Up! Throw & Catch“ in `engine/concepts/wurf-ei/spiele/egg-up/` (Bilder: `bilder.jpg`). Nah am Vorbild: Wurf-Anzeige, Flug mit Kilometern, Silhouette, Hanteln, Gehege, Shop, Karte. Eigen: Name, 60 Tiere, Modelle, Texte, Preise und das Auffangen. **Ungesehen**, 0 USD.
- [x] Urteil des Owners zu „Egg Up!“ (24.12.): So ist das Vorbild nicht, das Ei fliegt „in verschiedene Maps rein“, das Huhn hinter den Wurffeldern sah wie das Ziel aus. Auftrag: „das so machen, dass die Engine sehr gut mit der KI arbeiten kann“.
- [x] Daraufhin allgemein in der Engine: Zonen sind echte Orte, in denen das Ei landet und ausgebrütet wird. Die KI zeichnet große Karten in Teilen (erst Plan, dann Ort für Ort) und verbessert mit kleinen Änderungen. Die Engine zeigt ihr Bilder des laufenden Spiels (Etappe 4 vorgezogen). „Egg Up!“ hat jetzt 12 eigene Orte, kein Huhn.
- [x] Zweites Urteil (24.12.): „blank und eklig“, wie eine schlechte Kopie, Treffer müssen je nach Stärke „komplett krass“ sein. Und: Ein Kunde will „nicht die ganze Zeit diese Änderung vornehmen“, es muss „am Anfang“ sitzen.
- [x] Daraufhin allgemein: Vor dem Zeichnen sieht die KI Bilder der meistgespielten Spiele dieser Art, danach legt der Kritiker jedes eigene Bild daneben und muss nachbessern, wo die Hits stärker sind (`src/bar.ts`). Kritik des Owners steht als feste Regel für alle Spiele in `research/verdicts.json`. Neu in der Bibliothek: Effekte in fünf Stärken (`fx/spectacle`), zehn Riesen für seltene Funde (`src/titans.ts`), kräftiges Licht (`vivid`).
- [ ] Offen: Urteil des Owners zur neuen Fassung.
- [x] Auftrag des Owners (24.12.): ein „Keyboard Empire“ mit ASMR-Tasten. Die erste Fassung hatte erfundene Tiere und wurde verworfen („Warum machst du Characters?“). Neu: „Build a Keyboard Castle“ in `engine/concepts/tastatur/spiele/keyboard-castle/` (Bilder: `bilder.jpg`). Man läuft über die eigene Tastatur, 24 Käufe bauen sichtbar Haus, Empire und Schloss aus Tasten. Neue Regeln für alle Spiele: nichts Ungefragtes erfinden, Wachstum muss man stehen sehen. **Ungesehen**, Klänge nicht angehört, 0 USD, alle Rollen von Claude.
- [x] Danach drei Kritiken des Owners umgesetzt: Schloss riesig und begehbar (sieben Hallen, Treppen, Aufzug), Wände und Böden aus **kleinen Tasten**, echte Upgrades: 7 Räume mit je 5 Stufen innen, 4 Bereiche und 5 Looks außen, Sterne mit Bonus. Beim ersten ENTER zeigt sich das fertige Schloss für ein paar Sekunden. **Ungesehen**, Klänge nicht angehört, 0 USD, alle Rollen von Claude. Urteil des Owners nach den Vorschaubildern: „Ja, das passt.“
- [x] „Mach was in dem Video steht und mach unser Brain damit weiter“ (24.12.): 23 Videos zu Roblox, Spieldesign, Halten, Schleifen, Menüs, Verkauf und Spielspaß ausgesucht, dazu Entwicklerforum und Doku. Daraus 18 Regeln in `engine/research/techniques.json`, die jede KI-Rolle bei jedem Spiel bekommt. Neu wird geprüft: Käufe, die nur eine höhere Zahl bringen, gehen zurück. **Ehrlich:** YouTube gibt die gesprochenen Texte hier nicht heraus, gelesen sind nur Titel, Beschreibung und Aufrufe. Mitschriften der Videos nachholen, sobald ein PC da ist.
- [ ] Offen laut Abgleich: Der Hausboden kommt nach rund zwei statt einer halben Minute, der letzte Kauf bringt nur die Krone, nicht vier Türme auf einmal. Ein fertiges Schloss hat rund 1.800 Teile, fünf davon samt Karte rund 12.500 (geschätzt), auf Handys ungemessen und vermutlich zu viel: ferne Schlösser müssen dann vereinfacht werden.
- [ ] Offen laut Abgleich: Drei Tiere auf einmal gibt es nur mit dem Pass, über dem Rasen hängen nur sechs der zwölf Welten als kleine Kopien. Bis rund 7.000 Teile bei vollen Gehegen, auf Handys ungemessen.
- [ ] Offen: Beide Spiele sind **ungesehen**. Ob Laufen, Loslassen und Kamera Spaß machen, zeigt erst Studio.
- [ ] Offen: Was laut Abgleich noch fehlt. Sofa: jede Woche eine andere Strecke, ein echter Bergpass, Kühe im Weg, Beulen. Fahne: flatterndes Tuch, mehr als sechs Hindernisse. Beide: Verkauf braucht echte Pass-Nummern.


### Etappe 3 – Kern zuerst, Änderungen in eigenen Worten
**Warum:** Gute Spiele entstehen durch viele kleine Verbesserungen.

- [x] Baustufe „Kern“: ein kleiner Platz, eine Handlung, volle Rückmeldung (Bewegung, Ton, Kamera, Zahlen). Kein Shop, keine große Karte.
- [x] Baustufe „Ausbau“ setzt auf dem freigegebenen Kern auf, ohne ihn zu verändern.
- [x] Änderungswunsch: Der Kunde schreibt „Der Wurf ist zu langsam“. Claude nennt die Stelle, ändert nur sie und zeigt, was sich ändert. Umsetzung als kleine Änderungsliste auf dem gespeicherten Bauplan, nicht als Neubau.
- [x] Versionen: Jede Änderung ergibt eine neue Version mit Beschreibung, Rückgängig geht immer.
- [x] Schutz: Was der Kunde gelobt oder bestätigt hat, wird als „nicht anfassen“ gemerkt.
- [x] Unklare Wünsche („ist langweilig“): Claude nennt zwei bis drei mögliche Gründe aus Messwerten und Plan und schlägt je eine Änderung vor.
- [x] Tests: Nach einer Änderung ist alles andere gleich. Zehn typische Wünsche als feste Prüfliste.

**Fertig, wenn** zehn Änderungswünsche hintereinander funktionieren, ohne dass vorher Gutes kaputtgeht.

**Gebaut am 24.12.2026**, 0 USD, alle Antworten von Claude selbst über `desk`. Zehn Wünsche hintereinander am Keyboard Castle, jede Version besteht alle lokalen Prüfungen, dazwischen ist nur das Genannte anders. Aus dem Konzept „Fahne“ entstand erst ein Kern, der Wurf wurde auf Wunsch schneller, danach kam der Ausbau drumherum. Bedienung: `npm run change`, Beschreibung in `engine/README.md`. **Offen:** Der Owner hat noch keinen eigenen Wunsch ausprobiert, ein bezahltes Modell hat die Liste noch nie beantwortet, alles **ungesehen**.

### Etappe 4 – Claude sieht sich das Spiel an
**Warum:** Ein Studio würde nie etwas abgeben, das niemand angeschaut hat.

- [x] Vorhandene Vorschaubilder nutzen (`scripts/preview.py`, `src/world-pictures.ts`, Blickpunkte aus `src/world-review.ts`). Sie heißen Geometrie- oder Blender-Vorschau, niemals Studio-Screenshot.
- [x] Feste Bildreihe je Spiel (`src/eyes.ts`): Start, derselbe Moment auf dem Handy, Karte von oben, bis zu vier Bereiche, Laden (auch auf dem Handy), Flug, vier Zonen. Spiele ohne Abflug zeigen drei Momente aus ihrem eigenen Testspiel.
- [x] Rolle „Kritiker“ bekommt Bilder und Konzept. Antwort: höchstens acht Befunde, jeder mit Ort im Bild, Grund und genauer Änderung.
- [x] Vergleich mit guten Spielen dieser Art: Bilder daneben, Farbkraft gemessen (`src/bar.ts`). Der Beweis, dass ein Spiel damit beim ersten Mal gefällt, fehlt noch: Dafür braucht es fünf fremde Ideen, die niemand nachbessert.
- [x] Schleife: ändern, neu bauen, neue Bilder, Vorher und Nachher vergleichen. Schlechtere Fassung verwerfen. Ende nach drei Blicken oder wenn nur Kleinigkeiten bleiben. Geht jetzt auch bei fertigen Spielen (`npm run change -- <Spiel> --look`). An fünf Spielen gelaufen, Kritiker und Zeichner waren beide Claude in derselben Sitzung.
- [x] Icon und Thumbnail aus einem echten Moment des laufenden Spiels plus Titel (`npm run change -- <Spiel> --cover`, `src/cover.ts`). Als einzige Wörter geht der Spielname, dazu kommt höchstens eine Figur. Bisher Blender-Vorschau.
- [ ] Endgültige Icons und Thumbnails aus Studio (braucht Etappe 5). Vorschau aller fünf: `engine/bilder/etappe-4/titelbilder.jpg`.
- [ ] Gefunden beim Titelbild: Das Flugzeug der Bibliothek sieht aus wie aus Brettern, es braucht ein richtiges Modell (Etappe 6). Alle Figuren auf Titelbildern sehen gleich aus.
- [x] Freier erster Blick als Prüfung für jedes Spiel: Dinge direkt vor der Kamera dürfen höchstens 30 % des ersten Bilds verdecken. Das Riesenrad in „Hier war ich“ stand gar nicht im Weg, das Bildwerkzeug schaute in die falsche Richtung (behoben). Dafür fand die Prüfung zwei echte Fehler: In automatisch gebauten Welten steckte die Kamera im Ladenstand oder im Denkmal der Platzmitte.
- [ ] Blindvergleich des Owners (zwei bis drei alte Fassungen kennt er schon, ganz blind ist es also nicht): fünf Paare in `engine/bilder/etappe-4/blind/`, Lösung in `loesung.json` (erst danach öffnen).

**Fertig, wenn** ein Mensch, der nicht weiß welches neu ist, die überarbeitete Fassung in mindestens vier von fünf Paaren besser findet.

**Gebaut am 24.12.2026**, 0 USD, alle Rollen von Claude selbst über `desk`. Was das Ansehen für alle Spiele gebracht hat: Schilder leuchten im Bild wie im Spiel, schwebende Texte sitzen richtig, runde Plätze sind nicht mehr schwarz, Knöpfe und Zahlen liegen auf dem Handy nicht mehr unter Stick und Sprungknopf, auf großen Karten bleiben Teile für Bäume übrig (vorher null), von unten leuchten Inseln in ihrer Farbe. Die überarbeiteten Fassungen liegen bei den Spielen (`game.json`, `versions.md`), Flug und Kristalle unter `engine/examples/angesehen/`. **Offen:** das Urteil des Owners, ohne das die Etappe nicht fertig ist. Alles **ungesehen** in Studio.

### Etappe 5 – Echtes Roblox Studio
**Warum:** Die größte Lücke von allen.

- [ ] Weg ohne PC prüfen: Roblox nimmt fertige Spiele über die Place Publishing API mit einem API-Schlüssel an, das Spiel muss dort schon existieren. Dann könnte der Owner es privat am Handy oder iPad öffnen. Ungeprüft: ob sich ein leeres Spiel ohne Studio anlegen lässt. Braucht seine Freigabe.
- [ ] Erster Blick durch den Owner: `check.rbxlx` öffnen, F5, „Prüfung starten“, Bericht und Screenshots schicken. Eine Testdatei (Haselnuss-Wurfspiel) hat der Owner am 23.12. bekommen.
- [ ] Alles notieren, was der nachgebaute Server nicht gemerkt hat, und die Prüfungen dort schärfer machen, damit derselbe Fehler nie wieder durchkommt.
- [ ] Einstellung „Allow Mesh / Image APIs“ testen (glatte Figuren in `world/skin`), mit und ohne.
- [ ] Ton anhören: Die Klänge wurden bisher nur nach Name und Länge gewählt.
- [ ] Handy-Leistung messen. Manche Karten haben mehrere tausend Teile, eine Grenze pro Spiel festlegen.
- [ ] Laufen, Springen, Werfen, Fahren, Fliegen selbst ausprobieren und Gefühl beschreiben.
- [ ] Speichern in einem privaten Testspiel prüfen, dann Käufe mit Testprodukten.
- [ ] Danach automatisch: Studio-MCP-Treiber (`src/studio.ts`) auf diesem Rechner, Bot spielt den Kern, macht Bilder und Bericht, Ergebnis geht in Etappe 4.
- [ ] Mit zwei und vier Spielern testen.

**Fertig, wenn** ein Bau ohne Handarbeit in Studio startet, gespielt und fotografiert wird und die Befunde zurück in die Engine laufen.

### Etappe 6 – Echte Modelle, Animationen und Sounds
**Warum:** Einfache Formen reichen für einen Hit selten.

- [ ] Sammlung `engine/assets/` mit Eintrag je Asset: ID, Quelle, Lizenz, wer es geprüft hat, Größe, Teile oder Dreiecke, Stil, Stimmung, wofür geeignet, Bild.
- [ ] Reihenfolge der Quellen: eigene Modelle, frei nutzbare Modelle mit klarer Lizenz, Creator Store nach Prüfung der Rechte, danach 3D-Erzeugung testen (Cube 3D in Studio).
- [ ] Keine Skripte aus fremden Modellen übernehmen. Jedes Asset wird vor Aufnahme darauf geprüft.
- [ ] Klein anfangen: 100 sehr gute Dinge für **eine** Spielart (Tiere, Bäume, Felsen, Stände, Zäune, Kisten, Werkzeuge) statt tausend gemischte.
- [ ] Stil einheitlich: Farben und Material anpassen, damit nichts zusammengewürfelt wirkt.
- [ ] Claude sucht per Beschreibung und Bild und begründet die Wahl. Fehlt etwas, baut die Engine es wie bisher aus Formen.
- [x] Animationen der eigenen Figuren entstehen im Spiel aus Zahlen, ohne Upload. Die Spielfigur des Spielers bewegt sich weiter wie in Roblox üblich.
- [ ] Musik und Geräusche mit geklärten Rechten, von einem Menschen angehört.

- [x] Probe (25.12.): Bildhauer-Werkzeug, fünf Eier, fünf Tiere mit Knochen, Schlüpf-Szene in fünf Stärken (`engine/bilder/etappe-6/`). Nur Blender-Vorschau, ohne Ton, ungesehen in Roblox.
- [x] Urteil des Owners: „Bau ein“, dann „keine Dinger, die einfach in jedes Game mit Figuren kommen“, dann „Ja Bau das“ zum Vorschlag: Die KI entwirft alles neu, nur wo die Idee es braucht.
- [x] Figuren im Spiel (25.12.): Rezept der KI → Blender → Netze → Gelenke, die gehen, angreifen, jubeln, aufklappen (`world/figures`). Ohne Mesh-Erlaubnis bleiben einfache Teile.
- [x] Szenen für jeden Moment (25.12.): Boss-Auftritt, Wut, Sieg, Level, Fund, Truhe, Ziel und eigene Momente aus dem Code (`fx/scenes`). Fünf Stärken, überspringbar, ruhig bei reduzierter Bewegung, niemand wird währenddessen verletzt.
- [x] Prüfungen: Platzhalter der Engine werden abgelehnt, jede Szene muss im Spiel vorkommen, zu Ende laufen und die Kamera zurückgeben.
- [ ] Urteil des Owners zum Film „Waschsalon“ (`engine/bilder/etappe-6/waschsalon.mp4`).
- [ ] In echtem Roblox ansehen: Netze, Ladezeit, Handy-Leistung (Etappe 5).
- [ ] Ton zu den Szenen von einem Menschen anhören lassen.
- [ ] Die fertigen Spiele (Egg Up!, Keyboard Castle …) haben noch keine eigenen Figuren und Szenen. Nur auf Wunsch nachrüsten.
- [ ] Umgebung bekommt weiter Teile aus Linien. Häuser, Bäume und Dinge in derselben Qualität wie die Figuren sind der nächste große Schritt.

**Fertig, wenn** ein Spiel neben drei echten beliebten Spielen derselben Art nicht mehr sofort als „aus Blöcken gebaut“ auffällt.

**Ein Satz muss reichen (27.12., Auftrag des Owners: „will er ja nur einen Prompt eingeben … das fixen“):**
- [x] Ein bloßer Satz geht jetzt denselben Weg wie ein ausgewähltes Konzept (`src/sentence.ts`), vorher landete er beim einfachen alten Planer.
- [x] Anprobe: Wichtige Teile und Fahrzeuge werden vor dem Einbau einzeln groß angesehen und bis zu dreimal nachgebessert (`src/fitting.ts`).
- [x] Kritik geht an die richtige Rolle (`src/mend.ts`), der Kritiker sieht auch Nahaufnahmen und muss jede Regel des Owners beantworten.
- [x] Ein Spiel mit offenen Fehlern heißt „Entwurf“, nicht „fertig“.
- [ ] Probe mit einem neuen Satz des Owners, der nicht das Flugzeug ist. Bisher lief nur der Flugzeug-Satz, mit Claude in allen Rollen und zum Teil mit früheren Antworten.
- [ ] Der bloße Satz baut bisher nur den Kern gut. Story, Lobby und Stufen müssen ohne Nachfragen folgen.
- [ ] Fotos: Der Server ist oft überlastet, dann baut die Engine ohne sie und sagt es.

### Etappe 7 – Ein Spiel richtig gut machen
**Warum:** Ein richtig gutes Spiel beweist mehr als viele mittelmäßige.

- [ ] Spielart: Vorschlag Sammeln und Simulator, dort hat die Engine am meisten (Werfen, Sammeln, Gehege, Training, Shop). Bestätigung durch den Owner.
- [ ] Den ganzen Weg aus Kapitel 3 einmal echt durchgehen, mit dem Owner als Kunden.
- [x] Vorarbeit (25.12.): Ein Test-Spieler spielt jedes fertige Spiel zehn Minuten und meldet, wo länger als zwei Minuten nichts Neues kommt (`npm run change -- <Spiel> --play`, im Studio-Bau automatisch). Er findet Leere, nicht Spaß, und ersetzt die Fremden nicht. Vorher und nachher: Kristalle 322 → 105 s, Flugzeuge 203 → 102 s. Ohne Änderung gut: Keyboard Castle 86 s, Egg Up! 78 s, Sofa 99 s.
- [ ] „Hier war ich“ hat nach einer Minute nichts Neues mehr. Zahlen ändern reicht nicht, es braucht einen neuen Teil (Hindernisse oder Strecken, die man sich erspielt).
- [ ] Der Test-Spieler im vollen Studio-Bau lief nur in Teilen (Tests), noch nicht in einem ganzen Bau von der Idee bis zum Spiel.
- [ ] Fünf bis zehn erwachsene Fremde (Testbogen: `docs/testbogen.md`) spielen lassen, ohne etwas zu erklären. Beobachten: Wo bleiben sie stehen, wann hören sie auf, was fragen sie, spielen sie freiwillig weiter?
- [ ] Jede Runde nur die drei größten Probleme beheben, dann neue Leute.
- [ ] Jede Lehre so in die Engine einbauen, dass das nächste Spiel sie automatisch bekommt. Nie nur dieses eine Spiel von Hand reparieren.
- [ ] Danach ein zweites Spiel derselben Art aus einer anderen Idee. Erst das zeigt, dass die Engine es kann und nicht nur wir.

**Fertig, wenn** mehr als die Hälfte der Fremden nach zehn Minuten freiwillig weiterspielt und das zweite Spiel mit deutlich weniger Runden dasselbe schafft.

### Etappe 8 – Fehlende Spielarten
Reihenfolge nach Häufigkeit in den 500 Spielen (`npm run brain`). Immer als allgemeine Bausteine, nie als Genre-Paket, jeder mit Tests und Durchspiel-Prüfung.

| Baustein | Fehlt bei so vielen Spielen | Kurz |
|---|---|---|
| ~~Erkunden~~ gebaut (25.12.) | vorher 120, jetzt 40 | Geheimnisse, Entdeckungen, Belohnung für Neugier. Eine Karte zum Aufklappen fehlt |
| ~~Kämpfen~~ gebaut (25.12.) | vorher 87 | Gegnerarten, Trefferreaktion, Animation, Bosse (95), Klassen (91). Kampf gegen andere Spieler nur als Ring-Arena |
| ~~Verfolgen~~ gebaut (25.12.) | vorher 80, jetzt 31 | Jäger im Labyrinth, Verfolger auf Strecken, faire Vorwarnung. Fangen mit Runden, Verfolgung im Auto und Fluten fehlen |
| Treffpunkte | 74 | Sitzen, Emotes (101), gemeinsame Orte |
| Rollenspiel | 65 | Rollen, Häuser, Berufe, Autos |
| Verstecken | 54 | Verstecke vor einem Verfolger gebaut (25.12.). Suchen und Verstecken mit Runden fehlt |
| Rätsel | 47 | Hinweise, Codes, Schalter und Sammeln als Schritte einer Geschichte gebaut (25.12.). Rätsel als Hauptspiel fehlen |
| Zerstören | 43 | Dinge zerlegen, Physik-Spaß (81) |
| Verzieren, Bedienen, Sport, Anziehen, Verteidigen | 39 / 38 / 35 / 35 / 30 | danach |

Fast überall nützlich und klein, deshalb früh einschieben:
- [x] Bestenliste: Tafel am Start und Spielerliste, in jedem Spiel, wo es passt
- [x] Abzeichen (276). Bei Roblox selbst erst, wenn dort ein Abzeichen angelegt und seine Nummer eingetragen ist
- [ ] Zufallsrollen mit offengelegten Chancen (241), Roblox-Regeln und Altersvorgaben zu bezahlten Zufallsitems vorher prüfen
- [ ] Anpassen von Figur, Haustier oder Haus (231)
- [x] Level mit Rängen (206)
- [ ] Timer und Runden (166)

Stand 25.12.: Erkunden allein (Zauberwald, Insel, Mond) und gemischt mit Sammeln, Klettern, Rennen, Fabrik, Fliegen und Arena bestehen alle lokalen Prüfungen, alle **ungesehen**. Zehn-Minuten-Test: Wald, Insel und Erkunden mit Sammeln ohne Leerlauf. Noch zu dünn: Auf dem Mond ist ein schneller Spieler nach gut fünf Minuten fertig, Erkunden mit Fabrik hat zweieinhalb Minuten Leerlauf, reines Sammeln und Klettern ebenfalls Lücken. Bild: `engine/bilder/etappe-8/orte.jpg` (Blender-Vorschau).

Stand 25.12. abends: Kämpfen und Verfolgen bestehen in 23 Spielen alle lokalen Prüfungen, allein und gemischt mit Sammeln, Klettern, Erkunden, Fabrik und Tempo, hell und als Horror. Alle **ungesehen**, Klänge ungehört. 250 von 500 echten Hauptspielen sind ohne Modell planbar (vorher 234). Zehn-Minuten-Test: Golem mit Kristallen 101 Sekunden ohne Neues, Roboter im Tempo-Spiel 105 (vorher 319). Noch zu dünn: Obby mit Yeti 154 Sekunden, Labyrinth mit Erkunden 131, Tempo-Spiel ohne Verfolger 155. Bild: `engine/bilder/etappe-8/kampf-und-flucht.jpg` (Blender-Vorschau). Wer als Verfolger genannt wird und keinen Körper hat (Hai, Schwein, Lava, Tsunami), wird als offen gemeldet.

Stand 25.12. nachts, ganzes Horrorspiel auf Wunsch des Owners („Don't Get Measured“, `engine/concepts/schneider/`): Dafür kamen allgemeine Bausteine dazu, die jedes Spiel nutzen kann.

- [x] Lobby, in der man irgendwo einsteigt, Freunde einlädt und zusammen losfährt, danach ein Ladebild im Stil des Spiels
- [x] Gebäude mit Räumen, Türen, Licht und Verstecken
- [x] Drehbuch: Kapitel, Aufgaben, Stimme mit Untertiteln, Szenen, Schreckmomente, gefangen und befreit werden, Ende
- [x] Verfolger, der sieht, hört, sucht und vor Verstecken stehen bleibt
- [x] Automatischer Durchspiel-Test vom Einsteigen bis zum Ende, allein und zu zweit
- [x] Kritik „alles sieht zu ki und blockig aus“ (26.12.): Ein Tischler-Schritt (`src/craft.ts`) arbeitet jedes Möbel, jede Wand, Tür und Leiste jedes Spiels aus ihrem Material: Kassetten, Bretter, gedrechselte Beine, Säulen mit Rillen, hängender Stoff. Böden und Tapeten bekommen gezeichnete Muster, Schilder echte Wörter. Regeln dafür stehen in den Aufträgen an die KI und in `verdicts.json`
- [ ] In Roblox prüfen: wie Materialien auf den neuen Meshes aussehen, wie lange das Laden dauert (Spieldatei 22 statt 15 MB)
- [ ] In Roblox prüfen: Stimme anhören, Einladen, eigener Server für jede Gruppe, Leistung auf dem Handy, ob es wirklich gruselt

Offene Reste: Schutz gegen Teleport-Cheats beim Klauen, Sätze im Befehlston wie „Angle Fische“.

**Fertig, wenn** jeder Baustein in zwei sehr verschiedenen Spielen vorkommt und dort alle Prüfungen besteht.

### Etappe 9 – Echter KI-Betrieb
**Nur nach Freigabe von Key und Budget durch den Owner.** Bis dahin `npm run desk`.

- [ ] Vorher schätzen: `npm run engine -- "<Idee>" --estimate`, Preise am selben Tag in der Anthropic-Doku nachsehen.
- [ ] Ein einziger Lauf mit fester Obergrenze. Kosten, Dauer und Qualität aufschreiben.
- [ ] Teures Modell für Konzept, Kern und Kritik, günstigeres für einfache Teile. Nur umstellen, wenn ein Vergleich gleiche Qualität zeigt.
- [ ] Zwischenspeichern von festen Anweisungen nutzen, Wissen nur passend mitschicken statt alles.
- [ ] Kosten je Spiel: Konzept, Kern, Ausbau, Änderung, fehlgeschlagene Läufe. Daraus Grenzen je Tarif ableiten.
- [ ] Abbruch und Neustart mitten im Bau ohne doppelte Kosten.
- [ ] Test-Katalog (60 Aufgaben) mit Modell laufen lassen, Quote ehrlich festhalten.

**Fertig, wenn** zehn Läufe hintereinander innerhalb des Budgets bleiben und die Kosten pro fertigem Spiel zum Preis passen.

### Etappe 10 – Backend live
Der Code steht, Anleitung im `README.md` unter „Konten, Bau-Aufträge und Abos“. Reihenfolge:

- [ ] Supabase-Projekt, Migrationen, Google-Anmeldung, Mail-Vorlagen
- [ ] Rechner für die Engine mit `npm run remote`, automatischer Neustart, Meldung bei Ausfall
- [ ] Ein echter Auftrag von der Website bis zur fertigen Datei
- [ ] Neue Tabellen für Konzepte, Versionen und Änderungswünsche, mit RLS wie bei den anderen
- [ ] Trend-Scanner alle drei Stunden, damit echte Wachstumszahlen entstehen. **Früh starten**, denn Verlauf kann man nicht nachholen
- [ ] Generierten Code auf dem Engine-Rechner abschotten: keine Schlüssel, kein freies Netz
- [ ] Sicherung der Datenbank, Löschen eines Kontos, Fehlerprotokoll ohne persönliche Daten
- [ ] Stripe erst im Testmodus, dann live mit Etappe 14

**Fertig, wenn** ein Fremder sich anmeldet, ein Spiel baut und herunterlädt, ohne dass jemand eingreift.

### Etappe 11 – Dashboard als Studio
Vorher `DESIGN.md` lesen und die passende Next.js-Doku in `node_modules/next/dist/docs/`. Der Owner will clean, smooth, wenig Text, nichts, das nach Baukasten-KI aussieht. Bestehendes Design nicht ungefragt umwerfen.

- [ ] **Konzept-Auswahl:** drei große Karten mit Bild, einem Satz, dem Besonderen. Wählen, mischen, neu.
- [ ] **Arbeitsbereich je Spiel:** links Gespräch, rechts Bilder und Version, unten der Stand (Konzept, Kern, Ausbau, Test, Live).
- [ ] **Änderungen als Gespräch** mit Vorher und Nachher und Rückgängig.
- [ ] Ehrlicher Fortschritt: echte Schritte statt fester Zeit. Die Zahl 8:42 ist Demo und darf nie als echte Dauer erscheinen.
- [ ] Mail, wenn ein Bau fertig ist oder eine Entscheidung fehlt.
- [ ] Startseite: Sobald es ein Spiel gibt, steht die Montags-Ansage oben.
- [ ] Trend-Liste mit echtem Wachstum über 24 und 72 Stunden und einem Satz, warum es steigt.
- [ ] Deutsch und Englisch, Handy, Tastatur, reduzierte Bewegung.
- [ ] Mit fünf Leuten testen: Finden sie ohne Hilfe von der Idee zum Kern?

**Fertig, wenn** jemand ohne Erklärung in einer Sitzung vom Satz zum freigegebenen Kern kommt.

### Etappe 12 – Veröffentlichen und messen
- [ ] Roblox-OAuth-App anlegen und einreichen. Prüfen, ob der Upload per OAuth wirklich erlaubt ist.
- [ ] Plan B immer anbieten: Datei herunterladen plus bebilderte Anleitung.
- [ ] Ähnlichkeits-Check ausbauen: heute nur der Name, künftig auch Icon, Beschreibung und Aufbau der Karte.
- [ ] Checkliste vor dem Livegang: Altersfreigabe, Icon, Thumbnail, Beschreibung, Speichern an, Käufe getestet, Allow Mesh / Image APIs.
- [ ] Game Passes und Produkte: prüfen, was per Schnittstelle geht, sonst genaue Anleitung.
- [ ] Updates ohne Datenverlust: Spielstände alter Versionen müssen weiter laden.
- [ ] Eigene Testspiele veröffentlichen (Vorschlag drei bis fünf), jedes nur nach Freigabe des Owners.

**Fertig, wenn** ein Spiel aus dem Dashboard live geht, ein Update bekommt und alle Spielstände behält.

### Etappe 13 – Montags-Ansage und Lernen
- [ ] Mehr als Spielerzahlen: Absprung in den ersten Minuten, Rückkehr, Spielzeit, Verkäufe. Nur, soweit der Besitzer sie freigibt oder das Spiel sie anonym zählt. Keine Daten einzelner Spieler speichern.
- [ ] Ansage mit Beleg: „Die meisten hören vor dem ersten Kauf auf. Vorschlag: erster Gegenstand günstiger.“ Knopf „Genau das bauen“ nutzt Etappe 3.
- [ ] Gedächtnis: Spielart, Änderung, Zahl vorher, Zahl nachher. Claude bekommt passende Einträge beim nächsten Entwurf.
- [ ] Ehrlich mit kleinen Zahlen: Unter einer Mindestmenge heißt es „noch zu wenig Daten“.
- [ ] Private Spiele von Kunden nur mit ausdrücklicher Zustimmung zum Lernen verwenden.
- [ ] Wissen über echte Spiele monatlich auffrischen, sparsam und ohne 50 Agenten.
- [ ] Nachtschicht (`npm run night`) erst mit Modell und Budget wieder ausbauen.

**Fertig, wenn** die Engine für einen Entwurf nachweislich eine Lehre aus einem eigenen veröffentlichten Spiel benutzt.

### Etappe 14 – Verkaufen
- [ ] Recht: AGB, Datenschutz mit Supabase, Stripe und Roblox, Widerruf, Vorverkauf. Von einer Fachperson prüfen lassen.
- [ ] Fehlende Angaben im Impressum prüfen (`lib/legal.ts`), Abmeldelink in jeder Mail an die Warteliste.
- [ ] Tarife füllen: Spiele pro Monat (`plan_limits`), Umfang von Founding Dev, Umgang mit fehlgeschlagenen Bauten. Vorschlag: Sie zählen nicht.
- [ ] Preise gegen die echten Kosten aus Etappe 9 rechnen. Die Preise in `CLAUDE.md` gelten, bis der Owner sie ändert.
- [ ] Zahlungsbereitschaft früh testen: zehn Gespräche mit Leuten von der Warteliste, Trend-Report als kostenlose Mail (nur mit Auftrag des Owners verschicken).
- [ ] Zehn Pilotkunden, eng begleitet. Danach erst öffnen.
- [ ] Hero-Text ohne „nachbauen“ und „Platz 1“ (offen beim Owner).
- [ ] Echte Clips aus echten Spielen für Website und TikTok. Kein erfundenes Gameplay, keine erfundenen Zahlen.
- [ ] Hilfe: kurze Anleitungen, Support-Postfach, Statusseite.

**Fertig, wenn** zehn Kunden zahlen, ein Spiel veröffentlicht haben und die Mehrheit nach zwei Monaten noch da ist.

---

**Gelernt am Horrorspiel, jetzt in jedem Bau (27.12.):** Die acht häufigsten Möbel gehen durch die Anprobe und werden modelliert (`furnitureOf` in `src/fitting.ts`), mit Handwerksregeln (`figureHow`) und Dreiecks-Grenze je nach Anzahl, ohne das Teile-Limit eines Hauses zu sprengen. Wer jagt, passt durch jede Tür (`src/story.ts`). Der Startort braucht Titel, Wahrzeichen und Weg (`verdicts.json`). Noch nicht mit einem echten Modell-Lauf ausprobiert.

## 6 Was ein gutes Spiel ausmacht

Diese Liste benutzen Konzept-Designer, Kritiker und Menschen beim Testen.

**Erste Minute**
- Man versteht ohne Text, was zu tun ist, und tut in wenigen Sekunden etwas Lustiges.
- Die erste Belohnung kommt schnell, das nächste Ziel ist sichtbar.

**Kernhandlung**
- Sie macht auch ohne Belohnung Spaß.
- Jede Eingabe bekommt sofort Bewegung, Ton und Wirkung.
- Können zählt: Wer übt, wird besser.

**Wiederkommen**
- Immer ein nahes, ein mittleres und ein fernes Ziel.
- Man besitzt oder baut etwas, das man zeigen will.
- Andere Spieler machen es besser, nicht nur voller.

**Aussehen**
- Vom Start aus sieht man ein klares Wahrzeichen.
- Ruhiger Boden, Farbe auf dem Wichtigen, sehr große Dinge am Rand.
- Die Stimmung passt durchgehend: Horror ist nicht bunt, Kinderbauernhof nicht grau.
- Nichts steht zufällig herum. Jede Ecke erzählt, wofür sie da ist.

**Verkauf**
- Fair, verständlich, nichts blockiert das Spiel ohne Zahlung.

**Teilen**
- Mindestens ein Moment, den man einem Freund schicken würde.

**Ausschluss:** Wirkt wie eine Kopie, leer, beliebig, unfair oder man weiß nach einer Minute nicht weiter. Dann geht es nicht raus.

---

## 7 Aufgaben des Owners

| Was | Wofür | Wann |
|---|---|---|
| Testspiel in Roblox Studio öffnen (Windows oder Mac), Bericht und Screenshots schicken | Etappe 5 | so früh wie möglich |
| Aus drei Konzepten wählen und ehrlich sagen, was langweilig ist | Etappe 1 | sobald sie da sind |
| Fünf bis zehn erwachsene Tester finden | Etappe 7 | nach dem ersten guten Kern |
| GitHub-Repo auf privat stellen, danach Netlify und Claude-Zugriff prüfen | Schutz von Plan und Code | bald |
| API-Key und Budget, wenn er möchte. Claude fragt nicht danach | Etappe 9 | wenn 1 bis 4 überzeugen |
| Supabase, Google-Anmeldung, Rechner für die Engine | Etappe 10 | nach dem ersten guten Spiel, Scanner gern früher |
| Roblox-Konto verifizieren, OAuth-App | Etappe 12 | die Prüfung durch Roblox dauert, daher früh beantragen |
| Stripe, rechtliche Prüfung | Etappe 14 | vor dem ersten Verkauf |

---

## 8 Offene Entscheidungen des Owners

1. Womit beweisen wir die Qualität? Vorschlag: Sammeln und Simulator.
2. Neuer Hero-Satz ohne „nachbauen“ und „Platz 1“.
3. Umfang von Founding Dev und Spiele pro Monat je Tarif.
4. Kostenloser Einstieg, zum Beispiel der Trend-Report per Mail?
5. Monatlich oder jährlich vorausgewählt? Heute jährlich.
6. Darf Risebrick eigene Spiele unter eigenem Namen veröffentlichen, um Zahlen zu sammeln?

---

## 9 Risiken und Plan B

| Risiko | Plan B |
|---|---|
| Spiele fühlen sich in Studio schlecht an | Alles andere stoppen, Kern und Gefühl reparieren, Prüfungen nachschärfen |
| KI-Kosten pro Spiel zu hoch | Günstiger Kern, teurer Ausbau erst nach Freigabe, Teile wiederverwenden, Grenzen je Tarif |
| Roblox erlaubt den Upload per OAuth nicht | Datei plus Anleitung |
| Roblox baut dasselbe kostenlos | Auf Qualität, Montags-Ansage und Lernen aus Zahlen setzen |
| Ähnlichkeit mit einem Vorbild | Eigener Dreh Pflicht, Check vor dem Livegang, im Zweifel nicht veröffentlichen |
| Konzepte klingen alle gleich | Verschiedenheit prüfen, mehr Wissen aus passenden Spielen, Rückmeldungen des Owners als Beispiele sammeln |
| Claude-Limit aufgebraucht | Kleine Etappen, neue Sitzung je Aufgabe, keine Agentenschwärme |

---

## 10 Was wir nicht machen

- Kein eigenes Paket je Genre und keine Sonderlösung für ein einzelnes Spiel.
- Keine Namen, Figuren, Karten, Texte oder Code von echten Spielen übernehmen. Mechanik, Aufbau, Tempo und Prinzip dürfen nah am Vorbild sein.
- Keine erfundenen Zahlen, Bewertungen, Kunden oder Gameplay-Bilder.
- Keine Kosten, Veröffentlichung, E-Mail oder Bestellung ohne Freigabe.
- Keine Tests abschwächen, um grün zu werden. Kein Force-Push.
- Keine neue Funktion, solange der Kern in Studio nicht gut ist, außer Etappe 5 hängt am fehlenden PC.
- Keine Agentenschwärme ohne ausdrücklichen Wunsch.

---

## 11 Technik für den Start einer Sitzung

**Branch:** Der neueste Stand liegt auf `claude/loving-volta-3ku7o9`, bis der Owner das Zusammenführen in den Standard-Branch `claude/pensive-thompson-xc1jj1` erlaubt. Bekommt die Sitzung einen anderen Branch, zuerst diesen Stand holen (Befehl in `UEBERGABE.md`).

**Werkzeuge** (Rojo 7.7.1, Selene 0.33.0, Lune 0.11.2, luau-lsp 1.71.0, Node 22.18 oder neuer). Fehlen sie in der Sitzung, ein Befehl, rund 20 Sekunden:

```bash
bash scripts/setup-tools.sh
```

Sind Downloads gesperrt: `cargo install rojo selene lune --locked`, das dauert deutlich länger. Für einzelne Engine-Befehle `RISEBRICK_TYPES` setzen (das Skript nennt die Zeile). Ohne sie brechen Modell-Bauten mit „RISEBRICK_TYPES fehlt“ ab und viele Tests werden still übersprungen.

**Prüfen** (alles gleichzeitig, am Ende nur die Ergebnisse, volle Ausgaben in `engine/out/check/`):

```bash
npm run check:all              # alles
npm run check:all -- engine    # nur Engine: Typen, Bausteine, Lint, Tests, fünf Beispiele
npm run check:all -- site      # nur Website: Build, ESLint, Warteliste, Datenbank, Backend-Durchlauf
```

**Bauen und ansehen:**

```bash
npm run engine -- "<Idee>"                      # ohne KI, wenn die Regeln reichen
npm run desk -- start <ordner> "<Idee>"         # mit KI-Rolle, Claude antwortet über Dateien
npm run desk -- start <ordner> concepts/wurf 1  # ein gewähltes Konzept bauen
npm run desk -- next <ordner> [antwort.json]
npm run brain -- "<Idee>"                       # ähnliche echte Spiele und Lehren
npm run studio-check -- <pfad>/game.rbxlx       # Testkopie für Studio
```

**Wo was liegt:** Ablauf `engine/src/pipeline.ts`, Vorbereitung `prepare.ts`, Regeln-Bauweg `world-plan.ts`, Extras `complete.ts`, Aussehen `style.ts`, Rollen `agents.ts` und `director.ts`, neue Mechaniken `invent.ts`, Modellanschluss `llm.ts`, Details in `engine/README.md`. Website-Backend `lib/backend/`, Datenbank `supabase/migrations/`.

**Fallen:** Prettier nicht über `build.ts`, `library.ts`, `tools.ts`, `knowledge.ts` und Website-Dateien laufen lassen (nur unnötige Änderungen). Generierte Spiele liegen in `engine/out/` und werden nicht eingecheckt.

---

## 12 Fertige Aufträge zum Reinkopieren

Pro Sitzung einen, danach einen neuen Chat beginnen.

**Sitzung 1 – Aufräumen (erledigt)**
> Lies PLAN.md, Kapitel 1 bis 4 und Etappe 0. Mach nur Etappe 0. Keine Regel und keine meiner Entscheidungen darf verloren gehen. Arbeite sparsam, keine Agenten, 0 USD.

**Sitzung 2 – Drei Konzepte**
> Lies PLAN.md, Kapitel 6 und Etappe 1. Bau Etappe 1 und zeig mir drei Konzepte für diese Idee: „…“. Du übernimmst die Rolle der KI. Bau noch kein Spiel, ich wähle zuerst.

**Sitzung 3 – Claude führt den Bau**
> Lies PLAN.md, Etappe 2. Setz sie um und bau mein gewähltes Konzept. Sag mir ehrlich, was vom Konzept verloren ging.

**Sitzung 4 – Kern und Änderungen**
> Lies PLAN.md, Etappe 3. Bau zuerst nur den Kern. Danach nenne ich dir Änderungen in eigenen Worten.

**Sitzung 5 – Hinsehen und verbessern**
> Lies PLAN.md, Kapitel 6 und Etappe 4. Sieh dir die Bilder des Spiels an, nenne die fünf größten Schwächen und verbessere sie. Zeig mir vorher und nachher.

**Sobald ein PC da ist – Studio**
> Lies PLAN.md, Etappe 5. Hier sind der Bericht und Screenshots aus Roblox Studio: … Behebe die Fehler in der Engine, nicht nur in diesem Spiel.

**Danach**
> Lies PLAN.md und sag mir in drei Sätzen, welche Etappe jetzt am meisten bringt. Dann mach sie.
