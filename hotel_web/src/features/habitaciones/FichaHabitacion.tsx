import { useState } from "react";
import { Link } from "react-router";

import {
  actualizarEstadoHabitacion,
  actualizarLimpiezaHabitacion,
  eliminarHabitacion,
  type EstadoHabitacion,
  type EstadoLimpieza,
  type Habitacion,
} from "@/api/habitaciones";
import { resolverUrlMedia } from "@/api/media";
import type { Reserva } from "@/api/reservas";
import { AvisoError } from "@/components/estados/AvisoError";
import { estilosBoton } from "@/components/ui/boton-estilos";
import { Boton } from "@/components/ui/button";
import { Confirmacion } from "@/components/ui/confirmacion";
import { Dialogo } from "@/components/ui/dialogo";
import { Estado } from "@/components/ui/estado";
import { useAuth } from "@/features/auth/auth-context";
import { ESTADO_HABITACION, TIPO_HABITACION } from "@/lib/etiquetas";
import { formatearRango } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import { useOperacion } from "@/lib/useOperacion";

import { FormularioHabitacion } from "./FormularioHabitacion";
import { FotosHabitacion } from "./FotosHabitacion";

function EnlaceReserva({ titulo, reserva }: { titulo: string; reserva: Reserva }) {
  return (
    <Link
      to={`/reservas/${reserva.id}`}
      className="block rounded-md bg-muted px-4 py-3 hover:bg-accent"
    >
      <span className="block text-sm text-muted-foreground">{titulo}</span>
      <span className="block font-semibold">
        {reserva.huesped.nombres} {reserva.huesped.apellidos}
      </span>
      <span className="block text-sm text-muted-foreground">
        {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)}, {reserva.codigo}
      </span>
    </Link>
  );
}

export function FichaHabitacion({
  habitacion,
  ocupante,
  llegada,
  onCerrar,
}: {
  habitacion: Habitacion;
  ocupante?: Reserva;
  llegada?: Reserva;
  onCerrar: () => void;
}) {
  const { usuario } = useAuth();
  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const foto = resolverUrlMedia(habitacion.imagenPrincipalUrl);
  const enMantenimiento = habitacion.estado === "MANTENIMIENTO";
  const limpia = habitacion.limpieza === "LIMPIA";

  const limpieza = useOperacion({
    ejecutar: (valor: EstadoLimpieza) =>
      actualizarLimpiezaHabitacion(habitacion.id, valor),
    exito: (_, valor) =>
      `Habitación ${habitacion.numero} ${valor === "LIMPIA" ? "limpia" : "por limpiar"}.`,
  });
  const estado = useOperacion({
    ejecutar: (valor: EstadoHabitacion) =>
      actualizarEstadoHabitacion(habitacion.id, valor),
    exito: (_, valor) =>
      `Habitación ${habitacion.numero}: ${ESTADO_HABITACION[valor].etiqueta.toLowerCase()}.`,
  });
  const eliminar = useOperacion({
    ejecutar: () => eliminarHabitacion(habitacion.id),
    exito: `Habitación ${habitacion.numero} eliminada.`,
    alTerminar: onCerrar,
  });

  return (
    <Dialogo
      forma="lateral"
      titulo={`Habitación ${habitacion.numero}`}
      descripcion={`${TIPO_HABITACION[habitacion.tipo]}, piso ${habitacion.piso}`}
      onCerrar={onCerrar}
    >
      <div className="space-y-6">
        {foto ? (
          <img
            src={foto}
            alt={`Habitación ${habitacion.numero}`}
            className="aspect-[16/10] w-full rounded-md bg-muted object-cover"
          />
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Estado tono={ESTADO_HABITACION[habitacion.estado].tono}>
            {ESTADO_HABITACION[habitacion.estado].etiqueta}
          </Estado>
          <Estado tono={limpia ? "disponible" : "pendiente"}>
            {limpia ? "Limpia" : "Por limpiar"}
          </Estado>
        </div>

        {ocupante ? <EnlaceReserva titulo="Alojado ahora" reserva={ocupante} /> : null}
        {llegada ? <EnlaceReserva titulo="Llega hoy" reserva={llegada} /> : null}

        <div className="space-y-2">
          <div className="grid gap-2 sm:auto-cols-fr sm:grid-flow-col">
            <Boton
              variant={limpia ? "outline" : "default"}
              ocupado={limpieza.isPending}
              onClick={() => limpieza.mutate(limpia ? "SUCIA" : "LIMPIA")}
            >
              {limpia ? "Marcar por limpiar" : "Marcar como limpia"}
            </Boton>
            {ocupante ? null : (
              <Boton
                variant="outline"
                ocupado={estado.isPending}
                onClick={() =>
                  estado.mutate(
                    habitacion.estado === "DISPONIBLE"
                      ? "MANTENIMIENTO"
                      : "DISPONIBLE",
                  )
                }
              >
                {habitacion.estado === "DISPONIBLE"
                  ? "Poner en mantenimiento"
                  : enMantenimiento
                    ? "Volver a servicio"
                    : "Liberar habitación"}
              </Boton>
            )}
            {ocupante && enMantenimiento ? (
              <Boton
                variant="outline"
                ocupado={estado.isPending}
                onClick={() => estado.mutate("OCUPADA")}
              >
                Volver a servicio
              </Boton>
            ) : null}
          </div>
          {enMantenimiento ? null : (
            <Link
              to={`/reservas/nueva?habitacion=${habitacion.id}`}
              className={estilosBoton({ variant: "secondary", className: "w-full" })}
            >
              Reservar esta habitación
            </Link>
          )}
          <AvisoError error={limpieza.error ?? estado.error} />
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t pt-5">
          <div>
            <dt className="text-sm text-muted-foreground">Precio por noche</dt>
            <dd className="font-semibold">{moneda(habitacion.precioPorNoche)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Capacidad</dt>
            <dd className="font-semibold">
              {plural(habitacion.capacidad, "persona")}
            </dd>
          </div>
          {habitacion.descripcion ? (
            <div className="col-span-2">
              <dt className="text-sm text-muted-foreground">Descripción</dt>
              <dd>{habitacion.descripcion}</dd>
            </div>
          ) : null}
        </dl>

        {usuario?.role === "ADMIN" ? (
          <>
            <FotosHabitacion habitacion={habitacion} />
            <div className="flex flex-wrap gap-2 border-t pt-5">
              <Boton variant="outline" onClick={() => setEditando(true)}>
                Editar datos
              </Boton>
              <Boton
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setEliminando(true)}
              >
                Eliminar
              </Boton>
            </div>
          </>
        ) : null}
      </div>

      {editando ? (
        <FormularioHabitacion
          habitacion={habitacion}
          onCerrar={() => setEditando(false)}
        />
      ) : null}
      {eliminando ? (
        <Confirmacion
          titulo={`¿Eliminar la habitación ${habitacion.numero}?`}
          accion="Eliminar habitación"
          destructiva
          ocupado={eliminar.isPending}
          error={eliminar.error}
          onConfirmar={() => eliminar.mutate()}
          onCerrar={() => setEliminando(false)}
        >
          <p>
            Se borrará con sus fotos y no se puede deshacer. Si solo está fuera de
            uso, ponla en mantenimiento.
          </p>
        </Confirmacion>
      ) : null}
    </Dialogo>
  );
}
