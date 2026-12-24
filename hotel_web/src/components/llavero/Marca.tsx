import { cn } from "@/lib/utils";

import { Llavero } from "./Llavero";

export function Marca({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Llavero texto="HF" className="h-10 w-auto text-tablero-foreground [&_.fill-card]:fill-tablero" />
      <span className="ancho-rotulo text-lg font-extrabold leading-none">
        Hotel Fast
      </span>
    </span>
  );
}
