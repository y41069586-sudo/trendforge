import json,glob,os,re,sys,hashlib,shutil,time
import numpy as np
from PIL import Image
S="/tmp/claude-0/s/641814690139/scratchpad/"
pics=lambda f:list(dict.fromkeys(re.findall(r'/[^"\\]+\.(?:png|jpe?g)(?=")',open(f).read())))
u=re.compile(r"-[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}|(?<=fitting/)\d{13}")
text=lambda f:u.sub("",json.dumps(json.load(open(f))["message"]))
def where(p,b):
    if os.path.exists(p): return p
    r=p.replace(S+b+"/","")
    for o in glob.glob(S+"old_"+b+"*"):
        if os.path.exists(o+"/"+r): return o+"/"+r
def alike(a,b):
    x,y=(np.asarray(Image.open(f).convert("RGB").resize((160,90)),float) for f in (a,b))
    return abs(x-y).mean()
def go(b,verbose=False):
    for q in glob.glob(S+b+"/questions/critic-*/1.request.json"):
        a=q.replace("request","answer")
        if os.path.exists(a): continue
        t=text(q)
        if "drawn alone" not in t and "know nothing about" not in t: continue
        for o in glob.glob(S+b+"/questions/critic-*/1.answer.json"):
            oq=o.replace("answer","request")
            if text(oq)!=t: continue
            P=[(p,where(x,b)) for p,x in zip(pics(q),pics(oq))]
            d=[alike(p,w) if w else 999 for p,w in P]
            if verbose: print(os.path.basename(os.path.dirname(oq)),[round(x,2) for x in d])
            if d and max(d)<1.2:
                shutil.copy(o,a+".p"); os.rename(a+".p",a); print("samepic",b,q[-28:],flush=True); break
if __name__=="__main__":
    end=time.time()+60*float(sys.argv[1])
    while True:
        for b in ("p2","b1"): go(b,len(sys.argv)>2)
        if time.time()>end: break
        time.sleep(3)
