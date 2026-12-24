import { solicitar } from "./client";
import { conParametros, cuerpo } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type Huesped = Esquemas["HuespedRead"];
export type DatosHuesped = Esquemas["HuespedCreate"];
export type TipoDocumento = Esquemas["TipoDocumento"];

const RUTA = "/api/huespedes";

export function listarHuespedes(filtros: {
  q?: string;
  pagina: number;
  tamano: number;
}) {
  return solicitar<Esquemas["Pagina_HuespedRead_"]>(conParametros(RUTA, filtros));
}

export function obtenerHuesped(id: number) {
  return solicitar<Huesped>(`${RUTA}/${id}`);
}

export function crearHuesped(datos: DatosHuesped) {
  return solicitar<Huesped>(RUTA, cuerpo("POST", datos));
}

export function actualizarHuesped(id: number, datos: DatosHuesped) {
  return solicitar<Huesped>(`${RUTA}/${id}`, cuerpo("PUT", datos));
}

export function eliminarHuesped(id: number) {
  return solicitar<void>(`${RUTA}/${id}`, { method: "DELETE" });
}

export function listarReservasDeHuesped(id: number) {
  return solicitar<Esquemas["Pagina_ReservaDeHuespedRead_"]>(
    conParametros(`${RUTA}/${id}/reservas`, { pagina: 1, tamano: 20 }),
  );
}
