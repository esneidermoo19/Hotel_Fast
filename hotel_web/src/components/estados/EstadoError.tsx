import { mensajeDeError } from "@/api/errors";
import { Boton } from "@/components/ui/button";

export interface EstadoErrorProps {
  titulo: string;
  error: unknown;
  onReintentar?: () => void;
}

/** Falla al cargar una seccion completa. */
export function EstadoError({ titulo, error, onReintentar }: EstadoErrorProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 p-6">
      <div>
        <p className="font-semibold">{titulo}</p>
        <p className="mt-1 text-sm text-muted-foreground">{mensajeDeError(error)}</p>
      </div>
      {onReintentar ? (
        <Boton variant="outline" size="sm" onClick={onReintentar}>
          Reintentar
        </Boton>
      ) : null}
    </div>
  );
}
