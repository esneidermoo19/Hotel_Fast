import { Link } from "react-router";

import type { ReservaConSaldo } from "@/api/reservas";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { Superficie } from "@/components/ui/tabla";
import { AccionesReserva } from "@/features/reservas/AccionesReserva";
import { contarNoches, formatearFechaCorta } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";

export function ListaMovimientos({
  titulo,
  vacio,
  tipo,
  reservas,
  hoy,
}: {
  titulo: string;
  vacio: string;
  tipo: "llegada" | "salida";
  reservas?: ReservaConSaldo[];
  hoy: string;
}) {
  return (
    <Superficie aria-label={titulo}>
      <h2 className="ancho-rotulo flex items-baseline justify-between px-4 pb-3 pt-4 text-lg font-bold">
        {titulo}
        {reservas ? (
          <span className="text-muted-foreground">{reservas.length}</span>
        ) : null}
      </h2>
      {!reservas ? <EsqueletoLista filas={2} /> : null}
      {reservas?.length === 0 ? (
        <p className="border-t px-4 py-5 text-sm text-muted-foreground">{vacio}</p>
      ) : null}
      <ul className="divide-y border-t empty:hidden">
        {reservas?.map((reserva) => {
          const fecha =
            tipo === "llegada" ? reserva.fechaEntrada : reserva.fechaSalida;
          return (
            <li key={reserva.id} className="flex items-center gap-3 px-4 py-3">
              <span className="ancho-estrecho w-10 shrink-0 text-xl font-extrabold">
                {reserva.habitacion.numero}
              </span>
              <span className="min-w-0 flex-1">
                <Link
                  to={`/reservas/${reserva.id}`}
                  className="block truncate font-semibold hover:underline"
                >
                  {reserva.huesped.nombres} {reserva.huesped.apellidos}
                </Link>
                <span className="block text-sm text-muted-foreground">
                  {plural(reserva.numeroHuespedes, "persona")},{" "}
                  {plural(
                    contarNoches(reserva.fechaEntrada, reserva.fechaSalida),
                    "noche",
                  )}
                </span>
                {fecha < hoy ? (
                  <span className="block text-sm font-semibold text-destructive">
                    {tipo === "llegada" ? "Debía llegar" : "Debía salir"} el{" "}
                    {formatearFechaCorta(fecha)}
                  </span>
                ) : null}
                {tipo === "salida" && reserva.saldoPendiente > 0 ? (
                  <span className="block text-sm font-semibold text-pendiente">
                    Debe {moneda(reserva.saldoPendiente)}
                  </span>
                ) : null}
              </span>
              <AccionesReserva reserva={reserva} compacto />
            </li>
          );
        })}
      </ul>
    </Superficie>
  );
}
