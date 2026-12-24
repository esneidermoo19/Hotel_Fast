import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { obtenerCuenta } from "@/api/cuentas";
import {
  actualizarLimpiezaHabitacion,
  listarHabitaciones,
} from "@/api/habitaciones";
import {
  ejecutarAccionReserva,
  type AccionReserva,
  type Reserva,
} from "@/api/reservas";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { Confirmacion } from "@/components/ui/confirmacion";
import { Input } from "@/components/ui/input";
import {
  contarNoches,
  formatearFecha,
  formatearRango,
  hoyEnHotel,
  sumarDias,
} from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import { useOperacion } from "@/lib/useOperacion";

const EXITO: Record<AccionReserva, string> = {
  confirmar: "Reserva confirmada.",
  cancelar: "Reserva cancelada.",
  "no-show": "Reserva marcada como no presentada.",
  "check-in": "Check-in registrado.",
  "check-out": "Check-out registrado. La habitación quedó por limpiar.",
  extender: "Estancia extendida.",
};

type DatosAccion = {
  accion: AccionReserva;
  datos?: { motivo: string } | { nuevaFechaSalida: string };
};

function DetalleCheckIn({ reserva }: { reserva: Reserva }) {
  const habitaciones = useQuery({
    queryKey: ["habitaciones"],
    queryFn: listarHabitaciones,
  });
  const limpiar = useOperacion({
    ejecutar: () => actualizarLimpiezaHabitacion(reserva.habitacion.id, "LIMPIA"),
    exito: `Habitación ${reserva.habitacion.numero} limpia.`,
  });
  const habitacion = habitaciones.data?.find(
    ({ id }) => id === reserva.habitacion.id,
  );

  return (
    <div className="space-y-4">
      <p>
        Entrega la llave de la{" "}
        <strong>habitación {reserva.habitacion.numero}</strong> a{" "}
        <strong>
          {reserva.huesped.nombres} {reserva.huesped.apellidos}
        </strong>
        . Estancia de{" "}
        {plural(contarNoches(reserva.fechaEntrada, reserva.fechaSalida), "noche")} (
        {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)}) para{" "}
        {plural(reserva.numeroHuespedes, "persona")}.
      </p>
      {habitacion?.limpieza === "SUCIA" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-pendiente/10 px-4 py-3">
          <p className="text-sm font-semibold text-pendiente">
            La habitación está por limpiar.
          </p>
          <Boton
            size="sm"
            variant="outline"
            ocupado={limpiar.isPending}
            onClick={() => limpiar.mutate()}
          >
            Ya está limpia
          </Boton>
        </div>
      ) : null}
      {habitacion && habitacion.estado !== "DISPONIBLE" ? (
        <p className="rounded-md bg-pendiente/10 px-4 py-3 text-sm font-semibold text-pendiente">
          {habitacion.estado === "OCUPADA"
            ? "La habitación sigue ocupada. Registra antes el check-out del huésped anterior."
            : "La habitación está en mantenimiento."}
        </p>
      ) : null}
    </div>
  );
}

function DetalleCheckOut({ reserva }: { reserva: Reserva }) {
  const cuenta = useQuery({
    queryKey: ["cuentas", reserva.id],
    queryFn: () => obtenerCuenta(reserva.id),
  });
  const saldo = cuenta.data?.saldoPendiente;

  return (
    <div className="space-y-4">
      <p>
        {reserva.huesped.nombres} {reserva.huesped.apellidos} entrega la llave de
        la <strong>habitación {reserva.habitacion.numero}</strong>.
      </p>
      {saldo === undefined ? null : saldo > 0 ? (
        <p className="rounded-md bg-pendiente/10 px-4 py-3 font-semibold text-pendiente">
          Faltan {moneda(saldo)} por cobrar. Si continúas, la cuenta queda con ese
          saldo pendiente.
        </p>
      ) : saldo < 0 ? (
        <p className="rounded-md bg-pendiente/10 px-4 py-3 font-semibold text-pendiente">
          El huésped tiene {moneda(-saldo)} a favor.
        </p>
      ) : (
        <p className="rounded-md bg-disponible/10 px-4 py-3 font-semibold text-disponible">
          La cuenta está al día.
        </p>
      )}
    </div>
  );
}

/**
 * Botones segun el estado de la reserva. `compacto` deja solo el paso
 * siguiente, para las listas de llegadas y salidas.
 */
export function AccionesReserva({
  reserva,
  compacto,
}: {
  reserva: Reserva;
  compacto?: boolean;
}) {
  const navigate = useNavigate();
  const hoy = hoyEnHotel();
  const [abierta, setAbierta] = useState<AccionReserva | null>(null);
  const [nuevaSalida, setNuevaSalida] = useState("");
  const operacion = useOperacion({
    ejecutar: ({ accion, datos }: DatosAccion) =>
      ejecutarAccionReserva(reserva.id, accion, datos),
    exito: (_, { accion }) => EXITO[accion],
    alTerminar: () => setAbierta(null),
  });

  const abrir = (accion: AccionReserva) => {
    operacion.reset();
    setNuevaSalida(sumarDias(reserva.fechaSalida, 1));
    setAbierta(accion);
  };
  const comunes = {
    ocupado: operacion.isPending,
    error: operacion.error,
    onCerrar: () => setAbierta(null),
  };

  const { estado } = reserva;
  const tamano = compacto ? "sm" : "default";
  const editable = estado === "PENDIENTE" || estado === "CONFIRMADA";
  const yaLlega = reserva.fechaEntrada <= hoy;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {estado === "PENDIENTE" ? (
          <Boton size={tamano} onClick={() => abrir("confirmar")}>
            Confirmar
          </Boton>
        ) : null}
        {estado === "CONFIRMADA" && (compacto || yaLlega) ? (
          <Boton size={tamano} onClick={() => abrir("check-in")}>
            Hacer check-in
          </Boton>
        ) : null}
        {estado === "CHECK_IN" ? (
          <Boton size={tamano} onClick={() => abrir("check-out")}>
            Hacer check-out
          </Boton>
        ) : null}

        {compacto ? null : (
          <>
            {estado === "CHECK_IN" ? (
              <Boton variant="outline" onClick={() => abrir("extender")}>
                Extender estancia
              </Boton>
            ) : null}
            {editable ? (
              <Boton
                variant="outline"
                onClick={() => navigate(`/reservas/${reserva.id}/editar`)}
              >
                Editar
              </Boton>
            ) : null}
            {estado === "CONFIRMADA" && yaLlega ? (
              <Boton variant="outline" onClick={() => abrir("no-show")}>
                No se presentó
              </Boton>
            ) : null}
            {editable ? (
              <Boton
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => abrir("cancelar")}
              >
                Cancelar reserva
              </Boton>
            ) : null}
          </>
        )}
      </div>

      {abierta === "confirmar" ? (
        <Confirmacion
          {...comunes}
          titulo={`Confirmar ${reserva.codigo}`}
          accion="Confirmar reserva"
          onConfirmar={() => operacion.mutate({ accion: "confirmar" })}
        >
          <p>
            {reserva.huesped.nombres} {reserva.huesped.apellidos}, habitación{" "}
            {reserva.habitacion.numero},{" "}
            {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)}.
          </p>
        </Confirmacion>
      ) : null}

      {abierta === "check-in" ? (
        <Confirmacion
          {...comunes}
          titulo="Hacer check-in"
          accion="Registrar check-in"
          onConfirmar={() => operacion.mutate({ accion: "check-in" })}
        >
          <DetalleCheckIn reserva={reserva} />
        </Confirmacion>
      ) : null}

      {abierta === "check-out" ? (
        <Confirmacion
          {...comunes}
          titulo="Hacer check-out"
          accion="Registrar check-out"
          onConfirmar={() => operacion.mutate({ accion: "check-out" })}
        >
          <DetalleCheckOut reserva={reserva} />
          {compacto ? (
            <Boton
              variant="link"
              className="h-auto px-0"
              onClick={() => navigate(`/reservas/${reserva.id}`)}
            >
              Ver la cuenta y registrar pagos
            </Boton>
          ) : null}
        </Confirmacion>
      ) : null}

      {abierta === "extender" ? (
        <Confirmacion
          {...comunes}
          titulo="Extender estancia"
          accion="Extender estancia"
          onConfirmar={() =>
            operacion.mutate({
              accion: "extender",
              datos: { nuevaFechaSalida: nuevaSalida },
            })
          }
        >
          <p>La salida actual es el {formatearFecha(reserva.fechaSalida)}.</p>
          <Campo
            etiqueta="Nueva fecha de salida"
            ayuda={
              nuevaSalida > reserva.fechaSalida
                ? `${plural(contarNoches(reserva.fechaSalida, nuevaSalida), "noche")} más: ${moneda(contarNoches(reserva.fechaSalida, nuevaSalida) * reserva.precioNocheAplicado)}`
                : undefined
            }
          >
            <Input
              type="date"
              required
              min={sumarDias(reserva.fechaSalida, 1)}
              value={nuevaSalida}
              onChange={(evento) => setNuevaSalida(evento.target.value)}
            />
          </Campo>
        </Confirmacion>
      ) : null}

      {abierta === "no-show" ? (
        <Confirmacion
          {...comunes}
          titulo="¿El huésped no se presentó?"
          accion="Marcar como no presentado"
          destructiva
          onConfirmar={() => operacion.mutate({ accion: "no-show" })}
        >
          <p>
            La habitación {reserva.habitacion.numero} quedará libre para esas fechas.
            No se puede deshacer.
          </p>
        </Confirmacion>
      ) : null}

      {abierta === "cancelar" ? (
        <Confirmacion
          {...comunes}
          titulo={`Cancelar ${reserva.codigo}`}
          accion="Cancelar reserva"
          destructiva
          motivo={{
            etiqueta: "Motivo de la cancelación",
            ejemplo: "El huésped cambió de planes",
          }}
          onConfirmar={(motivo) =>
            operacion.mutate({ accion: "cancelar", datos: { motivo } })
          }
        >
          <p>
            La habitación {reserva.habitacion.numero} quedará libre para esas fechas.
            No se puede deshacer. Los pagos ya registrados no se devuelven solos.
          </p>
        </Confirmacion>
      ) : null}
    </>
  );
}
