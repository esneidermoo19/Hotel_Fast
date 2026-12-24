import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { type VariantProps } from "class-variance-authority";

import { estilosBoton } from "./boton-estilos";

export interface BotonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof estilosBoton> {
  /** Bloquea el boton y muestra un indicador mientras la accion esta en curso. */
  ocupado?: boolean;
}

export const Boton = forwardRef<HTMLButtonElement, BotonProps>(
  (
    { className, variant, size, ocupado, disabled, children, type = "button", ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || ocupado}
      aria-busy={ocupado || undefined}
      className={cn(estilosBoton({ variant, size }), className)}
      {...props}
    >
      {ocupado ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {children}
    </button>
  ),
);

Boton.displayName = "Boton";
