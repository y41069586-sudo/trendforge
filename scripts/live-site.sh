#!/usr/bin/env bash
# Puts together what is online at risebrick.com: bash scripts/live-site.sh <empty folder>
#
# Online is the website of 19 Dec. plus the page /en/skill (linked in the videos) plus
# the landing page and, as a demo, the dashboard of this branch. Accounts, build orders, Stripe and the Roblox login
# of this branch are NOT online. Uploading the whole branch would switch them on and
# delete /en/skill: ask the owner first.
set -euo pipefail
out=$(mkdir -p "$1" && cd "$1" && pwd)
[ -z "$(ls -A "$out")" ] || { echo "$out is not empty"; exit 1; }
cd "$(git rev-parse --show-toplevel)"
base=d399c0f skill=0a90884
for c in $base $skill; do
  git cat-file -e "$c" 2>/dev/null || git fetch -q origin claude/brave-albattani-o5bvje
done
take() { local c=$1; shift; git --literal-pathspecs archive "$c" "$@" | tar -x -C "$out"; }

git archive $base -- . ':!engine' ':!video' ':!docs' ':!.github' | tar -x -C "$out"
rm -rf "$out"/{components/skill,public/skill,"app/[lang]/skill",components/landing,reports,research_notes,skill,.claude,.impeccable,CLAUDE.md,AGENTS.md}
take $skill "app/[lang]/skill" components/skill public/skill public/email/skill.png lib/instrument-sans.woff2 \
  next.config.ts lib/email/enroll.ts lib/email/notify-email.ts lib/email/skill-email.ts
take HEAD components/landing components/ui/InView.tsx components/ui/Logo.tsx components/ui/Reveal.tsx components/ui/mark.ts \
  app/globals.css app/icon.svg app/apple-icon.png lib/config.ts \
  public/art/theme-space.jpg public/art/theme-ocean.jpg public/art/theme-jungle.jpg

# The dashboard with the 3D stage, as a demo only. What would sign in, order, pay or
# upload is not in the folder at all: the files below stand in for it.
rm -rf "$out"/{components/dashboard,components/blocks,"app/[lang]/dashboard"}
take HEAD "app/[lang]/dashboard" components/dashboard components/blocks components/ui/Button.tsx engine/src/interview.ts \
  lib/backend/account.ts lib/types.ts lib/mock/plans.ts public/art/player.glb package.json package-lock.json
rm -rf "$out"/app/\[lang\]/dashboard/{costs,publish} "$out"/components/dashboard/{PasswordForm,PublishForm}.tsx
# The login of the demo keeps what is typed in the browser.
take $base components/dashboard/AuthForm.tsx
cat >"$out/lib/backend/server.ts" <<'TS'
/** Demo: there is no database behind this site. */
export const connected = false as boolean;
export const engineAsks = false as boolean;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function userClient(): Promise<any> {
  throw new Error("demo");
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function rpc<T>(client: unknown, name: string, args?: Record<string, unknown>): Promise<T> {
  throw new Error("demo");
}
TS
cat >"$out/lib/backend/look.ts" <<'TS'
import type { Context } from "@/engine/src/interview";
export type Looked = { context: Context; games: Array<{ name: string; playing: number; url: string }>; reference?: string };
TS
echo 'export const robloxOpen = false as boolean;' >"$out/lib/roblox/cloud.ts"
# No "use server" here: the privacy page promises that what is typed never leaves the browser.
cat >"$out/app/[lang]/dashboard/actions.ts" <<'TS'
import type { Looked } from "@/lib/backend/look";
import type { TalkAnswer } from "@/lib/types";
/* eslint-disable @typescript-eslint/no-unused-vars */
export const look = async (input: { idea: string; universe?: number }): Promise<Looked | null> => null;
export const requestBuild = async (input: object): Promise<{ id?: string; error?: string }> => ({});
export const answerBuild = async (id: string, round: number, answer: TalkAnswer) => false;
export const cancelBuild = async (id: string) => {};
export const confirmAdult = async () => {};
export const setGameLive = async (id: string, live: boolean, de: boolean): Promise<{ error?: string }> => ({});
export const disconnectRoblox = async (form: FormData) => {};
TS
cat >"$out/app/[lang]/dashboard/billing/actions.ts" <<'TS'
/* eslint-disable @typescript-eslint/no-unused-vars */
export const startCheckout = async (input: object): Promise<{ url?: string; error?: string }> => ({});
export const buyCredits = async (input: object): Promise<{ url?: string; error?: string }> => ({});
export const openPortal = async (form: FormData) => {};
TS
cat >"$out/app/[lang]/(auth)/actions.ts" <<'TS'
/** Nobody is signed in, so leaving the demo is going home. */
export const signOut = async (form: FormData) => window.location.assign(form.get("locale") === "de" ? "/de" : "/en");
TS
# The stage paints the icon of an original onto its bricks. That needs a picture from our own address.
sed -i 's|^  cacheComponents: true,|  images: { remotePatterns: [{ protocol: "https", hostname: "tr.rbxcdn.com" }], imageSizes: [48, 256] },\n&|' "$out/next.config.ts"
grep -q imageSizes "$out/next.config.ts"
echo "$out is ready. Next: npm ci && npm run build there, look at it, then upload it with the Netlify connector."
