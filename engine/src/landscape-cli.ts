import { parseArgs } from "node:util";
import { writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { landscape } from "./landscape.ts";
import { writeProject } from "./build.ts";
import { runGates } from "./gates.ts";
const { values } = parseArgs({
  options: {
    layout: { type: "string" },
    architecture: { type: "string" },
    brief: { type: "string" },
    natural: { type: "boolean" },
    buildings: { type: "string" },
    seed: { type: "string" },
    columns: { type: "string" },
    rows: { type: "string" },
    plots: { type: "string" },
    loops: { type: "string" },
    relief: { type: "string" },
    style: { type: "string" },
  },
});
const spec = landscape(
  Object.fromEntries(
    Object.entries(values).map(([k, v]) => [
      k,
      k === "layout" ||
      k === "architecture" ||
      k === "brief" ||
      k === "style" ||
      k === "natural"
        ? v
        : Number(v),
    ]),
  ),
);
mkdirSync("out", { recursive: true });
const dir = mkdtempSync("out/landscape-");
const save = (name: string, data: unknown) =>
  writeFileSync(dir + "/" + name + ".json", JSON.stringify(data, null, 2));
save("spec", spec);
const build = writeProject(spec, dir + "/project");
const gates = runGates(build);
const ok = gates.every((g) => g.ok) && gates.some((g) => g.gate === "luau-lsp");
save("report", { gates, ok, studio: "ungesehen", usd: 0, publishable: false });
console.log(
  dir,
  ok ? "local-pass" : "incomplete",
  spec.world!.rooms.length,
  "nodes",
  spec.world!.links.length,
  "links",
);
if (!ok) {
  console.error(
    gates.filter((g) => !g.ok),
    gates.map((g) => g.gate),
  );
  process.exitCode = 1;
}
