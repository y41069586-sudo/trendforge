import json,glob,sys
S=sys.argv[1]
def t(o):
    r=[]
    if isinstance(o,dict):
        for k,v in o.items():
            if k=="text" and isinstance(v,str): r.append(v)
            else: r+=t(v)
    elif isinstance(o,list):
        for v in o: r+=t(v)
    return r
last=None
for f in sorted(glob.glob(S+"/0*.json")):
    d=json.load(open(f)); x=[a[:44] for a in t(d["screen"]) if len(a)>4 and a not in("Throttle","Wheels","Flaps","Brake","Steer","Engine")][:4]+[round(v) for v in d["camera"]["at"][:3]]
    if x!=last: print(f[-10:-5],x); last=x
