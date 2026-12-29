import json,sys,os
b=sys.argv[1]; S="/tmp/claude-0/s/641814690139/scratchpad"
f=os.popen(f"ls -t {S}/{b}/questions/*/*.request.json | head -1").read().strip()
q=json.load(open(f)); d=q["message"]["data"]
n=int(sys.argv[2]) if len(sys.argv)>2 else 5000
print(f.split("/")[-2],"ANSWERED" if os.path.exists(f.replace("request","answer")) else "open",d.get("task","")[:260])
if d.get("findings"): print(json.dumps(d["findings"],ensure_ascii=False,indent=0)[:n])
else: print({k:len(json.dumps(v)) for k,v in d.items()})
