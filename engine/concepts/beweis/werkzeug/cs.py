# cs.py <build> <critic-id> [skip,…]: one sheet of the pictures of a critic question, before beside now
import json,sys
from PIL import Image, ImageDraw
S="/tmp/claude-0/s/641814690139/scratchpad/"; b,i=sys.argv[1:3]; skip=(sys.argv[3] if len(sys.argv)>3 else "").split(",")
m=json.load(open(S+f"{b}/questions/{i}/1.request.json"))["message"];q=m.get("data",m)
print(q["task"][:160],{k:len(json.dumps(v)) for k,v in q.items() if k in("findings","answer","round","asked","before","wanted")}); print(json.dumps(q.get("findings"))[:800])
P=[p for p in q["pictures"] if not p["name"].startswith("hit") and p["name"] not in skip and not p["name"].startswith("phone-touch") ]
print([p["name"] for p in q["pictures"]])
w=640;cells=[]
for p in P:
    im=Image.open(p["file"]).convert("RGB"); im.thumbnail((w,360)); d=ImageDraw.Draw(im); d.text((6,4),p["name"],fill="yellow"); cells.append(im)
cols=3; rows=-(-len(cells)//cols); o=Image.new("RGB",(w*cols,360*rows))
for k,c in enumerate(cells): o.paste(c,(k%cols*w,k//cols*360))
o.save(S+f"cs_{b}.jpg",quality=78); print(o.size)
