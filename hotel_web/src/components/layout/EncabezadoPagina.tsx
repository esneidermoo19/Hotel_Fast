import type { ReactNode } from "react";

import { useTituloPagina } from "@/lib/useTituloPagina";

export function EncabezadoPagina({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: ReactNode;
  /** Acciones principales de la pantalla. */
  children?: ReactNode;
}) {
  useTituloPagina(titulo);
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="ancho-rotulo text-2xl font-extrabold leading-tight sm:text-[1.75rem]">
          {titulo}
        </h1>
        {descripcion ? (
          <div className="mt-1 text-muted-foreground">{descripcion}</div>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </header>
  );
}
