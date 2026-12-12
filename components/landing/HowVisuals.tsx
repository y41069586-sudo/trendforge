import { AreaChart } from "@/components/ui/AreaChart";
import { ActionPill } from "@/components/ui/ActionPill";
import { DemoBadge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { userGames } from "@/lib/mock/games";
import { trendRisers } from "@/lib/mock/trends";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 1 · Trend erkennen                                                  */
/* ------------------------------------------------------------------ */
export function ScanVisual() {
  const top = trendRisers[0];
  const values = top.snapshots.map((s) => s.playing);
  const labels = top.snapshots.map((_, i) => (i === top.snapshots.length - 1 ? "jetzt" : `vor ${(top.snapshots.length - 1 - i) * 3} h`));
  const rows = trendRisers.slice(0, 4);
  const maxScore = Math.max(...rows.map((r) => r.score));

  return (
    <Panel title="Trend-Scanner" meta={<DemoBadge />}>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] text-muted">Top-Aufsteiger · 72 h</p>
            <p className="mt-1 text-lg font-semibold tracking-[-0.02em] text-fg">{top.game.name}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tracking-tight text-accent">{formatPercent(top.growth_72h)}</p>
            <p className="text-[11.5px] text-subtle">CCU-Wachstum</p>
          </div>
        </div>
        <AreaChart values={values} labels={labels} height={130} title={`CCU ${top.game.name}, letzte 72 Stunden`} />
        <ul className="flex flex-col">
          {rows.map((r, i) => (
            <li key={r.game.universe_id} className={cn("grid grid-cols-[2.5rem_minmax(0,1fr)_6rem] items-center gap-3 border-t border-line py-2.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_9rem]", i === 0 && "")}>
              <span className="text-sm font-semibold text-fg tabular-nums">#{r.rank_now}</span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] text-fg">{r.game.name}</span>
                <span className="block truncate text-[11.5px] text-muted">{r.mechanic?.mechanic_tag}</span>
              </span>
              <span className="flex items-center gap-2.5">
                {/* Score meter: fill = accent, track = lighter step of the same hue */}
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/10">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.score / maxScore) * 100}%` }} />
                </span>
                <span className="w-8 text-right text-[12px] text-muted tabular-nums">{r.score}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Spiel generieren                                                */
/* ------------------------------------------------------------------ */
const CODE = `local Dropper = {}
Dropper.__index = Dropper

function Dropper.new(plot, config)
	local self = setmetatable({}, Dropper)
	self.plot = plot
	self.rate = config.rate or 1.5
	self.value = config.value or 5
	return self
end

function Dropper:spawn()
	local ore = Instance.new("Part")
	ore.Size = Vector3.new(1, 1, 1)
	ore:SetAttribute("Value", self.value)
	ore.Parent = self.plot.Drops
end

return Dropper`;

const KW = new Set(["local", "function", "return", "end", "or", "and", "if", "then", "self"]);

function highlight(line: string) {
  const out: React.ReactNode[] = [];
  const re = /("[^"]*")|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line))) {
    const [tok, str, num, word] = m;
    if (str) out.push(<span key={k++} className="text-accent">{tok}</span>);
    else if (num) out.push(<span key={k++} className="text-warn">{tok}</span>);
    else if (word && KW.has(word)) out.push(<span key={k++} className="text-accent-2">{tok}</span>);
    else if (word && /^[A-Z]/.test(word)) out.push(<span key={k++} className="text-info">{tok}</span>);
    else out.push(<span key={k++}>{tok}</span>);
  }
  return out;
}

const TREE: Array<{ name: string; depth: number; folder?: boolean; active?: boolean }> = [
  { name: "Workspace", depth: 0, folder: true },
  { name: "Plots", depth: 1, folder: true },
  { name: "ServerScriptService", depth: 0, folder: true },
  { name: "TycoonService", depth: 1 },
  { name: "ReplicatedStorage", depth: 0, folder: true },
  { name: "Dropper", depth: 1, active: true },
  { name: "Conveyor", depth: 1 },
  { name: "StarterGui", depth: 0, folder: true },
  { name: "HUD", depth: 1 },
];

export function CodeVisual() {
  const lines = CODE.split("\n");
  return (
    <Panel title="ReplicatedStorage / Dropper.lua" meta={<DemoBadge label="Beispiel" />}>
      <div className="grid sm:grid-cols-[11rem_minmax(0,1fr)]">
        <ul className="hidden flex-col gap-0.5 border-r border-line py-3 text-[12px] sm:flex">
          {TREE.map((n) => (
            <li
              key={n.name}
              className={cn("flex items-center gap-2 px-3 py-1", n.active ? "bg-accent/[0.08] text-fg" : "text-muted")}
              style={{ paddingLeft: 12 + n.depth * 14 }}
            >
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-[3px]", n.folder ? "border border-white/25" : n.active ? "bg-accent" : "bg-white/20")} />
              <span className="truncate">{n.name}</span>
            </li>
          ))}
        </ul>
        <RevealGroup as="ol" stagger={0.045} className="overflow-hidden py-4 font-mono text-[11.5px] leading-[1.75] text-fg/85 sm:text-[12px]">
          {lines.map((l, i) => (
            <RevealItem as="li" key={i} className="flex gap-4 px-4 whitespace-pre">
              <span className="w-4 shrink-0 text-right text-subtle/70 select-none">{i + 1}</span>
              <span>{l ? highlight(l.replace(/\t/g, "  ")) : " "}</span>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line bg-white/[0.015] px-4 py-2.5 text-[11.5px]">
        <span className="flex items-center gap-1.5 text-accent">
          <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          luau-analyze: 0 Fehler
        </span>
        <span className="text-muted">.rbxlx + Rojo-Projekt</span>
        <span className="ml-auto text-subtle">Nur Mechanik übernommen, kein fremder Code</span>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Wöchentlich optimieren                                          */
/* ------------------------------------------------------------------ */
export function ReportVisual() {
  const lead = userGames[0];
  return (
    <Panel title="Wochenreport · Woche ab 07. Dez." meta={<DemoBadge />}>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <p className="text-[12px] text-muted">Montag, 09:00 · 3 Spiele bewertet</p>
        <ul className="flex flex-col">
          {userGames.map((g) => {
            const v = g.snapshots.map((s) => s.playing);
            const delta = v[v.length - 1] / v[0] - 1;
            const action = g.recommendation?.action ?? "keep";
            return (
              <li key={g.game.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line py-3 sm:grid-cols-[minmax(0,1fr)_88px_4.5rem_auto]">
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium text-fg">{g.generation.theme}</span>
                  <span className="block truncate text-[11.5px] text-muted">{g.mechanic_tag}</span>
                </span>
                <Sparkline id={`rep-${g.game.id}`} values={v} width={88} height={28} tone={action === "kill" ? "danger" : action === "keep" ? "info" : "accent"} surface="#0a0c0f" className="hidden sm:block" />
                <span className="hidden text-right sm:block">
                  <span className="block text-[13px] font-medium text-fg tabular-nums">{formatNumber(v[v.length - 1])}</span>
                  <span className={cn("block text-[11px] tabular-nums", delta >= 0 ? "text-accent" : "text-danger")}>{formatPercent(delta)}</span>
                </span>
                <ActionPill action={action} />
              </li>
            );
          })}
        </ul>
        <div className="rounded-xl border border-accent/20 bg-accent/[0.04] p-4">
          <p className="text-[12px] font-medium text-accent">Vorschlag für {lead.generation.theme}</p>
          <ul className="mt-2.5 flex flex-col gap-1.5 text-[13px] text-fg/85">
            {lead.recommendation?.suggested_changes.map((c) => (
              <li key={c} className="flex gap-2.5">
                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-accent" />
                {c}
              </li>
            ))}
          </ul>
          <span className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[12.5px] font-medium text-[#0a0f04]">
            Update generieren <span aria-hidden>→</span>
          </span>
        </div>
      </div>
    </Panel>
  );
}
