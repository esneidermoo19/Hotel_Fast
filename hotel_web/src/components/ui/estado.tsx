import type { ReactNode } from "react";

import type { Tono } from "@/lib/etiquetas";
import { cn } from "@/lib/utils";

const TONOS: Record<Tono, string> = {
  disponible: "bg-disponible/10 text-disponible",
  ocupada: "bg-ocupada/10 text-ocupada",
  pendiente: "bg-pendiente/10 text-pendiente",
  confirmada: "bg-confirmada/10 text-confirmada",
  inactiva: "bg-inactiva/10 text-inactiva",
  peligro: "bg-destructive/10 text-destructive",
};

export function Estado({
  tono,
  children,
  className,
}: {
  tono: Tono;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center align-middle gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold",
        TONOS[tono],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rotate-45 bg-current" aria-hidden />
      {children}
    </span>
  );
}
