import type { components } from "@/api/schema";

type Esquemas = components["schemas"];

export type Tono =
  | "disponible"
  | "ocupada"
  | "pendiente"
  | "confirmada"
  | "inactiva"
  | "peligro";

export const ESTADO_RESERVA: Record<
  Esquemas["EstadoReserva"],
  { etiqueta: string; tono: Tono }
> = {
  PENDIENTE: { etiqueta: "Por confirmar", tono: "pendiente" },
  CONFIRMADA: { etiqueta: "Confirmada", tono: "confirmada" },
  CHECK_IN: { etiqueta: "Alojado", tono: "ocupada" },
  CHECK_OUT: { etiqueta: "Finalizada", tono: "inactiva" },
  CANCELADA: { etiqueta: "Cancelada", tono: "peligro" },
  NO_SHOW: { etiqueta: "No se presentó", tono: "peligro" },
};

export const ESTADO_HABITACION: Record<
  Esquemas["EstadoHabitacion"],
  { etiqueta: string; tono: Tono }
> = {
  DISPONIBLE: { etiqueta: "Disponible", tono: "disponible" },
  OCUPADA: { etiqueta: "Ocupada", tono: "ocupada" },
  MANTENIMIENTO: { etiqueta: "Mantenimiento", tono: "inactiva" },
};

export const TIPO_HABITACION: Record<Esquemas["TipoHabitacion"], string> = {
  SIMPLE: "Sencilla",
  DOBLE: "Doble",
  SUITE: "Suite",
  PRESIDENCIAL: "Presidencial",
};

export const TIPO_DOCUMENTO: Record<Esquemas["TipoDocumento"], string> = {
  CC: "Cédula de ciudadanía",
  CE: "Cédula de extranjería",
  PASAPORTE: "Pasaporte",
  TI: "Tarjeta de identidad",
  OTRO: "Otro",
};

const DOCUMENTO_CORTO: Record<Esquemas["TipoDocumento"], string> = {
  CC: "CC",
  CE: "CE",
  PASAPORTE: "Pasaporte",
  TI: "TI",
  OTRO: "Doc.",
};

export function documento(huesped: {
  tipoDocumento: Esquemas["TipoDocumento"];
  numeroDocumento: string;
}): string {
  return `${DOCUMENTO_CORTO[huesped.tipoDocumento]} ${huesped.numeroDocumento}`;
}

export const METODO_PAGO: Record<Esquemas["MetodoPago"], string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia",
  OTRO: "Otro",
};

export const TIPO_PAGO: Record<Esquemas["TipoPago"], string> = {
  ABONO: "Abono",
  PAGO_FINAL: "Pago final",
  REEMBOLSO: "Reembolso",
};

export const ROL: Record<Esquemas["RolUsuario"], string> = {
  ADMIN: "Administrador",
  RECEPCION: "Recepción",
};

/** Pares [valor, etiqueta] para poblar selectores. */
export function opciones<T extends string>(
  mapa: Record<T, string | { etiqueta: string }>,
): [T, string][] {
  return (Object.entries(mapa) as [T, string | { etiqueta: string }][]).map(
    ([valor, texto]) => [
      valor,
      typeof texto === "string" ? texto : texto.etiqueta,
    ],
  );
}
