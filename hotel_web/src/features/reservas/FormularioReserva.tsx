import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";

import {
  actualizarReserva,
  consultarDisponibilidad,
  crearReserva,
  type Reserva,
} from "@/api/reservas";
import { AvisoError } from "@/components/estados/AvisoError";
import { EstadoError } from "@/components/estados/EstadoError";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { AreaTexto, Input } from "@/components/ui/input";
import { Superficie } from "@/components/ui/tabla";
import {
  contarNoches,
  formatearRango,
  hoyEnHotel,
  sumarDias,
} from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import { useOperacion } from "@/lib/useOperacion";

import { SelectorHabitacion } from "./SelectorHabitacion";
import { SelectorHuesped, type HuespedElegido } from "./SelectorHuesped";

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Superficie className="p-5">
      <h2 className="ancho-rotulo mb-4 text-lg font-bold">{titulo}</h2>
      {children}
    </Superficie>
  );
}

export interface InicioReserva {
  entrada?: string;
  habitacionId?: number;
  huesped?: HuespedElegido;
}

/** Alta y edicion: fechas, habitacion libre, huesped y resumen con el total. */
export function FormularioReserva({
  reserva,
  inicio,
}: {
  reserva?: Reserva;
  inicio?: InicioReserva;
}) {
  const navigate = useNavigate();
  const hoy = hoyEnHotel();
  const entradaInicial = reserva?.fechaEntrada ?? inicio?.entrada ?? hoy;
  const [entrada, setEntrada] = useState(entradaInicial);
  const [salida, setSalida] = useState(
    reserva?.fechaSalida ?? sumarDias(entradaInicial, 1),
  );
  const [personas, setPersonas] = useState(reserva?.numeroHuespedes ?? 1);
  const [habitacionId, setHabitacionId] = useState<number | null>(
    reserva?.habitacion.id ?? inicio?.habitacionId ?? null,
  );
  const [huesped, setHuesped] = useState<HuespedElegido | null>(
    reserva?.huesped ?? inicio?.huesped ?? null,
  );
  const [observaciones, setObservaciones] = useState(reserva?.observaciones ?? "");
  const [intentoEnviar, setIntentoEnviar] = useState(false);

  const noches = contarNoches(entrada, salida);
  // Una reserva ya iniciada conserva su entrada aunque sea anterior a hoy.
  const entradaPasada = entrada < hoy && entrada !== reserva?.fechaEntrada;
  const fechasValidas = noches > 0 && !entradaPasada && personas >= 1;

  const disponibilidad = useQuery({
    queryKey: ["reservas", "disponibilidad", entrada, salida, personas, reserva?.id],
    queryFn: () =>
      consultarDisponibilidad({
        entrada,
        salida,
        huespedes: personas,
        excluirReservaId: reserva?.id,
      }),
    enabled: fechasValidas,
    // Otra persona puede reservar mientras tanto: siempre se consulta de nuevo.
    staleTime: 0,
  });
  const libres = fechasValidas ? disponibilidad.data : undefined;
  const elegida = libres?.find(({ id }) => id === habitacionId);
  const precioNoche =
    reserva &&
    elegida?.id === reserva.habitacion.id &&
    entrada === reserva.fechaEntrada &&
    salida === reserva.fechaSalida
      ? reserva.precioNocheAplicado
      : elegida?.precioPorNoche;

  const guardar = useOperacion({
    ejecutar: (datos: {
      habitacionId: number;
      huespedId: number;
    }) => {
      const cuerpo = {
        ...datos,
        fechaEntrada: entrada,
        fechaSalida: salida,
        numeroHuespedes: personas,
        observaciones: observaciones.trim(),
      };
      return reserva
        ? actualizarReserva(reserva.id, cuerpo)
        : crearReserva({ ...cuerpo, observaciones: cuerpo.observaciones || null });
    },
    exito: ({ codigo }) =>
      reserva ? "Cambios guardados." : `Reserva ${codigo} creada.`,
    alTerminar: ({ id }) => navigate(`/reservas/${id}`, { replace: true }),
  });

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    setIntentoEnviar(true);
    if (elegida && huesped) {
      guardar.mutate({ habitacionId: elegida.id, huespedId: huesped.id });
    }
  };

  const pendientes = [
    fechasValidas ? null : "revisa las fechas",
    elegida ? null : "elige una habitación",
    huesped ? null : "elige el huésped",
  ].filter(Boolean);

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="space-y-5">
        <Seccion titulo="Fechas y personas">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_8rem]">
            <Campo
              etiqueta="Entrada"
              error={
                entradaPasada ? "La entrada no puede ser anterior a hoy." : undefined
              }
            >
              <Input
                type="date"
                min={reserva && reserva.fechaEntrada < hoy ? reserva.fechaEntrada : hoy}
                value={entrada}
                onChange={(evento) => {
                  const nueva = evento.target.value;
                  if (nueva && salida <= nueva) {
                    setSalida(sumarDias(nueva, Math.max(1, noches)));
                  }
                  setEntrada(nueva);
                }}
              />
            </Campo>
            <Campo
              etiqueta="Salida"
              error={
                entrada && salida && noches < 1
                  ? "Debe ser después de la entrada."
                  : undefined
              }
            >
              <Input
                type="date"
                min={entrada ? sumarDias(entrada, 1) : hoy}
                value={salida}
                onChange={(evento) => setSalida(evento.target.value)}
              />
            </Campo>
            <Campo
              etiqueta="Personas"
              error={personas >= 1 ? undefined : "Mínimo 1."}
              className="col-span-2 sm:col-span-1"
            >
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                value={personas || ""}
                onChange={(evento) =>
                  setPersonas(Math.trunc(Number(evento.target.value)))
                }
              />
            </Campo>
          </div>
        </Seccion>

        <Seccion titulo="Habitación">
          {!fechasValidas ? (
            <p className="text-muted-foreground">
              Completa las fechas para ver qué habitaciones están libres.
            </p>
          ) : disponibilidad.isPending ? (
            <Esqueleto className="h-28" />
          ) : disponibilidad.isError ? (
            <EstadoError
              titulo="No se pudo consultar la disponibilidad"
              error={disponibilidad.error}
              onReintentar={() => void disponibilidad.refetch()}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {libres?.length
                  ? `${plural(libres.length, "habitación libre", "habitaciones libres")} para ${plural(personas, "persona")}.`
                  : "No hay habitaciones libres para esas fechas y personas. Prueba con otras fechas o divide el grupo en varias reservas."}
              </p>
              {habitacionId && !elegida && libres?.length ? (
                <p className="rounded-md bg-pendiente/10 px-4 py-3 text-sm font-semibold text-pendiente">
                  La habitación que tenías elegida no está libre con estos datos.
                  Elige otra.
                </p>
              ) : null}
              {libres?.length ? (
                <SelectorHabitacion
                  libres={libres}
                  valor={habitacionId}
                  onCambiar={setHabitacionId}
                />
              ) : null}
            </div>
          )}
        </Seccion>

        <Seccion titulo="Huésped">
          <SelectorHuesped valor={huesped} onCambiar={setHuesped} />
          <Campo etiqueta="Observaciones" opcional className="mt-5">
            <AreaTexto
              maxLength={1000}
              placeholder="Hora estimada de llegada, cuna, pedidos especiales"
              value={observaciones}
              onChange={(evento) => setObservaciones(evento.target.value)}
            />
          </Campo>
        </Seccion>
      </div>

      <Superficie
        aria-labelledby="titulo-resumen"
        className="p-5 lg:sticky lg:top-24"
      >
        <h2 id="titulo-resumen" className="ancho-rotulo text-lg font-bold">
          Resumen
        </h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Estancia</dt>
            <dd className="text-right font-semibold">
              {noches > 0 ? (
                <>
                  {formatearRango(entrada, salida)}
                  <br />
                  {plural(noches, "noche")}
                </>
              ) : (
                "Sin fechas"
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Habitación</dt>
            <dd className="font-semibold">{elegida?.numero ?? "Sin elegir"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Huésped</dt>
            <dd className="text-right font-semibold">
              {huesped ? `${huesped.nombres} ${huesped.apellidos}` : "Sin elegir"}
            </dd>
          </div>
        </dl>
        {precioNoche !== undefined ? (
          <div className="mt-4 border-t pt-4">
            <p className="text-sm text-muted-foreground">
              {plural(noches, "noche")} × {moneda(precioNoche)}
            </p>
            <p className="ancho-estrecho text-3xl font-extrabold">
              {moneda(noches * precioNoche)}
            </p>
          </div>
        ) : null}
        <div className="mt-5 space-y-3">
          <AvisoError error={guardar.error} />
          {intentoEnviar && pendientes.length > 0 ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              Antes de guardar, {pendientes.join(", ")}.
            </p>
          ) : null}
          <Boton
            type="submit"
            size="lg"
            className="w-full"
            ocupado={guardar.isPending}
          >
            {reserva ? "Guardar cambios" : "Crear reserva"}
          </Boton>
          {reserva ? null : (
            <p className="text-sm text-muted-foreground">
              Quedará por confirmar hasta que la confirmes.
            </p>
          )}
        </div>
      </Superficie>
    </form>
  );
}
