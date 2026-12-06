"use client";

import { Button } from "@/components/ui/Button";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button size="sm" iconLeft="print" icon={null} onClick={() => window.print()}>
      {label}
    </Button>
  );
}
