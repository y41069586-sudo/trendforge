import { addToWaitlist } from "@/lib/email/resend";
import { readConfirmToken } from "@/lib/email/token";

/** Click from the double opt-in mail: add the contact, then show the result page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const data = readConfirmToken(url.searchParams.get("t") ?? "");
  if (!data) return Response.redirect(new URL("/warteliste/abgelaufen", url), 303);
  try {
    await addToWaitlist(data.email);
  } catch (err) {
    console.error("[waitlist] confirm failed", err);
    return Response.redirect(new URL("/warteliste/abgelaufen?fehler=1", url), 303);
  }
  return Response.redirect(new URL("/warteliste/bestaetigt", url), 303);
}
