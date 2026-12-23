import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import type { Answers } from "./interview.ts";
import { prepare } from "./prepare.ts";

/** Asks the open questions of an idea in the terminal, one after the other. */
export async function askBack(
  prompt: string,
  given: Answers | undefined,
  most = Infinity,
): Promise<Answers> {
  const io = createInterface({ input: process.stdin, output: process.stdout });
  const answers = { ...given };
  const skip = new Set(Object.keys(answers));
  for (let asked = 0; asked < most; asked++) {
    // An answer can open the next question.
    const { questions } = await prepare(prompt, {
      answers,
      dir: fileURLToPath(new URL("../skills/studies/", import.meta.url)),
    });
    const q = questions.find((x) => !skip.has(x.id));
    if (!q) break;
    skip.add(q.id);
    const line = await io.question(
      `\n${q.ask}\n  ${q.why}\n${q.options.map((o, i) => `  ${i + 1}  ${o.label}${o.hits ? ` (${o.hits})` : ""}`).join("\n")}\n  ${q.own}\n> `,
    );
    const picks = line
      .split(/[\s,]+/)
      .flatMap((n) => (/^\d+$/.test(n) ? (q.options[+n - 1]?.id ?? []) : []));
    if (picks.length) answers[q.id] = { picks: q.many ? picks : [picks[0]] };
    else if (line.trim()) answers[q.id] = { own: line };
  }
  io.close();
  return answers;
}
