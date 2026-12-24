import { cloneElement, useId, type ReactElement } from "react";

import { cn } from "@/lib/utils";

interface PropsControl {
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export interface CampoProps {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  opcional?: boolean;
  className?: string;
  children: ReactElement<PropsControl>;
}

/** Une etiqueta, control, ayuda y error con los atributos ARIA correctos. */
export function Campo({
  etiqueta,
  error,
  ayuda,
  opcional,
  className,
  children,
}: CampoProps) {
  const idGenerado = useId();
  const id = children.props.id ?? idGenerado;
  const idDescripcion = `${id}-descripcion`;
  const descripcion = error ?? ayuda;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {etiqueta}
        </label>
        {opcional ? (
          <span className="text-xs text-muted-foreground">Opcional</span>
        ) : null}
      </div>
      {cloneElement(children, {
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": descripcion ? idDescripcion : undefined,
      })}
      {descripcion ? (
        <p
          id={idDescripcion}
          className={cn(
            "mt-1.5 text-sm",
            error ? "font-medium text-destructive" : "text-muted-foreground",
          )}
        >
          {descripcion}
        </p>
      ) : null}
    </div>
  );
}
