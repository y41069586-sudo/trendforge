/**
 * Mazes as rows of letters, separated by "/": # wall, . floor, s safe place,
 * o something to fetch, h home of a hunter, d the door in the first row. Even
 * rows and columns (from 0) are thin walls, the others corridors. The first row
 * is the front, -z in the own axes of its area.
 */
type Spot = [c: number, r: number];
const around: Spot[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const read = (rows: string) => rows.split("/").map((r) => [...r]);
/** Studs a maze takes. Corridors are 12 wide, walls between them 4. */
export const mazeSize = (rows: string): [number, number] => {
  const cells = read(rows);
  const long = (n: number) => ((n - 1) / 2) * 16 + 4;
  return [long(cells[0].length), long(cells.length)];
};
/** Middle of a cell in the own axes of its area. */
/** Walls that run along x take the posts, walls along z end before them. */
export const joined = (cells: string[][], c: number, r: number) =>
  cells[r]?.[c - 1] === "#" || cells[r]?.[c + 1] === "#";
export const mazeAt = (cells: number, i: number) => 8 * i - 4 * (cells - 1);
const reach = (
  cells: string[][],
  from: Spot,
  open: (what: string) => boolean,
) => {
  const seen = new Set([from.join()]);
  const queue = [from];
  for (const [c, r] of queue)
    for (const [dc, dr] of around) {
      const next: Spot = [c + dc, r + dr];
      const what = cells[next[1]]?.[next[0]];
      if (!what || !open(what) || seen.has(next.join())) continue;
      seen.add(next.join());
      queue.push(next);
    }
  return seen;
};
const spots = (cells: string[][], letters: string) =>
  cells.flatMap((row, r) =>
    row.flatMap((v, c) => (letters.includes(v) ? [[c, r] as Spot] : [])),
  );

/** What makes a maze unplayable or unfair. */
export function mazeProblems(rows: string): string[] {
  const cells = read(rows);
  const [w, h] = [cells[0].length, cells.length];
  if (cells.some((r) => r.length !== w))
    return ["Every row needs the same length"];
  if (w % 2 === 0 || h % 2 === 0 || w < 7 || h < 7)
    return ["A maze needs an odd number of rows and columns, at least 7"];
  const out: string[] = [];
  const edge = spots(cells, ".sohd").filter(
    ([c, r]) => c === 0 || r === 0 || c === w - 1 || r === h - 1,
  );
  const door = spots(cells, "d");
  if (door.length !== 1 || door[0][1] !== 0 || edge.length !== 1)
    out.push("The only way in is one d in the first row");
  else if (cells[1][door[0][0]] !== "s")
    out.push("Behind the door lies a safe place");
  const safe = spots(cells, "s");
  if (safe.length < 2) out.push("At least two safe places");
  const homes = spots(cells, "h");
  if (!homes.length) out.push("A hunter needs a home");
  if (spots(cells, "o").length < 5) out.push("At least five places for finds");
  if (out.length) return out;
  const all = spots(cells, ".sohd").length;
  if (reach(cells, safe[0], (v) => v !== "#").size !== all)
    out.push("Some corridors cannot be reached");
  const free = (v: string) => v !== "#" && v !== "s" && v !== "d";
  if (reach(cells, homes[0], free).size !== spots(cells, ".oh").length)
    out.push("A safe place shuts the hunter out of a corridor");
  if (homes.some(([, r]) => r < h / 2 - 1))
    out.push("The hunter lives too close to the door");
  for (const [c, r] of spots(cells, ".oh"))
    if (
      c % 2 &&
      r % 2 &&
      around.filter(([x, y]) => cells[r + y][c + x] !== "#").length < 2
    )
      out.push(
        `Dead end at column ${c + 1}, row ${r + 1}, nobody escapes there`,
      );
  return out;
}

/** Corridors without dead ends, so whoever is hunted always has another way. */
export function layMaze(
  cols: number,
  rows: number,
  more: { roll: () => number; safe: number; hunters: number },
): string {
  const { roll } = more;
  const pick = <T>(list: T[]) => list[Math.floor(roll() * list.length)];
  for (let attempt = 0; attempt < 400; attempt++) {
    const [w, h] = [cols * 2 + 1, rows * 2 + 1];
    const cells = Array.from({ length: h }, () => Array<string>(w).fill("#"));
    const rooms: Spot[] = [];
    for (let r = 1; r < h; r += 2)
      for (let c = 1; c < w; c += 2) rooms.push([c, r]);
    // Carve a tree through all rooms, then open every dead end.
    const start = pick(rooms);
    const way = [start];
    cells[start[1]][start[0]] = ".";
    const inside = (c: number, r: number) => c > 0 && r > 0 && c < w && r < h;
    while (way.length) {
      const [c, r] = way.at(-1)!;
      const next = around.filter(
        ([x, y]) =>
          inside(c + 2 * x, r + 2 * y) && cells[r + 2 * y][c + 2 * x] === "#",
      );
      if (!next.length) {
        way.pop();
        continue;
      }
      const [x, y] = pick(next);
      cells[r + y][c + x] = cells[r + 2 * y][c + 2 * x] = ".";
      way.push([c + 2 * x, r + 2 * y]);
    }
    const shut = ([c, r]: Spot) =>
      around.filter(
        ([x, y]) => inside(c + 2 * x, r + 2 * y) && cells[r + y][c + x] === "#",
      );
    const doors = ([c, r]: Spot) =>
      around.filter(([x, y]) => cells[r + y][c + x] !== "#").length;
    for (const room of rooms)
      if (doors(room) < 2) {
        const [x, y] = pick(shut(room));
        cells[room[1] + y][room[0] + x] = ".";
      }
    // A few more ways make circles, circles are how one gets away.
    for (let i = 0; i < Math.round((cols * rows) / 8); i++) {
      const room = pick(rooms);
      const walls = shut(room);
      if (!walls.length) continue;
      const [x, y] = pick(walls);
      cells[room[1] + y][room[0] + x] = ".";
    }
    const middle = Math.floor(cols / 2) * 2 + 1;
    cells[0][middle] = "d";
    cells[1][middle] = "s";
    const far = (a: Spot, b: Spot) =>
      Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    const taken: Spot[] = [[middle, 1]];
    // Safe places lie far from each other.
    for (let i = 1; i < more.safe; i++) {
      const best = rooms
        .filter((r) => cells[r[1]][r[0]] === ".")
        .map((r) => ({
          r,
          n: Math.min(...taken.map((t) => far(t, r))) + roll() * 3,
        }))
        .sort((a, b) => b.n - a.n)[0].r;
      cells[best[1]][best[0]] = "s";
      taken.push(best);
    }
    const homes: Spot[] = [];
    for (let i = 0; i < more.hunters; i++) {
      const list = rooms.filter(
        (r) =>
          cells[r[1]][r[0]] === "." &&
          r[1] >= h / 2 &&
          far(r, taken[0]) >= 6 &&
          homes.every((o) => far(o, r) >= 6),
      );
      if (!list.length) break;
      const home = pick(list);
      cells[home[1]][home[0]] = "h";
      homes.push(home);
    }
    if (homes.length < more.hunters) continue;
    const rest = rooms
      .filter((r) => cells[r[1]][r[0]] === "." && far(r, taken[0]) >= 4)
      .map((r) => ({ r, n: roll() }))
      .sort((a, b) => a.n - b.n)
      .slice(0, Math.max(6, Math.round(cols * rows * 0.42)));
    for (const { r } of rest) cells[r[1]][r[0]] = "o";
    const text = cells.map((r) => r.join("")).join("/");
    if (!mazeProblems(text).length) return text;
  }
  throw Error(`No fair maze of ${cols} times ${rows}`);
}
