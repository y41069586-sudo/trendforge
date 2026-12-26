import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Copy } from "@/components/skill/Copy";
import { FileCard } from "@/components/skill/FileCard";
import { SkillForm } from "@/components/skill/SkillForm";
import s from "@/components/skill/skill.module.css";
import { LogoMark } from "@/components/ui/Logo";
import { getLanguage } from "@/lib/server-language";

/** Same typeface as the YouTube videos that link here. Only this page loads it. */
const sans = localFont({ src: "../../../lib/instrument-sans.woff2", weight: "400 700", variable: "--font-skill", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const de = (await getLanguage()) === "de";
  return {
    title: de ? "Kostenloser Roblox-Skill für Claude" : "Free Roblox skill for Claude",
    description: de
      ? "Eine kostenlose Datei, mit der Claude dein Roblox-Spiel plant, baut und testet. Schritt für Schritt, ohne Code."
      : "A free file that shows Claude how to plan, build and test your Roblox game. Step by step, no code.",
  };
}

export const viewport: Viewport = { themeColor: "#ffd3df", colorScheme: "light" };

const PROMPT = "make me a Roblox game";
const art = (n: string) => `/skill/art/${n}.webp`;

function Toy({ n, w, h, className }: { n: string; w: number; h: number; className: string }) {
  return <Image src={art(n)} alt="" width={w} height={h} sizes="(max-width: 760px) 40vw, 300px" className={`${s.toy} ${className}`} priority />;
}

function Shot({ n, cap }: { n: string; cap: string }) {
  return (
    <figure>
      <Image src={art(`game-${n}`)} alt="" width={1280} height={720} sizes="(max-width: 760px) 92vw, 600px" />
      <figcaption>{cap}</figcaption>
    </figure>
  );
}

/** Free skill file, linked from the YouTube videos (risebrick.com/skill?v=cake). Email = waitlist signup. */
export default async function SkillPage() {
  const de = (await getLanguage()) === "de";
  const home = de ? "/de" : "/en";
  const ideas = de
    ? ["Du pustest eine Blase, und sie trägt dich in den Himmel.", "Du fütterst einen kleinen Fisch, und er wird ein Wal, auf dem du reitest.", "Du rollst einen Schneeball, und er wird ein Schneemann, der dir folgt.", "Du gießt einen Samen, und er wächst zu einem Baumhaus."]
    : ["You blow a bubble, and it gets so big it carries you into the sky.", "You feed a tiny fish, and it becomes a whale you can ride.", "You roll a snowball, and it turns into a snowman who follows you.", "You water a seed, and it grows into a treehouse you can climb."];

  return (
    <div className={`${sans.variable} ${s.page}`}>
      <div className={s.hero}>
        <header className={s.wrap}>
          <Link href={home} className={s.brand} aria-label={de ? "Risebrick Startseite" : "Risebrick home"}>
            <LogoMark />
            risebrick
          </Link>
        </header>
        <main className={`${s.wrap} ${s.heroGrid}`}>
          <div className={s.pitch}>
            <h1>{de ? "Bau dein Roblox-Spiel mit Claude" : "Build your Roblox game with Claude"}</h1>
            <p className={s.lead}>
              {de
                ? "Diese kostenlose Datei zeigt Claude, wie es geht: erst die Idee, dann ein Teil nach dem anderen, und jedes wird getestet. Du schreibst keinen Code."
                : "This free file shows Claude how: first the idea, then one piece at a time, and every piece gets tested. You don’t write any code."}
            </p>
            <Suspense fallback={<div className={s.formSpace} />}>
              <SkillForm />
            </Suspense>
          </div>
          <FileCard />
        </main>
        <div aria-hidden className={s.street}>
          <Toy n="bakery" w={720} h={572} className={s.bakery} />
          <Toy n="tower" w={298} h={720} className={s.tower} />
          <Toy n="chef" w={485} h={720} className={s.chef} />
          <Toy n="castle" w={662} h={720} className={s.castle} />
          <Toy n="kid1" w={621} h={720} className={s.kid} />
        </div>
      </div>

      <section className={s.talk}>
        <div className={`${s.wrap} ${s.talkGrid}`}>
          <div>
            <h2>{de ? "Du schreibst einen Satz. Claude führt dich durch den Rest." : "You write one sentence. Claude walks you through the rest."}</h2>
            <p>
              {de
                ? "Ohne die Datei hat Claude im Test sofort irgendein Hindernisspiel gebaut. Mit ihr fragt es dich zuerst, was du selbst spielen würdest."
                : "Without the file, Claude started building a random obstacle course in our test. With it, Claude asks what you would play yourself first."}
            </p>
          </div>
          <figure className={s.chat}>
            <p className={s.me}>{PROMPT}</p>
            <div className={s.claude}>
              <p>{de ? "Zuerst suchen wir die Idee aus. Hier sind zehn:" : "First we pick the idea. Here are ten:"}</p>
              <ol>{ideas.map((x) => <li key={x}>{x}</li>)}</ol>
              <p className={s.more}>{de ? "und sechs weitere" : "and six more"}</p>
              <p><b>{de ? "Welches davon würdest du selbst spielen?" : "Which one would you play yourself?"}</b></p>
            </div>
            <p className={s.me}>{de ? "nummer 3 klingt lustig" : "number 3 sounds fun, lets do that"}</p>
            <div className={s.claude}>
              <p>{de ? "Gute Wahl. Das bauen wir, ein Teil nach dem anderen:" : "Good pick. Here’s what we build, one piece at a time:"}</p>
              <p>{de ? "Schneefeld, Schneeball rollen, er wird ein Schneemann, er wacht auf und folgt dir, Schneeflocken als Belohnung, ein Hutstand, Speichern." : "A snowy field, rolling the snowball, it becomes a snowman, he wakes up and follows you, snowflakes as your reward, a hat stand, saving."}</p>
              <p><b>{de ? "Soll ich anfangen?" : "Shall I start?"}</b></p>
            </div>
            <figcaption>{de ? "Aus unserem Test, gekürzt und übersetzt. Du bekommst andere Ideen." : "From our own test, shortened. Your ideas will be different."}</figcaption>
          </figure>
        </div>
      </section>

      <section className={s.proof}>
        <div className={s.wrap}>
          <h2>{de ? "Derselbe Claude, dieselben Nachrichten" : "Same Claude, same messages"}</h2>
          <p className={s.sub}>
            {de
              ? "Wir haben Claude zweimal um ein Spiel gebeten, in dem man einen Fisch füttert. Wort für Wort gleich, einmal ohne und einmal mit der Datei."
              : "We asked Claude twice for a game where you feed a fish. Word for word the same, once without the file and once with it."}
          </p>
          <div className={s.pair}>
            <Shot n="without" cap={de ? "Ohne die Datei" : "Without the file"} />
            <Shot n="with" cap={de ? "Mit der Datei" : "With the file"} />
          </div>
          <h3>{de ? "Auch mit der Datei gebaut" : "Also built with the file"}</h3>
          <div className={s.pair}>
            <Shot n="cat" cap={de ? "Bürste eine Katze (auf Deutsch bestellt)" : "Brush a cat (asked for in German)"} />
            <Shot n="dig" cap={de ? "Grab ein Loch und fall in eine Süßigkeiten-Welt" : "Dig a hole and fall into a candy world"} />
          </div>
          <p className={s.small}>
            {de
              ? "Ein Versuch pro Spiel, gebaut und fotografiert in unserem Test-Nachbau von Roblox Studio. In Roblox selbst sehen die Spiele etwas anders aus."
              : "One try per game, built and photographed in our own stand-in for Roblox Studio. In Roblox itself they will look a little different."}
          </p>
        </div>
      </section>

      <section id="install" className={s.install}>
        <div className={s.wrap}>
          <h2>{de ? "So kommt die Datei in Claude" : "How to add the file to Claude"}</h2>
          <p className={s.sub}>{de ? "Das dauert etwa zwei Minuten. Nimm einen Computer, denn Roblox Studio läuft nicht auf dem Handy." : "It takes about two minutes. Use a computer, because Roblox Studio doesn’t run on a phone."}</p>
          <ol className={s.steps}>
            <li>
              <h3>{de ? "Lade roblox-game.zip herunter" : "Download roblox-game.zip"}</h3>
              <p>{de ? "Nicht entpacken. Claude braucht die ZIP-Datei, so wie sie ist." : "Don’t unzip it. Claude wants the ZIP file exactly as it is."}</p>
            </li>
            <li>
              <h3>{de ? "Lade sie bei Claude hoch" : "Upload it to Claude"}</h3>
              <p>
                {de ? "Siehst du links " : "If your sidebar says "}<b>Customize</b>{de ? "? Dann: Customize, Skills, Plus, Create skill, Upload a skill." : ": open Customize, then Skills, the plus button, Create skill, Upload a skill."}
              </p>
              <p>
                {de ? "Siehst du links " : "If it says "}<b>Plugins</b>{de ? "? Dann: Plugins, Add, Upload plugin." : ": open Plugins, then Add, Upload plugin."}
              </p>
              <p className={s.links}>
                <a href="https://claude.ai/customize/skills" target="_blank" rel="noreferrer">{de ? "Skills öffnen" : "Open Skills"}</a>
                <a href="https://claude.ai/plugins" target="_blank" rel="noreferrer">{de ? "Plugins öffnen" : "Open Plugins"}</a>
              </p>
            </li>
            <li>
              <h3>{de ? "Schalte sie ein" : "Switch it on"}</h3>
              <p>{de ? "Ist alles grau? Dann geh in Settings auf Capabilities und schalte „Code execution and file creation“ ein. Bei manchen heißt es „Create and edit files“." : "Everything greyed out? In Settings, open Capabilities and turn on “Code execution and file creation”. Some accounts call it “Create and edit files”."}</p>
            </li>
            <li>
              <h3>{de ? "Starte einen neuen Chat und schreib" : "Start a new chat and write"}</h3>
              <Copy text={PROMPT} />
            </li>
          </ol>
        </div>
      </section>

      <section className={s.studio}>
        <div className={`${s.wrap} ${s.studioGrid}`}>
          <h2>{de ? "Lass Claude direkt in Roblox Studio bauen" : "Let Claude build right inside Roblox Studio"}</h2>
          <div>
            <ol>
              <li>{de ? "Installiere die Claude-App für den Computer und Roblox Studio." : "Install the Claude desktop app and Roblox Studio."}</li>
              <li>{de ? "Öffne in Studio ein leeres Baseplate." : "In Studio, open an empty Baseplate."}</li>
              <li>{de ? "Öffne den Assistant und klick auf die drei Punkte, dann auf " : "Open Assistant, click the three dots, then "}<b>Manage MCP Servers</b>.</li>
              <li>{de ? "Schalte " : "Turn on "}<b>Enable Studio as MCP server</b>{de ? " ein und wähle unter Quick connect Claude aus." : " and pick Claude under quick connect."}</li>
              <li>{de ? "Starte Claude neu. Ein grünes Licht in Studio heißt: verbunden." : "Restart Claude. A green light in Studio means it’s connected."}</li>
            </ol>
            <p>{de ? "Klappt das nicht, gibt dir Claude jedes Teil als Skript zum Einfügen und sagt dir, wohin es gehört." : "If that doesn’t work for you, Claude gives you each piece as a script to paste and tells you where it goes."}</p>
            <p><a href="https://create.roblox.com/docs/studio/mcp" target="_blank" rel="noreferrer">{de ? "Offizielle Anleitung von Roblox" : "Roblox’s official guide"}</a></p>
          </div>
        </div>
      </section>

      <section className={s.faq}>
        <div className={s.wrap}>
          <h2>{de ? "Gut zu wissen" : "Good to know"}</h2>
          <div className={s.qa}>
            {(de
              ? [
                  ["Was ist in der Datei?", "Vier kurze Textdateien mit Anweisungen für Claude. Kein Programm, kein Skript. Du kannst die ZIP öffnen und alles lesen, bevor du sie hochlädst."],
                  ["Brauche ich ein bezahltes Claude-Konto?", "Laut Anthropic gehen Skills auch im Gratis-Konto. Dort sind aber die Nachrichten begrenzt, und ein ganzes Spiel braucht viele davon."],
                  ["Habt ihr es getestet?", "Ja, mit echten Claude-Chats in einem Nachbau von Roblox Studio. Drei fertige Spiele liefen dort mit zwei Spielern und nach einem Neustart ohne Fehlermeldung. In Roblox Studio selbst haben wir sie noch nicht gespielt. Teste dein Spiel deshalb dort immer selbst, auch am Handy."],
                  ["Verdiene ich damit Geld?", "Das kann niemand versprechen. Die Datei hilft dir, ein kleines Spiel fertig zu bekommen. Ob Leute es spielen, hängt von deiner Idee ab."],
                  ["Was ist Risebrick?", "Unser eigenes Werkzeug, das ganze Roblox-Spiele aus einem Satz bauen soll. Es ist noch nicht draußen. Mit deiner E-Mail stehst du auf der Warteliste."],
                ]
              : [
                  ["What’s in the file?", "Four short text files with instructions for Claude. No program, no script. You can open the ZIP and read everything before you upload it."],
                  ["Do I need a paid Claude plan?", "Anthropic says skills work on the Free plan, too. Free accounts have fewer messages, though, and a whole game takes a lot of them."],
                  ["Did you test it?", "Yes, with real Claude chats in a stand-in for Roblox Studio. Three finished games ran there with two players and after a restart without an error message. We haven’t played them in Roblox Studio itself yet, so always test your own game there, and on a phone."],
                  ["Will I make money with it?", "Nobody can promise that. The file helps you finish a small game. Whether people play it depends on your idea."],
                  ["What is Risebrick?", "Our own tool that will build whole Roblox games from one sentence. It isn’t out yet. Your email puts you on the waitlist."],
                ]
            ).map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className={s.foot}>
        <div className={s.wrap}>
          <p>{de ? "Risebrick gehört nicht zu Roblox oder Anthropic. Ab 18 Jahren." : "Risebrick is not affiliated with Roblox or Anthropic. For people aged 18 and over."}</p>
          <nav aria-label={de ? "Rechtliches" : "Legal"}>
            <Link href={home}>risebrick.com</Link>
            <Link href={`${home}/impressum`}>{de ? "Impressum" : "Legal notice"}</Link>
            <Link href={`${home}/datenschutz`}>{de ? "Datenschutz" : "Privacy"}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
