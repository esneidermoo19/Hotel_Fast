import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { Boton } from "./button";

export interface DialogoProps {
  titulo: string;
  descripcion?: ReactNode;
  onCerrar: () => void;
  /** "lateral" abre un panel a la derecha para consultar fichas. */
  forma?: "centro" | "lateral";
  ancho?: string;
  children: ReactNode;
}

/**
 * Dialogo modal sobre <dialog> nativo: el navegador atrapa el foco, cierra con
 * Escape y devuelve el foco al control de origen. Se muestra mientras este
 * montado, asi el formulario interior siempre arranca limpio.
 */
export function Dialogo({
  titulo,
  descripcion,
  onCerrar,
  forma = "centro",
  ancho,
  children,
}: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const presionoFondo = useRef(false);
  const idTitulo = useId();
  const lateral = forma === "lateral";

  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  // Va en un portal para no anidar <form> cuando se abre desde otro formulario.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault();
        if (evento.target === ref.current) {
          onCerrar();
        }
      }}
      // Los eventos de React atraviesan el portal: sin esto, guardar aqui
      // enviaria tambien el formulario de atras.
      onSubmit={(evento) => evento.stopPropagation()}
      onMouseDown={(evento) => {
        presionoFondo.current = evento.target === ref.current;
      }}
      onClick={(evento) => {
        // Solo si el clic empezo y termino en el fondo: seleccionar texto y
        // soltar fuera no debe cerrar el formulario.
        if (presionoFondo.current && evento.target === ref.current) {
          onCerrar();
        }
      }}
      className={cn(
        "m-0 max-h-none max-w-none overflow-hidden bg-card p-0 text-card-foreground shadow-2xl",
        lateral
          ? "ml-auto h-dvh w-full animate-entrar-lado sm:w-[30rem]"
          : "mt-auto max-h-[92dvh] w-full animate-aparecer rounded-t-lg sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-lg",
        !lateral && (ancho ?? "sm:max-w-lg"),
        lateral && ancho,
      )}
    >
      <div
        className={cn(
          "flex flex-col",
          lateral ? "h-dvh" : "max-h-[92dvh]",
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 id={idTitulo} className="ancho-rotulo text-lg font-bold leading-snug">
              {titulo}
            </h2>
            {descripcion ? (
              <div className="mt-1 text-sm text-muted-foreground">{descripcion}</div>
            ) : null}
          </div>
          <Boton
            variant="ghost"
            size="icon"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="-mr-2 -mt-1"
          >
            <X aria-hidden />
          </Boton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}

/** Botonera fija al pie del dialogo. */
export function AccionesDialogo({ children }: { children: ReactNode }) {
  return (
    <div className="sticky -bottom-5 -mx-5 -mb-5 mt-6 flex flex-col-reverse gap-2 border-t bg-card px-5 py-4 sm:flex-row sm:justify-end">
      {children}
    </div>
  );
}
