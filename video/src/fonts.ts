import { continueRender, delayRender, staticFile } from "remotion";

let loaded = false;

/** Loads Geist + Geist Mono from public/fonts before the first frame renders. */
export function loadFonts() {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Loading Geist fonts");
  const faces = [
    new FontFace("Geist", `url(${staticFile("fonts/Geist-Variable.woff2")}) format("woff2")`, { weight: "100 900" }),
    new FontFace("Geist Mono", `url(${staticFile("fonts/GeistMono-Variable.woff2")}) format("woff2")`, { weight: "100 900" }),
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
