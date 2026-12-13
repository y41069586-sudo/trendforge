/**
 * Builds the hero headline brick by brick, left to right.
 *
 * Runs as an INLINE SCRIPT while the HTML is parsed (see HeroHeadline), so
 * it does not wait for React to hydrate: the build starts as soon as the
 * font is ready, on fast and slow devices alike. On client-side navigations
 * the same function is called from an effect (HeadlineBuildScript).
 *
 * The function is serialised with Function#toString, so it must stay
 * self-contained: no imports, no references to anything outside its body.
 *
 * How it works:
 * - every glyph of the outlined headline is drawn to an offscreen canvas
 *   at its real position (Range rects), the ink is sampled into a grid of
 *   bricks;
 * - a build front sweeps each visual line left → right; bricks fall into
 *   place at the front, bottom row first; the builder walks along with the
 *   front, hammering (sparks on every strike);
 * - once a word's bricks have landed, the crisp text fades in over them.
 * Drawing happens on one canvas; DOM changes are transform/opacity only.
 */
export function buildHeadline(h: HTMLElement) {
  if (!h || h.dataset.build) return;
  h.dataset.build = "1";

  // Keep in sync with components/blocks/Builder.tsx
  const MIN_X = -2.4;
  const MIN_Y = -6.1;
  const REACH = 3.2;
  const RAISED = 205;
  const STRIKE = 25;
  const IDLE = 32;
  const U_PER_EM = 0.21;
  const FEET_EM = 0.13;

  const words = Array.prototype.slice.call(h.querySelectorAll(".hw")) as HTMLElement[];
  const canvas = h.querySelector("canvas") as HTMLCanvasElement | null;
  const actor = h.querySelector(".hero-builder") as HTMLElement | null;
  const arm = h.querySelector("[data-arm]") as SVGGElement | null;
  const armL = h.querySelector("[data-arm-l]") as SVGGElement | null;
  const legL = h.querySelector('[data-leg="l"]') as SVGGElement | null;
  const legR = h.querySelector('[data-leg="r"]') as SVGGElement | null;
  const rot = (d: number) => "rotate(" + -d + "deg)";

  const cs = getComputedStyle(h);
  let fs = parseFloat(cs.fontSize);
  let u = fs * U_PER_EM;

  const restPoint = () => {
    const hr = h.getBoundingClientRect();
    let top = Infinity;
    for (const w of words) top = Math.min(top, w.getBoundingClientRect().top);
    let last: DOMRect | null = null;
    for (const w of words) {
      const r = w.getBoundingClientRect();
      if (Math.abs(r.top - top) < 4) last = r;
    }
    return { x: (last ? last.right : hr.right) - hr.left - 1.6 * u, y: top - hr.top + FEET_EM * fs };
  };
  const place = (x: number, y: number) => {
    if (actor) actor.style.transform = "translate3d(" + (x + MIN_X * u).toFixed(1) + "px," + (y + MIN_Y * u).toFixed(1) + "px,0)";
  };
  const idle = () => {
    if (arm) arm.style.transform = rot(IDLE);
    if (armL) armL.style.transform = "rotate(0deg)";
    if (legL) legL.style.transform = "rotate(0deg)";
    if (legR) legR.style.transform = "rotate(0deg)";
    if (actor) {
      actor.style.opacity = "1";
      actor.dataset.idle = "";
    }
  };
  let settled = false;
  const finish = () => {
    for (const w of words) w.dataset.hit = "";
    const r = restPoint();
    place(r.x, r.y);
    idle();
    if (canvas) canvas.style.opacity = "0";
    settled = true;
  };
  // Keep the builder in place when the layout changes afterwards.
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      fs = parseFloat(getComputedStyle(h).fontSize);
      u = fs * U_PER_EM;
      if (settled) {
        const r = restPoint();
        place(r.x, r.y);
      }
    }).observe(h);
  }

  if (!canvas || !actor || !words.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }

  const family = cs.fontFamily;
  const weight = cs.fontWeight;
  // Load only the primary face; a failing fallback face must not stop the build.
  const primary = family.split(",")[0].trim();
  const fontReady =
    document.fonts && document.fonts.load
      ? document.fonts.load(weight + " " + fs + "px " + primary).catch(() => undefined)
      : Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 1500));

  Promise.race([fontReady, timeout])
    .then(() => new Promise((r) => requestAnimationFrame(r)))
    .then(start)
    .catch(finish);

  function start() {
    fs = parseFloat(getComputedStyle(h).fontSize);
    u = fs * U_PER_EM;
    const hr = h.getBoundingClientRect();
    const padX = fs * 1.4;
    const padT = fs * 1.9;
    const padB = fs * 0.5;
    const W = Math.ceil(hr.width + padX * 2);
    const H = Math.ceil(hr.height + padT + padB);
    const ox = hr.left - padX;
    const oy = hr.top - padT;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = canvas as HTMLCanvasElement;
    cv.style.left = -padX + "px";
    cv.style.top = -padT + "px";
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!ctx || !octx) return finish();
    ctx.scale(dpr, dpr);

    // 1) Draw every glyph at its real position.
    octx.font = weight + " " + fs + "px " + family;
    octx.fillStyle = "#fff";
    octx.textBaseline = "alphabetic";
    const m = octx.measureText("H");
    const ascent = m.fontBoundingBoxAscent || fs * 0.93;
    const range = document.createRange();
    type WordBox = {
      el: HTMLElement; l: number; r: number; t: number; b: number; accent: boolean; line: number; done: number; bricks: number;
      hit: boolean; layer: CanvasRenderingContext2D | null; lx: number; ly: number; lw: number; lh: number;
    };
    const wb: WordBox[] = [];
    for (const w of words) {
      const base = w.querySelector(".hw-base");
      const node = base && base.firstChild;
      const r = w.getBoundingClientRect();
      wb.push({ el: w, l: r.left - ox, r: r.right - ox, t: r.top - oy, b: r.bottom - oy, accent: w.dataset.accent !== undefined, line: 0, done: 0, bricks: 0, hit: false, layer: null, lx: 0, ly: 0, lw: 0, lh: 0 });
      if (!node || !node.textContent) continue;
      const text = node.textContent;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === " ") continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const cr = range.getBoundingClientRect();
        octx.fillText(text[i], cr.left - ox, cr.top - oy + ascent);
      }
    }

    // 2) Visual lines (wrapping differs per viewport), top → bottom.
    const tops: number[] = [];
    for (const w of wb) if (!tops.some((t) => Math.abs(t - w.t) < 4)) tops.push(w.t);
    tops.sort((a, b) => a - b);
    type Line = { l: number; r: number; t: number; start: number; end: number };
    const lines: Line[] = tops.map((t) => ({ l: Infinity, r: -Infinity, t, start: 0, end: 0 }));
    for (const w of wb) {
      w.line = tops.findIndex((t) => Math.abs(t - w.t) < 4);
      const L = lines[w.line];
      L.l = Math.min(L.l, w.l);
      L.r = Math.max(L.r, w.r);
    }

    // 3) Timeline: drop-in, then each line left → right, hops in between.
    const DROP = 320;
    const HOP = 300;
    let totalW = 0;
    for (const L of lines) totalW += L.r - L.l;
    const speed = totalW / 1800; // px per ms → about 2 s overall
    let t = DROP;
    for (let i = 0; i < lines.length; i++) {
      lines[i].start = t;
      lines[i].end = t + (lines[i].r - lines[i].l) / speed;
      t = lines[i].end + (i < lines.length - 1 ? HOP : 0);
    }
    const buildEnd = t;
    const SETTLE = 160; // wait for the last bricks before jumping off

    // 4) Sample the ink into bricks.
    const c = Math.max(4, Math.round(fs / 9.5));
    const img = octx.getImageData(0, 0, W, H).data;
    const ink = (x: number, y: number) => {
      const xi = Math.min(W - 1, Math.max(0, Math.round(x)));
      const yi = Math.min(H - 1, Math.max(0, Math.round(y)));
      return img[(yi * W + xi) * 4 + 3] > 110;
    };
    const cols = Math.ceil(W / c);
    const rows = Math.ceil(H / c);
    const on = new Uint8Array(cols * rows);
    for (let gy = 0; gy < rows; gy++)
      for (let gx = 0; gx < cols; gx++) {
        const x = gx * c;
        const y = gy * c;
        let n = 0;
        if (ink(x + c * 0.5, y + c * 0.5)) n += 2;
        if (ink(x + c * 0.2, y + c * 0.2)) n++;
        if (ink(x + c * 0.8, y + c * 0.2)) n++;
        if (ink(x + c * 0.2, y + c * 0.8)) n++;
        if (ink(x + c * 0.8, y + c * 0.8)) n++;
        if (n >= 3) on[gy * cols + gx] = 1;
      }
    type Brick = { x: number; y: number; t: number; w: number; col: string; stud: boolean };
    const bricks: Brick[] = [];
    const FALL = 210;
    for (let gy = 0; gy < rows; gy++)
      for (let gx = 0; gx < cols; gx++) {
        if (!on[gy * cols + gx]) continue;
        const x = gx * c;
        const y = gy * c;
        const cx = x + c / 2;
        const cy = y + c / 2;
        let wi = -1;
        for (let k = 0; k < wb.length; k++) {
          const w = wb[k];
          if (cx >= w.l - c && cx <= w.r + c && cy >= w.t - c && cy <= w.b + c) {
            wi = k;
            break;
          }
        }
        if (wi < 0) continue;
        const w = wb[wi];
        const L = lines[w.line];
        const f = Math.max(0, Math.min(1, (y - w.t) / Math.max(1, w.b - w.t)));
        let col: string;
        if (w.accent) {
          const k = Math.max(0, Math.min(1, (cx - w.l) / Math.max(1, w.r - w.l)));
          col = "rgb(" + Math.round(166 - 105 * k) + "," + Math.round(255 - 13 * k) + "," + Math.round(77 + 124 * k) + ")";
        } else {
          const v = Math.round(255 - 95 * Math.max(0, f - 0.25));
          col = "rgb(" + v + "," + v + "," + v + ")";
        }
        // Column builds bottom-up: lower rows land first.
        const rowFromBottom = Math.max(0, (w.b - (y + c)) / c);
        // Start slightly ahead of the hammer so the bricks land as it strikes.
        const bt = L.start + (cx - L.l) / speed - 130 + rowFromBottom * 9 + Math.random() * 40;
        w.done = Math.max(w.done, bt + FALL);
        w.bricks++;
        bricks.push({ x, y, t: bt, w: wi, col, stud: gy === 0 || !on[(gy - 1) * cols + gx] });
      }
    bricks.sort((p, q) => p.t - q.t);

    // Landed bricks are painted once into a small per-word layer, so each
    // frame only draws the bricks that are still falling.
    for (const w of wb) {
      if (!w.bricks) continue;
      w.lx = Math.floor(w.l - c * 2);
      w.ly = Math.floor(w.t - c * 2);
      w.lw = Math.ceil(w.r - w.l + c * 4);
      w.lh = Math.ceil(w.b - w.t + c * 4);
      const lc = document.createElement("canvas");
      lc.width = Math.round(w.lw * dpr);
      lc.height = Math.round(w.lh * dpr);
      const lctx = lc.getContext("2d");
      if (lctx) {
        lctx.scale(dpr, dpr);
        w.layer = lctx;
      }
    }
    const paint = (g: CanvasRenderingContext2D, b: Brick, x: number, y: number) => {
      g.fillStyle = b.col;
      g.fillRect(x + 0.5, y + 0.5, c - 1, c - 1);
      if (b.stud && c >= 6) g.fillRect(x + c * 0.28, y - c * 0.2, c * 0.44, c * 0.22);
      g.fillStyle = "rgba(255,255,255,0.45)";
      g.fillRect(x + 0.5, y + 0.5, c - 1, 1);
      g.fillStyle = "rgba(0,0,0,0.32)";
      g.fillRect(x + 0.5, y + c - 1.5, c - 1, 1);
    };
    let next = 0;
    const falling: Brick[] = [];

    // 5) Builder: drop in, walk with the front, hammer, hop between lines.
    const feet = (L: Line) => L.t + FEET_EM * fs;
    const xAt = (L: Line, front: number) => front - REACH * u;
    const HAMMER = 230;
    const loops: Animation[] = [];
    const a = actor as HTMLElement;
    a.style.opacity = "1";
    const startHammer = () => {
      if (arm)
        loops.push(
          arm.animate(
            [
              { transform: rot(RAISED), easing: "cubic-bezier(.7,0,1,.55)" },
              { transform: rot(STRIKE), offset: 0.42, easing: "cubic-bezier(.2,.7,.3,1)" },
              { transform: rot(RAISED) },
            ],
            { duration: HAMMER, iterations: Infinity },
          ),
        );
      const swing = (el: SVGGElement | null, deg: number, delay: number) => {
        if (el)
          loops.push(
            el.animate([{ transform: "rotate(" + deg + "deg)" }, { transform: "rotate(" + -deg + "deg)" }], {
              duration: HAMMER,
              iterations: Infinity,
              direction: "alternate",
              easing: "ease-in-out",
              delay,
            }),
          );
      };
      swing(legL, 22, 0);
      swing(legR, -22, 0);
      swing(armL, -16, 0);
    };
    if (arm) arm.style.transform = rot(RAISED);

    type Spark = { x: number; y: number; vx: number; vy: number; s: number; life: number; age: number; col: string };
    const sparks: Spark[] = [];
    const burst = (x: number, y: number, accent: boolean) => {
      const cols = accent ? ["#a6ff4d", "#d6ff9e", "#3df2c9"] : ["#ffffff", "#d6ff9e", "#a6ff4d", "#ffc83d"];
      for (let i = 0; i < 7; i++) {
        const ang = -Math.PI * (0.1 + Math.random() * 0.8);
        const sp = fs * (0.006 + Math.random() * 0.01);
        sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, s: 2 + Math.random() * 3.5, life: 380 + Math.random() * 240, age: 0, col: cols[i % cols.length] });
      }
    };

    const last = lines[lines.length - 1];
    const rest0 = restPoint();
    const rest = { x: rest0.x + (hr.left - ox), y: rest0.y + (hr.top - oy) };
    const t0 = performance.now();
    let prevT = 0;
    let hammering = false;
    let lastStrike = -1;
    let finishedWords = 0;

    const frame = (now: number) => {
      const tt = now - t0;
      const dt = Math.min(48, tt - prevT);
      prevT = tt;

      // Builder position
      let bx: number;
      let by: number;
      let activeLine = -1;
      if (tt < DROP) {
        const p = tt / DROP;
        bx = xAt(lines[0], lines[0].l);
        by = feet(lines[0]) - fs * 2.6 * (1 - p * p);
      } else if (tt < buildEnd + SETTLE && tt >= buildEnd) {
        bx = xAt(last, last.r);
        by = feet(last);
      } else if (tt < buildEnd) {
        let i = 0;
        while (i < lines.length - 1 && tt >= lines[i + 1].start) i++;
        const L = lines[i];
        if (tt <= L.end) {
          activeLine = i;
          bx = xAt(L, L.l + (tt - L.start) * speed);
          by = feet(L);
        } else {
          // hop to the next line
          const N = lines[i + 1];
          const p = (tt - L.end) / HOP;
          const x1 = xAt(L, L.r);
          const x2 = xAt(N, N.l);
          bx = x1 + (x2 - x1) * p;
          by = feet(L) + (feet(N) - feet(L)) * p - fs * 0.8 * 4 * p * (1 - p);
        }
      } else {
        const p = Math.min(1, (tt - buildEnd - SETTLE) / 420);
        const e = 1 - Math.pow(1 - p, 2);
        const x1 = xAt(last, last.r);
        bx = x1 + (rest.x - x1) * e;
        by = feet(last) + (rest.y - feet(last)) * e - fs * 0.9 * 4 * e * (1 - e);
      }
      place(bx + ox - hr.left, by + oy - hr.top);

      if (!hammering && tt >= DROP) {
        hammering = true;
        startHammer();
      }
      // Sparks on each strike (synced to the hammer loop)
      if (hammering && activeLine >= 0) {
        const n = Math.floor((tt - DROP - HAMMER * 0.42) / HAMMER);
        if (n > lastStrike && n >= 0) {
          lastStrike = n;
          const front = bx + REACH * u;
          let acc = false;
          for (const w of wb) if (w.accent && w.line === activeLine && front >= w.l && front <= w.r) acc = true;
          burst(front, by, acc);
        }
      }

      // Words whose bricks have all landed turn into crisp text.
      for (const w of wb) {
        if (w.done && tt >= w.done + 60 && !w.hit) {
          w.hit = true;
          w.el.dataset.hit = "";
          finishedWords++;
          w.el.animate(
            [{ transform: "scale(1,1)" }, { transform: "scale(1.035,0.94)", offset: 0.35 }, { transform: "scale(1,1)" }],
            { duration: 260, easing: "ease-out" },
          );
        } else if (!w.bricks && tt >= lines[w.line].end && !w.hit) {
          w.hit = true;
          w.el.dataset.hit = "";
          finishedWords++;
        }
      }

      // Draw
      ctx!.clearRect(0, 0, W, H);
      while (next < bricks.length && bricks[next].t <= tt) falling.push(bricks[next++]);
      for (let i = falling.length - 1; i >= 0; i--) {
        const b = falling[i];
        const w = wb[b.w];
        if (tt - b.t >= FALL && w.layer) {
          paint(w.layer, b, b.x - w.lx, b.y - w.ly);
          falling.splice(i, 1);
        }
      }
      for (const w of wb) {
        if (!w.layer) continue;
        let alpha = 1;
        if (w.hit) {
          alpha = 1 - (tt - (w.done + 60)) / 240;
          if (alpha <= 0) {
            w.layer = null;
            continue;
          }
        }
        ctx!.globalAlpha = alpha;
        ctx!.drawImage(w.layer.canvas, w.lx, w.ly, w.lw, w.lh);
      }
      for (const b of falling) {
        const p = Math.min(1, (tt - b.t) / FALL);
        ctx!.globalAlpha = Math.min(1, p * 3);
        paint(ctx!, b, b.x, b.y - fs * 0.55 * (1 - p * p));
      }
      ctx!.globalAlpha = 1;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age > s.life) {
          sparks.splice(i, 1);
          continue;
        }
        s.vy += 0.0016 * fs * (dt / 16);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx!.globalAlpha = 1 - s.age / s.life;
        ctx!.fillStyle = s.col;
        ctx!.fillRect(s.x - s.s / 2, s.y - s.s / 2, s.s, s.s);
      }
      ctx!.globalAlpha = 1;

      const done = tt >= buildEnd + SETTLE + 420 && finishedWords >= wb.length && !sparks.length && tt > Math.max(...wb.map((w) => w.done)) + 360;
      if (tt >= buildEnd + SETTLE && hammering) {
        hammering = false;
        for (const l of loops) l.cancel();
        loops.length = 0;
        idle();
        delete a.dataset.idle;
      }
      if (done) {
        ctx!.clearRect(0, 0, W, H);
        settled = true;
        idle();
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
