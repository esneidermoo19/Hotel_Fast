export interface ErrorCampo {
  campo: string;
  mensaje: string;
  tipo?: string;
}

interface SobreError {
  detail?: string;
  code?: string;
  errors?: ErrorCampo[];
}

/**
 * Textos por codigo estable del backend. Solo van aqui los que mejoran el
 * `detail` del servidor; para el resto se muestra ese detalle.
 */
const MENSAJES_POR_CODIGO: Record<string, string> = {
  NO_AUTORIZADO: "Usuario o contraseña incorrectos.",
  CUENTA_BLOQUEADA:
    "Demasiados intentos fallidos. Espera 15 minutos o pide al administrador que restablezca tu contraseña.",
  TOKEN_INVALIDO: "Tu sesión venció. Inicia sesión de nuevo.",
  REFRESH_TOKEN_INVALIDO: "Tu sesión venció. Inicia sesión de nuevo.",
  SIN_PERMISOS: "Tu rol no permite hacer esto. Pídeselo a un administrador.",
  FORMATO_IMAGEN_INVALIDO: "La foto debe ser JPG, PNG o WEBP.",
  IMAGEN_MUY_GRANDE: "La foto pesa más de 5 MB. Elige una más liviana.",
  CUERPO_MUY_GRANDE: "La foto pesa más de 5 MB. Elige una más liviana.",
  MAXIMO_IMAGENES: "Esta habitación ya tiene 10 fotos. Borra una para subir otra.",
  DEMASIADAS_SOLICITUDES: "Demasiados intentos seguidos. Espera un minuto.",
  NO_DISPONIBLE: "El servicio no está disponible en este momento.",
  BASE_DATOS: "El servidor no pudo guardar ni leer los datos. Intenta de nuevo.",
  TIEMPO_AGOTADO: "El servidor tardó demasiado en responder. Intenta de nuevo.",
  RED: "No hay conexión con el servidor. Revisa tu internet.",
  RESERVA_SOLAPADA:
    "La habitación ya tiene otra reserva en esas fechas. Elige otra habitación u otras fechas.",
  HABITACION_INACTIVA: "La habitación está en mantenimiento.",
  HABITACION_CON_HUESPED:
    "La habitación tiene un huésped alojado. Registra primero el check-out.",
  HABITACION_CON_RESERVAS:
    "Esta habitación tiene reservas en su historial y no se puede eliminar. Pásala a mantenimiento si ya no se usa.",
  USUARIO_CON_ACTIVIDAD:
    "Este usuario ya registró operaciones y no se puede eliminar. Desactívalo para impedir su acceso.",
  HUESPED_DUPLICADO: "Ya existe un huésped con ese documento.",
  HUESPED_CON_RESERVAS: "No se puede eliminar un huésped que tiene reservas.",
  HABITACION_NO_LISTA:
    "La habitación no está lista. Debe estar disponible y limpia para recibir el check-in.",
  CAPACIDAD_EXCEDIDA: "La habitación no tiene capacidad para tantas personas.",
  ENTRADA_EN_PASADO:
    "La fecha de entrada ya pasó. Edita las fechas de la reserva para continuar.",
  CHECKIN_ANTES_DE_FECHA: "El check-in se puede hacer desde el día de entrada.",
  ESTANCIA_VENCIDA:
    "La fecha de salida de esta reserva ya pasó. Edita las fechas para continuar.",
  NO_SHOW_ANTES_DE_FECHA:
    "Solo puedes marcarla como no presentada desde el día de entrada.",
  TRANSICION_INVALIDA:
    "La reserva cambió de estado mientras trabajabas. Actualiza la página para ver el actual.",
  RESERVA_NO_EDITABLE: "Esta reserva ya no se puede editar por su estado actual.",
  RANGO_FECHAS_INVALIDO: "La salida debe ser posterior a la entrada.",
};

const MENSAJE_GENERICO = "Ocurrió un error inesperado.";

/** Algunos detalles llegan como "CODIGO_ESPECIFICO: explicacion". */
const DETALLE_CON_CODIGO = /^([A-Z][A-Z_]+): (.+)$/s;

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly errores: ErrorCampo[];

  constructor(
    mensaje: string,
    code: string,
    status: number,
    errores: ErrorCampo[] = [],
  ) {
    super(mensaje);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.errores = errores;
  }
}

export function mensajePorCodigo(
  code: string | undefined,
  respaldo?: string,
): string {
  if (code && MENSAJES_POR_CODIGO[code]) {
    return MENSAJES_POR_CODIGO[code];
  }
  return respaldo?.trim() || MENSAJE_GENERICO;
}

export async function mapearError(respuesta: Response): Promise<ApiError> {
  let sobre: SobreError = {};

  try {
    sobre = (await respuesta.json()) as SobreError;
  } catch {
    sobre = {};
  }

  const errores = Array.isArray(sobre.errors) ? sobre.errors : [];
  const especifico = DETALLE_CON_CODIGO.exec(sobre.detail ?? "");
  const code = especifico?.[1] ?? sobre.code;
  const mensaje =
    errores.length > 0
      ? errores
          .map((error) => error.mensaje.replace(/^Value error, /, ""))
          .join(" ")
      : mensajePorCodigo(code, especifico?.[2] ?? sobre.detail);

  return new ApiError(
    mensaje,
    code ?? "ERROR_DESCONOCIDO",
    respuesta.status,
    errores,
  );
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return MENSAJE_GENERICO;
}
