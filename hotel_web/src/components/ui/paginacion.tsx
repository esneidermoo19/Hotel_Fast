import { ChevronLeft, ChevronRight } from "lucide-react";

import { numero, plural } from "@/lib/formato";

import { Boton } from "./button";

export interface PaginacionProps {
  pagina: number;
  tamano: number;
  total: number;
  nombre: [singular: string, plural: string];
  onCambiar: (pagina: number) => void;
}

export function Paginacion({
  pagina,
  tamano,
  total,
  nombre,
  onCambiar,
}: PaginacionProps) {
  const paginas = Math.max(1, Math.ceil(total / tamano));
  const desde = total === 0 ? 0 : (pagina - 1) * tamano + 1;
  const hasta = Math.min(pagina * tamano, total);

  return (
    <nav
      aria-label="Paginación"
      className="flex items-center justify-between gap-3 text-sm text-muted-foreground"
    >
      <p aria-live="polite">
        {paginas > 1
          ? `${numero(desde)} a ${numero(hasta)} de ${plural(total, ...nombre)}`
          : plural(total, ...nombre)}
      </p>
      {paginas > 1 ? (
        <div className="flex gap-2">
          <Boton
            variant="outline"
            size="sm"
            disabled={pagina <= 1}
            onClick={() => onCambiar(pagina - 1)}
          >
            <ChevronLeft aria-hidden />
            Anterior
          </Boton>
          <Boton
            variant="outline"
            size="sm"
            disabled={pagina >= paginas}
            onClick={() => onCambiar(pagina + 1)}
          >
            Siguiente
            <ChevronRight aria-hidden />
          </Boton>
        </div>
      ) : null}
    </nav>
  );
}
