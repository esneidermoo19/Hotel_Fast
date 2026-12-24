import { Brush, Wrench } from "lucide-react";

import type { Habitacion } from "@/api/habitaciones";
import type { Reserva } from "@/api/reservas";
import { Llavero } from "@/components/llavero/Llavero";
import { TIPO_HABITACION } from "@/lib/etiquetas";
import { formatearFechaCorta } from "@/lib/fechas";
import { cn } from "@/lib/utils";

export interface CasilleroProps {
  habitacion: Habitacion;
  ocupante?: Reserva;
  llegada?: Reserva;
  hoy: string;
  onAbrir: () => void;
}

function describir({ habitacion, ocupante, hoy }: CasilleroProps): {
  estado: string;
  color: string;
} {
  if (habitacion.estado === "MANTENIMIENTO") {
    return { estado: "Mantenimiento", color: "text-inactiva" };
  }
  if (habitacion.estado === "OCUPADA") {
    if (!ocupante) {
      return { estado: "Ocupada", color: "text-ocupada" };
    }
    if (ocupante.fechaSalida < hoy) {
      return { estado: "Salida vencida", color: "text-destructive" };
    }
    return {
      estado:
        ocupante.fechaSalida === hoy
          ? "Sale hoy"
          : `Hasta ${formatearFechaCorta(ocupante.fechaSalida)}`,
      color: "text-ocupada",
    };
  }
  return habitacion.limpieza === "SUCIA"
    ? { estado: "Por limpiar", color: "text-pendiente" }
    : { estado: "Lista", color: "text-disponible" };
}

/**
 * Un casillero de la recepcion: si la llave cuelga, la habitacion se puede
 * entregar; si no, muestra quien la tiene.
 */
export function Casillero(props: CasilleroProps) {
  const { habitacion, ocupante, llegada, onAbrir } = props;
  const { estado, color } = describir(props);
  const conLlave = habitacion.estado === "DISPONIBLE";
  const enMantenimiento = habitacion.estado === "MANTENIMIENTO";

  return (
    <button
      type="button"
      onClick={onAbrir}
      className={cn(
        "relative flex h-32 flex-col overflow-hidden rounded-md border bg-tablero-hueco p-3 text-left transition-colors hover:border-foreground",
        habitacion.estado === "OCUPADA" && "border-transparent bg-tablero-ocupado",
        enMantenimiento && "rayado",
      )}
    >
      <span className="ancho-estrecho text-2xl font-extrabold leading-none">
        {habitacion.numero}
      </span>
      <span className="mt-1 text-xs text-muted-foreground">
        {TIPO_HABITACION[habitacion.tipo]}
      </span>

      <span className="mt-auto block w-full min-w-0">
        {ocupante ? (
          <span className="block truncate text-sm font-semibold">
            {ocupante.huesped.nombres.split(" ")[0]}{" "}
            {ocupante.huesped.apellidos.split(" ")[0]}
          </span>
        ) : null}
        <span className={cn("flex items-center gap-1.5 text-sm font-semibold", color)}>
          {estado}
          {ocupante && habitacion.limpieza === "SUCIA" ? (
            <Brush
              className="h-3.5 w-3.5 text-pendiente"
              aria-label="Pendiente de limpieza"
            />
          ) : null}
        </span>
        {llegada ? (
          <span className="block truncate text-xs text-foreground">
            Llega {llegada.huesped.apellidos.split(" ")[0]}
          </span>
        ) : null}
      </span>

      {conLlave ? (
        <Llavero
          texto={habitacion.numero}
          className={cn(
            "absolute right-2.5 top-2 h-16 w-auto [&_.fill-card]:fill-tablero-hueco",
            color,
          )}
        />
      ) : null}
      {enMantenimiento ? (
        <Wrench className="absolute right-3 top-3 h-5 w-5 text-inactiva" aria-hidden />
      ) : null}
    </button>
  );
}
