"use client";

import { useRouter } from "next/navigation";
import { ResetDemoButton } from "@/components/reset-demo-button";
import type { DropStats } from "@/lib/reservation-engine";

interface DashboardResetSectionProps {
  dropId: string;
}

export function DashboardResetSection({ dropId }: DashboardResetSectionProps) {
  const router = useRouter();

  async function handleReset(_stats: DropStats) {
    router.refresh();
  }

  return (
    <section className="mt-8">
      <ResetDemoButton dropId={dropId} onReset={handleReset} />
    </section>
  );
}
