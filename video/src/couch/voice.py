"""Cuts the take of the "Catch My Couch!" short: his own pace and a
short breath where the picture needs a moment (never long: "zu starke Pausen"). Writes words.json.
The opening is a second take (James) with the skeptic's line (Liam) between its two halves; couch.mouth.mp3 is
the same track without the skeptic, for the mascot's mouth.
python3 src/couch/voice.py <take.mp3> <opening.mp3> <skeptic.mp3>"""
import json, os, subprocess, sys, tempfile
import numpy as np
H = os.path.dirname(os.path.abspath(__file__))
SPEED = 1.0
# (second in the take, air added there); each cut moves to the quietest spot close by
# (which file, from, to, gain): the opening, the skeptic, his answer, then the long take from "Step one"
PARTS = [(2, 0.0, 3.55, 1.0), (3, 0.02, 2.12, 1.26), (2, 3.7, 5.72, 1.0), (1, 5.0, 32.8, 1.0)]
START = [sum(p[2] - p[1] for p in PARTS[:i]) for i in range(len(PARTS))]
SHIFT = START[3] - PARTS[3][1]
# (second in the take, air added there); each cut moves to the quietest spot close by
CUTS = [(START[1], 0.12), (START[2], 0.12), (START[3], 0.22)] + [(c + SHIFT, p) for c, p in [(6.05, 0.12), (7.75, 0.85), (9.07, 1.1), (10.05, 0.12), (11.22, 0.4), (12.92, 0.08), (14.53, 0.08), (16.08, 0.55), (17.08, 0.08), (18.44, 0.85), (19.9, 0.2), (20.58, 0.25), (21.38, 0.25), (22.45, 0.3), (24.42, 0.85), (25.57, 0.9), (26.6, 0.8), (28.3, 1.5), (29.35, 0.08), (31.67, 0.04)]]
TAIL = 1.8
OPEN = """How .08 .24|to .28 .34|create .42 .72|Roblox .8 1.28|games 1.34 1.6|with 1.66 1.84|AI. 1.9 2.4|Save 2.72 2.96|this! 3.04 3.42"""
SKEPTIC = """Bro, .2 .64|you .72 .9|can't .95 1.2|even 1.28 1.5|code. 1.6 2.05"""
ANSWER = """Don't 3.78 4|need 4.06 4.24|to. 4.28 4.5|I 4.74 4.8|just 4.86 5|describe 5.04 5.36|it. 5.4 5.62"""
TAKE = """Step 5.28 5.52|one. 5.6 5.87|Go 6.24 6.32|to 6.4 6.56|risebrick.com, 6.66 7.62|and 7.78 7.88|create 7.92 8.2|your 8.24 8.36|account. 8.4 8.86|Step 9.28 9.52|two. 9.58 9.87|Type 10.24 10.4|your 10.44 10.56|idea. 10.66 11.05|Stack 11.4 11.68|furniture 11.72 12.24|on 12.28 12.34|a 12.4 12.46|truck, 12.54 12.9|and 12.94 13.12|drive 13.16 13.44|down 13.48 13.64|a 13.68 13.76|steep 13.8 14.14|hill, 14.18 14.5|without 14.56 14.88|dropping 14.94 15.36|anything! 15.42 15.88|Step 16.28 16.52|three. 16.58 16.89|Answer 17.28 17.52|a 17.56 17.64|few 17.7 17.84|questions, 17.88 18.41|and 18.47 18.6|let 18.64 18.8|Risebrick 18.84 19.29|build 19.38 19.6|it. 19.64 19.76|The 20.05 20.16|map, 20.2 20.5|the 20.66 20.74|scripts, 20.78 21.3|even 21.45 21.66|the 21.7 21.78|sounds. 21.84 22.32|And 22.58 22.76|this... 22.8 23.23|is 23.45 23.56|the 23.62 23.74|game! 23.8 24.23|Catch 24.62 24.86|the 24.9 24.98|couch. 25.02 25.45|Don't 25.69 25.88|tip 25.92 26.1|over! 26.14 26.47|And 26.74 26.9|watch 26.94 27.18|out 27.22 27.34|for 27.38 27.46|the 27.5 27.6|piano! 27.64 28.12|It's 28.49 28.66|not 28.7 28.82|out 28.86 29.02|yet, 29.06 29.29|so 29.42 29.56|join 29.6 29.84|the 29.88 30|waitlist 30.04 30.42|on 30.46 30.62|risebrick.com, 30.66 31.66|to 31.7 31.84|use 31.88 32|it 32.04 32.16|first! 32.2 32.65"""
def join(out, quiet=()):
    f = ";".join(f"[{n - 1}:a]aresample=44100,aformat=channel_layouts=mono,atrim={a}:{b},asetpts=PTS-STARTPTS,volume={0 if n in quiet else g},afade=t=in:d=0.008,afade=t=out:st={b - a - 0.012:.4f}:d=0.012[j{i}]" for i, (n, a, b, g) in enumerate(PARTS))
    f += ";" + "".join(f"[j{i}]" for i in range(len(PARTS))) + f"concat=n={len(PARTS)}:v=0:a=1[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *[x for p in sys.argv[1:4] for x in ("-i", p)], "-filter_complex", f, "-map", "[o]", out], check=True)
    return out
TMP = tempfile.mkdtemp()
full, mouth = join(TMP + "/full.wav"), join(TMP + "/mouth.wav", (3,))
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", full, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
loud = lambda x: float(np.sqrt(np.mean(raw[int((x - 0.012) * 16000):int((x + 0.012) * 16000)] ** 2)))
CUTS = [(min(np.arange(c - 0.04, c + 0.04, 0.005), key=loud).item(), p) for c, p in CUTS]
at = lambda x: round(x / SPEED + sum(p for c, p in CUTS if x > c), 3)
spoken = [(w, float(a) + d, float(b) + d) for text, d in ((OPEN, 0), (SKEPTIC, START[1] - PARTS[1][1]), (ANSWER, START[2] - PARTS[2][1]), (TAKE, SHIFT)) for w, a, b in (x.split() for x in text.split("|"))]
words = [{"w": w, "s": at(a), "e": at(b)} for w, a, b in spoken]
json.dump(words, open(H + "/words.json", "w"), indent=0)
parts, a = [], 0.0
for i, (b, pad) in enumerate([*CUTS, (32.8 + SHIFT, TAIL)]):
    d = (b - a) / SPEED
    parts.append(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,atempo={SPEED},apad=pad_dur=1,atrim=0:{d:.4f},afade=t=in:d=0.012,afade=t=out:st={d-0.03:.4f}:d=0.03,apad=pad_dur={pad},atrim=0:{d+pad:.4f}[p{i}]")
    a = b
g = ";".join(parts) + ";" + "".join(f"[p{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[o]"
for src, name in ((full, "couch"), (mouth, "couch.mouth")):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", g, "-map", "[o]", "-ar", "44100", "-b:a", "192k", f"{H}/../../public/voiceover/{name}.mp3"], check=True)
print("cuts", [(round(float(c), 3), round(loud(c), 4)) for c, _ in CUTS])
print(words[-1])
