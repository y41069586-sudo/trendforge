import json,glob,os,sys
from PIL import Image
S="/tmp/claude-0/s/641814690139/scratchpad"; b=sys.argv[1]; role=sys.argv[2] if len(sys.argv)>2 else ""
F=glob.glob(f"{S}/{b}/questions/{role}*/*.request.json"); O=[f for f in F if not os.path.exists(f.replace("request","answer"))]; f=max(O or F,key=os.path.getmtime)
d=json.load(open(f))["message"]["data"]; print(f.split("questions/")[1])
for k in("task","diary","findings","refused","facts","done","saw"):
    if k in d: print("==",k,json.dumps(d[k],ensure_ascii=False)[:2600])
p=d.get("pictures") or []
for i,x in enumerate(p): print(i+1,x.get("name"),x.get("shows"))
if p:
    ims=[Image.open(x["file"]).convert("RGB") for x in p]
    w=int(sys.argv[3]) if len(sys.argv)>3 else 760; c=2; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
    rows=[ims[i:i+c] for i in range(0,len(ims),c)]; H=sum(max(m.height for m in r) for r in rows)
    W=Image.new("RGB",(w*c,H)); y=0
    for r in rows:
        for i,m in enumerate(r): W.paste(m,(i*w,y))
        y+=max(m.height for m in r)
    W.save(f"{S}/r_{b}.jpg"); print(W.size)
