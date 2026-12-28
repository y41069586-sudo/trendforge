"""Sound of the cat film: the voice and a few quiet effects, no music.
python3 scripts/cat-mix.py <voice48k.wav> <out.wav>   (times: src/cat/words.json; the clicks follow the pointer in src/cat/scenes.tsx)"""
import os, sys
os.environ["FILM"] = "cat"
from mixkit import *
# the game
steps = lambda a, b, g=0.17, v=0.10: [E(a + i * g, thud(92 + 9 * (i % 2), 0.12), v) for i in range(int((b - a) / g))]
pin = lambda *ts: [E(t, pop(430, 0.1), 0.035) for t in ts]
steps(0.15, 5.3, 0.19, 0.07); E(P("claude opus") - 0.35, thud(46, 0.8), 0.30); steps(P("claude opus"), P("it took three") - 0.6, 0.2, 0.06)
for p in ("three messages", "less than eight", "write a single line"): E(P(p) - 0.1, thud(80, 0.25), 0.13)
E(P("you grab the fish") + 0.15, pop(300, 0.2), 0.09); E(P("and you run home before"), thud(46, 0.7), 0.26); steps(P("and you run home before") + 0.15, P("and every time you make it") - 0.1, 0.15, 0.08)
E(P("the next fish gets bigger", 2) - 0.25, pop(210, 0.35), 0.09)
# the free file
E(P("what helped claude") - 0.25, air(0.7, 500), 0.07); typing(P("dot com slash", 0) - 0.45, P("slash skill thats", 1) + 0.3)
m = P("type in your email"); g = P("you get the file"); click(m - 0.75, m + 0.02, g - 0.12); typing(m + 0.1, m + 0.68); E(g + 0.42, pop(380), 0.07)
for i, k in enumerate((1, 2, 5)): E(P("the map the cat and", k) + 0.2, pop(480 + 60 * i, 0.12), 0.05)
E(P("i only gave it nicer") + 0.1, air(1.6, 900), 0.05)
E(P("called risebrick which", 1) - 0.1, thud(66, 0.4), 0.16); typing(P("which is supposed to do") + 0.4, P("in one place") + 0.4)
# the skill, and into Studio
E(P("its called a skill") - 0.05, thud(90, 0.3), 0.12); u = P("you upload it thats") + 0.45; click(P("to customize then", 1) + 0.05, P("then to skills", 2) + 0.08); E(u + 0.05, thud(120, 0.2), 0.12)
a = P("the assistant you click", 1); d = max(P("on the three dots", 1) + 0.7, a + 1.5); w = P("on manage mcp servers"); click(a + 0.38, d - 0.08, w + 0.85, P("you turn on claude") + 0.34); E(P("from now on it") + 0.1, ding(784, 0.6), 0.025)
# the map grows
E(P("and thats really all") - 0.1, air(0.6, 500), 0.05)
for i in range(9): E(P("a garden with a") - 0.55 + i * 0.27, thud(150 - 5 * i, 0.12), 0.07)
E(P("a little house where") + 0.1, thud(62, 0.5), 0.24); E(P("and this path that") + 0.05, air(0.8, 420), 0.07)
# the rules
steps(P("when you run you"), P("when the bar is full") - 0.1, 0.17, 0.06); wk = P("the cat wakes up", 2); E(wk - 0.1, thud(44, 0.9), 0.34)
c = P("and they crunch even", 2); E(c - 0.02, crunch(3), 0.16); E(c + 0.42, crunch(4), 0.10)
l = P("and once you have the"); b = P("over the blue line", 2) + 0.35; steps(l, b - 0.1, 0.15, 0.06)
for i in range(6): E(l + 0.35 + i * (b - l - 0.35) / 6, pop(880, 0.05), 0.03)
E(b, ding(), 0.035)
# my favourite part
r = P("every fish you bring")
for i in range(4): E(r + 0.35 + i * 0.75, pop(330 - 45 * i, 0.2), 0.08)
E(P("a monster thats as", 1), thud(42, 0.9), 0.32)
o = P("earn coins and with", 1); E(o, "coin", 0.1); E(o + 0.28, "coin", 0.08); E(P("you can buy soft socks", 2) + 0.2, pop(520, 0.16), 0.08)
# what went wrong
E(P("claude took a picture") + 0.15, "click", 0.3); E(P("claude took a picture") + 0.21, crunch(8, 0.05), 0.12); E(P("so it moved the house") + 0.5, air(0.9, 300), 0.10); E(P("so it moved the house") + 1.25, thud(58, 0.5), 0.24)
E(P("so it gave you less") + 0.45, thud(75, 0.3), 0.18)
for i in range(3): E(P("crunch crunch crunch", i) - 0.02, crunch(11 + i), 0.17, (-0.3, 0.3, -0.2)[i])
E(P("so now it goes around") + 0.2, air(1.0, 900), 0.05); E(P("take that message"), pop(430), 0.06)
# without the file, and what I cannot promise
E(P("youre a mouse in") - 0.25, air(0.9, 260), 0.10); E(P("the cat opens one eye", 2), thud(48, 0.6), 0.2); pin(P("nothing to buy"), P("nothing got saved"), P("everything was gone")); E(P("you keep your coins"), "coin", 0.1)
pin(P("my own test version"), P("not in the real one"), P("claude cant hear the")); click(P("click on file and", 1) + 0.5, P("then on publish to", 1) + 0.75)
for p, i in (("a dragon and you", 0), ("its gold or", 1), ("your teacher and you", 1), ("your phone back", 1)): E(P(p, i), pop(460, 0.13), 0.07)
q = P("what should i steal next") + 0.6; typing(q, P("because i think im done") - 0.35)
E(P("wait its right") + 0.2, thud(40, 1.1), 0.36); E(P("its right behind me") - 0.35, thud(36, 0.9), 0.26)
save(sys.argv[1], sys.argv[2])
