import { getLanguage } from "@/lib/server-language";
import { legal } from "@/lib/legal";

/** Prose wrapper for the legal pages: one readable column, quiet hierarchy. */
export async function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <article className="mx-auto max-w-[44rem] px-5 pt-32 pb-24 sm:px-8 sm:pt-40">
      <h1 className="text-display text-[2.4rem] leading-[1.05] font-extrabold text-fg sm:text-[3.2rem]">{title}</h1>
      <p className="mt-4 text-sm text-subtle">{de ? "Stand:" : "Last updated"} {de ? legal.updated : "December 2026"}</p>
      <div className="legal mt-12 flex flex-col gap-10">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-display text-[1.25rem] leading-tight font-bold text-fg">{title}</h2>
      <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-muted [&_a]:text-fg [&_a]:underline [&_a]:decoration-white/30 [&_a]:underline-offset-4 [&_a:hover]:decoration-accent [&_strong]:font-medium [&_strong]:text-fg-2">
        {children}
      </div>
    </section>
  );
}

/** A required detail the owner has not filled in yet (see lib/legal.ts). */
export async function Missing({ what }: { what: string }) {
  const locale = await getLanguage();
  const de = locale === "de";
  return <span className="rounded-[5px] bg-[#3a2a0c] px-1.5 py-0.5 text-[#ffcf7a]">{what} {de ? "fehlt" : "is missing"}</span>;
}

export function Value({ v, what }: { v: string | null; what: string }) {
  return v ? <>{v}</> : <Missing what={what} />;
}

/** Address block, shared by Impressum and Datenschutz. */
export async function OwnerAddress() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <p className="text-fg-2">
      <Value v={legal.name} what="Name" />
      {legal.representative && (
        <>
          <br />
          {legal.representative}
        </>
      )}
      <br />
      <Value v={legal.street} what={de ? "Straße und Hausnummer" : "Street address"} />
      <br />
      <Value v={legal.zipCity} what={de ? "PLZ und Ort" : "Postal code and city"} />
      <br />
      {de ? legal.country : "Germany"}
    </p>
  );
}

export async function OwnerEmail() {
  const locale = await getLanguage();
  const de = locale === "de";
  return legal.email ? <a href={`mailto:${legal.email}`}>{legal.email}</a> : <Missing what={de ? "E-Mail" : "Email"} />;
}
