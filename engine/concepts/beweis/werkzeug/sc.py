# sc.py <build> <seconds>: answers the sculptor with figures that are finished already and the reader with known names, starts rau.py again
import json,glob,os,sys,time,subprocess
S="/tmp/claude-0/s/641814690139/scratchpad/"; N=sys.argv[1]; Q=S+N+"/questions/"
def data(f):
    m=json.load(open(f))["message"]; return m.get("data",m)
K={}
for f in sorted(glob.glob(S+N+"/*/spec.json"),key=os.path.getmtime): K.update((json.load(open(f))["world"]["site"].get("figures") or {}))
real={}
for a in glob.glob(Q+"reader-*/*.answer.json"):
    x=json.load(open(a)).get("final",{}).get("real") or {}; real.update(x)
P=json.load(open(S+"people-all.json"))
t0=time.time()
while time.time()-t0<float(sys.argv[2]):
    L=open(S+N+"/events.log").read().strip().split("\n")
    if L[-1].startswith("END"): break
    ev=[l.split() for l in L if l.startswith("question ")]
    r=Q+ev[-1][1]+"/"+ev[-1][2]+".request.json"; g=r.replace(".request.",".answer.")
    if os.path.exists(r) and not os.path.exists(g):
        time.sleep(3)
        if os.path.exists(g): continue
        d=data(r); role=ev[-1][1].rsplit("-",1)[0]; x=None
        if role=="reader" and "photo" in d["task"]:
            n=[t["name"] for t in d["things"]]
            if all(k in real or k in P for k in n): x={"real":{k:real.get(k) for k in n}}
        elif role=="sculptor" and not [f for f in d.get("findings") or [] if not f.startswith("because:")]:
            n=[t["name"] for t in d["figures"]]
            if all(k in P or k in K for k in n): x={"because":"Everybody is one body with a face, clothes and the colours of their draft, the pose is the one of the draft","figures":{k:P.get(k) or K[k] for k in n}}
        if x:
            json.dump({"final":x},open(g+".p","w"),ensure_ascii=False); os.rename(g+".p",g); print(time.strftime("%H:%M"),"sc",ev[-1][1],n,flush=True)
        if x and subprocess.run(["pgrep","-f",f"rau.py {N} "],capture_output=True).returncode:
            subprocess.Popen(["setsid","nohup","python3",S+"rau.py",N,"12000"],stdout=open(S+f"rau-{N}.log","w"),stderr=subprocess.STDOUT)
    time.sleep(4)
