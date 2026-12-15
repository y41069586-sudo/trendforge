import { useSyncExternalStore } from "react";
import type { PlanId } from "@/lib/types";

/**
 * Tiny client-side bus for the waitlist: every form on the page (hero,
 * floating dock, closing section) shares one "joined" state, and any button
 * can ask the dock to open.
 */
const OPEN = "rb:waitlist-open";
const JOINED = "rb:waitlist-joined";
const KEY = "rb-waitlist-joined";

export function openWaitlist() {
  window.dispatchEvent(new Event(OPEN));
}

export function onWaitlistOpen(cb: () => void) {
  window.addEventListener(OPEN, cb);
  return () => window.removeEventListener(OPEN, cb);
}

export function markJoined() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {}
  window.dispatchEvent(new Event(JOINED));
}

export function hasJoined() {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function onJoined(cb: () => void) {
  window.addEventListener(JOINED, cb);
  return () => window.removeEventListener(JOINED, cb);
}

/** "Already on the list" for this tab, safe for SSR (false on the server). */
export function useJoined() {
  return useSyncExternalStore(onJoined, hasJoined, () => false);
}

/**
 * Sends the double opt-in mail (`app/api/waitlist`). Nothing is stored until
 * the address is confirmed via the link in that mail.
 */
export async function joinWaitlist(input: { locale: "de" | "en"; email: string; plan: PlanId; adult: boolean; website?: string }) {
  const res = await fetch("/api/waitlist", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? (input.locale === "de" ? "Etwas ist schiefgelaufen. Versuch es gleich nochmal." : "Something went wrong. Please try again."));
  }
}
