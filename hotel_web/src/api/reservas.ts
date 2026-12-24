import { solicitar } from "./client";
import { conParametros, cuerpo } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type Reserva = Esquemas["ReservaRead"];
export type ReservaConSaldo = Esquemas["ReservaConSaldo"];
export type ReservaFinalizada = Esquemas["CheckOutRead"];
export type DatosReserva = Esquemas["ReservaCreate"];
export type EstadoReserva = Esquemas["EstadoReserva"];
export type HabitacionLibre = Esquemas["HabitacionResumen"];
export type AccionReserva =
  | "confirmar"
  | "cancelar"
  | "no-show"
  | "check-in"
  | "check-out"
  | "extender";

export interface FiltrosReservas {
  q?: string;
  estado?: EstadoReserva;
  pagina: number;
  tamano: number;
}

export function listarReservas(filtros: FiltrosReservas) {
  return solicitar<Esquemas["Pagina_ReservaRead_"]>(
    conParametros("/api/reservas", { ...filtros }),
  );
}

export function obtenerReserva(id: number) {
  return solicitar<Reserva>(`/api/reservas/${id}`);
}

export function obtenerMovimientos() {
  return solicitar<Esquemas["MovimientosRead"]>("/api/reservas/movimientos");
}

export function obtenerCalendario(desde: string, hasta: string) {
  return solicitar<Reserva[]>(
    conParametros("/api/reservas/calendario", { desde, hasta }),
  );
}

export function consultarDisponibilidad(parametros: {
  entrada: string;
  salida: string;
  huespedes: number;
  excluirReservaId?: number;
}) {
  return solicitar<HabitacionLibre[]>(
    conParametros("/api/reservas/disponibilidad", parametros),
  );
}

export function crearReserva(datos: DatosReserva) {
  return solicitar<Reserva>("/api/reservas", cuerpo("POST", datos));
}

export function actualizarReserva(id: number, datos: Esquemas["ReservaUpdate"]) {
  return solicitar<Reserva>(`/api/reservas/${id}`, cuerpo("PUT", datos));
}

export function ejecutarAccionReserva(
  id: number,
  accion: AccionReserva,
  datos?: { motivo: string } | { nuevaFechaSalida: string },
) {
  return solicitar<Reserva | ReservaFinalizada>(
    `/api/reservas/${id}/${accion}`,
    datos ? cuerpo("POST", datos) : { method: "POST" },
  );
}
