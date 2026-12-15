/** One block of an image cut into a grid (see `.block-tile` in globals.css). */
export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Animation delay in seconds. */
  d: number;
  bgSize: string;
  bgPos: string;
}

/**
 * Cuts the box into blocks, each showing its piece of the cover-fitted image.
 * `delay(row, col, rows, cols)` decides when each block drops in.
 */
export function buildTiles(
  el: HTMLElement,
  img: HTMLImageElement,
  delay: (r: number, c: number, rows: number, cols: number) => number,
): Tile[] {
  const { width: cw, height: ch } = el.getBoundingClientRect();
  const cols = cw >= 640 ? 12 : 8;
  const rows = Math.max(4, Math.round((ch / cw) * cols));
  const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  const ox = (cw - dw) / 2;
  const oy = (ch - dh) / 2;
  const tw = cw / cols;
  const th = ch / rows;
  const out: Tile[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * tw;
      const y = r * th;
      out.push({
        x,
        y,
        // Half a pixel of overlap hides seams between neighbours.
        w: tw + 0.5,
        h: th + 0.5,
        d: delay(r, c, rows, cols),
        bgSize: `${dw}px ${dh}px`,
        bgPos: `${ox - x}px ${oy - y}px`,
      });
    }
  return out;
}

/** Index of the block that lands last. */
export function lastTile(tiles: Tile[]): number {
  let k = 0;
  tiles.forEach((t, i) => {
    if (t.d > tiles[k].d) k = i;
  });
  return k;
}
