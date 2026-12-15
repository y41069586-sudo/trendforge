"use client";

import { useLanguage } from "@/lib/use-language";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * A Roblox game's own icon (from the thumbnails API, served by Roblox's CDN).
 * Falls back to a neutral stud tile when the game has no icon.
 */
export function GameIcon({ src, name, size = 40, className, eager = false }: { src: string | null; name: string; size?: number; className?: string; eager?: boolean }) {
  const locale = useLanguage();
  const de = locale === "de";
  const radius = Math.round(size * 0.22);
  if (!src) {
    return (
      <span
        aria-hidden
        className={cn("studs grid shrink-0 place-items-center border border-line-strong bg-white/[0.04]", className)}
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={(de ? `Icon von ${name}` : `Icon for ${name}`)}
      width={size}
      height={size}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className={cn("shrink-0 border border-white/10 bg-white/[0.04] object-cover", className)}
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
}
