# Was der unabhängige Kritiker gesagt hat (30.12.2026)

Ein eigener Agent hat nur den Satz, die Bilder und den Film bekommen, sonst nichts.
Bilder und Film sind Vorschauen aus Blender, niemand hat das Spiel in Roblox gesehen.
Er hat die Fassung vor den Verbesserungen gesehen, die unten stehen.

**Würde ich es einem Freund schicken? „Noch nicht.“** Echten Charakter haben das gelbe Flugzeug, das warme Cockpit mit dem baumelnden Vogel und die Kabine, die sich mit acht verschiedenen Leuten füllt.

- **Was tue ich hier, und warum?** Klar: altes Flugzeug starten, durch helle Lücken fliegen, acht Leute vom Leuchtturmfelsen holen. Den Grund nennt der Funkspruch.
- **Wo würde ich aufhören?** Bei den Sicherungen (Sekunde 52): Der Auftrag kommt immer wieder, und man versteht nicht, was man drücken soll.
- **Was ist nur Hülle?** Ein Teil der Schalter, das Gewitter, drei Sterne trotz dreier Treffer.
- **Woran merkt man die KI?** Poetische Texte, die nicht helfen, übereinanderliegende Meldungen, ein liebevolles Cockpit vor leerer grüner Landschaft.

## Schwere Fehler und was daraus wurde

| Fehler | Ursache | Stand |
|---|---|---|
| Man weiß nicht, welche Sicherung und welche Taste | Roblox zeigt je Taste nur das nächste Ding. Ein Zettel neben dem Sitz hielt die Taste den ganzen Flug über besetzt, und die Markierung war für den Piloten aus | in der Engine behoben (`world/touch`): was das Spiel gerade will, bekommt die Taste. Prüfung „one key, and what the game asks for gets it“ |
| Der Auftrag sagt Sicherung, der Pfeil zeigt zum Riss | Auftrag und Markierung kamen aus zwei Quellen | behoben, höchstens drei Sicherungen zugleich |
| Das Gewitter ist harmlos: blauer Himmel, kaum Regen | Der Baustein kannte nur dunkle Wolken | in der Engine behoben (`world/passing`): Regen vor allen Fenstern, geschlossene Decke, Blitze mit Ästen |
| Der Felsen im Meer ist eine grüne Wiese | Jede Landestelle bekam trockenes Land und Gras | in der Engine behoben: neue Landestelle `reef`, Prüfung „a reef is bare rock with the sea close on both sides“ |
| „Lift the nose when the speed turns green“, aber nichts wird grün | Der Text versprach eine Farbe, die es nicht gab | behoben: „Lift the nose at 59, now 45“ |
| Lange kein Auftrag beim Anflug | Ruhige Spiele blendeten offene Aufträge nach fünf Sekunden für immer aus | in der Engine behoben (`ui/hud`), Prüfung „an open task comes back in a quiet game“ |
| Drei Sterne trotz dreier Treffer, die Endkarte erwähnt die acht Leute nicht | Die Karte kannte nur Landung und Teile | behoben: Jedes Spiel darf eigene Zeilen und Abzüge daraufschreiben (`deck:Note`), jetzt „8 of 8 brought home“ und „Struck 3 times“, ab drei Treffern ein Stern weniger |
| Das steigende Wasser am Felsen sieht man nicht | – | offen |
| Wolken sehen aus wie glänzende Steine, Schalternamen verdeckt, Leute sehr groß vor der Kamera | – | offen, klein |
