"""Subtitles of the film Host from the spoken word times: python3 scripts/host-srt.py <out.srt>"""
import json, os, sys
SRC = f"src/{os.environ.get('FILM', 'host')}"  # FILM=cat for the cat film
W = json.load(open(f"{SRC}/words.json")); out, cur = [], []
for i in range(len(W) - 3, -1, -1):  # "risebrick.com slash skill", recorded as one word
    if [w["w"].lower().strip(",.") for w in W[i:i + 3]] == ["risebrick.com", "slash", "skill"]:
        W[i:i + 3] = [{**W[i], "w": "risebrick.com/skill.", "e": W[i + 2]["e"]}]
for i in range(len(W) - 5, -1, -1):  # "risebrick dot com slash skill" is written as the link
    if [w["w"].lower().strip(",.") for w in W[i:i + 5]] == ["risebrick", "dot", "com", "slash", "skill"]:
        W[i:i + 5] = [{"w": "risebrick.com/skill" + W[i + 4]["w"][5:], "s": W[i]["s"], "e": W[i + 4]["e"]}]
def ts(t): m = round(t * 1000); return f"{m // 3600000:02}:{m // 60000 % 60:02}:{m // 1000 % 60:02},{m % 1000:03}"
def flush():
    if cur: out.append((cur[0]["s"], cur[-1]["e"], " ".join(w["w"] for w in cur))); cur.clear()
for i, w in enumerate(W):
    if cur and (w["s"] - cur[-1]["e"] > 0.7 or len(" ".join(x["w"] for x in cur)) + len(w["w"]) > 60): flush()
    cur.append(w)
    if w["w"][-1:] in ".?!" or len(w["w"]) > 1 and w["w"][-2] in ".?!" and len(" ".join(x["w"] for x in cur)) > 18: flush()
flush()
with open(sys.argv[1], "w") as f:
    for i, (a, b, s) in enumerate(out):
        nxt = out[i + 1][0] if i + 1 < len(out) else b + 2
        f.write(f"{i + 1}\n{ts(a)} --> {ts(min(max(b + 0.15, a + 0.8), nxt - 0.02))}\n{s}\n\n")
print(len(out), "lines")
