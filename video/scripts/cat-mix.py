"""Sound of the cat film: the voice and a few quiet effects, no music.
python3 scripts/cat-mix.py <voice48k.wav> <out.wav>   (times: src/cat/words.json; the stages come from cat-cuts.mjs, the clicks follow the pointer)"""
import os, sys
os.environ["FILM"] = "cat"
from mixkit import *
steps = lambda a, b, g=0.17, v=0.10: [E(a + i * g, thud(92 + 9 * (i % 2), 0.12), v) for i in range(int((b - a) / g))]
pin = lambda *ts: [E(t, pop(430, 0.1), 0.035) for t in ts]
# every new stage: a soft breath of air; every step number: a low knock under it
import json, subprocess
CUTS = json.loads(subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cat-cuts.mjs")], check=True, capture_output=True, text=True).stdout); T = {c["n"]: c["t"] for c in CUTS}
for c in CUTS[2:]: E(c["t"] + 0.05, air(0.5, {"up": 420, "left": 520, "zoom": 650, "iris": 340}[c["tr"]]), 0.045)
for n in ("One", "Two", "Three2", "Four", "Five"): E(T[n] + 0.42, thud(58, 0.5), 0.24)
# three real games, then the cat
HOOK = T["Game"]
for p in ("in this one you", "and here you build"): E(P(p) - 0.45, air(0.6, 420), 0.06); E(P(p) + 0.1, thud(80, 0.25), 0.10)
for p in ("almost 27 million", "3 million", "almost 19 million"):
    for i in range(10): E(P(p) - 0.1 + 1.0 * (i / 10) ** 1.6, pop(620 + 25 * i, 0.05), 0.022)
E(P("none of these ideas") - 0.45, air(0.7, 500), 0.06); E(P("and this one was") - 0.3, air(0.9, 300), 0.08); E(P("was built by an", 4), thud(46, 0.8), 0.28)
# the game
steps(HOOK + 0.35, P("claude opus") - 0.7, 0.19, 0.07); E(P("claude opus") - 0.35, thud(46, 0.8), 0.30); steps(P("claude opus"), P("it took three") - 0.6, 0.2, 0.06)
for p in ("three messages", "less than eight", "write a single line"): E(P(p) - 0.1, thud(80, 0.25), 0.13)
E(P("grab the fish and") + 0.15, pop(300, 0.2), 0.09); E(P("run home before it wakes"), thud(46, 0.7), 0.26); steps(P("run home before it wakes") + 0.15, P("and every time you make it") - 0.1, 0.15, 0.08)
E(P("the next fish gets bigger", 2) - 0.25, pop(210, 0.35), 0.09)
for i in range(3): E(P("the map the cat and the rules", (1, 3, 6)[i]) + 0.2, pop(480 + 60 * i, 0.12), 0.05)
E(P("i only gave it nicer") + 0.1, air(1.6, 900), 0.05)
# three things, then the skill
q = P("claude roblox studio and this"); pin(q, P("claude roblox studio and this", 1), P("and this skill the", 1))
E(P("get the skill its") - 0.05, pop(240, 0.25), 0.07); click(T["Site"] + 0.23)
m, g = P("type in your email"), P("the file is yours", 1) - 0.15; click(m + 0.02, g); typing(m + 0.05, m + 0.7); E(g + 0.45, pop(380), 0.07); E(P("for risebrick thats", 1) - 0.1, thud(66, 0.4), 0.16)
u = P("and upload the file", 1) + 0.45; click(P("go to customize then", 2) + 0.05, P("customize then skills", 2) + 0.08); E(u + 0.05, thud(120, 0.2), 0.12)
# into Studio
pin(P("connect claude to roblox"), P("to roblox studio open", 1))
a, d, w, s = P("and click assistant", 1), P("click the three dots") + 0.75, P("then manage mcp servers"), P("now pick claude in") + 0.95
click(a + 0.43, d - 0.08, w + 0.85, P("and turn this on") + 0.34, s); E(P("and when it turns green") + 0.25, ding(784, 0.6), 0.025)
for i, x in enumerate((0.25, 0.5, 0.75)): E(T["Cable"] + x + 0.2, pop(300 + 60 * i, 0.16), 0.05)
b = P("send the first message") + 0.35; typing(b, min(b + 1.1, T["Message"] - 0.1)); E(T["AllItGot"] + 0.35, pop(260, 0.2), 0.06)
# the map grows
for i in range(9): E(P("a garden with a") - 0.55 + i * 0.27, thud(150 - 5 * i, 0.12), 0.07)
E(P("a little house where") + 0.1, thud(62, 0.5), 0.24); E(P("and this path that") + 0.05, air(0.8, 420), 0.07)
pin(P("a garden with a", 2), P("a little house where", 2), P("and this path that", 2), P("right past the cat", 3))
# the rules
steps(P("when you run"), P("when the bar is full") - 0.1, 0.17, 0.06); wk = P("the cat wakes up", 2); E(wk - 0.1, thud(44, 0.9), 0.34)
c = P("and they crunch even", 2); E(c - 0.02, crunch(3), 0.16); E(c + 0.42, crunch(4), 0.10)
l = P("and once you have the"); b = P("over the blue line", 2) + 0.35; steps(l, b - 0.1, 0.15, 0.06)
for i in range(6): E(l + 0.35 + i * (b - l - 0.35) / 6, pop(880, 0.05), 0.03)
E(b, ding(), 0.035)
# my favourite part
for i in range(3): E(T["Favourite"] + 0.15 + i * 0.2, pop(380 - 70 * i, 0.2), 0.07)
r = P("every fish you bring")
for i in range(4): E(r + 0.35 + i * 0.75, pop(330 - 45 * i, 0.2), 0.08)
E(P("a monster thats as", 1), thud(42, 0.9), 0.32)
o = P("earn coins and with", 1); E(o, "coin", 0.1); E(o + 0.28, "coin", 0.08); E(P("you can buy soft socks", 2) + 0.2, pop(520, 0.16), 0.08)
# what went wrong
E(T["Photo"] + 0.15, "click", 0.3); E(T["Photo"] + 0.21, crunch(8, 0.05), 0.12); mv = P("moved the house and"); E(mv + 0.1, air(0.9, 300), 0.10); E(mv + 0.75, thud(58, 0.5), 0.24)
for i in range(3): E(P("crunch crunch crunch", i) - 0.02, crunch(11 + i), 0.17, (-0.3, 0.3, -0.2)[i])
E(P("so now it goes around") + 0.2, air(1.0, 900), 0.05); E(P("take that message"), pop(430), 0.06)
# talk like a player
E(P("just say what you see") - 0.4, thud(110, 0.2), 0.10); pin(P("the coin is too small") - 0.1, P("i dont know where to") - 0.1, P("talk like a player", 3), P("not like a programmer") + 0.2); E(P("the coin is too small", 4) + 0.5, "coin", 0.08)
# without the file, and what I cannot promise
E(P("youre a mouse in") - 0.25, air(0.9, 260), 0.10); E(P("the cat opens one eye", 2), thud(48, 0.6), 0.2); pin(P("nothing to buy"), P("nothing got saved")); E(P("you keep your coins"), "coin", 0.1)
pin(P("my own test version"), P("not in the real one"), P("play it yourself and then play"), P("play it with one friend"))
click(P("click file then publish", 1) + 0.3, P("click file then publish", 3) + 0.55); pin(P("make it public and", 2), P("send your friends the link") + 0.2)
for p, i in (("a dragon and you", 0), ("its gold or", 1), ("your teacher and you", 1), ("your phone back", 1)): E(P(p, i), pop(460, 0.13), 0.07)
# five steps become one
for i in range(5): E(T["FiveToOne"] + 0.45 + i * 0.13, pop(330 + 40 * i, 0.12), 0.05)
E(P("it will be one", 3) + 0.05, thud(52, 0.7), 0.28)
G = [P("it makes the plan", 3), P("builds the map writes", 2), P("writes the scripts tests", 2), P("tests the game and"), P("puts it on roblox", 3)]; y = P("you type your sentence"); typing(y + 0.1, G[0] - 0.75); click(G[0] - 0.6)
for i, t in enumerate(G): E(t - 0.1, pop(300 + 50 * i, 0.18), 0.07)
E(P("get the skill and youre"), pop(240, 0.25), 0.07)
q = P("what should i steal next") + 0.4; typing(q, T["Wake"] - 0.25)
E(P("wait its right") + 0.2, thud(40, 1.1), 0.36); E(P("its right behind me") - 0.35, thud(36, 0.9), 0.26)
save(sys.argv[1], sys.argv[2])
