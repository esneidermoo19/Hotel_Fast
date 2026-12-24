import { AlertTriangle } from "lucide-react";

import { mensajeDeError } from "@/api/errors";

/** Error en linea junto a la accion que fallo. No pinta nada si no hay error. */
export function AvisoError({ error }: { error: unknown }) {
  if (!error) {
    return null;
  }
  return (
    <p
      role="alert"
      className="flex items-start gap-2.5 rounded-md bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      {mensajeDeError(error)}
    </p>
  );
}
