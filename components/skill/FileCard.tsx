"use client";

import Image from "next/image";
import { LogoMark } from "@/components/ui/Logo";
import { useLanguage } from "@/lib/use-language";
import { useJoined } from "@/lib/waitlist-ui";
import s from "./skill.module.css";

/** The file from the video. Once it is yours, the cake on it grows into a house. */
export function FileCard() {
  const de = useLanguage() === "de";
  const joined = useJoined();
  return (
    <div className={s.fileWrap}>
      <div className={s.file} data-mine={joined || undefined}>
        <div className={s.picture}>
          <Image src="/skill/art/cake.webp" alt="" width={656} height={720} sizes="320px" priority className={s.cake} />
          <Image src="/skill/art/house.webp" alt="" width={643} height={720} sizes="320px" className={s.house} />
        </div>
        <p className={s.fileName}>roblox-game.zip</p>
        <p className={s.fileBy}>
          <LogoMark className="h-[18px] w-[22px]" />
          {de ? "Skill für Claude, 7 KB" : "Skill for Claude, 7 KB"}
        </p>
      </div>
    </div>
  );
}
