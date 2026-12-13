"use client";

import { scrollToElement } from "@/components/providers/SmoothScroll";
import { Button } from "@/components/ui/Button";
import { selectPlan } from "@/lib/plan-select";
import type { PlanId } from "@/lib/types";

export function PlanCta({ plan, highlighted, label }: { plan: PlanId; highlighted: boolean; label: string }) {
  return (
    <Button
      variant={highlighted ? "primary" : "secondary"}
      size="lg"
      className="w-full"
      onClick={() => {
        selectPlan(plan);
        const target = document.getElementById("warteliste");
        if (!target) return;
        scrollToElement(target);
      }}
    >
      {label}
    </Button>
  );
}
