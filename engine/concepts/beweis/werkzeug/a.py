# a.py <name> <answer.json>: answers the newest open question
import json,glob,os,sys
S="/tmp/claude-0/s/641814690139/scratchpad/"
fs=[f for f in glob.glob(S+sys.argv[1]+"*/questions/*/*.request.json") if not os.path.exists(f.replace("request","answer"))]
f=max(fs,key=os.path.getmtime);x=json.load(open(sys.argv[2]))
if not("final" in x or "tools" in x): x={"final":x}
g=f.replace("request","answer");json.dump(x,open(g+".p","w"),ensure_ascii=False);os.rename(g+".p",g);print("answered",g)
