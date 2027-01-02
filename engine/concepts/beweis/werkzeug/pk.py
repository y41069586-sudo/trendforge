import sys,glob
from PIL import Image
b,w,*n=sys.argv[1:]; w=int(w); d=max(glob.glob(f"/tmp/claude-0/s/641814690139/scratchpad/{b}/*/looks/*/"),key=lambda p:__import__("os").path.getmtime(p))
a=[Image.open(d+x+".png").convert("RGB") for x in n]; h=int(w*a[0].height/a[0].width); o=Image.new("RGB",(w*2,h*((len(a)+1)//2)))
[o.paste(x.resize((w,h)),(w*(i%2),h*(i//2))) for i,x in enumerate(a)]; o.save(f"/tmp/claude-0/s/641814690139/scratchpad/pk_{b}.jpg",quality=88); print(d)
