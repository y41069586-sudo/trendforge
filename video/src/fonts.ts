import { continueRender, delayRender, staticFile } from "remotion";

let loaded = false;

/** Loads Geist, Geist Mono, Montserrat (display, used by the ad) Nunito (rounded headlines of the "3 things" video) and Instrument Serif (italic accents of the explainer) from public/fonts before the first frame renders. */
export function loadFonts() {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Loading fonts");
  const faces = [
    // chunky toy letters of the "Stop scripting" short
    new FontFace("Titan One", `url(${staticFile("fonts/titan-one-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }),
    // Archivo with width axis: the stretching headlines of the "Two things" short
    new FontFace("Archivo", `url(${staticFile("fonts/archivo-latin-standard-normal.woff2")}) format("woff2")`, { weight: "100 900", stretch: "62% 125%" }),
    // calm type of the "Keyboard Empire" film
    new FontFace("Instrument Sans", `url(${staticFile("fonts/instrument-sans-variable.woff2")}) format("woff2")`, { weight: "400 700" }),
    new FontFace("Geist", `url(${staticFile("fonts/Geist-Variable.woff2")}) format("woff2")`, { weight: "100 900" }),
    new FontFace("Geist Mono", `url(${staticFile("fonts/GeistMono-Variable.woff2")}) format("woff2")`, { weight: "100 900" }),
    ...([800, 900] as const).map(
      (w) => new FontFace("Nunito", `url(${staticFile(`fonts/nunito-latin-${w}-normal.woff2`)}) format("woff2")`, { weight: String(w) }),
    ),
    new FontFace("Instrument Serif", `url(${staticFile("fonts/instrument-serif-latin-400-italic.woff2")}) format("woff2")`, { weight: "400", style: "italic" }),
    new FontFace("Instrument Serif", `url(${staticFile("fonts/instrument-serif-latin-400-normal.woff2")}) format("woff2")`, { weight: "400", style: "normal" }),
    ...([700, 800, 900] as const).map(
      (w) => new FontFace("Montserrat", `url(${staticFile(`fonts/montserrat-latin-${w}-normal.woff2`)}) format("woff2")`, { weight: String(w) }),
    ),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((loadedFaces) => {
      loadedFaces.forEach((f) => document.fonts.add(f));
      continueRender(handle);
    })
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
}
