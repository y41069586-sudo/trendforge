/** Drawings for the desert train short: train, tracks, desert, calendar. Side view, ground at y = 0, driving to the right. */
import type React from "react";
import { Guy, OWNER, THIEF } from "../steal/StealDragon";
import { INK, lerp } from "../short/kit";

export const RED = "#ff3b4e";
export const PEOPLE = [THIEF, OWNER, { shirt: "#8d5bff", pants: "#2b2350", hair: "#f0c04a" }, { shirt: "#1fb872", pants: "#1c3a33", hair: "#5a3520" }, { shirt: "#ff8a3d", pants: "#4a2b18", hair: "#241d1a" }];
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** x = distance rolled in px; square = 1 turns the wheel into a square */
export function Wheel({ x, y, r, roll, square = 0 }: { x: number; y: number; r: number; roll: number; square?: number }) {
  const deg = ((roll / r) * 180) / Math.PI;
  const rad = lerp(r, r * 0.12, square);
  return (
    <g transform={`translate(${x} ${y}) rotate(${(deg % 360).toFixed(1)})`}>
      <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={rad} fill="#20232b" />
      <rect x={-r * 0.78} y={-r * 0.78} width={r * 1.56} height={r * 1.56} rx={rad * 0.78} fill="#ffc53d" />
      <rect x={-r * 0.6} y={-r * 0.6} width={r * 1.2} height={r * 1.2} rx={rad * 0.6} fill="#20232b" />
      {[0, 60, 120].map((a) => <rect key={a} x={-r * 0.66} y={-r * 0.09} width={r * 1.32} height={r * 0.18} fill="#ffc53d" transform={`rotate(${a})`} />)}
      <circle r={r * 0.24} fill="#ffc53d" />
    </g>
  );
}

const studs = (x: number, y: number, n: number, c: string) => Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * 34} y={y} width={22} height={10} rx={3} fill={c} />);

/** 372 wide, 262 high. Children are drawn on the cab (for the Claude tile). */
export function Loco({ t, roll, body = "#e5394b", dark = "#b3202f", square = 0, smoke = 1, driver = true }: { t: number; roll: number; body?: string; dark?: string; square?: number; smoke?: number; driver?: boolean }) {
  const a = roll / 46;
  const rx = 28 * Math.cos(a);
  const ry = 28 * Math.sin(a);
  return (
    <g>
      {smoke > 0 && Array.from({ length: 6 }, (_, i) => { const u = mod(t * 1.1 + i / 6, 1); return <circle key={i} cx={279 - 190 * u * smoke} cy={-250 - 90 * u + 10 * Math.sin(i * 3 + t * 3)} r={14 + 40 * u} fill="#fff" stroke="#e3e7ee" strokeWidth={3} opacity={0.95 * (1 - u) * Math.min(1, u * 8)} />; })}
      {/* cab */}
      {studs(4, -262, 4, body)}
      <rect x={-14} y={-254} width={150} height={24} rx={8} fill={dark} />
      <rect x={0} y={-232} width={122} height={180} fill={body} />
      <rect x={20} y={-212} width={82} height={74} rx={10} fill="#bfe6ff" />
      {driver && <svg x={20} y={-212} width={82} height={74} viewBox="0 0 82 74"><g transform="translate(41 150) scale(1)"><Guy look={{ ...PEOPLE[0], hair: "#2f7bff" }} dir={1} arms="down" /></g></svg>}
      <rect x={20} y={-212} width={82} height={74} rx={10} fill="none" stroke={dark} strokeWidth={8} />
      <rect x={0} y={-112} width={122} height={14} fill="#ffc53d" />
      {/* boiler */}
      <rect x={112} y={-176} width={206} height={118} rx={18} fill={body} /><rect x={122} y={-166} width={186} height={20} rx={10} fill="#fff" opacity={0.28} />
      {[150, 214].map((x) => <rect key={x} x={x} y={-176} width={13} height={118} fill="#ffc53d" />)}
      <rect x={296} y={-184} width={34} height={134} rx={10} fill="#2b2f38" /><circle cx={332} cy={-132} r={17} fill="#fff3b0" stroke="#ffc53d" strokeWidth={7} />
      <rect x={172} y={-204} width={40} height={32} rx={14} fill="#ffc53d" />
      <path d="M262 -174v-46l-14 -26h62l-14 26v46z" fill="#2b2f38" /><rect x={244} y={-256} width={70} height={16} rx={6} fill="#ffc53d" />
      {/* chassis */}
      <rect x={-10} y={-64} width={346} height={24} rx={6} fill="#2b2f38" /><path d="M330 -62l46 54h-60z" fill="#ffc53d" /><path d="M334 -46l-6 38M346 -34l2 26" stroke="#c98d10" strokeWidth={6} />
      <Wheel x={52} y={-46} r={46} roll={roll} square={square} /><Wheel x={156} y={-46} r={46} roll={roll} square={square} /><Wheel x={240} y={-30} r={30} roll={roll} square={square} /><Wheel x={302} y={-30} r={30} roll={roll} square={square} />
      <rect x={52 + rx - 8} y={-46 + ry - 7} width={120} height={14} rx={7} fill="#d7dce5" />
    </g>
  );
}

/** 250 wide, 214 high */
export function Wagon({ t, roll, c, d, riders = [1, 2, 3], square = 0 }: { t: number; roll: number; c: string; d: string; riders?: number[]; square?: number }) {
  return (
    <g>
      <rect x={236} y={-60} width={40} height={12} rx={4} fill="#4a4f5a" />
      {studs(18, -214, 7, c)}<rect x={-6} y={-206} width={258} height={22} rx={8} fill={d} />
      <rect x={4} y={-186} width={238} height={136} rx={6} fill={c} /><rect x={4} y={-96} width={238} height={12} fill="#fff" opacity={0.75} />
      {[0, 1, 2].map((i) => (
        <g key={i}><rect x={20 + i * 72} y={-172} width={60} height={62} rx={8} fill="#d8f0ff" />
          {riders[i] !== undefined && <svg x={20 + i * 72} y={-172} width={60} height={62} viewBox="0 0 60 62"><g transform={`translate(30 ${152 - 6 * Math.abs(Math.sin(t * 6 + i))})`}><Guy look={PEOPLE[riders[i] % 5]} arms="up" /></g></svg>}
          <rect x={20 + i * 72} y={-172} width={60} height={62} rx={8} fill="none" stroke={d} strokeWidth={7} /></g>
      ))}
      <rect x={0} y={-60} width={246} height={20} rx={6} fill="#2b2f38" /><Wheel x={56} y={-30} r={30} roll={roll} square={square} /><Wheel x={190} y={-30} r={30} roll={roll} square={square} />
    </g>
  );
}

export const CARS: [string, string][] = [["#2f7bff", "#1c55c2"], ["#22b873", "#14804e"], ["#8d5bff", "#6236cc"], ["#ff8a3d", "#cc5f18"]];
/** nose of the train at x = 0; k(i) = how far wagon i has arrived (0..1) */
export function Train({ t, roll, wagons = 2, square = 0, k, smoke }: { t: number; roll: number; wagons?: number; square?: number; k?: (i: number) => number; smoke?: number }) {
  const rock = 2.2 * Math.sin(roll / 26);
  return (
    <g>
      {Array.from({ length: wagons }, (_, i) => { const p = k ? k(i) : 1; return p > 0 && <g key={i} transform={`translate(${-372 - 276 * (i + 1) + 26 - (1 - p) * 900} ${(2 * Math.sin(roll / 26 + i + 1)).toFixed(2)})`}><Wagon t={t + i} roll={roll} c={CARS[i % 4][0]} d={CARS[i % 4][1]} riders={[i * 2, i * 3 + 1, i + 2]} square={square} /></g>; })}
      <g transform={`translate(-372 ${rock.toFixed(2)})`}><Loco t={t} roll={roll} square={square} smoke={smoke} /></g>
    </g>
  );
}

/** rails with sleepers, top of the rail at y = 0 */
export function Rails({ w, roll, x0 = 0, c = "#9a6a3e" }: { w: number; roll: number; x0?: number; c?: string }) {
  const n = Math.ceil(w / 62) + 2;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => <rect key={i} x={x0 - 62 + i * 62 - mod(roll, 62)} y={8} width={36} height={17} rx={5} fill={c} />)}
      <rect x={x0 - 10} y={0} width={w + 20} height={11} rx={4} fill="#5d6470" /><rect x={x0 - 10} y={0} width={w + 20} height={4} rx={2} fill="#aab1bd" />
    </g>
  );
}

export function Cactus({ s = 1, face = false }: { s?: number; face?: boolean }) {
  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={2} rx={50} ry={9} fill="rgba(120,60,10,0.22)" />
      <path d="M-24 -96h-30a10 10 0 0 1 -10 -10v-54" fill="none" stroke="#2f9e5a" strokeWidth={26} strokeLinecap="round" /><path d="M24 -70h32a10 10 0 0 0 10 -10v-46" fill="none" stroke="#2f9e5a" strokeWidth={26} strokeLinecap="round" />
      <rect x={-26} y={-214} width={52} height={216} rx={24} fill="#3bb86b" /><rect x={-14} y={-200} width={9} height={190} rx={4} fill="#5fd58c" /><rect x={8} y={-200} width={7} height={190} rx={3} fill="#2f9e5a" />
      <circle cx={0} cy={-218} r={13} fill="#ff6fa3" />
      {face && <g><circle cx={-9} cy={-158} r={5} fill={INK} /><circle cx={11} cy={-158} r={5} fill={INK} /><path d="M-8 -140q9 9 18 0" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" /></g>}
    </g>
  );
}

/** grow: 0..1 for sky, hills, ground (each springs up on its own) */
export function Desert({ w, h, ground, roll, grow = [1, 1, 1] }: { w: number; h: number; ground: number; roll: number; grow?: [number, number, number] }) {
  const band = (len: number, speed: number, seen: number, f: (i: number, x: number) => React.ReactNode) => {
    const off = roll * speed;
    const first = Math.floor(off / len) - 1;
    return Array.from({ length: Math.ceil(w / len) + seen }, (_, i) => f(first + i, (first + i) * len - off));
  };
  const h1 = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const [a, b, c] = grow;
  return (
    <g>
      <defs><linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5bc0ff" /><stop offset="0.62" stopColor="#ffe6b0" /><stop offset="1" stopColor="#ffc57a" /></linearGradient></defs>
      <rect width={w} height={h} fill="url(#dsky)" opacity={a} />
      <g transform={`translate(${w * 0.76} ${(lerp(ground + 120, h * 0.24, a)).toFixed(1)})`}><circle r={92} fill="#fff" opacity={0.35} /><circle r={66} fill="#fff3b0" /></g>
      <g transform={`translate(0 ${((1 - b) * 420).toFixed(1)})`}>
        {band(430, 0.12, 3, (i, x) => { const mh = 110 + 90 * h1(i); const mw = 210 + 90 * h1(i + 7); return <g key={i} transform={`translate(${x.toFixed(1)} ${ground - 40})`}><path d={`M0 0l26 ${-mh}h${mw}l26 ${mh}z`} fill="#e58a4e" /><path d={`M26 ${-mh}h${mw}l5 22h${-mw - 10}z`} fill="#f3a566" /><path d={`M14 ${-mh * 0.45}h${mw + 24}l4 16h${-mw - 32}z`} fill="#d2743a" /></g>; })}
        {band(520, 0.3, 3, (i, x) => <path key={i} d={`M${(x - 60).toFixed(1)} ${ground}q170 ${-150 - 40 * h1(i)} 330 ${-16}t330 16z`} fill={i % 2 ? "#f6bd6b" : "#f9c97e"} />)}
      </g>
      <g transform={`translate(0 ${((1 - c) * 420).toFixed(1)})`}>
        <rect x={0} y={ground - 22} width={w} height={h} fill="#f2ae55" /><rect x={0} y={ground - 22} width={w} height={12} fill="#ffcf86" />
        {band(560, 0.62, 3, (i, x) => <g key={i} transform={`translate(${(x + 200 * h1(i + 3)).toFixed(1)} ${ground - 14})`}><Cactus s={0.62 + 0.4 * h1(i + 1)} /></g>)}
        {band(150, 1, 3, (i, x) => <rect key={i} x={x + 60 * h1(i)} y={ground + 58 + 50 * h1(i + 2)} width={34 + 40 * h1(i + 5)} height={11} rx={5} fill="#dd9540" />)}
      </g>
    </g>
  );
}

/** wall calendar, 860 x 800; crossed = number of days ticked off (fractions animate the last cross) */
export function Calendar({ crossed, day, w = 860 }: { crossed: number; day: number; w?: number }) {
  const cell = 116;
  return (
    <svg width={w} height={(w * 800) / 860} viewBox="0 0 860 800" style={{ overflow: "visible", display: "block" }}>
      <rect x={0} y={24} width={860} height={776} rx={54} fill="#d5d9e1" /><rect x={0} y={24} width={860} height={758} rx={54} fill="#fff" />
      <path d="M0 210V78a54 54 0 0 1 54 -54h752a54 54 0 0 1 54 54v132z" fill={RED} /><rect x={0} y={198} width={860} height={12} fill="#c91f33" />
      {[150, 430, 710].map((x) => <g key={x}><rect x={x - 17} y={-12} width={34} height={84} rx={17} fill="#23262d" /><rect x={x - 8} y={-4} width={9} height={60} rx={4} fill="#626977" /></g>)}
      <text x={430} y={172} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={112} letterSpacing={-6} fill="#fff">Day {day}</text>
      {Array.from({ length: 28 }, (_, i) => {
        const x = 24 + (i % 7) * cell;
        const y = 236 + Math.floor(i / 7) * 134;
        const k = Math.max(0, Math.min(1, crossed - i));
        const l = 78;
        return (
          <g key={i}>
            <rect x={x + 5} y={y} width={cell - 10} height={120} rx={22} fill={k > 0 ? "#ffe3e6" : "#eff1f5"} /><text x={x + cell / 2} y={y + 80} textAnchor="middle" fontFamily="Geist" fontWeight={800} fontSize={54} letterSpacing={-2} fill={k > 0 ? "#eda9b1" : "#9aa1ac"}>{i + 1}</text>
            {k > 0 && <g stroke={RED} strokeWidth={17} strokeLinecap="round"><path d={`M${x + 20} ${y + 21}l${l * Math.min(1, k * 2)} ${l * Math.min(1, k * 2)}`} />{k > 0.5 && <path d={`M${x + 20 + l} ${y + 21}l${-l * (k * 2 - 1)} ${l * (k * 2 - 1)}`} />}</g>}
          </g>
        );
      })}
    </svg>
  );
}

/** dark editor window full of code, bottom centre at 0,0; 300 x 270 */
export const CODE = [["#ff7ab6", 60, "#8ad4ff", 110], ["#ffd76a", 90, "#c9ccd2", 70], ["#8ad4ff", 50, "#a6ff4d", 130], ["#ff7ab6", 80, "#c9ccd2", 60], ["#c9ccd2", 120, "#ffd76a", 50], ["#a6ff4d", 60, "#8ad4ff", 90]] as [string, number, string, number][];
export function CodeWall() {
  return (
    <g>
      <rect x={-160} y={-290} width={320} height={290} rx={26} fill="#1c1f26" /><path d="M-160 -236v-28a26 26 0 0 1 26 -26h268a26 26 0 0 1 26 26v28z" fill="#2c313b" />
      {[-132, -106, -80].map((x, i) => <circle key={x} cx={x} cy={-263} r={8} fill={["#ff5f57", "#febc2e", "#28c840"][i]} />)}
      {CODE.map(([a, w1, b, w2], i) => <g key={i}><rect x={-136 + (i % 3) * 18} y={-214 + i * 33} width={w1} height={17} rx={8} fill={a} /><rect x={-124 + (i % 3) * 18 + w1} y={-214 + i * 33} width={w2} height={17} rx={8} fill={b} /></g>)}
    </g>
  );
}
