import type { ComponentProps } from "react";
import { Search } from "lucide-react";

import { cn } from "@/lib/utils";

import { Input } from "./input";

export function Buscador({
  className,
  ...props
}: ComponentProps<"input"> & { "aria-label": string }) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input type="search" autoComplete="off" className="pl-9" {...props} />
    </div>
  );
}

export interface OpcionFiltro<T extends string> {
  valor: T;
  etiqueta: string;
  cantidad?: number;
}

/** Filtro de una sola opcion; en movil se desplaza en horizontal. */
export function FiltroOpciones<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambiar,
}: {
  etiqueta: string;
  opciones: OpcionFiltro<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        return (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => onCambiar(opcion.valor)}
            className={cn(
              "h-10 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors sm:h-9",
              activa
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/60",
            )}
          >
            {opcion.etiqueta}
            {opcion.cantidad !== undefined ? (
              <span className={cn("ml-1.5", !activa && "text-muted-foreground")}>
                {opcion.cantidad}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
