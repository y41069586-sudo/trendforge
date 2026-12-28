# Was der unabhängige Kritiker gesagt hat

Ein eigener Agent hat nur den Satz, die Bilder und den Film bekommen, sonst nichts.
Bilder und Film sind Vorschauen aus Blender, niemand hat das Spiel in Roblox gesehen.

**Würde ich es einem Freund schicken? Nein.** Gut sind die Idee, der Jahrmarkt-Stil und das Gesicht des Wächters.

- **Was tue ich hier, und warum?** Strom für die Fahrgeschäfte machen und vor dem Wächter weglaufen. Warum man überhaupt dort ist, bleibt dünn.
- **Wo würde ich aufhören?** Im zweiten Versteck. Ein Drittel des Films ist ein dunkler Schlitz, in dem man nur wartet.
- **Was ist nur Hülle?** Buden, Orgel, Telefonzelle und Autoscooter. Als Belohnung für ein Fahrgeschäft gehen nur Lampen an. Vier Spieler zeigt der Film nicht.
- **Woran merkt man die KI?** Dinge liegen gleichmäßig verstreut auf leerem Boden, überall dieselben Bäume, zwei Schriften auf einer Karte, „He hears you from 1 studs“, Körper aus Röhren, die Kamera trifft das Wichtige nicht.

## Schwere Fehler und was daraus wurde

| Fehler | Ursache in der Engine | Stand |
|---|---|---|
| Der Wächter schwebt in Szenen | Orte sind auf Brusthöhe markiert, Szenen haben sie als Boden genommen | behoben, Prüfung `inTheAir` |
| Zwei Riesenarme verdecken die Kurbel | Niemand hat gemessen, was direkt vor den Augen liegt | Prüfung `beforeEyes`, Arme kommen beim neuen Bau |
| Verstecken ist lang, dunkel und langweilig | Der Baustein kannte nur Warten | neu gebaut: umsehen, Atem anhalten, Ansage, wenn die Gefahr weg ist |
| Der Wächter steht im Riesenrad | Der Weg kannte nur die Füße, nicht was dazwischen hängt | behoben, er geht außen herum |
| Der Schlüssel am Gürtel ist nie im Bild | Keine Prüfung, ob der wichtige Moment zu sehen ist | offen |
| Kaum gruselig, alles gleich hell und von weit weg | Licht und Abstand der Szenen | offen |
