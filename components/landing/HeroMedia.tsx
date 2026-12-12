"use client";

import { useSyncExternalStore } from "react";
import { PromptToGame } from "@/components/pipeline/PromptToGame";
import { HERO_EXAMPLE, HERO_PROMPT, media } from "@/lib/config";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

function isSlowConnection() {
  const c = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  return Boolean(c && (c.saveData || /(^|-)2g$|3g/.test(c.effectiveType ?? "")));
}
const noopSubscribe = () => () => {};

/**
 * Plays the Phase-2 launch video once it exists. Falls back to the code
 * animation while there is no video, on slow connections and with
 * prefers-reduced-motion.
 */
export function HeroMedia() {
  const reduce = usePrefersReducedMotion();
  const slow = useSyncExternalStore(noopSubscribe, isSlowConnection, () => false);
  const useVideo = Boolean(media.heroVideo) && !reduce && !slow;

  if (useVideo) {
    return (
      <div className="glass overflow-hidden rounded-[22px]">
        <video
          className="aspect-video w-full"
          src={media.heroVideo!}
          poster={media.heroPoster ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      </div>
    );
  }

  return (
    <PromptToGame
      prompt={HERO_PROMPT}
      gameTitle="Weltraum-Tycoon"
      clipSrc={media.heroGameplayClip}
      posterSrc={media.heroGameplayPoster}
      timerEndSeconds={HERO_EXAMPLE.timerEndSeconds}
      ccuEnd={HERO_EXAMPLE.ccuEnd}
      loop
      trigger="inView"
    />
  );
}
