# Halbfertige Bauten weiterführen (29.12.2026)

In `../<spiel>/stand/` liegen alle beantworteten Fragen (`fragen.txz`) und das Spiel, wie es gerade ist (`spec.json`). Die Skripte rechnen mit einem festen Arbeitsordner, deshalb denselben Pfad anlegen:

```bash
export S=/tmp/claude-0/s/641814690139/scratchpad; B=/home/user/trendforge/engine/concepts/beweis
mkdir -p $S $S/egg/fonts && cp -r $B/werkzeug/. $S/        # Schriften und bpy: UEBERGABE.md, "Handgriffe"
for x in "b1 park" "p2 pilot" "r2 restaurant" "a5 ameise"; do set -- $x; mkdir -p $S/$1; tar -C $S/$1 -xJf $B/$2/stand/fragen.txz; done
```

`e4/env.sh` erwartet `bpy` unter `$S/bpyenv`, Schriften unter `$S/egg/fonts` und `lune`, `selene`, `rojo` im Pfad (`scripts/setup-tools.sh`).

- **Bau starten:** `bash $S/dg.sh r2 $PWD/concepts/beweis/restaurant 1 --on $PWD/concepts/beweis/restaurant/kern` (im Ordner `engine/`). Er arbeitet auf einer Kopie der Engine, Änderungen dort wirken erst beim nächsten Start.
- **Gleiche Fragen von selbst beantworten:** `python3 $S/rau.py r2 6000`, hält bei der ersten neuen mit „OPEN“ an.
- **Zustand:** `python3 $S/ev.py 60 b1 p2 r2`. **Frage lesen:** `fd.py`, Bilder `dir.py <bau> <frage> 480`, groß `pk.py <bau> 760 <bild> …`. **Antworten:** `a.py <bau> <antwort.json>`, Kritik an allen Bildern `wc.py`.
- **Film:** `film/srun.sh`, `film/ren.sh`, dann `critf.py` für den Kritiker, danach `node scripts/keep.ts <bau> concepts/beweis/<spiel> <film.mp4>`.
- **Restaurant ausprobieren ohne ganzen Bau:** `node $S/kf/mk.mjs $B/restaurant/stand/mit-fisch.json $S/rt`, dann `check-scenarios.luau` und `str.sh`.
- **Film über GitHub (schneller, kostenlos, solange das Repo öffentlich ist):** `engine/film-job.json` ausfüllen und pushen, dann zeichnen zwanzig Rechner zugleich. Stand mit `gh.sh`, holen mit `ghget.sh <lauf> <name> <ordner>`, Übersicht mit `gfs.py <name>`, Zeitleiste eines Laufs mit `tl.py`, Fehlersuche mit `dbg.sh`.
