#!/usr/bin/env node
/**
 * Generate the voiceover for a variant with ElevenLabs Text-to-Speech
 * (endpoint "with-timestamps") and derive word-level captions from the
 * character alignment. Writes the files to public/voiceover/ and adds their
 * paths to the variant JSON.
 *
 *   ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=... npm run voiceover -- variants/space-tycoon.json
 *
 * Optional: ELEVENLABS_MODEL_ID (default eleven_multilingual_v2).
 * The key is read from the environment only; never commit it.
 *
 * NOTE: written against the documented API; not yet run against a real key.
 * Check https://elevenlabs.io/docs/api-reference/text-to-speech before relying on it.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";

const file = process.argv[2];
const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice, ELEVENLABS_MODEL_ID: model = "eleven_multilingual_v2" } = process.env;
if (!file || !key || !voice) {
  console.error("Usage: ELEVENLABS_API_KEY=… ELEVENLABS_VOICE_ID=… npm run voiceover -- <variant.json>");
  process.exit(1);
}

const variant = JSON.parse(readFileSync(file, "utf8"));
const text = (variant.voiceoverScript ?? "").trim();
if (!text) {
  console.error("voiceoverScript is empty in", file);
  process.exit(1);
}

const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": key, "Content-Type": "application/json" },
  body: JSON.stringify({ text, model_id: model }),
});
if (!res.ok) {
  console.error(`ElevenLabs error ${res.status}: ${await res.text()}`);
  process.exit(1);
}
const data = await res.json();
const align = data.alignment ?? data.normalized_alignment;
if (!data.audio_base64 || !align) {
  console.error("Unexpected response: missing audio_base64 or alignment");
  process.exit(1);
}

// Characters → words (Remotion Caption format: words after the first carry a leading space)
const captions = [];
let word = null;
align.characters.forEach((ch, i) => {
  const start = align.character_start_times_seconds[i] * 1000;
  const end = align.character_end_times_seconds[i] * 1000;
  if (/\s/.test(ch)) {
    if (word) captions.push(word);
    word = null;
    return;
  }
  if (!word) word = { text: (captions.length ? " " : "") + ch, startMs: start, endMs: end, timestampMs: null, confidence: null };
  else {
    word.text += ch;
    word.endMs = end;
  }
});
if (word) captions.push(word);
captions.forEach((c) => (c.timestampMs = (c.startMs + c.endMs) / 2));

const name = basename(file).replace(/\.json$/, "");
mkdirSync("public/voiceover", { recursive: true });
writeFileSync(`public/voiceover/${name}.mp3`, Buffer.from(data.audio_base64, "base64"));
writeFileSync(`public/voiceover/${name}.json`, JSON.stringify(captions, null, 2));
variant.voiceoverAudio = `voiceover/${name}.mp3`;
variant.voiceoverCaptions = `voiceover/${name}.json`;
writeFileSync(file, JSON.stringify(variant, null, 2) + "\n");

const lengthS = (captions.at(-1)?.endMs ?? 0) / 1000;
console.log(`✓ ${captions.length} words, ${lengthS.toFixed(1)} s → public/voiceover/${name}.mp3/.json`);
if (lengthS > 15.5) console.warn("⚠ Voiceover is longer than ~15.5 s and will run into the end card (video is 18 s).");
