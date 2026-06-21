"use client";

import { useRouter } from "next/navigation";
import { ResetDemoButton } from "@/components/reset-demo-button";

interface DashboardResetSectionProps {
  dropId: string;
}

export function DashboardResetSection({ dropId }: DashboardResetSectionProps) {
  const router = useRouter();

  function handleReset() {
    router.refresh();
  }

  return (
    <section className="mt-8">
      <ResetDemoButton dropId={dropId} onReset={handleReset} />
    </section>
  );
}
