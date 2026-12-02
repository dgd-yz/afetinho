"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

export function PrintButton() {
  return (
    <Button type="button" variant="tangerina" onClick={() => window.print()}>
      <Printer aria-hidden="true" size={18} /> Imprimir
    </Button>
  );
}
