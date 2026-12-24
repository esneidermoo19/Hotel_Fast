import { solicitar } from "./client";
import { cuerpo } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type Habitacion = Esquemas["HabitacionRead"];
export type DatosHabitacion = Esquemas["HabitacionCreate"];
export type EstadoHabitacion = Esquemas["EstadoHabitacion"];
export type EstadoLimpieza = Esquemas["EstadoLimpieza"];
export type TipoHabitacion = Esquemas["TipoHabitacion"];

const RUTA = "/api/habitaciones";

export function listarHabitaciones() {
  return solicitar<Habitacion[]>(RUTA);
}

export function crearHabitacion(datos: DatosHabitacion) {
  return solicitar<Habitacion>(RUTA, cuerpo("POST", datos));
}

export function actualizarHabitacion(id: number, datos: DatosHabitacion) {
  return solicitar<Habitacion>(`${RUTA}/${id}`, cuerpo("PUT", datos));
}

export function eliminarHabitacion(id: number) {
  return solicitar<void>(`${RUTA}/${id}`, { method: "DELETE" });
}

export function actualizarEstadoHabitacion(id: number, estado: EstadoHabitacion) {
  return solicitar<Habitacion>(`${RUTA}/${id}/estado`, cuerpo("PATCH", { estado }));
}

export function actualizarLimpiezaHabitacion(id: number, limpieza: EstadoLimpieza) {
  return solicitar<Habitacion>(
    `${RUTA}/${id}/limpieza`,
    cuerpo("PATCH", { limpieza }),
  );
}

export function subirFoto(id: number, archivo: File) {
  const datos = new FormData();
  datos.append("archivo", archivo);
  return solicitar<unknown>(`${RUTA}/${id}/imagenes`, { method: "POST", body: datos });
}

export function eliminarFoto(id: number, fotoId: number) {
  return solicitar<void>(`${RUTA}/${id}/imagenes/${fotoId}`, { method: "DELETE" });
}

export function marcarFotoPrincipal(id: number, fotoId: number) {
  return solicitar<unknown>(`${RUTA}/${id}/imagenes/${fotoId}/principal`, {
    method: "PATCH",
  });
}
