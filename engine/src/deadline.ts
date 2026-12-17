import { AsyncLocalStorage } from "node:async_hooks";

export const deadline = new AsyncLocalStorage<() => number>();
export function timeout(limit = 120000) {
  return Math.min(limit, deadline.getStore()?.() ?? limit);
}
