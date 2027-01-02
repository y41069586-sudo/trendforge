# Auftrag: KI und Engine bauen als Team richtige Spiele

Ich bin der Owner von Risebrick. Arbeite auf dem Branch `claude/loving-volta-3ku7o9` (geprüfter Stand: Commit `b050c2c`, 27.12.2026).

Lies zuerst `UEBERGABE.md`, dann `CLAUDE.md`, dann in `PLAN.md` nur Kapitel 6 und den Abschnitt „Ein Satz muss reichen“. Speichere diesen Text als `AUFTRAG.md` im Hauptordner und hake dort ab, was fertig ist. So kann jede spätere Sitzung mit „mach weiter mit AUFTRAG.md“ einsteigen.

## Stand (Haken setzt Claude, neueste Sitzung 27.12.2026)

- [x] **A** Alles sitzt am Gegenstand (27.12., Bilder `engine/bilder/auftrag-a/`, in Roblox ungesehen)
- [x] **B** Modelle, die in Roblox wirklich ankommen (27.12., Bilder `engine/bilder/auftrag-b/`, Upload ist vorbereitet und wartet auf die Freigabe, in Roblox ungesehen)
- [x] **C** KI und Engine als Team (27.12., Bautagebuch `engine/bilder/auftrag-c/bautagebuch.md`)
- [x] **D** Recherche und Fragen (27.12., zehn Sätze in `engine/concepts/fragen/`, Website-Weg lokal im Browser geprüft, ohne bezahltes Modell)
- [x] **E** Design (30.12., Bild `engine/bilder/auftrag-e/drei-spiele-nebeneinander.jpg`: Freizeitpark, Restaurant und Ameise mit je eigenem Stil, in Roblox ungesehen)
- [x] **F** Der Kern und sein Tor (28.12., Bericht `engine/bilder/tor/bericht.md`: Horror-Kern 7 von 7, Pilot-Kern nach sechs Runden 6 von 7, in Roblox ungesehen)
- [x] **G** Jeder Schritt ist ausgearbeitet
- [x] **H** Alles hat ein Innenleben (28.12., Bild `engine/bilder/auftrag-h/`: Auto und Flugzeug vorher und nachher, in Roblox ungesehen)
- [x] **I** Licht und Ton (30.12.: „Find 3 fuses in the dark“ fällt durch, jedes Spiel hat eigene Klänge. **Ungehört**: Seite zum Anhören `engine/bilder/auftrag-i/anhoeren.html`, das Hochladen zu Roblox wartet auf die Freigabe)
- [x] **J** Laden, Lobby und die ersten zwei Minuten (30.12., Bild `engine/bilder/auftrag-j/fuenf-ladebilder-und-starts.jpg`, in Roblox ungesehen)
- [x] **K** Ausbau ohne neuen Prompt (29.12.: Freizeitpark, Restaurant und Ameise sind aus je einem Satz mit Anfang, Mitte und Ende fertig geworden, in Roblox ungesehen)
- [x] **L** Sie lernt aus jedem Fehler (Regeln mit eigener Prüfung in `verdicts.json`, drei Zeilen je Bau in `engine/concepts/beweis/gelernt.md`)
- [ ] **Beweis:** vier Spiele aus je einem Satz, vier unabhängige Kritiker

## 1. Worum es geht

Unsere Spiele sind wie ein iPad, bei dem nur Gehäuse und Display da sind und innen alle Bauteile fehlen. Das Gerüst steht, aber Design, Gefühl, Geschichte und Benutzung sind schwach.

**Das Ziel:** Jemand schreibt einen Satz und beantwortet ein paar gute Fragen. Danach arbeiten KI und Engine zusammen wie ein eingespieltes Studio: Sie wissen, wie gute Spiele dieser Art funktionieren, bauen zuerst einen perfekten Kern und daraus das ganze Spiel. Das gilt für jede Spielart. Horror und Fliegen sind nur meine Beispiele.

**Repariere die Engine, nie das einzelne Spiel.** Ein Fehler ist erst behoben, wenn das nächste Spiel aus einem ganz anderen Satz ihn von selbst nicht mehr hat.

## 2. Was schlecht ist und wo es herkommt

Geprüft wurden der Code und die gebaute Datei `dont-get-measured.rbxlx`. Prüfe jeden Punkt kurz nach, bevor du ihn änderst. Stimmt einer nicht, sag es und such die echte Ursache.

**2.1 Knöpfe und Gegenstände schweben zu weit oben.** `spotMarks` (`engine/src/building.ts`) setzt jeden Punkt 3 Studs höher, weil dort Menschen stehen könnten. `thing()` in `library/story/chapters/server.luau` stellt auch Gegenstände auf diesen Punkt, `prompt()` setzt den Knopf noch 1,5 höher. Eine Spielfigur ist rund 5 Studs groß:

| Punkt | Höhe laut Plan | Gegenstand | Knopf |
|---|---|---|---|
| Sicherung 1 | 3,4 | 6,4 | 7,9 |
| Sicherung 2 | 5,15 | 8,15 | 9,65 |
| Nachtbuch | 3,7 | 6,7 | 8,2 |
| Sicherungskasten | 5,6 | 8,6 | 10,1 |

Dazu ziehen drei Dinge den Blick vom Gegenstand weg: die Aufgabenkarte mit gelbem Strich oben (`ui/hud`), die Raute 5 Studs über dem Ziel und der Lichtstrahl (`ui/guide`). Die Prüfung `floating` sieht nur die fertige Karte, nicht was die Geschichte beim Spielen hinstellt.

**2.2 Die schönen Modelle sind vielleicht nie zu sehen.** In der Datei steckt kein einziges `MeshPart`. 167 Modelle mit 416 Netzen und rund 500.000 Dreiecken liegen als Text darin, und das Gerät jedes Spielers baut sie beim Start selbst zusammen (`EditableMesh` in `world/figures`). In veröffentlichten Spielen ist das laut Roblox-Doku von Haus aus gesperrt, bis der Besitzer es freischaltet. Ohne Freischaltung bleiben die alten Klötze stehen. Was Handys daraus machen, hat niemand gemessen.

**2.3 Es ist zu dunkel.** In den Vorschaubildern aus der Datei sind je nach Blick 74 bis 97 % aller Pixel fast schwarz, obwohl die Lampen an sind. Später schaltet die Geschichte das Licht ganz aus und lässt suchen („Find 3 fuses in the dark“). Keine Regel in `storyRules` verlangt, dass man Weg und Gegenstand erkennt.

**2.4 Es gibt fast keinen Ton.** Die Datei enthält keine eigenen Klänge: nur vier eingebaute Roblox-Geräusche, zwei Knopfklicks und eine Computerstimme. Damit wird das ganze Horrorspiel vertont. Bei Horror ist Ton das Wichtigste.

**2.5 Die Recherche sieht nur Werbung.** `src/bar.ts` holt Titelbilder von Spielen, keine Bilder vom Spielen. `research/games.json` beruht laut eigener Notiz auf Seitentexten, niemand hat die Spiele gespielt. Die KI weiß also, womit Spiele werben, aber kaum, was man darin Minute für Minute tut.

**2.6 KI und Engine arbeiten nacheinander statt zusammen.** Die KI hat beim Entwerfen Werkzeuge zum Nachschlagen, Schreiben und Prüfen (`src/tools.ts`), aber keines, um etwas hinzustellen, anzusehen, zu messen oder auszuprobieren. Sie gibt große Antworten ab, ohne das Ergebnis zu sehen. Bilder kommen erst danach.

**2.7 Der Kern wird auf Vollständigkeit geprüft, nicht auf Qualität.** `reviewCore` fragt, ob Rückmeldung, Kamera und Anzeige vorhanden sind. Ob der Kern gut ist, entscheidet dort nichts.

**2.8 Aus einem Satz entsteht nur der Kern.** Lobby, Geschichte und Ausbau folgen nicht von allein (steht in `UEBERGABE.md`).

**2.9 Die Geschichte ist eine Liste von Erledigungen.** Geprüft wird, ob Orte existieren und es ein Ende gibt. Ob eine Aufgabe einen Grund hat und zur nächsten führt, prüft niemand.

**2.10 In viele Flugzeuge kann man nicht einsteigen.** Nur `vehicle/deck` hat ein Cockpit. Der einfache Planer nimmt `vehicle/flights` mit dem Flugzeug aus `vehicle/garage`: zwölf Teile, innen nichts.

**2.11 Der Ladebildschirm ist überall gleich.** `ui/loading` hat genau einen Aufbau. `shotsOf` (`src/eyes.ts`) fotografiert ihn nie, der Kritiker sieht ihn also nicht.

**2.12 Die Fragen sind für alle gleich.** `src/interview.ts` stellt feste Fragen nach Wortregeln.

## 3. So läuft jeder Bau ab

Das ist das Herz des Auftrags. Alle Pakete in Abschnitt 4 machen diesen Ablauf möglich.

### Schritt 1: Verstehen
Bevor irgendetwas entworfen wird, findet die KI heraus, wie Spiele dieser Art wirklich gespielt werden.
- **Mindestens sechs Spiele:** drei der größten, zwei Aufsteiger, eins, das Fans besonders lieben.
- **Quellen:** Wiki mit Lösungsweg, Anleitungen, Spielseite, Kritik von Spielern, Berichte von Entwicklern, echte Bilder aus dem Spiel statt Titelbilder.
- **Für jedes Spiel ein Spielbericht:** Was passiert in den ersten 60 Sekunden? Was tun die Hände alle zehn Sekunden? Welche Regel lernt man? Wodurch entsteht das Gefühl? Was hört man? Wie hell ist es? Welche Kamera? Wie lang ist eine Runde? Was machen Freunde füreinander? Warum kommt man wieder? Worüber beschweren sich Spieler?
- **Daraus drei Listen:** was alle guten Spiele dieser Art haben (Pflicht), was schlechte falsch machen (verboten), was noch niemand macht (unsere Chance).
- **Die genaue Art bestimmen.** Nicht „Horror“, sondern zum Beispiel: Verfolger mit fester Regel, etwas stimmt nicht und man muss es bemerken, zu viert die Nacht überstehen, Rätselhaus, lustiger Grusel. Drei nennen, eine wählen, begründen.
- Jede Aussage hat eine Quelle oder heißt „nicht belegt“. Nach außen gehen nur Suchwörter. Namen, Figuren, Karten und Texte werden nie übernommen.

### Schritt 2: Passende Fragen
Höchstens fünf Fragen, die nur zu dieser Idee passen und aus Schritt 1 entstehen. Jede hat zwei bis vier konkrete Vorschläge, eine eigene Antwort und „Entscheide du“. So klingt das bei „Ich will ein Horrorspiel“:
1. Wovor soll man Angst haben? Ein Verfolger, dessen Regel man lernt / Etwas im Raum hat sich verändert / Einer deiner Freunde ist nicht echt
2. Wie schlimm? Zum Lachen und Kreischen / Spannend / Richtig heftig
3. Jedes Mal anders oder eine Geschichte mit Ende?
4. Allein oder zusammen, und was kann nur ein Freund für dich tun?
5. Wo? Drei Orte, die zu den Antworten passen, keine Liste von der Stange

Danach zeigt die KI in fünf einfachen Sätzen, was für ein Spiel es wird, und fragt „Mehr oder weniger davon?“, hier etwa Schreckmomente, Verfolgung, Rätsel, Geschichte, Dunkelheit. Jede Antwort ändert den Plan, und der Kunde liest in einem Satz, was sich geändert hat.

### Schritt 3: Idee und Stilblatt
Drei Konzepte, das stärkste gewinnt. Dazu entsteht **ein Stilblatt, an das sich alles hält**:
- Formensprache: rund, schief, streng, schwer?
- Drei Farben mit Aufgabe, Materialien, Alterung
- Lichtplan: was ist immer hell, was nie, woher kommt das Licht?
- Ein Hauptding, an dem man das Spiel sofort erkennt
- Schrift, Anzeigen, Knöpfe, Laden und Menüs in derselben Welt
- Wie sich Dinge bewegen: schwer, federnd, ruckartig?
- Klangwelt: Grundgeräusch, fünf wichtigste Klänge, Stille
- Was in diesem Spiel nie vorkommt

### Schritt 4: Der perfekte Kern
Der Kern ist ein Ort, eine Handlung und rund drei Minuten Spiel. Klein, aber **komplett fertig**: Modelle, Licht, Ton, Bewegung, Kamera, Antwort der Welt. Bei Horror ist das zum Beispiel ein Flur, ein Raum, eine Begegnung mit dem Verfolger und eine Flucht.
- KI und Engine bauen drei verschiedene Fassungen der Kernhandlung, probieren alle aus und behalten die beste.
- Danach verbessern sie in Runden: spielen, ansehen, messen, die drei schlimmsten Fehler beheben, wieder spielen.

**Das Tor.** Der Ausbau beginnt erst, wenn alles stimmt:
1. Ein frischer Betrachter versteht nach zehn Sekunden Film, was man tut und warum.
2. Die Handlung fühlt sich beim zwanzigsten Mal noch gut an, weil sie sich verändert oder man besser wird.
3. Neben echten Spielbildern derselben Art fällt unser Bild nicht als das schwächste auf.
4. Jedes Ding, das benutzbar aussieht, funktioniert.
5. Nichts sieht nach Klötzen aus, auch nicht aus der Nähe.
6. Man erkennt Weg und Ziel, auch am Handy.
7. Das versprochene Gefühl kommt an. Der Betrachter nennt es, ohne dass man es ihm sagt.

Wird das Tor nach sechs Runden nicht erreicht, wird die Latte nicht gesenkt. Dann wechselt die Kernidee, oder der Bericht sagt ehrlich, woran es liegt.

### Schritt 5: Ausbau
Der Kern bleibt, wie er ist, und gibt den Maßstab vor: Jeder neue Ort und jeder Schritt muss so gut sein wie er. Reihenfolge: Ablauf, Orte, Dinge und Figuren, Szenen, Ton, Lobby und Laden, Feinschliff. Nach jeder Stufe dasselbe Tor im Kleinen.

### Schritt 6: Fremder Blick
Test-Spieler und unabhängiger Kritiker. Offene schwere Fehler heißen „Entwurf“.

## 4. Arbeitspakete, in dieser Reihenfolge

### Paket A: Alles sitzt am Gegenstand
- Trenne „hier steht ein Mensch“ und „hier liegt ein Ding“. Dinge stehen auf ihrer Fläche, Knöpfe sitzen am Griff, Schalter oder Buch.
- Eigener Knopf im Stil des Spiels statt Roblox-Standard: klein, mit Taste oder Finger und einem Verb, füllt sich beim Halten.
- Angeschaut hebt sich das Ding leicht ab. Benutzt bewegt es sich: Klinke runter, Hebel um, Hand greift.
- Die Aufgabenkarte erscheint kurz und wird dann klein. Gelber Strich und schwebende Raute kommen weg. Den Weg zeigt die Welt: Licht, Schild, offene Tür, Spur, Geräusch.
- **Prüfung im laufenden Spiel:** Kein Ding schwebt mehr als 0,1 Studs über seiner Fläche. Kein Knopf ist weiter als 1 Stud von seinem Ding weg. Aus Reichweite liegt er im mittleren Bereich des Bildes, auch am Handy.

**Fertig, wenn** die Prüfung am heutigen Horrorspiel erst rot und nach der Reparatur grün ist und alle Spiele unter `engine/concepts/*/spiele/` sie bestehen.

### Paket B: Modelle, die in Roblox wirklich ankommen
- Klär in der aktuellen Roblox-Doku den besten Weg, fertige Netze und Bilder als eigene Assets hochzuladen und fest ins Spiel zu setzen. Das ist das Ziel. Der Bau auf dem Gerät ist nur der Ersatz.
- Uploads brauchen ein Roblox-Konto. Bereite alles vor und frag mich dann einmal nach der Freigabe.
- Zeig jedes Spiel in der Prüfung auch so, wie es ohne Freischaltung aussieht. Auch diese Fassung muss ordentlich sein.
- Leg fest, wie viele Dreiecke, Teile und Lichter ein Handy bekommt, vereinfache Fernes und nenn die Zahlen bei jedem Bau.

**Fertig, wenn** jeder Baubericht sagt, was ein Spieler ohne Sondereinstellung sieht, mit Bild.

### Paket C: KI und Engine als Team
- **Die KI bekommt Hände und Augen.** Neue Werkzeuge während des Entwerfens: etwas hinstellen, von einem Punkt aus ansehen (PC und Handy), Abstand und Höhe messen, Helligkeit messen, einen Schritt spielen, Vorher und Nachher vergleichen.
- **Kleine Schritte statt großer Antworten.** Raum hinstellen, ansehen, ändern, dann das nächste Ding. Nach jedem Schritt schickt die Engine Bild und Maße zurück.
- **Klare Aufgaben.** Die KI entscheidet, was gut ist: Idee, Gefühl, Aussehen, Geschichte. Die Engine weiß, was wahr ist: Maße, Regeln, was wirklich dasteht, was läuft. Bei Streit über Tatsachen gewinnt die Engine, bei Streit über Geschmack das Stilblatt.
- **Eine Ablehnung hilft weiter.** Die Engine sagt, was wo nicht passt, warum, und was stattdessen ginge.
- **Fehlt eine Fähigkeit,** schreibt die KI sie (`src/invent.ts`), die Engine prüft sie in zwei Spielen. Nie heimlich etwas Einfacheres einbauen.
- **Ein Regisseur bleibt vom ersten Satz bis zum Ende dabei.** Er kennt Recherche, Antworten und Stilblatt, führt ein kurzes Bautagebuch und darf alles zurückgeben, was nicht zum Spiel passt.

**Fertig, wenn** ein Kern über mehrere sichtbare Runden entstanden ist und das Bautagebuch zeigt, was die KI gesehen und deshalb geändert hat.

### Paket D: Recherche und Fragen
Setz Schritt 1 und 2 um. Geprüfte Berichte kommen als Wissen nach `engine/research/kinds.json`, ohne Spielnamen, und werden beim nächsten Mal genutzt und verbessert. Kein Code-Paket je Genre. Gleicher Weg in CLI, `desk` und Website. Ohne Modell bleiben die heutigen Fragen als Ersatz.

**Fertig, wenn** drei Sätze derselben Spielart drei verschiedene Arten ergeben, zehn verschiedene Sätze passende, unterschiedliche Fragen bekommen und ein Test zeigt, dass jede Antwort den Plan ändert.

### Paket E: Design
- Setz das Stilblatt aus Schritt 3 um. Jede Rolle bekommt es, jedes Bild wird daran gemessen.
- Gestaltet wird von groß nach klein: Umriss, große Formen, Licht, dann Dinge, dann Details. Details retten keine schlechte Form.
- Jeder wichtige Blick ist komponiert: ein klares Ziel, ruhige Fläche drumherum, etwas im Vordergrund, etwas in der Ferne.
- Dinge stehen, wie Menschen sie benutzen. Nichts ist gleichmäßig verteilt, nichts steht im rechten Winkel, nur weil es einfacher war.
- Es gibt Spuren: Abnutzung, Kram, angefangene Arbeit. Jeder Raum erzählt in einem Blick, wer hier war.
- Ein Vergleich über alle Spiele schlägt an, wenn zwei sich in Farben, Formen, Schrift oder Aufbau zu ähnlich sind.

**Fertig, wenn** drei Spiele nebeneinander aussehen, als kämen sie von drei verschiedenen Studios.

### Paket F: Der Kern und sein Tor
Setz Schritt 4 um, mit allen sieben Bedingungen. Ersetz die reine Vollständigkeitsprüfung in `reviewCore` nicht, sondern bau das Tor darüber.

**Fertig, wenn** der heutige Kern von `keep-it-flying-kern` und ein neuer Horror-Kern durch das Tor geschickt wurden und der Bericht sagt, was durchfiel und was danach besser war.

### Paket G: Jeder Schritt ist ausgearbeitet
Erweitere `src/blueprint.ts`. Der Plan geht vom Beitreten bis zum Ende und zum Grund, wiederzukommen. Wie viele Schritte es sind, entscheidet das Spiel. **Jeder Schritt bekommt eine vollständige Karte:**

| Feld | Frage |
|---|---|
| Grund | Warum will die Figur das jetzt? Aus welchem früheren Schritt folgt es? |
| Handlung | Was tun die Hände, mit welchem Ding, an welchem Griff? |
| Ort | Wo, wie groß, was steht dort und warum? |
| Führung | Woran erkennt man ohne Text, wohin man muss? |
| Licht | Was sieht man vom Eingang aus? |
| Körper | Aufstehen, Gehen, Greifen, Sitzen, Fahren, Fallen: welche Bewegung, welches Gewicht? |
| Kamera | Ich-Sicht, Schulter, Szene? Wann gibt sie zurück? |
| Ton | Was hört man davor, dabei, danach? |
| Antwort | Was ändert sich sichtbar in der Welt? |
| Scheitern | Was passiert bei Fehler, Tod, Warten? |
| Zusammen | Was tut der zweite Spieler? Allein muss es auch gehen. |
| Neu | Was ist anders als im Schritt davor? |

Leere, austauschbare oder doppelte Karten kommen zurück. „Passende Animation“ zählt als leer.

**Regeln für Geschichten und Aufgaben:**
- Schritte hängen mit „deshalb“ oder „aber“ zusammen, nie nur mit „und dann“.
- Der Anfang stellt eine Frage, das Ende beantwortet genau diese. Beides steht fest, bevor die Mitte geschrieben wird.
- Kann man eine Aufgabe streichen, ohne dass etwas fehlt, wird sie gestrichen.
- Verboten: drei gleiche Dinge suchen ohne Grund, dieselbe Handlung zweimal hintereinander ohne neuen Dreh, Texte, die eine fehlende Szene ersetzen.
- Eine frische Anfrage ohne Vorwissen liest nur die Aufgaben und erzählt die Geschichte in drei Sätzen nach. Kommt etwas anderes heraus als geplant, ist sie nicht klar genug.
- Spiele ohne Geschichte bekommen keine aufgezwungen. Dort gilt dasselbe für Ziele und Fortschritt.

**Fertig, wenn** ein absichtlich schlechter Plan abgelehnt wird und jede Ablehnung den Grund nennt.

### Paket H: Alles hat ein Innenleben (der iPad-Test)
- Die Engine listet alles auf, was benutzbar aussieht: Türen, Fahrzeuge, Schalter, Schränke, Telefone, Treppen. Jedes funktioniert oder ist klar als Kulisse erkennbar.
- **Fahrzeuge:** zur Tür gehen, einsteigen, sich setzen, aus dem Sitz sehen, echte Instrumente bedienen, mit Gewicht fahren oder fliegen, Kamera wechseln, aussteigen. Auf jedem Bauweg, auch beim einfachen Planer.
- **Figuren** tun etwas, schauen einen an und reagieren.

**Fertig, wenn** ein Bau mit totem Schalter, leerem Haus und Flugzeug ohne Cockpit durchfällt und alle drei Fehler einzeln genannt werden.

### Paket I: Licht und Ton
- Dunkelheit ist Stimmung, nie die Schwierigkeit. Weg, nächste Tür und gesuchtes Ding erkennt man immer, auch ohne Taschenlampe und am Handy. Miss Kontrast und Schwarzanteil an den Bildern und leg die Grenze an Bildern fest, die ein Mensch sofort lesen kann.
- Gesucht wird nur, wenn der Raum genannt ist und man das Ding vom Eingang aus bemerkt. Nach 20 Sekunden hilft das Spiel von selbst.
- Jedes Spiel bekommt eine Klangliste: Grundgeräusch je Ort, Schritte je Boden, Türen, Hauptding, Gefahr aus der Ferne, Gefahr nah, Erfolg, Stille. Klänge kommen aus der Richtung, in der sie entstehen.
- Quelle sind Klänge mit geklärten Rechten. Leg mir für jeden wichtigen Klang zwei bis drei zum Anhören hin, denn du kannst sie nicht hören. Bezahlte Erzeugung nur mit meiner Freigabe.

**Fertig, wenn** „Find 3 fuses in the dark“ in der heutigen Form durchfällt und kein Spiel mehr nur mit eingebauten Geräuschen auskommt.

### Paket J: Laden, Lobby und die ersten zwei Minuten
- **Laden:** eigener Aufbau aus der Idee, nicht nur andere Farben. Beispiele: beschlagene Scheibe, Boarding-Anzeige, Speisekarte, die sich füllt.
- **Lobby:** Auf den ersten Blick klar, wie das Spiel heißt, worum es geht und wo man startet. Der Weg zum Start ist das Hellste im Bild. Beim Warten gibt es etwas zu tun, das zum Spiel gehört. Wer allein ist, wartet nicht.
- Zehn Sekunden nach dem Start tut man das, worum es im Spiel geht.
- Der Kritiker bekommt immer Bilder von Laden, Lobby, jedem Knopf am Gegenstand und jedem dunklen Bereich, am PC und am Handy.

**Fertig, wenn** fünf Spiele fünf klar verschiedene Ladebildschirme und Lobbys haben.

### Paket K: Ausbau ohne neuen Prompt
Setz Schritt 5 um, bis jede Schrittkarte gebaut ist und `unmet` nichts mehr meldet. Reicht das Budget nicht, wird das Spiel kleiner, aber jeder Schritt bleibt vollständig. Lieber drei fertige Schritte als zwanzig halbe.

**Fertig, wenn** ein neuer Satz ohne weiteren Eingriff ein ganzes Spiel mit Anfang, Mitte und Ende ergibt.

### Paket L: Sie lernt aus jedem Fehler
Für jeden Fehler, den ich, der Kritiker oder der Test-Spieler findet:
1. Regel in `engine/research/verdicts.json` für alle Spiele.
2. Automatische Prüfung, die am alten Stand rot ist, wo man es messen kann.
3. Reparatur in der Engine.
4. Gegenprobe an einem Spiel aus einem ganz anderen Bereich.

Trag meine Kritik aus Abschnitt 2 als Erstes ein. Schreib nach jedem Bau in drei Zeilen auf, was die Engine jetzt besser kann.

## 5. Der Beweis

Bau am Ende vier Spiele aus je einem Satz, ohne unterwegs von Hand einzugreifen:
1. „Ein Horrorspiel in einem alten Freizeitpark, allein oder zu viert.“
2. „Ich will Pilot sein, selbst ins Cockpit steigen und durch ein Gewitter fliegen.“
3. „Ein kleines Restaurant, das ich mit Freunden führe.“
4. „Man ist eine Ameise in einer riesigen Küche.“

Leg für jedes ab: Spielberichte, Fragen mit Antworten, Stilblatt, Bautagebuch, Schrittkarten, Bilder, Film vom Spielen, Ergebnis des Test-Spielers.

Danach urteilt ein unabhängiger Kritiker. Er bekommt nur Satz, Bilder und Film, nicht den Bauverlauf. Dafür erlaube ich dir einen eigenen Agenten pro Spiel. Er beantwortet:
- Was tue ich hier, und warum?
- Wo würde ich aufhören zu spielen?
- Was ist nur Hülle?
- Woran merkt man, dass eine KI es gebaut hat?
- Würde ich es einem Freund schicken?

Bei einem schweren Fehler behebst du die Ursache in der Engine und baust das Spiel neu aus dem Satz.

## 6. So arbeitest du

- Für diesen Auftrag gilt „eine Etappe pro Sitzung, dann fragen“ nicht. Arbeite die Pakete nacheinander ab. Frag nur, wenn etwas Geld kostet, hochgeladen oder veröffentlicht wird oder nicht rückgängig zu machen ist.
- Nach jedem Paket: betroffene Prüfungen, Commit, Haken in `AUFTRAG.md`. Am Ende `npm run check:all`. Wird die Sitzung knapp, schreib `UEBERGABE.md` neu und hör an einer sauberen Stelle auf.
- Benutz, was da ist (`desk`, `change`, `eyes`, `fitting`, `mend`, `stranger`, `chapters`, `deck`). Keine zweite Pipeline daneben.
- Alle Regeln aus `CLAUDE.md` gelten weiter: 0 USD, kein API-Key, keine fremden Namen oder Assets, keine Genre-Pakete, nichts Ungefragtes erfinden, keine Tests abschwächen, kein Force-Push, kein Zusammenführen ohne mein Ja.
- Laut unseren Notizen hat noch niemand ein Spiel in echtem Roblox geprüft. Bereite den Weg ohne PC vor (`PLAN.md`, Etappe 5: privat hochladen, am Handy öffnen) und frag mich dann nach der Freigabe.

## 7. So berichtest du

Kurz und in einfachem Deutsch, nach jedem Paket:
- Was ein Spieler jetzt anders erlebt, mit Bild vorher und nachher.
- Was geprüft ist und was noch niemand gesehen oder gehört hat.
- Was noch schlecht ist, ehrlich und mit Grund.

„Alle Tests grün“ ist kein Ergebnis. Das Ergebnis ist, was man sieht, hört und spielt.

Fang jetzt mit Paket A an.
