import type { ReactNode } from "react";

export interface EstadoVacioProps {
  titulo: string;
  descripcion?: string;
  children?: ReactNode;
}

export function EstadoVacio({ titulo, descripcion, children }: EstadoVacioProps) {
  return (
    <div className="flex flex-col items-start gap-1 px-6 py-10">
      <p className="font-semibold">{titulo}</p>
      {descripcion ? (
        <p className="max-w-prose text-sm text-muted-foreground">{descripcion}</p>
      ) : null}
      {children ? <div className="mt-3 flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}
