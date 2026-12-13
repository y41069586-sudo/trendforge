import { ActionPill } from "@/components/ui/ActionPill";
import { DemoBadge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { userGames } from "@/lib/mock/games";
import Image from "next/image";
import { LiveDataBadge } from "@/components/ui/Badge";
import { GameIcon } from "@/components/ui/GameIcon";
import { latest, TRENDS_TAKEN_AT, trendRisers } from "@/lib/data/trends";
import { displayName, genreLabel } from "@/lib/roblox/format";
import { cn, formatNumber, formatPercent, formatStand } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 1 · Trend erkennen                                                  */
/* ------------------------------------------------------------------ */
export function ScanVisual() {
  // The #3 riser is the one the hero prompt refers to.
  const focus = trendRisers.find((r) => r.rank_now === 3 && r.mechanic) ?? trendRisers.find((r) => r.mechanic) ?? trendRisers[0];
  const rows = trendRisers.slice(0, 6);
  const max = Math.max(...rows.map((r) => latest(r).playing));

  return (
    <Panel title="Trend-Scanner · Roblox Up-and-Coming" meta={<LiveDataBadge takenAt={TRENDS_TAKEN_AT} compact />}>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        {/* Focus game: official page image + analysed mechanic */}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
            {focus.game.thumbnail_urls[0] && <Image src={focus.game.thumbnail_urls[0]} alt={`Vorschaubild von ${focus.game.name}`} fill unoptimized sizes="(min-width: 1024px) 280px, 90vw" className="object-cover" />}
            <span className="absolute top-2 left-2 rounded-md bg-accent px-1.5 py-0.5 text-[12px] font-semibold text-bg tabular-nums">#{focus.rank_now}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <GameIcon src={focus.game.icon_url} name={focus.game.name} size={32} />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-fg">{displayName(focus.game.name)}</p>
                <p className="truncate text-[11.5px] text-muted">
                  {genreLabel(focus.game.genre)} · {formatNumber(latest(focus).playing)} spielen gerade
                </p>
              </div>
            </div>
            {focus.mechanic && (
              <>
                <span className="mt-1 w-fit rounded-md border border-accent/30 bg-accent/[0.07] px-2 py-0.5 text-[12px] font-medium text-accent">{focus.mechanic.mechanic_tag}</span>
                <p className="line-clamp-3 text-[12.5px] leading-relaxed text-muted">{focus.mechanic.core_loop}</p>
              </>
            )}
          </div>
        </div>

        {/* Bar chart: players right now, top 6 of the chart */}
        <figure>
          <figcaption className="mb-3 flex items-baseline justify-between text-[12px] text-muted">
            <span>Spielen gerade · Top 6</span>
            <span className="text-subtle">Stand {formatStand(TRENDS_TAKEN_AT)}</span>
          </figcaption>
          <ul className="flex flex-col gap-2">
            {rows.map((r) => {
              const v = latest(r).playing;
              const isFocus = r.game.universe_id === focus.game.universe_id;
              return (
                <li key={r.game.universe_id} className="grid grid-cols-[1.75rem_1.5rem_minmax(0,7.5rem)_minmax(0,1fr)_4.25rem] items-center gap-2.5 sm:grid-cols-[1.75rem_1.5rem_minmax(0,9rem)_minmax(0,1fr)_4.5rem]">
                  <span className={cn("text-[12px] font-semibold tabular-nums", isFocus ? "text-accent" : "text-muted")}>#{r.rank_now}</span>
                  <GameIcon src={r.game.icon_url} name={r.game.name} size={24} />
                  <span className="truncate text-[12.5px] text-fg" title={r.game.name}>
                    {displayName(r.game.name)}
                  </span>
                  <span className="h-2 overflow-hidden rounded-[1.5px] bg-accent/10">
                    <span className={cn("block h-full origin-left rounded-[1.5px]", isFocus ? "bg-accent" : "bg-accent/55")} style={{ width: `${Math.max(3, (v / max) * 100)}%` }} />
                  </span>
                  <span className="text-right text-[12px] text-fg tabular-nums">{formatNumber(v)}</span>
                </li>
              );
            })}
          </ul>
        </figure>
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
        <div className="rounded-lg border border-accent/20 bg-accent/[0.04] p-4">
          <p className="text-[12px] font-medium text-accent">Vorschlag für {lead.generation.theme}</p>
          <ul className="mt-2.5 flex flex-col gap-1.5 text-[13px] text-fg/85">
            {lead.recommendation?.suggested_changes.map((c) => (
              <li key={c} className="flex gap-2.5">
                <span className="mt-[7px] size-1 shrink-0 rounded-[1.5px] bg-accent" />
                {c}
              </li>
            ))}
          </ul>
          <span className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-[5px] bg-accent px-3.5 text-[12.5px] font-medium text-[#0a0f04]">
            Update generieren <span aria-hidden>→</span>
          </span>
        </div>
      </div>
    </Panel>
  );
}
