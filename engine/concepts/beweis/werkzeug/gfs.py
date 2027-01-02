# gfs.py <name> [n]: sheet of a film from GitHub
from PIL import Image,ImageDraw
import glob,sys
S="/tmp/claude-0/s/641814690139/scratchpad/gf/"; n=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 44
L=sorted(glob.glob(S+f"{n}/frames/*.jpg")); print(n,len(L),L[0][-9:],L[-1][-9:]); L=L[::len(L)//N+1]
w=400;h=225;o=Image.new("RGB",(w*5,h*-(-len(L)//5)))
for i,f in enumerate(L):
    im=Image.open(f).convert("RGB").resize((w,h)); ImageDraw.Draw(im).text((5,5),f[-9:-4],fill="yellow"); o.paste(im,(i%5*w,i//5*h))
o.save(S+f"{n}.jpg",quality=85)
