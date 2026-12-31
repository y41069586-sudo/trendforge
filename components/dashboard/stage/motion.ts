export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
/** Same speed on every screen, whatever its refresh rate. */
export const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
/** Always the same "random" number for the same place. */
export const noise = (a: number, b: number) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

/** Moves like something with weight: starts gently, swings a little past, settles. */
export class Spring {
  v = 0;
  constructor(public x = 0, private stiff = 90, private damp = 0.62) {}
  to(target: number, dt: number, stiff = this.stiff) {
    const c = 2 * Math.sqrt(stiff) * this.damp;
    // Small even steps, so 60 and 144 pictures a second give the same movement.
    for (let left = dt; left > 1e-6; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      this.v += ((target - this.x) * stiff - this.v * c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
}
