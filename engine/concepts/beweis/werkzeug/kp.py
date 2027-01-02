# kp.py <build> <keeper-id>: the last keeper answer of this build again, only names that the finished game really has
import json,glob,os,sys
S="/tmp/claude-0/s/641814690139/scratchpad/"; b,k=sys.argv[1:3]
raw=open(f"{S}{b}/questions/{k}/1.request.json").read(); d=json.loads(raw)
def find(o,key,out):
    if isinstance(o,dict):
        for a,v in o.items():
            if a==key: out.append(v)
            find(v,key,out)
    elif isinstance(o,list):
        for v in o: find(v,key,out)
    elif isinstance(o,str) and o[:1]=="{":
        try: find(json.loads(o),key,out)
        except Exception: pass
o=[];find(d,"points",o);want=[p for p in o if isinstance(p,dict) and "core" in p][0]
g=[];find(d,"game",g);game=json.dumps(g[0],ensure_ascii=False)
s=[];find(d,"saysItself",s);own={x["point"]:x["why"] for x in s[0]}
old=[f for f in sorted(glob.glob(f"{S}{b}/questions/keeper-*/1.answer.json"),key=os.path.getmtime)]
A={}
for f in old:
    for p in json.load(open(f))["final"]["points"]: A[p["point"]]=p
last=json.load(open(old[-1]))["final"]
print("missing",[p for p in want if p not in A]); out=[]
for p in want:
    if p not in A: continue
    a=dict(A[p]); gone=[w for w in a["where"] if w not in game]
    if gone: print("not in game",p,gone); a["where"]=[w for w in a["where"] if w in game]
    if p in own and a["kept"]=="kept": a["kept"]="changed"; a["because"]=own[p][:300]; print("own word",p)
    if not a["where"] and a["kept"]!="lost": print("EMPTY",p,a["because"])
    out.append(a)
last["points"]=out
if len(sys.argv)>3:
    q=f"{S}{b}/questions/{k}/"; json.dump({"final":last},open(q+"a.p","w")); os.rename(q+"a.p",q+"1.answer.json"); print("sent",len(out))
