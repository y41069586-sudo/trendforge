/**
 * Whoever answers cannot count letters. A finding that names the length it got
 * saves a whole round trip in which somebody shortens too little.
 */
import { z } from "zod";

z.config({
  customError: (issue) => {
    const size =
      typeof issue.input === "string" || Array.isArray(issue.input)
        ? issue.input.length
        : undefined;
    if (size === undefined) return undefined;
    const what = typeof issue.input === "string" ? "characters" : "entries";
    if (issue.code === "too_big")
      return `Too big: has ${size} ${what}, at most ${issue.maximum}`;
    if (issue.code === "too_small")
      return `Too small: has ${size} ${what}, at least ${issue.minimum}`;
    return undefined;
  },
});
