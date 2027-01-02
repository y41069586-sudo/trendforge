S=/tmp/claude-0/s/641814690139/scratchpad; . $S/e4/env.sh; cd /home/user/trendforge/engine; unset RISEBRICK_EYES; export RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau
for f in "$@"; do echo "== $f"; timeout 600 node --test src/$f.test.ts 2>&1 | grep -E "^(not ok|# (pass|fail))|error:"; done
echo FERTIG
