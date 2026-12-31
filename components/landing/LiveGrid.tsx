"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";

const CELL = 48;
const TRAIL = 8;

interface Climber {
  /** Corners in cells, the last one is where it is heading. */
  path: [number, number][];
  /** How far it is, in cells along the path. */
  gone: number;
  speed: number;
  length: number;
}
interface Brick {
  x: number;
  y: number;
  w: number;
  born: number;
  long: number;
  tone: number;
}

/**
 * The ground of the white landing page: a building grid that is awake. Green
 * lines climb it in steps like a chart, where one ends a brick clicks in, and
 * the pointer leaves lifted cells behind. One fixed canvas behind everything,
 * so scrolling never moves it. In the text column there are no bricks, only
 * cells that light up softly.
 */
export function LiveGrid() {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let heat = new Float32Array(0);
    let climbers: Climber[] = [];
    let bricks: Brick[] = [];
    let time = 0;
    let nextBrick = 0;
    let hand: [number, number] | null = null;
    /** Rings that run over the cells: one by itself now and then, one per click. */
    let waves: { x: number; y: number; born: number; strong: number }[] = [];
    let nextWave = 1.2;
    /** 1 at the top of the page, where the right half is empty. */
    let top = 1;

    const pick = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
    /** 1 at the edges of the page, small where the text is. */
    const free = (x: number) => {
      if (w < 700) return 0.2;
      const half = Math.min(576, w / 2 - 20);
      const out = (Math.abs(x - w / 2) - half + 70) / 130;
      const right = w < 1024 ? 0 : (top * (x / w - 0.56)) / 0.08;
      return 0.2 + 0.8 * Math.max(0, Math.min(1, Math.max(out, right)));
    };

    function climber(first: boolean): Climber {
      const at: [number, number] = [pick(-3, cols - 4), first ? pick(4, rows) : rows + 1];
      const path: Climber["path"] = [at];
      let [x, y] = at;
      let length = 0;
      for (let i = pick(5, 9); i > 0; i--) {
        const right = pick(1, 4);
        const up = pick(1, 3);
        path.push([x + right, y], [x + right, y - up]);
        x += right;
        y -= up;
        length += right + up;
      }
      return { path, length, gone: first ? Math.random() * length * 0.5 : 0, speed: 4.5 + Math.random() * 3 };
    }
    function brick(x: number, y: number, long = 2.6 + Math.random() * 2.4) {
      const wide = pick(1, 3);
      if (bricks.some((b) => b.y === y && x < b.x + b.w + 1 && x + wide + 1 > b.x)) return;
      // Never behind the big mark, it would blur its shape.
      const mark = document.querySelector(".hero-mark")?.getBoundingClientRect();
      if (mark && (x + wide) * CELL > mark.left - 8 && x * CELL < mark.right + 8 && (y + 1) * CELL > mark.top - 8 && y * CELL < mark.bottom + 20) return;
      bricks.push({ x, y, w: wide, born: time, long, tone: Math.random() });
    }

    /** A brick somewhere, rather where there is room for it. */
    function anywhere() {
      let x = pick(0, cols - 1);
      for (let i = 0; i < 2 && free(x * CELL) < 0.6; i++) x = pick(0, cols - 1);
      brick(x, pick(2, rows - 2));
    }

    /** One brick or cell: hard lower edge, light top, studs. `up` is how far it has come out. */
    function block(x: number, y: number, wide: number, up: number, alpha: number, white: boolean) {
      if (alpha < 0.01) return;
      const solid = Math.max(0, Math.min(1, (free((x + wide / 2) * CELL) - 0.45) / 0.3));
      if (solid < 1) {
        g!.globalAlpha = alpha * (1 - solid);
        g!.fillStyle = "#a5f252";
        g!.fillRect(x * CELL + 0.75, y * CELL + 0.75, wide * CELL - 1.5, CELL - 1.5);
        if (!solid) return;
      }
      const px = x * CELL + 1.5;
      const py = y * CELL + 1.5 - up * 6;
      const pw = wide * CELL - 3;
      const ph = CELL - 3;
      g!.globalAlpha = alpha * solid;
      g!.fillStyle = white ? "#c3cfb9" : "#4e9c1b";
      g!.beginPath();
      g!.roundRect(px, py + up * 6, pw, ph, 7);
      g!.fill();
      g!.fillStyle = white ? "#ffffff" : "#a5f252";
      g!.beginPath();
      for (let i = 0; i < wide; i++) g!.roundRect(px + i * CELL + CELL * 0.28, py - 5 * up, CELL * 0.4, 7, 2.5);
      g!.fill();
      g!.beginPath();
      g!.roundRect(px, py, pw, ph, 7);
      g!.fill();
      if (white) {
        g!.strokeStyle = "#dbe4d3";
        g!.lineWidth = 1;
        g!.stroke();
      }
    }

    function line(c: Climber) {
      let left = c.gone;
      const from = Math.max(0, c.gone - TRAIL);
      let run = 0;
      g!.lineCap = "round";
      for (let i = 1; i < c.path.length && left > 0; i++) {
        const [ax, ay] = c.path[i - 1];
        const [bx, by] = c.path[i];
        const long = Math.abs(bx - ax) + Math.abs(by - ay);
        const a = Math.max(from - run, 0);
        const b = Math.min(long, left);
        // In pieces, so the trail fades out towards its end.
        for (let s = a; s < b; s += 0.5) {
          const e = Math.min(b, s + 0.5);
          const x1 = ax + ((bx - ax) * s) / long;
          const y1 = ay + ((by - ay) * s) / long;
          const fade = (run + e - from) / TRAIL;
          g!.globalAlpha = Math.min(1, fade * fade) * free(x1 * CELL) * Math.min(1, (c.length + 2 - c.gone) / 2);
          g!.strokeStyle = "#62c41f";
          g!.lineWidth = 2.5;
          g!.beginPath();
          g!.moveTo(x1 * CELL, y1 * CELL);
          g!.lineTo((ax + ((bx - ax) * e) / long) * CELL, (ay + ((by - ay) * e) / long) * CELL);
          g!.stroke();
        }
        run += long;
        left -= long;
      }
    }

    function draw(dt: number) {
      time += dt;
      top = Math.max(0, 1 - window.scrollY / (h * 0.7));
      g!.clearRect(0, 0, w, h);
      // Cells the pointer came over
      if (hand) {
        const [hx, hy] = hand;
        for (let y = Math.max(0, Math.floor(hy) - 2); y <= Math.min(rows - 1, Math.floor(hy) + 2); y++)
          for (let x = Math.max(0, Math.floor(hx) - 2); x <= Math.min(cols - 1, Math.floor(hx) + 2); x++) {
            const near = 1 - Math.hypot(x + 0.5 - hx, y + 0.5 - hy) / 2.1;
            const i = y * cols + x;
            if (near > heat[i]) heat[i] += (near - heat[i]) * Math.min(1, dt * 9);
          }
      }
      if (!still && time > nextWave) {
        nextWave = time + 6.5;
        // From below, up to the right, the way the arrow goes
        waves.push({ x: -2, y: rows + 1, born: time, strong: 0.55 });
      }
      waves = waves.filter((v) => time - v.born < 4);
      for (const v of waves) {
        const age = time - v.born;
        const front = age * 12;
        const strong = v.strong * Math.min(1, (4 - age) / 1.5);
        for (let i = 0; i < heat.length; i++) {
          const off = Math.abs(Math.hypot((i % cols) + 0.5 - v.x, Math.floor(i / cols) + 0.5 - v.y) - front);
          if (off < 1) heat[i] = Math.max(heat[i], strong * (1 - off * off));
        }
      }
      for (let i = 0; i < heat.length; i++) {
        if (heat[i] < 0.012) continue;
        const x = i % cols;
        block(x, Math.floor(i / cols), 1, heat[i], heat[i] * 0.62 * free((x + 0.5) * CELL), false);
        heat[i] *= Math.exp(-dt * 2.6);
      }
      // Bricks
      if (!still && time > nextBrick) {
        nextBrick = time + (w < 700 ? 1.2 : 0.45);
        anywhere();
      }
      bricks = bricks.filter((b) => time - b.born < b.long);
      for (const b of bricks) {
        const t = time - b.born;
        const p = Math.min(1, t / 0.45) - 1;
        const up = still ? 1 : t < 0.45 ? 1 + 2.7 * p ** 3 + 1.7 * p ** 2 : Math.min(1, (b.long - t) / 0.6);
        block(b.x, b.y, b.w, Math.max(0, up), Math.max(0, Math.min(1, up)) * free((b.x + b.w / 2) * CELL) * 0.85, b.tone > 0.62);
      }
      // Lines
      if (!still)
        climbers = climbers.map((c) => {
          const was = c.gone;
          c.gone += c.speed * dt;
          if (was < c.length && c.gone >= c.length) {
            const [x, y] = c.path[c.path.length - 1];
            if (y > 2) brick(x, y - 1, 3.4);
          }
          line(c);
          return c.gone > c.length + 2 ? climber(false) : c;
        });
      g!.globalAlpha = 1;
    }

    function resize() {
      const nw = canvas!.clientWidth;
      const nh = canvas!.clientHeight;
      if (nw === w && nh === h) return;
      [w, h] = [nw, nh];
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas!.width = w * ratio;
      canvas!.height = h * ratio;
      g!.setTransform(ratio, 0, 0, ratio, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      heat = new Float32Array(cols * rows);
      bricks = [];
      climbers = still ? [] : Array.from({ length: w < 700 ? 3 : 7 }, () => climber(true));
      for (let i = 0; i < (w < 700 ? 3 : 9); i++) anywhere();
      draw(0);
    }
    const watch = new ResizeObserver(resize);
    watch.observe(canvas);
    resize();
    if (still) return () => watch.disconnect();

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
    };
    frame = requestAnimationFrame(loop);
    const move = (e: PointerEvent) => {
      hand = e.pointerType === "touch" ? null : [e.clientX / CELL, e.clientY / CELL];
    };
    const press = (e: PointerEvent) => {
      if (waves.length < 5) waves.push({ x: e.clientX / CELL, y: e.clientY / CELL, born: time, strong: 0.9 });
    };
    const leave = () => void (hand = null);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [still]);

  return (
    <div aria-hidden className="live-grid pointer-events-none fixed inset-x-0 top-0 -z-10 h-[100lvh]">
      <canvas ref={ref} className="size-full" />
    </div>
  );
}
