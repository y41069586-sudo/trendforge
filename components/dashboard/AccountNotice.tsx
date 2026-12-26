"use client";

import { useState, useTransition } from "react";
import { confirmAdult } from "@/app/[lang]/dashboard/actions";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";

/** What an account still needs before it can build. */
export function AccountNotice({ kind }: { kind: "adult" | "plan" }) {
  const de = useLanguage() === "de";
  const [adult, setAdult] = useState(false);
  const [busy, begin] = useTransition();
  return (
    <section className="tile-dark mb-9 flex flex-col gap-4 !rounded-[16px] p-5 sm:flex-row sm:items-center sm:justify-between">
      {kind === "adult" ? (
        <>
          <AgeCheckbox id="account-age" checked={adult} onChange={setAdult} />
          <Button disabled={!adult || busy} onClick={() => begin(confirmAdult)}>
            {de ? "Bestätigen" : "Confirm"}
          </Button>
        </>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed text-fg-2">
            {de ? "Schau dich in Ruhe um. Zum Bauen brauchst du einen Plan." : "Have a look around. You need a plan to start building."}
          </p>
          <ButtonLink href={de ? "/de/dashboard/billing" : "/en/dashboard/billing"}>{de ? "Pläne ansehen" : "See plans"}</ButtonLink>
        </>
      )}
    </section>
  );
}
