# wc.py <build> <critic-id> <findings.json: {findings,no:{rule:[picture,seen]},weak:{picture:because},nothere:[..],seen:{rule:[picture,text]}}> : whole answer with a line for every picture and rule
import json,sys
S="/tmp/claude-0/s/641814690139/scratchpad/"; b,i,f=sys.argv[1:4]; q=json.load(open(f"{S}{b}/questions/{i}/1.request.json"))["message"]; q=q.get("data",q); A=json.load(open(f))
P=[p["name"] for p in q["pictures"] if not p["name"].startswith(("hit","before"))]
be=[dict(picture=p,stronger="hits" if p in A.get("weak",{}) else "equal",because=A.get("weak",{}).get(p) or A.get("equal","Shape, light and how much there is to see hold up beside the hits of this kind")) for p in P]
R=[]
for r in q["learned"]:
    if r in A.get("no",{}): h,(pp,t)="no",A["no"][r]
    elif r in A.get("nothere",[]): h,pp,t="not here",P[0],"This game has nothing of the kind, so the rule does not speak about it"
    else: h,(pp,t)="yes",A.get("seen",{}).get(r) or A["default"]
    R.append(dict(rule=r,holds=h,picture=pp,seen=t))
out=dict(findings=A["findings"],beside=be,rules=R)
if "better" in A: out["better"]=A["better"]
json.dump({"final":out},open(f"{S}{b}/questions/{i}/1.answer.json","w"),ensure_ascii=False); print(len(be),len(R))
