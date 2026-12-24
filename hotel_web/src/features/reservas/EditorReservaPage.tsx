import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router";

import { obtenerHuesped } from "@/api/huespedes";
import { obtenerReserva } from "@/api/reservas";
import { EstadoError } from "@/components/estados/EstadoError";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Superficie } from "@/components/ui/tabla";
import { hoyEnHotel } from "@/lib/fechas";

import { FormularioReserva } from "./FormularioReserva";
import { EnlaceVolver } from "./ReservaPage";

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Acepta ?entrada=, ?habitacion= y ?huesped= desde calendario y fichas. */
export function NuevaReservaPage() {
  const [parametros] = useSearchParams();
  const huespedId = Number(parametros.get("huesped")) || null;
  const entrada = parametros.get("entrada") ?? "";
  const huesped = useQuery({
    queryKey: ["huespedes", "detalle", huespedId],
    queryFn: () => obtenerHuesped(huespedId as number),
    enabled: huespedId !== null,
  });

  return (
    <>
      <EnlaceVolver a="/reservas">Reservas</EnlaceVolver>
      <EncabezadoPagina titulo="Nueva reserva" />
      {huespedId !== null && huesped.isPending ? (
        <Esqueleto className="h-96" />
      ) : (
        <FormularioReserva
          key={parametros.toString()}
          inicio={{
            entrada:
              FECHA_ISO.test(entrada) && entrada >= hoyEnHotel()
                ? entrada
                : undefined,
            habitacionId: Number(parametros.get("habitacion")) || undefined,
            huesped: huesped.data,
          }}
        />
      )}
    </>
  );
}

export function EditarReservaPage() {
  const id = Number(useParams().id);
  const consulta = useQuery({
    queryKey: ["reservas", "detalle", id],
    queryFn: () => obtenerReserva(id),
  });
  const reserva = consulta.data;
  const editable =
    reserva?.estado === "PENDIENTE" || reserva?.estado === "CONFIRMADA";

  return (
    <>
      <EnlaceVolver a={`/reservas/${id}`}>Volver a la reserva</EnlaceVolver>
      <EncabezadoPagina
        titulo="Editar reserva"
        descripcion={
          reserva && editable
            ? `${reserva.codigo}. Si cambias fechas o habitación, se aplica la tarifa actual.`
            : reserva?.codigo
        }
      />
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
      {reserva && editable ? <FormularioReserva reserva={reserva} /> : null}
      {reserva && !editable ? (
        <Superficie className="p-6">
          Esta reserva ya no se puede editar por su estado actual.
        </Superficie>
      ) : null}
    </>
  );
}
