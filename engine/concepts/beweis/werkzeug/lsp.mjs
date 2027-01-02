import {pathToFileURL} from "url";
const g=await import(pathToFileURL("/home/user/trendforge/engine/src/gates.ts").href);
const f=Object.entries(g).find(([k])=>/type|lsp/i.test(k)); console.log(f?.[0]); const r=await f[1](process.argv[2],"src"); console.log(r.ok,(r.findings||[]).slice(0,12).join("\n"));
