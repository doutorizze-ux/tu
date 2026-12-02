"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Imprimir / Salvar PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      className="btn btnPrimary noPrint"
      onClick={() => window.print()}
    >
      <Printer size={15} />
      {label}
    </button>
  );
}
