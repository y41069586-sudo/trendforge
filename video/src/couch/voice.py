"""Cuts the take of the "Catch My Couch!" short: 6 % faster (like the earlier shorts), one second of
air after "the game!" and 2.4 after "piano!" so the game can be seen. Writes words.json.
python3 src/couch/voice.py <take.mp3>"""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__))
SPEED, CUTS = 1.06, [(24.42, 1.0), (28.3, 2.4)]
TAKE = """How .08 .16|to .24 .28|create .32 .64|Roblox .8 1.28|games 1.4 1.52|with 1.6 1.76|AI, 1.84 2.36|from 2.48 2.72|one 2.8 2.96|sentence! 3.12 3.7|Save 4 4.24|this! 4.32 4.71|Step 5.28 5.52|one. 5.6 5.87|Go 6.24 6.32|to 6.4 6.56|risebrick.com, 6.66 7.62|and 7.7 7.88|create 7.92 8.2|your 8.24 8.36|account. 8.4 8.86|Step 9.28 9.52|two. 9.58 9.87|Type 10.24 10.4|your 10.44 10.56|idea. 10.66 11.05|Stack 11.4 11.68|furniture 11.72 12.24|on 12.28 12.34|a 12.4 12.46|truck, 12.54 12.9|and 12.94 13.12|drive 13.16 13.44|down 13.48 13.64|a 13.68 13.76|steep 13.8 14.14|hill, 14.18 14.5|without 14.56 14.88|dropping 14.94 15.36|anything! 15.42 15.88|Step 16.28 16.52|three. 16.58 16.89|Answer 17.28 17.52|a 17.56 17.64|few 17.7 17.84|questions, 17.88 18.41|and 18.47 18.6|let 18.64 18.8|Risebrick 18.84 19.29|build 19.38 19.6|it. 19.64 19.76|The 20.05 20.16|map, 20.2 20.5|the 20.66 20.74|scripts, 20.78 21.3|even 21.45 21.66|the 21.7 21.78|sounds. 21.84 22.32|And 22.58 22.76|this... 22.8 23.23|is 23.45 23.56|the 23.62 23.74|game! 23.8 24.23|Catch 24.62 24.86|the 24.9 24.98|couch. 25.02 25.45|Don't 25.69 25.88|tip 25.92 26.1|over! 26.14 26.47|And 26.74 26.9|watch 26.94 27.18|out 27.22 27.34|for 27.38 27.46|the 27.5 27.6|piano! 27.64 28.12|It's 28.49 28.66|not 28.7 28.82|out 28.86 29.02|yet, 29.06 29.29|so 29.42 29.56|join 29.6 29.84|the 29.88 30|waitlist 30.04 30.42|on 30.46 30.62|risebrick.com, 30.66 31.66|to 31.7 31.84|use 31.88 32|it 32.04 32.16|first! 32.2 32.65"""
at = lambda x: round(x / SPEED + sum(p for c, p in CUTS if x > c), 3)
words = [{"w": w, "s": at(float(a)), "e": at(float(b))} for w, a, b in (x.split() for x in TAKE.split("|"))]
json.dump(words, open(H + "/words.json", "w"), indent=0)
edge = [0, *(c for c, _ in CUTS), 32.8]
parts = []
for i, (a, b) in enumerate(zip(edge, edge[1:])):
    pad = CUTS[i][1] if i < len(CUTS) else 0
    d = (b - a) / SPEED
    parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={SPEED},atrim=0:{d:.4f},afade=t=in:d=0.008,afade=t=out:st={d-0.02:.4f}:d=0.02,apad=pad_dur={pad},atrim=0:{d+pad:.4f}[p{i}]")
g = ";".join(parts) + ";" + "".join(f"[p{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[o]"
out = H + "/../../public/voiceover/couch.mp3"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-filter_complex", g, "-map", "[o]", "-ar", "44100", "-b:a", "192k", out], check=True)
print(words[-1])
