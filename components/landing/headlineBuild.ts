/**
 * Builds the hero headline brick by brick, left to right.
 *
 * Runs as an INLINE SCRIPT while the HTML is parsed (see HeroHeadline), so
 * it does not wait for React to hydrate. On client-side navigations the same
 * function is called from an effect (HeadlineBuildScript).
 *
 * The function is serialised with Function#toString, so it must stay
 * self-contained: no imports, no references to anything outside its body.
 *
 * Smoothness: everything is computed ONCE up front and handed to the
 * browser as Web Animations on transform/opacity. Those run on the
 * compositor, so the build stays at full frame rate even while the main
 * thread is busy hydrating the page. No per-frame JavaScript.
 *
 * How it works:
 * - every glyph is drawn to an offscreen canvas at its real position (Range
 *   rects) and the ink is sampled into a grid of bricks;
 * - bricks are grouped into small chunks (cells of one atlas image) that drop
 *   into place at a build front sweeping each visual line left → right,
 *   bottom rows first;
 * - the builder walks with the front along a precomputed path, its limbs
 *   (separate layers) swing and the hammer strikes; sparks fly on every
 *   strike;
 * - once a word's bricks have landed, the crisp text fades in over them.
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

  const words = Array.prototype.slice.call(
    h.querySelectorAll(".hw"),
  ) as HTMLElement[];
  const layer = h.querySelector(".hero-bricks") as HTMLElement | null;
  const actor = h.querySelector(".hero-builder") as HTMLElement | null;
  const arm = h.querySelector("[data-arm]") as SVGSVGElement | null;
  const armL = h.querySelector("[data-arm-l]") as SVGSVGElement | null;
  const legL = h.querySelector('[data-leg="l"]') as SVGSVGElement | null;
  const legR = h.querySelector('[data-leg="r"]') as SVGSVGElement | null;
  const rot = (d: number) => "rotate(" + -d + "deg)";

  const cs = getComputedStyle(h);
  let fs = parseFloat(cs.fontSize);
  let u = fs * U_PER_EM;

  /** Rest spot: on top of the last word of the first visual line (h coords). */
  const restPoint = () => {
    const hr = h.getBoundingClientRect();
    let top = Infinity;
    for (const w of words) top = Math.min(top, w.getBoundingClientRect().top);
    let last: DOMRect | null = null;
    for (const w of words) {
      const r = w.getBoundingClientRect();
      if (Math.abs(r.top - top) < 4) last = r;
    }
    return {
      x: (last ? last.right : hr.right) - hr.left - 1.6 * u,
      y: top - hr.top + FEET_EM * fs,
    };
  };
  const tf = (x: number, y: number) =>
    "translate3d(" +
    (x + MIN_X * u).toFixed(1) +
    "px," +
    (y + MIN_Y * u).toFixed(1) +
    "px,0)";
  const place = (x: number, y: number) => {
    if (actor) actor.style.transform = tf(x, y);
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
    if (layer) layer.textContent = "";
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

  if (
    !layer ||
    !actor ||
    !words.length ||
    !actor.animate ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    finish();
    return;
  }

  const family = cs.fontFamily;
  const weight = cs.fontWeight;
  // Load only the primary face; a failing fallback face must not stop the build.
  const primary = family.split(",")[0].trim();
  const fontReady =
    document.fonts && document.fonts.load
      ? document.fonts
          .load(weight + " " + fs + "px " + primary)
          .catch(() => undefined)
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
    const pad = Math.ceil(fs * 0.3);
    const W = Math.ceil(hr.width + pad * 2);
    const H = Math.ceil(hr.height + pad * 2);
    // Sampling space: h's box shifted by `pad`. To h coords: subtract pad.
    const ox = hr.left - pad;
    const oy = hr.top - pad;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return finish();

    // 1) Draw every glyph at its real position.
    octx.font = weight + " " + fs + "px " + family;
    octx.fillStyle = "#fff";
    octx.textBaseline = "alphabetic";
    const ascent = octx.measureText("H").fontBoundingBoxAscent || fs * 0.93;
    const range = document.createRange();
    type WordBox = {
      el: HTMLElement;
      l: number;
      r: number;
      t: number;
      b: number;
      accent: boolean;
      line: number;
      done: number;
      bricks: number;
    };
    const wb: WordBox[] = [];
    for (const w of words) {
      const base = w.querySelector(".hw-base");
      const node = base && base.firstChild;
      const r = w.getBoundingClientRect();
      wb.push({
        el: w,
        l: r.left - ox,
        r: r.right - ox,
        t: r.top - oy,
        b: r.bottom - oy,
        accent: w.dataset.accent !== undefined,
        line: 0,
        done: 0,
        bricks: 0,
      });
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
    for (const w of wb)
      if (!tops.some((t) => Math.abs(t - w.t) < 4)) tops.push(w.t);
    tops.sort((a, b) => a - b);
    type Line = { l: number; r: number; t: number; start: number; end: number };
    const lines: Line[] = tops.map((t) => ({
      l: Infinity,
      r: -Infinity,
      t,
      start: 0,
      end: 0,
    }));
    for (const w of wb) {
      w.line = tops.findIndex((t) => Math.abs(t - w.t) < 4);
      const L = lines[w.line];
      L.l = Math.min(L.l, w.l);
      L.r = Math.max(L.r, w.r);
    }

    // 3) Timeline: drop-in, then each line left → right, hops in between.
    const DROP = 320;
    const HOP = 300;
    const FALL = 230;
    const HAMMER = 230;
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
    const workEnd = buildEnd + SETTLE;
    const pathEnd = workEnd + 420;

    // 4) Sample the ink into bricks, grouped into chunks (KX × KY bricks).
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
    const KX = 4;
    const KY = 3;
    type Brick = { gx: number; gy: number; col: string; stud: boolean };
    type Chunk = {
      w: number;
      gx0: number;
      gy0: number;
      gx1: number;
      gy1: number;
      bricks: Brick[];
      t: number;
    };
    const chunks: Record<string, Chunk> = {};
    for (let gy = 0; gy < rows; gy++)
      for (let gx = 0; gx < cols; gx++) {
        if (!on[gy * cols + gx]) continue;
        const cx = gx * c + c / 2;
        const cy = gy * c + c / 2;
        let wi = -1;
        for (let k = 0; k < wb.length; k++) {
          const w = wb[k];
          if (
            cx >= w.l - c &&
            cx <= w.r + c &&
            cy >= w.t - c &&
            cy <= w.b + c
          ) {
            wi = k;
            break;
          }
        }
        if (wi < 0) continue;
        const w = wb[wi];
        const f = Math.max(0, Math.min(1, (cy - w.t) / Math.max(1, w.b - w.t)));
        let col: string;
        if (w.accent) {
          const k = Math.max(
            0,
            Math.min(1, (cx - w.l) / Math.max(1, w.r - w.l)),
          );
          col =
            "rgb(" +
            Math.round(166 - 105 * k) +
            "," +
            Math.round(255 - 13 * k) +
            "," +
            Math.round(77 + 124 * k) +
            ")";
        } else {
          const v = Math.round(255 - 95 * Math.max(0, f - 0.25));
          col = "rgb(" + v + "," + v + "," + v + ")";
        }
        // Chunks are aligned to the word's bottom so rows land bottom-up.
        const rowB = Math.floor((w.b - (gy * c + c)) / c);
        const key =
          wi + ":" + Math.floor(gx / KX) + ":" + Math.floor(rowB / KY);
        let ch = chunks[key];
        if (!ch)
          ch = chunks[key] = {
            w: wi,
            gx0: gx,
            gy0: gy,
            gx1: gx,
            gy1: gy,
            bricks: [],
            t: 0,
          };
        ch.gx0 = Math.min(ch.gx0, gx);
        ch.gx1 = Math.max(ch.gx1, gx);
        ch.gy0 = Math.min(ch.gy0, gy);
        ch.gy1 = Math.max(ch.gy1, gy);
        ch.bricks.push({
          gx,
          gy,
          col,
          stud: gy === 0 || !on[(gy - 1) * cols + gx],
        });
        w.bricks++;
      }
    const list: Chunk[] = [];
    for (const k in chunks) {
      const ch = chunks[k];
      const w = wb[ch.w];
      const L = lines[w.line];
      const cx = ((ch.gx0 + ch.gx1 + 1) * c) / 2;
      const rowFromBottom = Math.max(0, (w.b - (ch.gy1 + 1) * c) / c);
      // Slightly ahead of the hammer, lower rows first, a little jitter.
      ch.t = Math.max(
        0,
        L.start +
          (cx - L.l) / speed -
          150 +
          rowFromBottom * 16 +
          Math.random() * 35,
      );
      w.done = Math.max(w.done, ch.t + FALL);
      list.push(ch);
    }
    for (const w of wb) if (!w.bricks) w.done = lines[w.line].end;

    // 5) Draw every chunk once into an atlas (one image for all chunks),
    //    encoded off the main thread. Chunks are plain elements showing
    //    their cell of the atlas as background.
    const studH = c * 0.22;
    const ATLAS_W = 1024;
    type Cell = {
      ax: number;
      ay: number;
      x0: number;
      y0: number;
      cw: number;
      chh: number;
    };
    const cells: Cell[] = [];
    let ax = 0;
    let ay = 0;
    let rowH = 0;
    for (const ch of list) {
      const cw = (ch.gx1 - ch.gx0 + 1) * c;
      const chh = (ch.gy1 - ch.gy0 + 1) * c + studH;
      if (ax + cw > ATLAS_W) {
        ax = 0;
        ay += rowH + 2;
        rowH = 0;
      }
      cells.push({ ax, ay, x0: ch.gx0 * c, y0: ch.gy0 * c - studH, cw, chh });
      ax += cw + 2;
      rowH = Math.max(rowH, chh);
    }
    const atlasH = Math.ceil(ay + rowH + 1);
    const atlas = document.createElement("canvas");
    atlas.width = Math.ceil(ATLAS_W * dpr);
    atlas.height = Math.ceil(atlasH * dpr);
    const g = atlas.getContext("2d");
    if (!g || !atlas.toBlob || !window.URL) return finish();
    g.scale(dpr, dpr);
    list.forEach((ch, i) => {
      const cell = cells[i];
      for (const b of ch.bricks) {
        const x = cell.ax + b.gx * c - cell.x0;
        const y = cell.ay + b.gy * c - cell.y0;
        g.fillStyle = b.col;
        g.fillRect(x + 0.5, y + 0.5, c - 1, c - 1);
        if (b.stud && c >= 6)
          g.fillRect(x + c * 0.28, y - studH + 0.5, c * 0.44, studH);
        g.fillStyle = "rgba(255,255,255,0.45)";
        g.fillRect(x + 0.5, y + 0.5, c - 1, 1);
        g.fillStyle = "rgba(0,0,0,0.32)";
        g.fillRect(x + 0.5, y + c - 1.5, c - 1, 1);
      }
    });
    atlas.toBlob((blob) => {
      if (!blob) return finish();
      run(URL.createObjectURL(blob));
    });

    function run(url: string) {
      const anims: Animation[] = [];
      const frag = document.createDocumentFragment();
      const drop = fs * 0.6;
      const bg = 'url("' + url + '") no-repeat';
      const bgSize = ATLAS_W + "px " + atlasH + "px";

      // Brick chunks, animated on the compositor.
      list.forEach((ch, i) => {
        const w = wb[ch.w];
        const cell = cells[i];
        const el = document.createElement("span");
        el.className = "hero-brick";
        el.style.cssText =
          "left:" +
          (cell.x0 - pad).toFixed(1) +
          "px;top:" +
          (cell.y0 - pad).toFixed(1) +
          "px;width:" +
          cell.cw +
          "px;height:" +
          cell.chh.toFixed(1) +
          "px;background:" +
          bg +
          ";background-size:" +
          bgSize +
          ";background-position:" +
          -cell.ax +
          "px " +
          -cell.ay +
          "px";
        frag.appendChild(el);
        const fadeAt = w.done + 60;
        const dur = fadeAt + 240 - ch.t;
        const o = (ms: number) => Math.min(1, Math.max(0, ms / dur));
        const kf: Keyframe[] = [
          {
            offset: 0,
            transform: "translate3d(0," + -drop + "px,0)",
            opacity: 0,
            easing: "cubic-bezier(.55,0,.95,.6)",
          },
          { offset: o(FALL * 0.35), opacity: 1 },
          {
            offset: o(FALL),
            transform: "translate3d(0,0,0)",
            easing: "ease-out",
          },
        ];
        if (fadeAt - ch.t > FALL + 130) {
          kf.push({
            offset: o(FALL + 60),
            transform: "translate3d(0," + (-c * 0.35).toFixed(1) + "px,0)",
            easing: "ease-in",
          });
          kf.push({ offset: o(FALL + 120), transform: "translate3d(0,0,0)" });
        }
        kf.push({ offset: o(fadeAt - ch.t), opacity: 1 });
        kf.push({ offset: 1, opacity: 0, transform: "translate3d(0,0,0)" });
        kf.sort((a, b) => (a.offset as number) - (b.offset as number));
        anims.push(
          el.animate(kf, { duration: dur, delay: ch.t, fill: "none" }),
        );
      });

      // 6) Builder path (sampled), limbs and sparks.
      const feet = (L: Line) => L.t + FEET_EM * fs;
      const xAt = (front: number) => front - REACH * u;
      const last = lines[lines.length - 1];
      const rest0 = restPoint();
      const rest = { x: rest0.x + pad, y: rest0.y + pad };
      const posAt = (tt: number) => {
        if (tt < DROP) {
          const p = tt / DROP;
          return {
            x: xAt(lines[0].l),
            y: feet(lines[0]) - fs * 2.6 * (1 - p * p),
          };
        }
        if (tt < buildEnd) {
          let i = 0;
          while (i < lines.length - 1 && tt >= lines[i + 1].start) i++;
          const L = lines[i];
          if (tt <= L.end)
            return {
              x: xAt(L.l + (tt - L.start) * speed),
              y: feet(L),
              line: i,
            };
          const N = lines[i + 1];
          const p = (tt - L.end) / HOP;
          const x1 = xAt(L.r);
          const x2 = xAt(N.l);
          return {
            x: x1 + (x2 - x1) * p,
            y: feet(L) + (feet(N) - feet(L)) * p - fs * 0.8 * 4 * p * (1 - p),
          };
        }
        if (tt < workEnd) return { x: xAt(last.r), y: feet(last) };
        const p = Math.min(1, (tt - workEnd) / 420);
        const e = 1 - Math.pow(1 - p, 2);
        const x1 = xAt(last.r);
        return {
          x: x1 + (rest.x - x1) * e,
          y:
            feet(last) + (rest.y - feet(last)) * e - fs * 0.9 * 4 * e * (1 - e),
        };
      };
      const path: Keyframe[] = [];
      for (let tt = 0; ; tt += 16) {
        const q = posAt(Math.min(tt, pathEnd));
        path.push({
          offset: Math.min(1, tt / pathEnd),
          transform: tf(q.x - pad, q.y - pad),
        });
        if (tt >= pathEnd) break;
      }
      place(rest.x - pad, rest.y - pad);
      actor!.style.opacity = "1";
      anims.push(actor!.animate(path, { duration: pathEnd, easing: "linear" }));

      // Hammer: raised during the drop, strikes until work ends, then idle pose.
      const cycles = Math.max(1, Math.floor((workEnd - DROP) / HAMMER));
      const hammerEnd = DROP + cycles * HAMMER;
      const armKf: Keyframe[] = [{ offset: 0, transform: rot(RAISED) }];
      for (let n = 0; n < cycles; n++) {
        const t0 = DROP + n * HAMMER;
        armKf.push({
          offset: t0 / pathEnd,
          transform: rot(RAISED),
          easing: "cubic-bezier(.7,0,1,.55)",
        });
        armKf.push({
          offset: (t0 + HAMMER * 0.42) / pathEnd,
          transform: rot(STRIKE),
          easing: "cubic-bezier(.2,.7,.3,1)",
        });
      }
      armKf.push({
        offset: hammerEnd / pathEnd,
        transform: rot(RAISED),
        easing: "ease-out",
      });
      armKf.push({
        offset: Math.min(1, (hammerEnd + 240) / pathEnd),
        transform: rot(IDLE),
      });
      if ((armKf[armKf.length - 1].offset as number) < 1)
        armKf.push({ offset: 1, transform: rot(IDLE) });
      if (arm) anims.push(arm.animate(armKf, { duration: pathEnd }));

      const swing = (el: SVGSVGElement | null, deg: number) => {
        if (!el) return;
        const kf: Keyframe[] = [{ offset: 0, transform: "rotate(0deg)" }];
        let s = 1;
        for (let tt = DROP; tt < hammerEnd; tt += HAMMER) {
          kf.push({
            offset: tt / pathEnd,
            transform: "rotate(" + deg * s + "deg)",
            easing: "ease-in-out",
          });
          s = -s;
        }
        kf.push({ offset: hammerEnd / pathEnd, transform: "rotate(0deg)" });
        kf.push({ offset: 1, transform: "rotate(0deg)" });
        anims.push(el.animate(kf, { duration: pathEnd }));
      };
      swing(legL, 22);
      swing(legR, -22);
      swing(armL, -16);

      // Sparks on every strike while walking a line.
      for (let n = 0; n < cycles; n++) {
        const ts = DROP + n * HAMMER + HAMMER * 0.42;
        const li = lines.findIndex((L) => ts >= L.start && ts <= L.end);
        if (li < 0) continue;
        const L = lines[li];
        const front = L.l + (ts - L.start) * speed;
        const fy = feet(L);
        let acc = false;
        for (const w of wb)
          if (w.accent && w.line === li && front >= w.l && front <= w.r)
            acc = true;
        const palette = acc
          ? ["#a6ff4d", "#d6ff9e", "#3df2c9"]
          : ["#ffffff", "#d6ff9e", "#a6ff4d", "#ffc83d"];
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI * (0.1 + Math.random() * 0.8);
          const sp = fs * (0.006 + Math.random() * 0.01);
          const vx = Math.cos(ang) * sp;
          const vy = Math.sin(ang) * sp;
          const a = 0.0001 * fs;
          const life = 380 + Math.random() * 240;
          const s = 2 + Math.random() * 3.5;
          const el = document.createElement("span");
          el.className = "hero-spark";
          el.style.width = el.style.height = s.toFixed(1) + "px";
          el.style.left = (front - pad - s / 2).toFixed(1) + "px";
          el.style.top = (fy - pad - s / 2).toFixed(1) + "px";
          el.style.background = palette[i % palette.length];
          const kf: Keyframe[] = [];
          for (let k = 0; k <= 5; k++) {
            const tk = (life * k) / 5;
            kf.push({
              offset: k / 5,
              transform:
                "translate3d(" +
                (vx * tk).toFixed(1) +
                "px," +
                (vy * tk + 0.5 * a * tk * tk).toFixed(1) +
                "px,0)",
              opacity: 1 - k / 5,
            });
          }
          frag.appendChild(el);
          anims.push(el.animate(kf, { duration: life, delay: ts }));
        }
      }

      // 7) Crisp text per word once its bricks have landed.
      let end = pathEnd;
      for (const w of wb) {
        const fill = w.el.querySelector(".hw-fill") as HTMLElement | null;
        const at = w.done + 60;
        end = Math.max(end, at + 260);
        if (fill)
          anims.push(
            fill.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 220,
              delay: at,
              easing: "ease-out",
              fill: "forwards",
            }),
          );
        anims.push(
          w.el.animate(
            [
              { transform: "scale(1,1)" },
              { transform: "scale(1.035,0.94)", offset: 0.35 },
              { transform: "scale(1,1)" },
            ],
            {
              duration: 260,
              delay: at,
              easing: "ease-out",
            },
          ),
        );
      }

      layer!.appendChild(frag);

      // 8) Clean up once everything has played (visuals are already final).
      setTimeout(() => {
        for (const w of words) w.dataset.hit = "";
        for (const a of anims) a.cancel();
        layer!.textContent = "";
        URL.revokeObjectURL(url);
        const r = restPoint();
        place(r.x, r.y);
        idle();
        settled = true;
      }, end + 120);
    }
  }
}
