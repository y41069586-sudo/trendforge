#!/bin/bash
# srun.sh <place> <folder> <ranges> <friends> <minutes> : film of the test player
S=/tmp/claude-0/s/641814690139/scratchpad; . $S/e4/env.sh; cd /home/user/trendforge/engine
mkdir -p $2/j; lune run scripts/stranger.luau $1 $5 follow 1 $4 film $2/j $3 > $2/play.log 2>&1
ls $2/j/*.json | wc -l > $2/count
ls $2/j/*.json | sort -V | SAMPLES=4 BOUNCES=2 nice -n 10 xargs -P 2 -I{} sh -c 'o='$2'/$(basename {} .json).png; [ -s $o ] || timeout 200 node scripts/frame.mjs {} $o 960 >/dev/null 2>&1'
echo done > $2/done
