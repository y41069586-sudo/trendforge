#!/bin/bash
# ren.sh <folder> <procs>: draws even frames first, then the odd ones
S=/tmp/claude-0/s/641814690139/scratchpad; . $S/e4/env.sh; cd /home/user/trendforge/engine
(ls $1/j/*[02468].json | sort -V; ls $1/j/*[13579].json | sort -V) | SAMPLES=4 BOUNCES=2 nice -n 10 xargs -P $2 -I{} sh -c 'o='$1'/$(basename {} .json).png; [ -s $o ] || timeout 300 node scripts/frame.mjs {} $o 960 >/dev/null 2>&1'
echo done > $1/done
