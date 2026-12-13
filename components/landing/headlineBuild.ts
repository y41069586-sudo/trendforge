/**
 * Assembles the hero headline from small blocks, layer by layer, then hands
 * over to the hero chart (bars rise only once the headline stands).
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
 *   rects) and the ink is sampled into a grid of blocks;
 * - blocks are grouped into short row segments (cells of one atlas image).
 *   Each visual line is laid bottom row first, with a slight left → right
 *   lag, so the text grows upwards in clean layers;
 * - blocks with an open top get a stud, like Roblox bricks;
 * - each line is framed by a Roblox-Studio-style selection box whose top
 *   edge rises with the build;
 * - once a word's top layer is down, the crisp text fades in over it;
 * - the hero scene is held (data-hold) and released (data-built) when the
 *   headline stands, which starts the chart.
 */
export function buildHeadline(h: HTMLElement) {
  if (!h || h.dataset.build) return;
  h.dataset.build = "1";

  const words = Array.prototype.slice.call(
    h.querySelectorAll(".hw"),
  ) as HTMLElement[];
  const layer = h.querySelector(".hero-bricks") as HTMLElement | null;
  const section = h.closest("section");
  const scene = section
    ? (section.querySelector(".hero-scene") as HTMLElement | null)
    : null;

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (scene) scene.dataset.built = "";
  };
  const finish = () => {
    for (const w of words) w.dataset.hit = "";
    if (layer) layer.textContent = "";
    release();
  };

  if (
    !layer ||
    !words.length ||
    !layer.animate ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    finish();
    return;
  }

  // Hold the chart until the headline stands (safety release after 4 s).
  if (scene) scene.dataset.hold = "";
  setTimeout(release, 4000);

  const cs = getComputedStyle(h);
  const family = cs.fontFamily;
  const weight = cs.fontWeight;
  // Load only the primary face; a failing fallback face must not stop the build.
  const primary = family.split(",")[0].trim();
  const fontReady =
    document.fonts && document.fonts.load
      ? document.fonts
          .load(weight + " " + parseFloat(cs.fontSize) + "px " + primary)
          .catch(() => undefined)
      : Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 1500));

  Promise.race([fontReady, timeout])
    .then(() => new Promise((r) => requestAnimationFrame(r)))
    .then(start)
    .catch(finish);

  function start() {
    const fs = parseFloat(getComputedStyle(h).fontSize);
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
    type Line = { l: number; r: number; b: number; start: number };
    const lines: Line[] = tops.map(() => ({
      l: Infinity,
      r: -Infinity,
      b: -Infinity,
      start: 0,
    }));
    for (const w of wb) {
      w.line = tops.findIndex((t) => Math.abs(t - w.t) < 4);
      const L = lines[w.line];
      L.l = Math.min(L.l, w.l);
      L.r = Math.max(L.r, w.r);
      L.b = Math.max(L.b, w.b);
    }
    const LINE_GAP = 170; // each line starts a little after the one above
    lines.forEach((L, i) => (L.start = 80 + i * LINE_GAP));

    // 3) Sample the ink into blocks, grouped into row segments of KX blocks.
    const c = Math.max(4, Math.round(fs / 11));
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
    const KX = 6;
    type Block = { gx: number; col: string; stud: boolean };
    type Seg = {
      w: number;
      gy: number;
      gx0: number;
      gx1: number;
      blocks: Block[];
      t: number;
    };
    const segs: Record<string, Seg> = {};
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
          const f = Math.max(
            0,
            Math.min(1, (cy - w.t) / Math.max(1, w.b - w.t)),
          );
          const v = Math.round(250 - 85 * Math.max(0, f - 0.25));
          col = "rgb(" + v + "," + v + "," + v + ")";
        }
        const key = wi + ":" + gy + ":" + Math.floor(gx / KX);
        let s = segs[key];
        if (!s)
          s = segs[key] = { w: wi, gy, gx0: gx, gx1: gx, blocks: [], t: 0 };
        s.gx0 = Math.min(s.gx0, gx);
        s.gx1 = Math.max(s.gx1, gx);
        s.blocks.push({ gx, col, stud: gy === 0 || !on[(gy - 1) * cols + gx] });
      }

    // 4) Timing: bottom layer first, a slight left → right lag per layer.
    const ROW_MS = 46;
    const SWEEP = 420; // lag across the full line width
    const LAY = 260; // one segment settling into place
    const list: Seg[] = [];
    for (const k in segs) {
      const s = segs[k];
      const w = wb[s.w];
      const L = lines[w.line];
      const rowFromBottom = Math.max(0, (L.b - (s.gy + 1) * c) / c);
      const cx = ((s.gx0 + s.gx1 + 1) * c) / 2;
      const across = (cx - L.l) / Math.max(1, L.r - L.l);
      s.t = L.start + rowFromBottom * ROW_MS + across * SWEEP;
      w.done = Math.max(w.done, s.t + LAY);
      list.push(s);
    }
    for (const w of wb) if (!w.done) w.done = lines[w.line].start + 300;

    // 5) Draw every segment once into an atlas (one image for all of them),
    //    encoded off the main thread.
    const ATLAS_W = 1024;
    const studH = Math.max(2, c * 0.26);
    const cellH = c + studH;
    type Cell = { ax: number; ay: number; x0: number; y0: number; cw: number };
    const cells: Cell[] = [];
    let ax = 0;
    let ay = 0;
    for (const s of list) {
      const cw = (s.gx1 - s.gx0 + 1) * c;
      if (ax + cw > ATLAS_W) {
        ax = 0;
        ay += cellH + 2;
      }
      cells.push({ ax, ay, x0: s.gx0 * c, y0: s.gy * c - studH, cw });
      ax += cw + 2;
    }
    const atlasH = Math.ceil(ay + cellH + 1);
    const atlas = document.createElement("canvas");
    atlas.width = Math.ceil(ATLAS_W * dpr);
    atlas.height = Math.ceil(atlasH * dpr);
    const g = atlas.getContext("2d");
    if (!g || !atlas.toBlob || !window.URL) return finish();
    g.scale(dpr, dpr);
    list.forEach((s, i) => {
      const cell = cells[i];
      for (const b of s.blocks) {
        const x = cell.ax + b.gx * c - cell.x0;
        const y = cell.ay + studH;
        // Flat block with a hairline seam, a faint top light and, where
        // nothing sits on top, a stud.
        g.globalAlpha = 0.92;
        g.fillStyle = b.col;
        g.fillRect(x + 0.5, y + 0.5, c - 1, c - 1);
        if (b.stud) g.fillRect(x + c * 0.27, y - studH + 0.5, c * 0.46, studH);
        g.globalAlpha = 1;
        g.fillStyle = "rgba(255,255,255,0.28)";
        g.fillRect(x + 0.5, y + 0.5, c - 1, 1);
        g.fillStyle = "rgba(0,0,0,0.22)";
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
      const bg = 'url("' + url + '") no-repeat';
      const bgSize = ATLAS_W + "px " + atlasH + "px";
      const lift = (-c * 1.4).toFixed(1);

      list.forEach((s, i) => {
        const w = wb[s.w];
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
          cellH.toFixed(1) +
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
        // Lay the segment, hold until the word's crisp text is in, fade out.
        const fadeAt = w.done + 40;
        const dur = fadeAt + 280 - s.t;
        const o = (ms: number) => Math.min(1, Math.max(0, ms / dur));
        anims.push(
          el.animate(
            [
              {
                offset: 0,
                transform: "translate3d(0," + lift + "px,0)",
                opacity: 0,
                easing: "cubic-bezier(.16,1,.3,1)",
              },
              { offset: o(LAY), transform: "translate3d(0,0,0)", opacity: 1 },
              { offset: o(fadeAt - s.t), opacity: 1 },
              { offset: 1, transform: "translate3d(0,0,0)", opacity: 0 },
            ],
            { duration: dur, delay: s.t, fill: "none" },
          ),
        );
      });

      // Studio-style selection box per line: edges and handles, top edge
      // rising with the build. Transform/opacity only.
      type Span = {
        top: number;
        bot: number;
        l: number;
        r: number;
        t0: number;
        t1: number;
      };
      const spans: Span[] = lines.map(() => ({
        top: Infinity,
        bot: -Infinity,
        l: Infinity,
        r: -Infinity,
        t0: Infinity,
        t1: 0,
      }));
      list.forEach((s, i) => {
        const S = spans[wb[s.w].line];
        const cell = cells[i];
        S.top = Math.min(S.top, cell.y0);
        S.bot = Math.max(S.bot, cell.y0 + cellH);
        S.l = Math.min(S.l, cell.x0);
        S.r = Math.max(S.r, cell.x0 + cell.cw);
        S.t0 = Math.min(S.t0, s.t);
        S.t1 = Math.max(S.t1, s.t + LAY);
      });
      const gap = Math.max(3, c * 0.4);
      const hs = fs < 56 ? 5 : 7; // handle size
      for (const S of spans) {
        if (!isFinite(S.top)) continue;
        const x = S.l - gap - pad;
        const y = S.top - gap - pad;
        const bw = S.r - S.l + gap * 2;
        const bh = S.bot - S.top + gap * 2;
        const box = document.createElement("span");
        box.className = "hero-sel";
        box.style.cssText =
          "left:" +
          x.toFixed(1) +
          "px;top:" +
          y.toFixed(1) +
          "px;width:" +
          bw.toFixed(1) +
          "px;height:" +
          bh.toFixed(1) +
          "px";
        const part = (cls: string, css: string) => {
          const e = document.createElement("span");
          e.className = cls;
          e.style.cssText = css;
          box.appendChild(e);
          return e;
        };
        const fadeIn = Math.max(0, S.t0 - 60);
        const grow = S.t1 - S.t0;
        const hold = 260;
        const total = 120 + grow + hold + 320;
        const o = (ms: number) => Math.min(1, Math.max(0, ms / total));
        const ease = "cubic-bezier(.3,0,.2,1)";
        const rise = (from: string, to: string): Keyframe[] => [
          { offset: 0, transform: from },
          { offset: o(120), transform: from, easing: ease },
          { offset: o(120 + grow), transform: to },
          { offset: 1, transform: to },
        ];
        // Edges
        part("hero-sel__e", "left:0;right:0;bottom:0;height:1px");
        const top = part("hero-sel__e", "left:0;right:0;bottom:0;height:1px");
        const left = part(
          "hero-sel__e hero-sel__v",
          "left:0;bottom:0;width:1px;height:100%",
        );
        const right = part(
          "hero-sel__e hero-sel__v",
          "right:0;bottom:0;width:1px;height:100%",
        );
        // Handles
        part(
          "hero-sel__h",
          "width:" +
            hs +
            "px;height:" +
            hs +
            "px;left:" +
            -hs / 2 +
            "px;bottom:" +
            -hs / 2 +
            "px",
        );
        part(
          "hero-sel__h",
          "width:" +
            hs +
            "px;height:" +
            hs +
            "px;right:" +
            -hs / 2 +
            "px;bottom:" +
            -hs / 2 +
            "px",
        );
        const hl = part(
          "hero-sel__h",
          "left:" + -hs / 2 + "px;bottom:" + -hs / 2 + "px",
        );
        const hr2 = part(
          "hero-sel__h",
          "right:" + -hs / 2 + "px;bottom:" + -hs / 2 + "px",
        );
        const timing = {
          duration: total,
          delay: fadeIn,
          fill: "both" as FillMode,
        };
        for (const [e, up] of [
          [top, bh - 1],
          [hl, bh],
          [hr2, bh],
        ] as Array<[HTMLElement, number]>)
          anims.push(
            e.animate(
              rise(
                "translate3d(0,0,0)",
                "translate3d(0," + (-up).toFixed(1) + "px,0)",
              ),
              timing,
            ),
          );
        for (const e of [left, right])
          anims.push(e.animate(rise("scaleY(0)", "scaleY(1)"), timing));
        anims.push(
          box.animate(
            [
              { offset: 0, opacity: 0 },
              { offset: o(120), opacity: 1 },
              { offset: o(120 + grow + hold), opacity: 1 },
              { offset: 1, opacity: 0 },
            ],
            timing,
          ),
        );
        frag.appendChild(box);
      }

      // 6) Crisp text per word once its top layer is down.
      let end = 0;
      let last = 0;
      for (const w of wb) {
        const fill = w.el.querySelector(".hw-fill") as HTMLElement | null;
        const at = w.done + 40;
        last = Math.max(last, at);
        end = Math.max(end, at + 320);
        if (fill)
          anims.push(
            fill.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 300,
              delay: at,
              easing: "ease-out",
              fill: "forwards",
            }),
          );
      }

      layer!.appendChild(frag);

      // 7) The chart starts as the last word settles.
      setTimeout(release, Math.max(0, last - 120));

      // 8) Clean up once everything has played (visuals are already final).
      setTimeout(() => {
        for (const w of words) w.dataset.hit = "";
        for (const a of anims) a.cancel();
        layer!.textContent = "";
        URL.revokeObjectURL(url);
      }, end + 120);
    }
  }
}
