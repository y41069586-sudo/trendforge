# four.sh <place> <n players> <out prefix> <moments>
S=/tmp/claude-0/s/641814690139/scratchpad; . $S/e4/env.sh; cd /home/user/trendforge/engine
rm -f $3-*.json $3-*.png
timeout 115 lune run scripts/live.luau $1 $3.json $2 $4 1 2.6
for f in $3-*.json; do SAMPLES=4 node scripts/frame.mjs "$f" "${f%.json}.png" 800 >/dev/null 2>&1 & done; wait
python3 - $3 <<P
from PIL import Image
import glob,sys
a=[Image.open(p).convert('RGB') for p in sorted(glob.glob(sys.argv[1]+'-*.png'))]
w,h=a[0].size; o=Image.new('RGB',(w*2,h*((len(a)+1)//2)))
[o.paste(x.resize((w,h)),(w*(i%2),h*(i//2))) for i,x in enumerate(a)]; o.save(sys.argv[1]+'.jpg')
P
