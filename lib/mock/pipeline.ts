import { localized } from "@/lib/language";
import type { PipelineStepDef } from "@/lib/types";

export const PIPELINE_STEPS = localized((de): PipelineStepDef[] => ([
  { id: "trend", label: (de ? "Trend analysiert" : "Trend analyzed") },
  { id: "mechanic", label: (de ? "Mechanik erkannt" : "Mechanic identified") },
  { id: "scripts", label: (de ? "Skripte generiert" : "Scripts generated") },
  { id: "publish", label: (de ? "In Roblox veröffentlicht" : "Published to Roblox") },
]));
