#!/usr/bin/env bash
# Puts together what is online at risebrick.com: bash scripts/live-site.sh <empty folder>
#
# Online is the website of 19 Dec. plus the page /en/skill (linked in the videos) plus
# the landing page of this branch. Accounts, build orders, Stripe and the Roblox login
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

# The demo dashboard of the base still needs its own field and tiles, under a name that is free.
old=$(git show $base:app/globals.css)
{
  printf '\n/* The demo dashboard: its field and its world from tiles. */\n@layer components {\n'
  sed -n '/^  \/\* Composer:/,/^$/p' <<<"$old" | sed 's/composer/idea-field/g; /^$/d'
  printf '}\n'
  sed -n '/^@keyframes block-drop/,/^  animation: block-drop/p' <<<"$old"
  printf '}\n@media (prefers-reduced-motion: reduce) {\n  .block-tile { animation: none; }\n}\n'
} >>"$out/app/globals.css"
sed -i 's/composer/idea-field/g' "$out/components/dashboard/TypingField.tsx"
echo "$out is ready. Next: npm ci && npm run build there, look at it, then upload it with the Netlify connector."
