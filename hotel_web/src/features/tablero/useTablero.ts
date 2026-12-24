import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { listarHabitaciones } from "@/api/habitaciones";
import {
  obtenerCalendario,
  obtenerMovimientos,
  type Reserva,
} from "@/api/reservas";
import { hoyEnHotel } from "@/lib/fechas";

/** Habitaciones con quien las ocupa hoy y quien esta por llegar. */
export function useTablero() {
  const hoy = hoyEnHotel();
  const habitaciones = useQuery({
    queryKey: ["habitaciones"],
    queryFn: listarHabitaciones,
  });
  const movimientos = useQuery({
    queryKey: ["reservas", "movimientos"],
    queryFn: obtenerMovimientos,
  });
  const calendario = useQuery({
    queryKey: ["reservas", "calendario", hoy, hoy],
    queryFn: () => obtenerCalendario(hoy, hoy),
  });

  const ocupantes = useMemo(() => {
    const mapa = new Map<number, Reserva>();
    for (const reserva of [
      ...(calendario.data ?? []),
      // Quienes salen hoy (o debieron salir) ya no ocupan la noche de hoy.
      ...(movimientos.data?.salidas ?? []),
    ]) {
      if (reserva.estado === "CHECK_IN") {
        mapa.set(reserva.habitacion.id, reserva);
      }
    }
    return mapa;
  }, [calendario.data, movimientos.data]);

  const llegadas = useMemo(
    () =>
      new Map<number, Reserva>(
        (movimientos.data?.llegadas ?? []).map((reserva) => [
          reserva.habitacion.id,
          reserva,
        ]),
      ),
    [movimientos.data],
  );

  return { hoy, habitaciones, movimientos, ocupantes, llegadas };
}
