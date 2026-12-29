# rau.py <build> <seconds>: answers a question like the same one answered before, only the library around it changed. Stops at the first new one.
import json,glob,os,sys,time,re
S="/tmp/claude-0/s/641814690139/scratchpad/"; N=sys.argv[1]; Q=S+N+"/questions/"
LOOK={"critic","viewer","director","keeper"}
def data(f):
    m=json.load(open(f))["message"]; return m.get("data",m)
def names(v):
    if isinstance(v,dict): return sorted(v)
    if isinstance(v,list): return sorted((x.get("name") or x.get("id") or x.get("model") or "") if isinstance(x,dict) else str(x) for x in v)
    return v
def sig(role,d):
    f=[re.sub(r"/tmp/\S+|[0-9a-f-]{30,}|\d+(\.\d+)?","#",str(x)) for x in (d.get("findings") or [])]
    return json.dumps([role,d["task"],names(d.get("things")),names(d.get("figures")),(d.get("ability") or {}).get("id") if isinstance(d.get("ability"),dict) else None,d.get("place"),d.get("scene"),f],sort_keys=True,ensure_ascii=False)
old={}
for a in sorted(glob.glob(Q+"*/*.answer.json"),key=os.path.getmtime):
    try: old[sig(a.split("/")[-2].rsplit("-",1)[0],data(a.replace(".answer.",".request.")))]=a
    except Exception as e: pass
t0=time.time()
while time.time()-t0<float(sys.argv[2]):
    L=open(S+N+"/events.log").read().strip().split("\n")
    ev=[l.split() for l in L if l.startswith("question ")]
    if ev:
        r=Q+ev[-1][1]+"/"+ev[-1][2]+".request.json"; g=r.replace(".request.",".answer.")
        if os.path.exists(r) and not os.path.exists(g):
            role=ev[-1][1].rsplit("-",1)[0]; d=data(r); s=sig(role,d)
            if (role in LOOK and not(role=="critic" and ("drawn alone" in d["task"] or "know nothing about" in d["task"]))) or s not in old: print("OPEN",ev[-1][1],"LOOK" if role in LOOK else "NEW",d["task"][:150],flush=True); sys.exit()
            x=json.load(open(old[s])); json.dump(x,open(g+".p","w"),ensure_ascii=False); os.rename(g+".p",g); print(time.strftime("%H:%M"),"ok",ev[-1][1],"<-",old[s].split("/")[-2],flush=True)
    if L[-1].startswith("END"): print(L[-1]); break
    time.sleep(2)
