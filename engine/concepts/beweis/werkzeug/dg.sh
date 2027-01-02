# dg.sh <name> <args after folder...>: desk build on a frozen copy, folder $S/<name>, log $S/<name>.log
S=/tmp/claude-0/s/641814690139/scratchpad; N=$1; shift; P=$(pgrep -f "desk.ts start $S/$N "); [ -n "$P" ] && kill $P
F=$S/fz-$N; rm -rf $F; mkdir -p $F/engine
tar -C /home/user/trendforge/engine --exclude=./out --exclude=./bilder --exclude=./node_modules -cf - . | tar -C $F/engine -xf -
ln -s /home/user/trendforge/engine/node_modules $F/engine/node_modules; ln -s /home/user/trendforge/node_modules $F/node_modules
for d in lib docs public scripts package.json; do ln -s /home/user/trendforge/$d $F/$d; done; mkdir -p $F/engine/out $S/$N
. $S/e4/env.sh; export RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau RISEBRICK_EYES=1; cd $F/engine
(setsid nohup node scripts/desk.ts start $S/$N "$@" > $S/$N.log 2>&1 &)
