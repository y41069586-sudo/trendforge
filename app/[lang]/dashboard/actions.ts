"use server";

import { revalidatePath } from "next/cache";
import { mechanics } from "@/lib/data/trends";
import { connected, rpc, userClient } from "@/lib/backend/server";
import { mechanicPrompt } from "@/lib/backend/worker";

/** Codes raised by the database, in words. */
const reasons: Record<string, [en: string, de: string]> = {
  plan_required: ["You need a plan before Risebrick can build.", "Zum Bauen brauchst du einen Plan."],
  adult_required: ["Please confirm that you are 18 or older first.", "Bitte bestätige zuerst, dass du 18 oder älter bist."],
  limit_reached: ["You have used all builds for this month.", "Deine Spiele für diesen Monat sind aufgebraucht."],
  limit_undecided: ["Building is not open for your plan yet.", "Für deinen Plan ist das Bauen noch nicht freigeschaltet."],
};
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

export async function requestBuild(input: { key: string; text: string; title: string; mechanic?: string; de: boolean }): Promise<{ id?: string; error?: string }> {
  const { de } = input;
  const fail = (code: string) => ({ error: (reasons[code] ?? ["That didn’t work. Please try again.", "Das hat nicht geklappt. Bitte versuch es noch einmal."])[de ? 1 : 0] });
  if (!connected || typeof input.text !== "string" || typeof input.key !== "string") return fail("");
  let prompt = input.text.trim().slice(0, 3000);
  let mechanic: string | null = null;
  if (input.mechanic && UUID.test(input.mechanic)) mechanic = input.mechanic;
  else if (input.mechanic) {
    const known = mechanics[de ? "de" : "en"].find((m) => m.id === input.mechanic);
    if (!known) return fail("");
    prompt = mechanicPrompt(known.core_loop, prompt);
  }
  try {
    const id = await rpc<string>(await userClient(), "request_generation", {
      p_key: input.key,
      p_prompt: prompt,
      p_theme: String(input.title).slice(0, 80) || "Roblox",
      p_mechanic: mechanic,
    });
    revalidatePath("/[lang]/dashboard", "layout");
    return { id };
  } catch (e) {
    return fail((e as Error).message);
  }
}

export async function cancelBuild(id: string) {
  if (connected && UUID.test(id)) await rpc(await userClient(), "cancel_generation", { p_id: id });
  revalidatePath("/[lang]/dashboard", "layout");
}

export async function confirmAdult() {
  if (connected) await rpc(await userClient(), "confirm_adult");
  revalidatePath("/[lang]/dashboard", "layout");
}
