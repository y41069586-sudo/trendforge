# arch.py <build> : a check that only ran out of time gets the same fields back
import json,glob,sys
S="/tmp/claude-0/s/641814690139/scratchpad/"; b=sys.argv[1]
l=[x.split() for x in open(S+b+"/events.log") if x.startswith("question architect")][-1]
f=S+b+"/questions/"+l[1]+"/"+l[2]+".request.json"; q=json.load(open(f))["message"]; q=q.get("data",q); print(json.dumps(q["issues"])[:1500])
if len(sys.argv)>2:
    F=json.loads(q["fields"]) if isinstance(q["fields"],str) else q["fields"]; json.dump({"final":F},open(f.replace("request","answer"),"w"),ensure_ascii=False)
