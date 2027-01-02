import json,glob,os,sys,time
S="/tmp/claude-0/s/641814690139/scratchpad/"; B=sys.argv[2:]; t=time.time()
def st(b):
    L=[l for l in open(S+b+"/events.log").read().strip().split("\n") if l]; x=L[-1]
    if x.startswith("END"): return "END "+x[4:16]
    if x.startswith("question"):
        r=x.split(); f=S+b+"/questions/"+r[1]+"/"+r[2]+".request.json"
        if os.path.exists(f) and not os.path.exists(f.replace("request","answer")) and time.time()-os.path.getmtime(f)>12: return "OPEN "+r[1]
    return ""
seen={b:st(b) for b in B} if "-n" in sys.argv else {}
while time.time()-t<float(sys.argv[1]):
    o={b:st(b) for b in B}
    if any(o.values()): break
    time.sleep(3)
for b in B: print(b,o[b] or open(S+b+"/events.log").read().strip().split("\n")[-1])
