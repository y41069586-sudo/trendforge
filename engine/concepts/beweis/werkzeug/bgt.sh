S=/tmp/claude-0/s/641814690139/scratchpad; mkdir -p $S/tl
echo $* | tr ' ' '\n' | xargs -P2 -I{} bash -c "bash $S/tst.sh {} > $S/tl/{}.log 2>&1"; echo done > $S/tl/ALL
