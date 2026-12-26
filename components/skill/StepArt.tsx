import Image from "next/image";
import { InView } from "@/components/ui/InView";
import { Spark } from "./ClaudeChat";
import s from "./skill.module.css";

/* Drawn objects for the four steps and the Studio scene. They move once, when they scroll into view. */

function Zip({ className = "" }: { className?: string }) {
  return (
    <div className={`${s.zip} ${className}`}>
      <Image src="/skill/art/cake.webp" alt="" width={656} height={720} sizes="120px" />
      <span className={s.zipper}><i /></span>
      <b>roblox-game.zip</b>
    </div>
  );
}

function Pointer() {
  return (
    <svg viewBox="0 0 30 36" className={s.pointer}>
      <path d="M4 3v25l6.500-6 4.500 10.500 5-2.200-4.500-10.300H25z" fill="#1c1420" stroke="#fff" strokeWidth="2.500" strokeLinejoin="round" />
    </svg>
  );
}

const Stage = ({ children }: { children: React.ReactNode }) => (
  <InView className={s.stage} amount={0.5}>
    <div aria-hidden className={s.stageIn}>{children}</div>
  </InView>
);

export const DownloadArt = () => <Stage><Zip className={s.zipBig} /></Stage>;

export const UploadArt = () => (
  <Stage>
    <div className={s.upload}>
      <p><Spark />Upload a skill</p>
      <div className={s.drop} />
    </div>
    <div className={s.carry}><Zip /><Pointer /></div>
  </Stage>
);

export const SwitchArt = () => <Stage><div className={s.toggle}><span /></div></Stage>;

export const WriteArt = ({ text }: { text: string }) => (
  <Stage>
    <div className={s.write}>
      <p>{[...text].map((c, i) => <span key={i} style={{ animationDelay: `${0.3 + i * 0.05}s` }}>{c}</span>)}</p>
      <div><Spark /><i><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"><path d="M10 16V4M5 9l5-5 5 5" /></svg></i></div>
    </div>
  </Stage>
);

/** Claude plugs into Roblox Studio, the light turns green, and the house from the video drops in. */
export function StudioScene() {
  const house = ["inset(64% 0 0 0)", "inset(34% 0 35.500% 0)", "inset(0 0 65.500% 0)"];
  return (
    <InView amount={0.35}>
      <div className={s.scene} aria-hidden>
        <div className={s.mini}>
          <p className={s.miniBar}><Spark />Claude</p>
          <p className={s.me}>build the cake house</p>
          <p className={s.miniSay}>On it. First the walls, then the roof.</p>
          <p className={`${s.miniSay} ${s.miniDone}`}>Done. Press Play and try it.</p>
        </div>
        <div className={s.cable}>
          <svg viewBox="0 0 200 60">
            <g className={s.plug}>
              <path d="M-40 30H62" /><rect x="58" y="14" width="34" height="32" rx="8" /><path d="M92 23h15M92 37h15" className={s.pins} />
            </g>
            <g className={s.socket}>
              <path d="M138 30h102" /><rect x="104" y="10" width="38" height="40" rx="9" />
            </g>
          </svg>
        </div>
        <div className={s.studioWin}>
          <p className={s.studioBar}>
            <svg viewBox="0 0 24 24"><path d="M12 2l9 5-9 5-9-5z" fill="#8fd0ff" /><path d="M3 7l9 5v10l-9-5z" fill="#3d9be9" /><path d="M21 7l-9 5v10l9-5z" fill="#1f6fb8" /></svg>
            Roblox Studio
            <span className={s.light}><i /><b>Connected</b></span>
          </p>
          <div className={s.view}>
            <div className={s.plate} />
            <div className={s.build}>
              {house.map((clipPath, i) => (
                <Image key={clipPath} src="/skill/art/house.webp" alt="" width={643} height={720} sizes="(max-width: 900px) 50vw, 340px" style={{ clipPath, animationDelay: `${1.5 + i * 0.45}s` }} />
              ))}
            </div>
            <Image src="/skill/art/chef.webp" alt="" width={485} height={720} sizes="100px" className={s.viewChef} />
            <Image src="/skill/art/kid1.webp" alt="" width={621} height={720} sizes="110px" className={s.viewKid} />
          </div>
        </div>
      </div>
    </InView>
  );
}
