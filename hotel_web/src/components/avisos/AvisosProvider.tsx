import { useCallback, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Check, X } from "lucide-react";

import { AvisosContext, type Avisar } from "./avisos-context";

interface Aviso {
  id: number;
  mensaje: string;
  tipo: "exito" | "error";
}

const DURACION_MS = { exito: 4500, error: 8000 };

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const siguienteId = useRef(0);

  const quitar = useCallback((id: number) => {
    setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id));
  }, []);

  const avisar = useCallback<Avisar>(
    (mensaje, tipo = "exito") => {
      siguienteId.current += 1;
      const id = siguienteId.current;
      setAvisos((actuales) => [...actuales.slice(-2), { id, mensaje, tipo }]);
      window.setTimeout(() => quitar(id), DURACION_MS[tipo]);
    },
    [quitar],
  );

  return (
    <AvisosContext.Provider value={avisar}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 lg:bottom-6"
      >
        {avisos.map((aviso) => {
          const Icono = aviso.tipo === "error" ? AlertTriangle : Check;
          return (
            <div
              key={aviso.id}
              className="pointer-events-auto flex max-w-md animate-aparecer items-center gap-3 rounded-md bg-foreground py-2 pl-4 pr-1.5 text-sm font-medium text-background shadow-lg"
            >
              <Icono className="h-4 w-4 shrink-0" aria-hidden />
              <span>{aviso.mensaje}</span>
              <button
                type="button"
                onClick={() => quitar(aviso.id)}
                aria-label="Cerrar aviso"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm hover:bg-background/15"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </AvisosContext.Provider>
  );
}
