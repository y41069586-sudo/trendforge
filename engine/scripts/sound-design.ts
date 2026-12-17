// Original mono PCM source material for owner review. No audio samples, network or asset IDs.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = "out/audio";
mkdirSync(dir, { recursive: true });
const rate = 44100,
  tau = Math.PI * 2;
let seed = 117;
const noise = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
const sine = (hz: number, t: number) => Math.sin(tau * hz * t);
function render(
  name: string,
  duration: number,
  peak: number,
  signal: (t: number) => number,
) {
  const n = Math.round(duration * rate);
  const samples = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    samples[i] = signal(t) * Math.min(t * 90, (duration - t) * 25, 1);
    max = Math.max(max, Math.abs(samples[i]));
  }
  const file = Buffer.alloc(44 + 2 * n);
  file.write("RIFF");
  file.writeUInt32LE(file.length - 8, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    file.writeInt16LE(
      Math.round((32767 * peak * samples[i]) / max),
      44 + i * 2,
    );
  writeFileSync(join(dir, name + ".wav"), file);
}
let air = 0;
render("WardAir", 12, 0.21, (t) => {
  air = air * 0.98 + noise() * 0.02;
  const hum = 0.16 * sine(60, t) + 0.05 * sine(120, t) + 0.02 * sine(181, t);
  const beat = t % 3;
  const pulse = Math.exp(-beat * 8) * sine(233, t) * 0.08;
  return (air + hum) * (0.65 + 0.18 * sine(1 / 12, t)) + pulse;
});
let phase = 0;
render("Scream", 1.3, 0.45, (t) => {
  const pitch =
    230 +
    515 * (1 - Math.exp(-22 * t)) * Math.exp(-1.3 * t) +
    17 * sine(6, t) +
    noise() * 10;
  phase += (tau * pitch) / rate;
  const envelope = (1 - Math.exp(-38 * t)) * Math.exp(-2.6 * t);
  const voice =
    Math.sin(phase) +
    0.6 * Math.sin(phase * 2) +
    0.38 * Math.sin(phase * 3) +
    0.27 * Math.sin(phase * 5);
  return (
    (Math.tanh(voice * 1.35) +
      noise() * 0.17 +
      Math.sin(phase * 1.027) * 0.36) *
    envelope
  );
});
// Bundle local review material only. No asset upload or remote IDs.
const { default: sharp } = await import("sharp");
await sharp("assets/mask.svg")
  .resize(1600, 900)
  .png()
  .toFile(join(dir, "Mask.png"));
