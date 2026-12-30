/**
 * Which moments of a game may share one run. A scenario begins with a game
 * nobody has played yet, so every one of them gets a run of its own: after a
 * supper there is no burst pot left to show. Films and stories start earlier
 * still, nothing may happen before them.
 */
export function runsOf<T extends { moment: string }>(moments: T[]): T[][] {
  const runs = new Map<string, T[]>();
  for (const m of moments) {
    const own = m.moment.match(/^(?:act|film):\d+|^(?:hands|played):/)?.[0] ?? "";
    runs.set(own, [...(runs.get(own) ?? []), m]);
  }
  return [...runs.values()];
}
