import { localized } from "@/lib/language";
import type { FaqItem } from "@/lib/types";

export const faq = localized((de): FaqItem[] => ([
  {
    q: (de ? "Was genau macht Risebrick?" : "What exactly does Risebrick do?"),
    a: (de ? "Risebrick beobachtet die Roblox-Charts, erkennt Spiele mit stark steigenden Spielerzahlen und analysiert deren Kernmechanik. Daraus generiert es mit deinem eigenen Theme ein spielbares Spiel, veröffentlicht es per Roblox OAuth in dein Universe und gibt dir jede Woche eine Empfehlung: updaten, behalten oder einstellen." : "Risebrick tracks the Roblox charts, spots games gaining players quickly and analyzes their core mechanics. It builds a playable game with your own theme, publishes it to your universe via Roblox OAuth and recommends every week whether to update, keep or retire it."),
  },
  {
    q: (de ? "Ist das nicht einfach ein Klon?" : "Isn’t this just a clone?"),
    a: (de ? "Nein. Übernommen wird nur die Mechanik, also der Spielablauf. Namen, Assets, Code und Markenzeichen des Originals werden nie verwendet. Theme, Optik und Inhalte sind deine eigenen." : "No. Only the gameplay mechanic carries over. We never use the original names, assets, code or trademarks. The theme, visuals and content are your own."),
  },
  {
    q: (de ? "Welche Genres werden unterstützt?" : "Which genres are supported?"),
    a: (de ? "Zum Start konzentrieren wir uns auf Tycoons, weil dort die Mechaniken klar beschreibbar sind. Weitere Genres folgen, sobald die Qualität stimmt." : "We’re starting with tycoons because their mechanics are easy to define. More genres will follow when they meet our quality standards."),
  },
  {
    q: (de ? "Wem gehört das generierte Spiel?" : "Who owns the generated game?"),
    a: (de ? "Das Spiel wird in dein eigenes Roblox-Universe veröffentlicht und läuft unter deinem Account. Du kannst den Code jederzeit als Rojo-Projekt herunterladen und selbst weiterentwickeln." : "The game is published to your Roblox universe under your account. Download the code as a Rojo project at any time and keep building it yourself."),
  },
  {
    q: (de ? "Welche Daten speichert Risebrick?" : "What data does Risebrick store?"),
    a: (de ? "Nur aggregierte Zahlen wie gleichzeitige Spieler (CCU) und Besuche. Wir speichern keine Daten über einzelne Spieler. Deine Roblox-Zugangstokens werden verschlüsselt gespeichert." : "Only aggregate figures such as concurrent users (CCU) and visits. We don’t store individual player data. Your Roblox access tokens are stored encrypted."),
  },
  {
    q: (de ? "Wer kann Risebrick nutzen?" : "Who can use Risebrick?"),
    a: (de ? "Risebrick richtet sich ausschließlich an Entwickler ab 18 Jahren. Bei Anmeldung, Warteliste und Bezahlung bestätigst du, dass du volljährig bist." : "Risebrick is exclusively for developers aged 18 and up. You confirm your age when you sign up, join the waitlist or pay."),
  },
]));
