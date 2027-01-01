"use server";

import { revalidatePath } from "next/cache";
import { getAccount, isAdmin } from "@/lib/backend/account";
import { connected, rpc, serviceClient } from "@/lib/backend/server";

/** Writes down what an owner decided about a blocked customer. It moves no money and sends no mail. */
export async function settleCase(form: FormData) {
  if (!connected || !isAdmin(await getAccount("en"))) return;
  const text = (name: string) => String(form.get(name) ?? "").trim() || null;
  try {
    await rpc(serviceClient(), "settle_case", { p_case: text("case"), p_ok: form.get("ok") === "1", p_reference: text("reference"), p_note: text("note") });
  } catch (e) {
    // Without a reference or a reason nothing is booked, and the case stays where it is.
    if (!["reference_missing", "note_missing"].includes((e as Error).message)) throw e;
  }
  revalidatePath("/[lang]/dashboard/costs", "page");
}
