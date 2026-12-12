import type { PipelineStepDef } from "@/lib/types";

export const PIPELINE_STEPS: PipelineStepDef[] = [
  { id: "trend", label: "Trend analysiert" },
  { id: "mechanic", label: "Mechanik erkannt" },
  { id: "scripts", label: "Skripte generiert" },
  { id: "publish", label: "In Roblox veröffentlicht" },
];
