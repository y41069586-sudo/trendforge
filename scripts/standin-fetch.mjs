// Loaded into the tested website with `node --import`. Sends every request that would leave
// this machine to the stand-in server instead, so the site itself needs no test switches.
const real = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (/^(127\.0\.0\.1|localhost)$/.test(url.hostname)) return real(input, init);
  return real(`${process.env.STANDIN}/${url.hostname}${url.pathname}${url.search}`, input instanceof Request ? input : init);
};

// SIGUSR2 sets the clock to a Monday, 9:05 in Berlin, and back. Only `new Date()` moves.
let shifted = false;
process.on("SIGUSR2", () => {
  shifted = !shifted;
  console.log("clock moved");
});
globalThis.Date = new Proxy(Date, { construct: (D, args) => new D(...(args.length || !shifted ? args : ["2026-12-21T08:05:00Z"])) });
