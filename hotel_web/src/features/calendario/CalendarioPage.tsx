import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format, getDay, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";

import { listarHabitaciones, type Habitacion } from "@/api/habitaciones";
import { obtenerCalendario, type Reserva } from "@/api/reservas";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Boton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Superficie } from "@/components/ui/tabla";
import { ESTADO_RESERVA, TIPO_HABITACION } from "@/lib/etiquetas";
import {
  contarNoches,
  formatearFecha,
  formatearRango,
  hoyEnHotel,
  sumarDias,
} from "@/lib/fechas";
import { cn } from "@/lib/utils";

const DIAS = 14;
const COLUMNAS = `6.5rem repeat(${DIAS}, minmax(3.25rem, 1fr))`;

const COLOR_BARRA: Partial<Record<Reserva["estado"], string>> = {
  PENDIENTE: "bg-card text-pendiente ring-1 ring-inset ring-pendiente",
  CONFIRMADA: "bg-confirmada text-card",
  CHECK_IN: "bg-ocupada text-card",
  CHECK_OUT: "bg-inactiva/25 text-foreground",
};

/**
 * La barra va de mediodia a mediodia: asi una salida y una entrada el mismo
 * dia comparten la casilla sin taparse.
 */
function posicion(reserva: Reserva, desde: string) {
  const diaDe = (fecha: string) =>
    fecha <= desde ? -contarNoches(fecha, desde) : contarNoches(desde, fecha);
  const inicio = Math.max(0, diaDe(reserva.fechaEntrada) + 0.5);
  const fin = Math.min(DIAS, diaDe(reserva.fechaSalida) + 0.5);
  return {
    left: `${(inicio / DIAS) * 100}%`,
    width: `calc(${((fin - inicio) / DIAS) * 100}% - 3px)`,
  };
}

function FilaHabitacion({
  habitacion,
  reservas,
  dias,
  hoy,
}: {
  habitacion: Habitacion;
  reservas: Reserva[];
  dias: string[];
  hoy: string;
}) {
  const enMantenimiento = habitacion.estado === "MANTENIMIENTO";
  const ocupado = (dia: string) =>
    reservas.some((r) => r.fechaEntrada <= dia && r.fechaSalida > dia);

  return (
    <div
      role="row"
      className="grid border-t"
      style={{ gridTemplateColumns: COLUMNAS }}
    >
      <div
        role="rowheader"
        className="sticky left-0 z-10 flex flex-col justify-center border-r bg-card px-3"
      >
        <span className="ancho-estrecho text-lg font-extrabold leading-none">
          {habitacion.numero}
        </span>
        <span className="mt-0.5 text-xs text-muted-foreground">
          {enMantenimiento ? "Mantenimiento" : TIPO_HABITACION[habitacion.tipo]}
        </span>
      </div>
      <div
        role="cell"
        className={cn("relative h-12", enMantenimiento && "rayado")}
        style={{ gridColumn: `2 / span ${DIAS}` }}
      >
        <div
          className="grid h-full"
          style={{ gridTemplateColumns: `repeat(${DIAS}, 1fr)` }}
        >
          {dias.map((dia) => {
            const reservable = dia >= hoy && !enMantenimiento && !ocupado(dia);
            const clases = cn(
              "border-l first:border-l-0",
              dia === hoy && "bg-primary/10",
            );
            return reservable ? (
              <Link
                key={dia}
                to={`/reservas/nueva?entrada=${dia}&habitacion=${habitacion.id}`}
                // Con teclado se reserva desde "Nueva reserva": tabular por
                // cientos de casillas vacias haria inservible la pagina.
                tabIndex={-1}
                aria-label={`Reservar la ${habitacion.numero} desde el ${formatearFecha(dia)}`}
                className={cn(
                  clases,
                  "flex items-center justify-center text-lg text-transparent hover:bg-accent hover:text-accent-foreground",
                )}
              >
                +
              </Link>
            ) : (
              <span key={dia} className={clases} />
            );
          })}
        </div>
        {reservas.map((reserva) => {
          const nombre = `${reserva.huesped.nombres} ${reserva.huesped.apellidos}`;
          const etiqueta = ESTADO_RESERVA[reserva.estado].etiqueta;
          const rango = formatearRango(reserva.fechaEntrada, reserva.fechaSalida);
          return (
            <Link
              key={reserva.id}
              to={`/reservas/${reserva.id}`}
              title={`${nombre}, ${rango}, ${etiqueta}`}
              aria-label={`Habitación ${habitacion.numero}: ${nombre}, ${rango}, ${etiqueta}`}
              style={posicion(reserva, dias[0])}
              className={cn(
                "absolute inset-y-1.5 flex items-center overflow-hidden rounded-sm px-2 text-sm font-semibold hover:brightness-110",
                COLOR_BARRA[reserva.estado],
              )}
            >
              <span className="truncate">{reserva.huesped.apellidos}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function CalendarioPage() {
  const hoy = hoyEnHotel();
  const [desde, setDesde] = useState(sumarDias(hoy, -1));
  const dias = useMemo(
    () => Array.from({ length: DIAS }, (_, i) => sumarDias(desde, i)),
    [desde],
  );
  const hasta = dias[DIAS - 1];

  const habitaciones = useQuery({
    queryKey: ["habitaciones"],
    queryFn: listarHabitaciones,
  });
  const calendario = useQuery({
    queryKey: ["reservas", "calendario", desde, hasta],
    queryFn: () => obtenerCalendario(desde, hasta),
    placeholderData: keepPreviousData,
  });

  const porHabitacion = useMemo(() => {
    const mapa = new Map<number, Reserva[]>();
    for (const reserva of calendario.data ?? []) {
      // Con datos de la quincena anterior en pantalla puede haber reservas
      // fuera del rango nuevo: no se dibujan.
      if (reserva.fechaEntrada > hasta || reserva.fechaSalida <= desde) {
        continue;
      }
      const { id } = reserva.habitacion;
      mapa.set(id, [...(mapa.get(id) ?? []), reserva]);
    }
    return mapa;
  }, [calendario.data, desde, hasta]);

  const error = habitaciones.error ?? calendario.error;

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario"
        descripcion={formatearRango(desde, hasta)}
      >
        <div className="flex items-center gap-2">
          <Boton
            variant="outline"
            size="icon"
            aria-label="Semana anterior"
            onClick={() => setDesde(sumarDias(desde, -7))}
          >
            <ChevronLeft aria-hidden />
          </Boton>
          <Boton variant="outline" onClick={() => setDesde(sumarDias(hoy, -1))}>
            Hoy
          </Boton>
          <Boton
            variant="outline"
            size="icon"
            aria-label="Semana siguiente"
            onClick={() => setDesde(sumarDias(desde, 7))}
          >
            <ChevronRight aria-hidden />
          </Boton>
          <Input
            type="date"
            aria-label="Ir a la fecha"
            className="w-36"
            value={desde}
            onChange={(evento) => {
              if (evento.target.value) {
                setDesde(evento.target.value);
              }
            }}
          />
        </div>
      </EncabezadoPagina>

      <ul
        aria-label="Colores"
        className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground"
      >
        {(["PENDIENTE", "CONFIRMADA", "CHECK_IN", "CHECK_OUT"] as const).map(
          (estado) => (
            <li key={estado} className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn("h-3 w-5 rounded-sm", COLOR_BARRA[estado])}
              />
              {ESTADO_RESERVA[estado].etiqueta}
            </li>
          ),
        )}
      </ul>

      <Superficie aria-busy={calendario.isFetching} className="overflow-hidden">
        {error ? (
          <EstadoError
            titulo="No se pudo cargar el calendario"
            error={error}
            onReintentar={() => {
              void habitaciones.refetch();
              void calendario.refetch();
            }}
          />
        ) : habitaciones.isPending || calendario.isPending ? (
          <Esqueleto className="m-4 h-80" />
        ) : habitaciones.data?.length === 0 ? (
          <EstadoVacio
            titulo="Aún no hay habitaciones"
            descripcion="Agrégalas en la sección Habitaciones para ver su calendario."
          />
        ) : (
          <div className="overflow-x-auto">
            <div
              role="table"
              aria-label={`Reservas del ${formatearRango(desde, hasta)}`}
              className="min-w-max"
            >
              <div
                role="row"
                className="grid"
                style={{ gridTemplateColumns: COLUMNAS }}
              >
                <div
                  role="columnheader"
                  className="sticky left-0 z-10 flex items-end border-r bg-card px-3 pb-2 text-xs font-semibold text-muted-foreground"
                >
                  Habitación
                </div>
                {dias.map((dia, indice) => {
                  const fecha = parseISO(dia);
                  const esHoy = dia === hoy;
                  const finDeSemana = [0, 6].includes(getDay(fecha));
                  return (
                    <div
                      key={dia}
                      role="columnheader"
                      aria-current={esHoy ? "date" : undefined}
                      className={cn(
                        "border-l py-2 text-center text-xs text-muted-foreground",
                        indice === 0 && "border-l-0",
                        finDeSemana && "bg-muted",
                        esHoy && "bg-primary text-primary-foreground",
                      )}
                    >
                      {format(fecha, "EEE", { locale: es })}
                      <span
                        className={cn(
                          "ancho-estrecho block text-lg font-extrabold leading-tight",
                          !esHoy && "text-foreground",
                        )}
                      >
                        {format(fecha, "d")}
                      </span>
                      {indice === 0 || fecha.getDate() === 1
                        ? format(fecha, "MMM", { locale: es })
                        : null}
                    </div>
                  );
                })}
              </div>
              {habitaciones.data?.map((habitacion) => (
                <FilaHabitacion
                  key={habitacion.id}
                  habitacion={habitacion}
                  reservas={porHabitacion.get(habitacion.id) ?? []}
                  dias={dias}
                  hoy={hoy}
                />
              ))}
            </div>
          </div>
        )}
      </Superficie>
      <p className="mt-3 text-sm text-muted-foreground">
        Toca una casilla libre para reservar esa habitación desde ese día.
      </p>
    </>
  );
}
