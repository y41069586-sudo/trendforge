# Was der unabhängige Kritiker gesagt hat (30.12.2026)

Ein eigener Agent hat nur den Satz, die Bilder und den Film bekommen, sonst nichts.
Bilder und Film sind Vorschauen aus Blender, niemand hat das Spiel in Roblox gesehen.
Er hat die Fassung vor den Verbesserungen gesehen, die unten stehen.

**Würde ich es einem Freund schicken? „Ein Bild ja, das Spiel nein.“** Gut sind die Küche aus Ameisensicht, das warme Licht, die Hausschuhe und das Nest. Die Idee versteht man sofort.

- **Was tue ich hier, und warum?** Krümel hochklettern holen und ins Nest tragen. Wofür, sagt das Spiel nicht: kein Zähler, keine Belohnung, kein nächstes Ziel.
- **Wo würde ich aufhören?** Beim Klettern, weil das Bild immer wieder schwarz wird, spätestens beim langen Warten am Kuchen.
- **Was ist nur Hülle?** Die Helfer erkennt man kaum, und „She is coming“ hat keine sichtbare Folge.
- **Woran merkt man die KI?** Derselbe Stoff viermal im Bild, Texte liegen übereinander, drei gleiche Ameisen am Start.

## Schwere Fehler und was daraus wurde

| Fehler | Ursache | Stand |
|---|---|---|
| Schwarze Bilder, die Kamera steckt in Dingen | Das Filmwerkzeug schob die Ameise nach dem Klettern durch den Tisch, und die Engine kannte neue Dinge vor der Linse nicht | behoben, neuer Film bestellt |
| Zwei Sekunden rotes Tuch in Großaufnahme | Die Arbeitskamera hielt eine Kletterstelle für einen Arbeitstisch | behoben, Prüfung „a wide view that ends in a beam gives way to the hands“ |
| Der Schuh und der getragene Krümel füllen das Bild | Was zur Laufzeit entsteht, wurde nie durchsichtig | behoben in `world/models` |
| Abliefern ohne Zähler und Ziel | Kein Baustein sagte, worauf man hinarbeitet | behoben: Balken „4/10 Bath of the thimble“, Prüfung „work without a next thing in sight is found“ |
| „Drum for help“ wirkt nicht | Man musste den Takt auf 0,6 Sekunden genau treffen und konnte endlos weitertrommeln | behoben, eigenes Szenario |
| Langes Warten am Kuchen und an der Glocke | Die Glocke blieb zu, solange Oma an der anderen Stelle wartete | behoben, höchstens 40 Sekunden, dann schneller |
| „She is coming“ ohne sichtbare Gefahr | – | offen |
| Man sieht nicht, dass die Beere angekommen ist | – | offen |
| 586.000 Dreiecke, das Ziel für Handys ist 400.000 | zu viele modellierte Dinge auf einmal | offen |
