"""Sound of the film Host: the voice and a few quiet effects, no music.
python3 scripts/host-mix.py <voice48k.wav> <out.wav>   (times: src/host/words.json; the clicks follow the pointer in src/host/part*.tsx)"""
import sys
from mixkit import *
b = P("every time you walk him") + 0.2
for i in range(3): E(b + i * 0.3, pop(260 + 70 * i, 0.16), 0.07)
E(4.05, air(0.5), 0.07)
for i in range(4): E(4.2 + i * 0.3, thud(70 - 5 * i), 0.16)
E(5.67, thud(44, 0.9), 0.32); E(6.5, bark(0.3), 0.045); E(P("and honestly you can"), air(0.7), 0.05)
E(P("what you just saw") - 0.1, air(0.7), 0.05); E(P("called risebrick", 1) - 0.1, thud(66, 0.4), 0.16); typing(P("which is supposed to do") + 0.5, P("from one sentence") + 0.7)
for s, d in (("okay step one is", -0.45), ("step two is the", -0.4), ("we connect claude to", -0.55), ("now we actually build", -0.35), ("okay last step and", 1.35)): E(P(s) + d - 0.35, air(0.85, 500), 0.09)
o = P("so you open this"); m = P("type in your email"); f = P("you get the file"); c = P("click on customize", 2); s = P("then on skills", 2); u = P("you upload the file", 1)
click(o - 0.35, m, f - 0.55, f + 0.05, c + 0.05, s + 0.08); typing(m + 0.05, m + 0.65); E(f + 0.65, pop(380), 0.06); E(u + 0.8, thud(120, 0.2), 0.12)
e = P("because claude has the") - 0.25; typing(P("make me a roblox") - 0.25, e - 0.45); click(e - 0.04, P("im going with the") - 0.44); E(P("wait was he always") - 0.3, bark(0.22), 0.04)
a = P("click on assistant"); d = P("then you click on"); g = P("you go to manage"); w = P("turn on this switch"); k = P("then you pick claude"); q = P("and now you close") + 0.95; r = P("and open it again") + 0.35
click(a + 0.5, d + 0.86, g + 1.0, w + 0.24, k + 1.05, q, r - 0.02, P("just ask claude for") + 1.25, P("and paste them into") + 0.75)
z = P("but then you get") - 0.35; typing(P("build me the whole") - 0.05, P("build me the whole") + 1.05); click(z)
E(P("i press play and"), "click", 0.17); typing(P("when i walk he") - 0.05, P("and i get a coin") + 0.9); E(P("and i get a coin") + 0.35, "coin", 0.1); click(P("if this part isnt") + 1.02)
E(P("suddenly stuck in the") - 0.3, thud(58, 0.6), 0.2); typing(P("the dog sinks into") - 0.1, P("the dog sinks into") + 1.5); typing(P("he should stand on") - 0.1, P("he should stand on") + 1.6); click(P("claude looks for the") - 0.3); E(P("fixes it and i"), ding(), 0.035)
x = P("and a pop when", 2)
for i in range(4):
    if i in (0, 2): E(x + 1.55 * i, "coin", 0.13); E(x + 1.55 * i, pop(520), 0.07)
h = P("click on file then"); v = P("then publish to roblox"); y = P("roblox asks you a"); n = P("to a friend"); click(h + 0.6, v + 0.75, y + 0.75, n - 0.05)
E(P("okay i think i") - 0.2, bark(0.32), 0.045)
save(sys.argv[1], sys.argv[2])
