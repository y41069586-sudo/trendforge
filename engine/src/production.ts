// Abstract transactions only: no inferred prices or timings are measurements.
type Stock = {
  stock: number;
  coins: number;
  staff: number;
  expansions: number;
};
export function probeProduction(
  ids: string[],
  prices = { sale: 4, hire: 8, expand: 12 },
  limit = 2048,
) {
  const has = (id: string) => ids.includes(id);
  if (!has("produce") && !has("orders")) return;
  for (const v of [prices.sale, prices.hire, prices.expand, limit])
    if (!Number.isSafeInteger(v) || v < 0 || v > 10000)
      throw Error("Invalid production bound");
  const source = has("catch") ? "catch" : has("produce") ? "produce" : "source";
  const sale = has("orders") ? "serve" : "sell";
  const initial: Stock = { stock: 0, coins: 0, staff: 0, expansions: 0 };
  const actions = [
    {
      id: source,
      run: (s: Stock) => (s.stock < 2 ? { ...s, stock: s.stock + 1 } : null),
    },
    {
      id: sale,
      run: (s: Stock) =>
        s.stock > 0
          ? { ...s, stock: s.stock - 1, coins: s.coins + prices.sale }
          : null,
    },
    ...(has("hire")
      ? [
          {
            id: "hire",
            run: (s: Stock) =>
              !s.staff && s.coins >= prices.hire
                ? { ...s, coins: s.coins - prices.hire, staff: 1 }
                : null,
          },
        ]
      : []),
    ...(has("grow")
      ? [
          {
            id: "expand",
            run: (s: Stock) =>
              !s.expansions && s.coins >= prices.expand
                ? { ...s, coins: s.coins - prices.expand, expansions: 1 }
                : null,
          },
        ]
      : []),
  ];
  // Breadth first, with parent pointers instead of copying paths on every edge.
  const queue = [{ s: initial, parent: -1, action: "start" }];
  const seen = new Set([JSON.stringify(initial)]);
  const assumptions = { prices, source, sale, stockLimit: 2, start: initial };
  for (let i = 0; i < queue.length && i < limit; i++) {
    const { s } = queue[i];
    if (
      (!has("hire") || s.staff) &&
      (!has("grow") || s.expansions) &&
      (s.coins || s.staff || s.expansions)
    ) {
      const path = [];
      for (let j = i; j >= 0; j = queue[j].parent)
        path.push({ action: queue[j].action, state: queue[j].s });
      return {
        assumptions,
        result: "reachable",
        visited: i + 1,
        path: path.reverse(),
      };
    }
    for (const a of actions) {
      const next = a.run(s);
      if (!next || seen.has(JSON.stringify(next))) continue;
      seen.add(JSON.stringify(next));
      queue.push({ s: next, action: a.id, parent: i });
    }
  }
  return {
    assumptions,
    result: queue.length > limit ? "inconclusive" : "unreachable",
    visited: Math.min(limit, queue.length),
    path: [],
  };
}
