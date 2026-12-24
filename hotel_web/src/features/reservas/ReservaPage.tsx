import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Link, useParams } from "react-router";

import { obtenerReserva } from "@/api/reservas";
import { EstadoError } from "@/components/estados/EstadoError";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Estado } from "@/components/ui/estado";
import { Superficie } from "@/components/ui/tabla";
import { ESTADO_RESERVA, TIPO_HABITACION, documento } from "@/lib/etiquetas";
import {
  contarNoches,
  formatearFecha,
  formatearFechaHora,
} from "@/lib/fechas";
import { plural } from "@/lib/formato";

import { AccionesReserva } from "./AccionesReserva";
import { CuentaReserva } from "./CuentaReserva";

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{titulo}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

export function EnlaceVolver({ a, children }: { a: string; children: ReactNode }) {
  return (
    <Link
      to={a}
      className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="h-4 w-4" aria-hidden />
      {children}
    </Link>
  );
}

export function ReservaPage() {
  const id = Number(useParams().id);
  const consulta = useQuery({
    queryKey: ["reservas", "detalle", id],
    queryFn: () => obtenerReserva(id),
  });
  const reserva = consulta.data;

  return (
    <>
      <EnlaceVolver a="/reservas">Reservas</EnlaceVolver>
      {consulta.isPending ? <Esqueleto className="h-96" /> : null}
      {consulta.isError ? (
        <Superficie>
          <EstadoError
            titulo="No se pudo abrir la reserva"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        </Superficie>
      ) : null}
      {reserva ? (
        <>
          <EncabezadoPagina
            titulo={`${reserva.huesped.nombres} ${reserva.huesped.apellidos}`}
            descripcion={
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Estado tono={ESTADO_RESERVA[reserva.estado].tono}>
                  {ESTADO_RESERVA[reserva.estado].etiqueta}
                </Estado>
                {reserva.codigo}
              </span>
            }
          >
            <AccionesReserva reserva={reserva} />
          </EncabezadoPagina>

          <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.35fr]">
            <Superficie className="p-5" aria-labelledby="titulo-estancia">
              <h2 id="titulo-estancia" className="ancho-rotulo text-lg font-bold">
                Estancia
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
                <Dato titulo="Entrada">{formatearFecha(reserva.fechaEntrada)}</Dato>
                <Dato titulo="Salida">{formatearFecha(reserva.fechaSalida)}</Dato>
                <Dato titulo="Habitación">
                  {reserva.habitacion.numero},{" "}
                  {TIPO_HABITACION[reserva.habitacion.tipo].toLowerCase()}
                </Dato>
                <Dato titulo="Ocupación">
                  {plural(reserva.numeroHuespedes, "persona")},{" "}
                  {plural(
                    contarNoches(reserva.fechaEntrada, reserva.fechaSalida),
                    "noche",
                  )}
                </Dato>
                <Dato titulo="Documento">{documento(reserva.huesped)}</Dato>
                <Dato titulo="Ficha del huésped">
                  <Link
                    to={`/huespedes?ver=${reserva.huesped.id}`}
                    className="underline underline-offset-4 hover:no-underline"
                  >
                    Ver contacto e historial
                  </Link>
                </Dato>
                {reserva.checkInReal ? (
                  <Dato titulo="Check-in">
                    {formatearFechaHora(reserva.checkInReal)}
                  </Dato>
                ) : null}
                {reserva.checkOutReal ? (
                  <Dato titulo="Check-out">
                    {formatearFechaHora(reserva.checkOutReal)}
                  </Dato>
                ) : null}
              </dl>
              {reserva.motivoCancelacion ? (
                <p className="mt-5 rounded-md bg-destructive/10 px-4 py-3 text-sm">
                  <strong className="block">Motivo de la cancelación</strong>
                  {reserva.motivoCancelacion}
                </p>
              ) : null}
              {reserva.observaciones ? (
                <p className="mt-5 whitespace-pre-line rounded-md bg-muted px-4 py-3 text-sm">
                  <strong className="block">Observaciones</strong>
                  {reserva.observaciones}
                </p>
              ) : null}
            </Superficie>
            <CuentaReserva reserva={reserva} />
          </div>
        </>
      ) : null}
    </>
  );
}
