import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import localFont from "next/font/local";
import { Suspense } from "react";
import { ClaudeChat } from "@/components/skill/ClaudeChat";
import { Copy } from "@/components/skill/Copy";
import { FileCard } from "@/components/skill/FileCard";
import { SkillForm } from "@/components/skill/SkillForm";
import { DownloadArt, StudioScene, SwitchArt, UploadArt, WriteArt } from "@/components/skill/StepArt";
import s from "@/components/skill/skill.module.css";
import { LogoMark } from "@/components/ui/Logo";

/** Same typeface as the YouTube videos that link here. Only this page loads it. */
const sans = localFont({ src: "../../../lib/instrument-sans.woff2", weight: "400 700", variable: "--font-skill", display: "swap" });

export const metadata: Metadata = {
  title: "Free Roblox skill for Claude",
  description: "A free file that shows Claude how to plan, build and test your Roblox game. Step by step, no code.",
};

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

/** Free skill file, linked from the YouTube videos (risebrick.com/skill?v=cake). Email = waitlist signup. English only (owner), /de/skill redirects here. */
export default function SkillPage() {
  const ideas = ["You blow a bubble, and it gets so big it carries you into the sky.", "You feed a tiny fish, and it becomes a whale you can ride.", "You roll a snowball, and it turns into a snowman who follows you."];

  return (
    <div className={`${sans.variable} ${s.page}`}>
      <div className={s.hero}>
        <header className={s.wrap}>
          <Link href="/en" className={s.brand} aria-label="Risebrick home">
            <LogoMark />
            risebrick
          </Link>
        </header>
        <main className={`${s.wrap} ${s.heroGrid}`}>
          <div className={s.pitch}>
            <h1>Build your Roblox game with Claude</h1>
            <p className={s.lead}>
              This free file shows Claude how: first the idea, then one piece at a time, and every piece gets tested. You don’t write any code.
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
        <div className={s.wrap}>
          <div className={s.talkHead}>
            <h2>You write Claude one sentence. It walks you through the rest.</h2>
            <p>
              Without the file, Claude started building a random obstacle course in our test. With it, Claude asks what you would play yourself first.
            </p>
          </div>
          <ClaudeChat prompt={PROMPT} ideas={ideas} />
        </div>
      </section>

      <section className={s.proof}>
        <div className={s.wrap}>
          <h2>Same Claude, same messages</h2>
          <p className={s.sub}>
            We asked Claude twice for a game where you feed a fish. Word for word the same, once without the file and once with it.
          </p>
          <div className={s.pair}>
            <Shot n="without" cap="Without the file" />
            <Shot n="with" cap="With the file" />
          </div>
          <p className={s.small}>
            One try each, built and photographed in our own stand-in for Roblox Studio. In Roblox itself they will look a little different.
          </p>
        </div>
      </section>

      <section id="install" className={s.install}>
        <div className={s.wrap}>
          <h2>How to add the file to Claude</h2>
          <p className={s.sub}>It takes about two minutes. Use a computer, because Roblox Studio doesn’t run on a phone.</p>
          <ol className={s.steps}>
            <li>
              <DownloadArt />
              <h3>Download roblox-game.zip</h3>
              <p>Don’t unzip it. Claude wants the ZIP file exactly as it is.</p>
            </li>
            <li>
              <UploadArt />
              <h3>Upload it to Claude</h3>
              <p>
                If your sidebar says <b>Customize</b>: open Customize, then Skills, the plus button, Create skill, Upload a skill.
              </p>
              <p>
                If it says <b>Plugins</b>: open Plugins, then Add, Upload plugin.
              </p>
              <p className={s.links}>
                <a href="https://claude.ai/customize/skills" target="_blank" rel="noreferrer">Open Skills</a>
                <a href="https://claude.ai/plugins" target="_blank" rel="noreferrer">Open Plugins</a>
              </p>
            </li>
            <li>
              <SwitchArt />
              <h3>Switch it on</h3>
              <p>Everything greyed out? In Settings, open Capabilities and turn on “Code execution and file creation”. Some accounts call it “Create and edit files”.</p>
            </li>
            <li>
              <WriteArt text={PROMPT} />
              <h3>Start a new chat and write</h3>
              <Copy text={PROMPT} />
            </li>
          </ol>
        </div>
      </section>

      <section className={s.studio}>
        <div className={s.wrap}>
          <h2>Let Claude build right inside Roblox Studio</h2>
          <StudioScene />
          <div className={s.studioGrid}>
            <ol>
              <li>Install the Claude desktop app and Roblox Studio.</li>
              <li>In Studio, open an empty Baseplate.</li>
              <li>Open Assistant, click the three dots, then <b>Manage MCP Servers</b>.</li>
              <li>Turn on <b>Enable Studio as MCP server</b> and pick Claude under quick connect.</li>
              <li>Restart Claude. A green light in Studio means it’s connected.</li>
            </ol>
            <div>
            <p>If that doesn’t work for you, Claude gives you each piece as a script to paste and tells you where it goes.</p>
            <p><a href="https://create.roblox.com/docs/studio/mcp" target="_blank" rel="noreferrer">Roblox’s official guide</a></p>
            <p className={s.small}>The picture is drawn. Your game will look different.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={s.faq}>
        <div className={s.wrap}>
          <h2>Good to know</h2>
          <div className={s.qa}>
            {([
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
          <p>Risebrick is not affiliated with Roblox or Anthropic. For people aged 18 and over.</p>
          <nav aria-label="Legal">
            <Link href="/en">risebrick.com</Link>
            <Link href="/en/impressum">Legal notice</Link>
            <Link href="/en/datenschutz">Privacy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
