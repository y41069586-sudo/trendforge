# critf.py <name> <film folder> <sentence> [extra pictures]: folder for the independent critic
import sys,os,glob,subprocess
from PIL import Image,ImageDraw
S="/tmp/claude-0/s/641814690139/scratchpad/"
DUR=float(os.environ.get("DUR","0.1"))
n,film,sent,*extra=sys.argv[1:]; o=S+"critic/"+n; os.makedirs(o,exist_ok=True)
for f in glob.glob(o+"/*.jpg"): os.remove(f)
open(o+"/satz.txt","w").write(sent+"\n")
fs=sorted(f for f in glob.glob(film+"/[0-9]*.png")+glob.glob(film+"/[0-9]*.jpg") if "world" not in f)
lst=o+"/list.txt"
import re
open(lst,"w").write("".join(f"file '{f}'\nduration {DUR}\n" for f in fs))
subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",lst,"-vf","fps=10","-c:v","libx264","-pix_fmt","yuv420p","-crf","23",o+"/film.mp4"],check=True); os.remove(lst)
pick=fs[::round(2/DUR)]; W=720
for k in range(0,len(pick),6):
    t=[Image.open(f).convert("RGB") for f in pick[k:k+6]]; h=int(W*t[0].height/t[0].width)
    im=Image.new("RGB",(W*2+8,(h+26)*((len(t)+1)//2)),"white"); d=ImageDraw.Draw(im)
    for i,x in enumerate(t):
        x=x.resize((W,h)); im.paste(x,((i%2)*(W+8),(i//2)*(h+26))); d.text(((i%2)*(W+8)+6,(i//2)*(h+26)+h+4),f"Sekunde {(k+i)*2}",fill="black")
    im.save(o+f"/film-{k//6+1:02d}.jpg",quality=88)
for e in extra:
    name,p=e.split("=",1); Image.open(p).convert("RGB").save(o+"/"+name+".jpg",quality=90)
print(len(fs),sorted(os.listdir(o)))
