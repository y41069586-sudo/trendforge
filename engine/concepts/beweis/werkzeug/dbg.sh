# dbg.sh <game> <minutes> <seed> <spans> <from> <to>: where the filmed player is and who moves them
S=/tmp/claude-0/s/641814690139/scratchpad; cd /home/user/trendforge/engine
cp scripts/film.luau scripts/film-debug.luau; sed 's|require("./film")|require("./film-debug")|' scripts/stranger.luau > scripts/stranger-debug.luau
F=$5 T=$6 python3 - <<'P'
import os
a,b=os.environ["F"],os.environ["T"]
f="scripts/film-debug.luau"; s=open(f).read()
s=s.replace('''		local wanted = false
''','''		if world.now > %s and world.now < %s then print("DBG", string.format("%%.1f", world.now), tostring(at(p)), p.Character.PrimaryPart.Anchored, if ways[p] then "to " .. tostring(ways[p][1]) else "-", "goal", tostring(p:GetAttribute("NowAt") or p:GetAttribute("GoalAt")), "eye", tostring(frame.Position)) end
		local wanted = false
'''%(a,b),1)
s=s.replace('''	world.move = function(who: any, to: any): any
''','''	world.move = function(who: any, to: any): any
		if who == p and world.now > %s and world.now < %s then print("MOVE", tostring(typeof(to) == "CFrame" and to.Position or to)) end
'''%(a,b),1)
open(f,"w").write(s)
P
mkdir -p $S/nf/dbg; rm -f $S/nf/dbg/*; lune run scripts/stranger-debug.luau $S/nb/$1/game.rbxlx $2 follow $3 0 film $S/nf/dbg $4 2>&1 | grep -a "DBG\|MOVE\|rror" | cut -c1-230; rm scripts/film-debug.luau scripts/stranger-debug.luau
