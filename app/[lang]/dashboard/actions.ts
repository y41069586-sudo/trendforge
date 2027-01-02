"use server";

import { revalidatePath } from "next/cache";
import { mechanics, trendingRisers, trendRisers } from "@/lib/data/trends";
import { getAccount } from "@/lib/backend/account";
import { lookAround, lookAtGame, type Looked } from "@/lib/backend/look";
import { connected, rpc, serviceClient, userClient } from "@/lib/backend/server";
import { tooClose } from "@/lib/backend/similar";
import { mechanicPrompt } from "@/lib/backend/worker";
import { accessToken, disconnect, robloxOpen, settleUpload, uploadPlace } from "@/lib/roblox/cloud";
import { fetchGameDetails } from "@/lib/roblox/endpoints";
import { longestIdea } from "@/lib/config";
import type { Fault, TalkAnswer } from "@/lib/types";

/** Codes raised by the database, in words. */
const reasons: Record<string, [en: string, de: string]> = {
  plan_required: ["You need a plan before Risebrick can build.", "Zum Bauen brauchst du einen Plan."],
  adult_required: ["Please confirm that you are 18 or older first.", "Bitte bestätige zuerst, dass du 18 oder älter bist."],
  limit_reached: ["You have used all builds for this month.", "Deine Spiele für diesen Monat sind aufgebraucht."],
  not_ready: ["This build has no finished game.", "Zu diesem Bau gibt es kein fertiges Spiel."],
  not_connected: ["Roblox is no longer connected. Please connect it again.", "Roblox ist nicht mehr verbunden. Bitte verbinde es noch einmal."],
  not_granted: ["Roblox didn’t allow this. Connect Roblox again and tick this game.", "Roblox hat das nicht erlaubt. Verbinde Roblox neu und wähle dieses Spiel aus."],
  no_slot: ["All game slots of your plan are taken. Pause a game first.", "Alle Plätze deines Plans sind belegt. Pausiere zuerst ein Spiel."],
  busy: ["Something is already being uploaded to this game. Wait a moment.", "Auf dieses Spiel wird gerade schon etwas hochgeladen. Warte kurz."],
  payment_disputed: ["One of your payments is being disputed. Building opens again when that is settled.", "Eine deiner Zahlungen wird gerade angefochten. Sobald das geklärt ist, kannst du wieder bauen."],
  credits_unconfirmed: ["Choose how many credits this build may use.", "Wähle, wie viele Credits dieser Bau nutzen darf."],
  credits_too_few: ["That is less than a build needs. Allow a few more credits.", "Das ist weniger, als ein Bau braucht. Erlaube ein paar Credits mehr."],
  credits_too_many: ["That is more than one build may use.", "Das ist mehr, als ein Bau nutzen darf."],
  credits_short: ["You don’t have that many credits left.", "So viele Credits hast du nicht mehr."],
  blocked_by_us: [
    "Builds of yours failed because of us, and that used up what we may spend on your month. Your credits are still there. On the Subscription page you choose what happens with them.",
    "Bauten von dir sind an uns gescheitert, und damit ist aufgebraucht, was wir in deinem Monat ausgeben dürfen. Deine Credits sind noch da. Unter Abo wählst du, was damit passiert.",
  ],
  limit_undecided: ["Building is not open for your plan yet.", "Für deinen Plan ist das Bauen noch nicht freigeschaltet."],
};
const say = (code: string, de: boolean) => (reasons[code] ?? ["That didn’t work. Please try again.", "Das hat nicht geklappt. Bitte versuch es noch einmal."])[de ? 1 : 0];
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** What real games of this kind do. Helps to ask better, so a page that does not answer changes nothing. */
export async function look(input: { idea: string; universe?: number }): Promise<Looked | null> {
  try {
    if (input.universe) return Number.isSafeInteger(input.universe) && input.universe > 0 ? await lookAtGame(input.universe) : null;
    return typeof input.idea === "string" ? await lookAround(input.idea.slice(0, 2000)) : null;
  } catch {
    return null;
  }
}

export async function requestBuild(input: { key: string; text: string; title: string; mechanic?: string; update?: string; build?: string; credits?: number; de: boolean }): Promise<{ id?: string; error?: string }> {
  const { de } = input;
  const fail = (code: string) => ({ error: say(code, de) });
  if (!connected || typeof input.text !== "string" || typeof input.key !== "string") return fail("");
  let prompt = input.text.trim().slice(0, longestIdea);
  let mechanic: string | null = null;
  if (input.mechanic && UUID.test(input.mechanic)) mechanic = input.mechanic;
  else if (input.mechanic) {
    const known = mechanics[de ? "de" : "en"].find((m) => m.id === input.mechanic);
    if (!known) return fail("");
    prompt = mechanicPrompt(known.core_loop, prompt);
  }
  try {
    const db = await userClient();
    // A change to a game of this customer. The row policy shows nobody else's.
    let from: string | null = null;
    if (input.update && UUID.test(input.update)) {
      const { data } = await db.from("user_games").select("generation_id").eq("id", input.update).maybeSingle();
      from = (data?.generation_id as string | null) ?? null;
    }
    // Going on with a build of theirs. Without a new wish it is the same order again.
    if (input.build && UUID.test(input.build)) {
      const { data } = await db.from("generations").select("id, prompt, mechanic_id").eq("id", input.build).maybeSingle();
      if (!data) return fail("not_ready");
      from = data.id as string;
      prompt ||= data.prompt as string;
    }
    // Said before they wait for a build that would be stopped at once. The limit itself is in open_call.
    const fault = await rpc<Fault | null>(db, "my_fault");
    if (fault?.blocked && Number(input.credits) > fault.usable) return fail("blocked_by_us");
    const id = await rpc<string>(db, "request_generation", {
      p_key: input.key,
      p_prompt: prompt,
      p_theme: String(input.title).slice(0, 80) || "Roblox",
      p_mechanic: mechanic,
      p_based_on: from,
      // The most this may cost them. The database takes nothing without a number.
      p_credits: Number.isSafeInteger(input.credits) ? input.credits : null,
    });
    revalidatePath("/[lang]/dashboard", "layout");
    return { id };
  } catch (e) {
    return fail((e as Error).message);
  }
}

/** What the customer answered while the build waits. False when that round is over. */
export async function answerBuild(id: string, round: number, answer: TalkAnswer): Promise<boolean> {
  if (!connected || !UUID.test(id) || !Number.isSafeInteger(round)) return false;
  return rpc<boolean>(await userClient(), "answer_build", { p_id: id, p_round: round, p_answer: answer });
}

export async function cancelBuild(id: string) {
  if (connected && UUID.test(id)) await rpc(await userClient(), "cancel_generation", { p_id: id });
  revalidatePath("/[lang]/dashboard", "layout");
}

export async function confirmAdult() {
  if (connected) await rpc(await userClient(), "confirm_adult");
  revalidatePath("/[lang]/dashboard", "layout");
}

/** Pausing frees a slot of the plan. The game stays online at Roblox. */
export async function setGameLive(id: string, live: boolean, de: boolean): Promise<{ error?: string }> {
  if (!connected || !UUID.test(id)) return {};
  try {
    await rpc(await userClient(), "set_game_live", { p_id: id, p_live: live });
  } catch (e) {
    return { error: say((e as Error).message, de) };
  }
  revalidatePath("/[lang]/dashboard", "layout");
  return {};
}

export async function disconnectRoblox(form: FormData) {
  if (connected && robloxOpen) await disconnect((await getAccount(form.get("locale") === "de" ? "de" : "en")).id);
  revalidatePath("/[lang]/dashboard", "layout");
}

/** Titles of the charts, so nobody publishes under the name of a hit. */
async function chartNames(): Promise<string[]> {
  const { data } = await serviceClient().from("trend_games").select("name").limit(1000);
  return [...(data ?? []).map((g) => g.name as string), ...trendRisers.en.map((r) => r.game.name), ...trendingRisers.en.map((r) => r.game.name)];
}

/** Uploads a checked game into a place the customer chose. Returns the upload to watch. */
export async function publishBuild(input: { build: string; universe: number; played: boolean; de: boolean }): Promise<{ id?: string; error?: string }> {
  const { build, universe, de } = input;
  if (!connected || !robloxOpen || !UUID.test(build) || !Number.isSafeInteger(universe)) return { error: say("", de) };
  if (input.played !== true) return { error: de ? "Spiel dein Spiel zuerst selbst." : "Play your game yourself first." };
  const { id: user } = await getAccount(de ? "de" : "en");
  const db = serviceClient();
  let upload: string | null = null;
  try {
    const token = await accessToken(user);
    // Name and place come from Roblox, never from the browser.
    const [game] = await fetchGameDetails([universe]);
    if (!game) return { error: de ? "Roblox zeigt dieses Spiel gerade nicht an. Versuch es gleich noch einmal." : "Roblox doesn’t show this game right now. Try again in a moment." };
    const taken = tooClose(game.name, await chartNames());
    if (taken) return { error: de ? `Der Name „${game.name}“ ist zu nah an „${taken}“. Gib deinem Spiel auf Roblox einen eigenen Namen.` : `The name “${game.name}” is too close to “${taken}”. Give your game its own name on Roblox.` };
    upload = await rpc<string>(db, "begin_publication", { p_user: user, p_generation: build, p_universe: universe, p_place: game.rootPlaceId, p_name: game.name });
    const { data: row } = await db.from("generations").select("rbxlx_path").eq("id", build).eq("user_id", user).single();
    const { data: file } = await db.storage.from("builds").download(row!.rbxlx_path);
    if (!file) throw new Error("not_ready");
    const operation = await uploadPlace(token, game.rootPlaceId, file);
    await db.from("publications").update({ operation }).eq("id", upload);
    return { id: upload };
  } catch (e) {
    if (upload) await rpc(db, "finish_publication", { p_id: upload, p_ok: false });
    const code = (e as Error).message;
    if (!reasons[code]) console.error("[publish]", code);
    return { error: say(code, de) };
  }
}

/** Asks Roblox how an upload is doing and closes it once. */
export async function publishState(id: string): Promise<"pending" | "done" | "failed"> {
  if (!connected || !robloxOpen || !UUID.test(id)) return "failed";
  const { id: user } = await getAccount("en");
  const db = serviceClient();
  const { data } = await db.from("publications").select("operation, status").eq("id", id).eq("user_id", user).maybeSingle();
  if (!data) return "failed";
  if (data.status !== "pending" || !data.operation) return data.status;
  const state = await settleUpload(user, id, data.operation);
  if (state !== "pending") revalidatePath("/[lang]/dashboard", "layout");
  return state;
}
