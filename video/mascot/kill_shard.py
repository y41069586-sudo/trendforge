"""Renders one share of the "kill" islands and stores them as webp:
python kill_shard.py <shard> <shards> <out dir>   -> <out>/<site>_<frame>.webp"""
import json, os, subprocess, sys
from PIL import Image

H = os.path.dirname(os.path.abspath(__file__))
SHORT = os.environ.get("SHORT", "kill")
k, n, out = int(sys.argv[1]), int(sys.argv[2]), os.path.abspath(sys.argv[3])
todo = [(s, f) for s, a, b in json.load(open(os.path.join(H, f"../src/{SHORT}/clips.json"))) for f in range(a, b + 1)]
todo = todo[len(todo) * k // n:len(todo) * (k + 1) // n]
os.makedirs(out, exist_ok=True)
for site in dict.fromkeys(s for s, _ in todo):
    fr = [f for s, f in todo if s == site]
    tmp = os.path.join(out, "tmp_" + site)
    subprocess.run([sys.executable, os.path.join(H, "props.py"), "--", "kill", tmp, str(fr[0]), str(fr[-1]), "100", "8"], check=True, env={**os.environ, "SITE": site}, stdout=subprocess.DEVNULL)
    for f in fr:
        p = os.path.join(tmp, f"p_{f:04d}.png")
        Image.open(p).save(os.path.join(out, f"{site}_{f:04d}.webp"), quality=93, method=4, exact=False)
        os.remove(p)
    os.rmdir(tmp)
print("SHARD", k, len(todo))
