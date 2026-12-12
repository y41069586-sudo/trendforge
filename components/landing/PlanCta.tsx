"use client";

import { useLenis } from "lenis/react";
import { Button } from "@/components/ui/Button";
import { selectPlan } from "@/lib/plan-select";
import type { PlanId } from "@/lib/types";

export function PlanCta({ plan, highlighted, label }: { plan: PlanId; highlighted: boolean; label: string }) {
  const lenis = useLenis();
  return (
    <Button
      variant={highlighted ? "primary" : "secondary"}
      size="lg"
      className="w-full"
      onClick={() => {
        selectPlan(plan);
        const target = document.getElementById("warteliste");
        if (!target) return;
        if (lenis) lenis.scrollTo(target, { offset: -88 });
        else target.scrollIntoView({ behavior: "smooth" });
      }}
    >
      {label}
    </Button>
  );
}
