import type { EventoAuditoria } from "@/api/auditoria";

export const ENTIDADES: Record<string, string> = {
  Reserva: "reserva",
  Pago: "pago",
  Consumo: "consumo",
  Habitacion: "habitación",
  HabitacionImagen: "foto de habitación",
  Huesped: "huésped",
  usuarios: "usuario",
  horarios: "horario",
};

const ACCIONES: Record<string, string> = {
  CREATE: "Creó",
  CREAR: "Agregó",
  UPDATE: "Editó",
  DELETE: "Eliminó",
  ELIMINAR: "Eliminó",
  ANULAR: "Anuló",
  CONFIRMAR: "Confirmó",
  CANCELAR: "Canceló",
  NO_SHOW: "Marcó como no presentada",
  CHECK_IN: "Hizo el check-in de",
  CHECK_OUT: "Hizo el check-out de",
  EXTENDER: "Extendió",
  LIMPIEZA: "Cambió la limpieza de",
  CAMBIAR_ESTADO: "Cambió el estado de",
  CREAR_USUARIO: "Creó",
  ACTUALIZAR_USUARIO: "Editó",
  DESACTIVAR_USUARIO: "Desactivó",
  REACTIVAR_USUARIO: "Reactivó",
  ELIMINAR_USUARIO: "Eliminó",
  RESTABLECER_PASSWORD: "Restableció la contraseña de",
  CAMBIAR_PASSWORD: "Cambió su contraseña:",
  CREAR_HORARIO: "Creó",
  ACTUALIZAR_HORARIO: "Editó",
  ELIMINAR_HORARIO: "Eliminó",
};

/** "check_in_real" o "fechaEntrada" -> "Check in real" / "Fecha entrada". */
export function nombreLegible(clave: string): string {
  const texto = clave
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * `nombres` traduce ids internos a lo que el equipo conoce, con la clave
 * "Entidad:id" (el numero de la habitacion o el nombre de la persona).
 */
export function describirEvento(
  evento: EventoAuditoria,
  nombres: ReadonlyMap<string, string>,
): string {
  const accion = ACCIONES[evento.accion] ?? nombreLegible(evento.accion);
  const entidad = ENTIDADES[evento.entidad] ?? evento.entidad.toLowerCase();
  const codigo =
    evento.detalle?.codigo ?? nombres.get(`${evento.entidad}:${evento.entidadId}`);
  const referencia =
    typeof codigo === "string"
      ? ` ${codigo}`
      : evento.entidadId
        ? ` n.º ${evento.entidadId}`
        : "";
  return `${accion} ${entidad}${referencia}`;
}
