import type { Sparks } from "./spark.ts";

/** An answer to the wish of concepts/toast, for the tests. */
export const toastSparks: Sparks = {
  obvious: [
    "Ein Hindernislauf, bei dem man über Tisch und Schrank springt",
    "Alle fliehen gleichzeitig, der Schnellste gewinnt",
    "Ein Koch jagt die Brote mit dem Messer",
    "Man sammelt Marmelade ein und kauft davon Kostüme",
    "Man muss einen Schlüssel für die Tür finden",
    "Der Toaster schießt einen in die Luft",
  ],
  sparks: [
    {
      law: "Landest du auf der Butterseite, klebst du fest, landest du trocken, rutschst du davon",
      move: "price-inside",
      hands: "Springen und sich in der Luft drehen",
      picture: "Ein Toast hängt mit der Butter an der Kühlschranktür",
      turns:
        "Beim Klettern sucht man sonst Griffe, hier ist man selbst der Griff",
      nearest: "Kletterspiele, nur entscheidet hier die Drehung statt der Weg",
    },
    {
      law: "Eine verschlafene Hand greift nach allem, was sich wie Frühstück bewegt, und ein Spieler ist diese Hand",
      move: "still-threat",
      hands: "Huschen, flach hinlegen und stillhalten",
      picture:
        "Eine riesige Hand tastet über den Tisch, ein Toast liegt starr neben der Serviette",
      turns: "Der Jäger sieht sonst alles, hier tastet er nur",
      nearest:
        "Versteckspiele, nur versteckt man sich offen und durch Stillhalten",
    },
    {
      law: "Du zerbröselst dich selbst, und deine Krümel locken Ameisen, die dich tragen",
      move: "price-inside",
      hands: "Eine Kante reiben und eine Spur legen",
      picture: "Eine Straße aus Ameisen trägt eine halbe Scheibe zum Fenster",
      turns:
        "Leben ist sonst zum Behalten da, hier gibt man es für den Weg aus",
      nearest: "Rätsel mit Helfern, nur bezahlt man sie mit dem eigenen Körper",
    },
    {
      law: "Je dunkler du geröstet bist, desto härter bist du, aber du brichst beim Fallen",
      move: "one-source",
      hands: "Sich an der Herdplatte rösten und wieder abkühlen",
      picture: "Ein schwarzer Toast steht rauchend auf der Herdplatte",
      turns: "Stärker werden ist sonst immer gut",
      nearest: "Spiele mit Verwandlungen, nur geht diese nicht zurück",
    },
    {
      law: "Alle Scheiben eines Laibs hängen aneinander, wer umkippt, wird für die anderen zur Brücke",
      move: "people-are-things",
      hands: "Sich an andere lehnen und umkippen",
      picture: "Acht Brotscheiben stehen als Leiter am Fenster",
      turns: "Andere Spieler stehen sonst nur daneben",
      nearest: "Gemeinsame Kletterspiele, nur ist die Leiter ein Freund",
    },
    {
      law: "Nur wenn der Kühlschrank brummt, hört dich niemand, sonst weckt jeder Schritt die Familie",
      move: "own-voice",
      hands: "Auf das Brummen horchen und dann rennen",
      picture: "Ein Toast erstarrt im blauen Licht der offenen Kühlschranktür",
      turns: "Lärm macht sonst die Gefahr, hier schützt er",
      nearest: "Schleichspiele, nur bestimmt ein Gerät den Takt",
    },
    {
      law: "Die Küche ist echt so groß wie eine Stadt und jeder Krümel liegt morgen noch da",
      move: "wrong-size",
      hands: "Laufen, klettern und Dinge verschieben",
      picture: "Ein Toast steht vor einem Löffel, der wie eine Brücke daliegt",
      turns: "Welten setzen sich sonst jede Runde zurück",
      nearest: "Erkundungsspiele, nur ist die Welt ein einziges Zimmer",
    },
    {
      law: "Wer gegessen wird, spielt als Magenknurren weiter und verrät die anderen",
      move: "losing-is-a-job",
      hands: "Im richtigen Moment laut knurren",
      picture: "Ein durchsichtiger Bauch leuchtet, wenn ein Toast vorbeiläuft",
      turns: "Wer draußen ist, wartet sonst",
      nearest: "Verstecken, nur wechselt man die Seite",
    },
    {
      law: "Du läufst nicht, du kippst: Jeder Schritt ist ein Umfallen von Kante zu Kante",
      move: "clumsy-body",
      hands: "Gewicht nach links und rechts verlagern",
      picture: "Ein Toast balanciert auf einer Ecke über dem Spülbecken",
      turns: "Laufen ist sonst selbstverständlich",
      nearest: "Wackelspiele, nur hat der Körper vier Kanten statt Beine",
    },
  ],
  best: [
    {
      n: 1,
      keeps:
        "Der Toast ist die Figur selbst, seine Butter ist Kleber und Leben",
      because:
        "Freunde streiten, ob man für einen Sprung Butter opfert oder sich dreht",
    },
    {
      n: 2,
      keeps: "Die Küche erwacht, sobald jemand Hunger auf den Toast hat",
      because:
        "Der Freund als Hand greift nach dem falschen Brötchen und alle halten die Luft an",
    },
    {
      n: 5,
      keeps: "Aus jedem verlorenen Toast wird eine Stufe",
      because:
        "Man erzählt, dass man selbst die Leiter war, über die alle entkommen sind",
    },
  ],
};
