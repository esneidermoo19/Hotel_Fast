import { construirUrlApi } from "./config";
import type { TokenPair } from "./tipos";

const CLAVE_REFRESH = "hotel_web.refreshToken";
const TIEMPO_LIMITE_MS = 15_000;

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refrescoEnCurso: Promise<boolean> | null = null;
let alExpirarSesion: (() => void) | null = null;
let expiracionNotificada = false;

function leerRefreshGuardado(): string | null {
  try {
    return localStorage.getItem(CLAVE_REFRESH);
  } catch {
    return null;
  }
}

export function obtenerAccessToken(): string | null {
  return accessToken;
}

export function obtenerRefreshToken(): string | null {
  // El refresh token rota y lo comparten todas las pestanas: el valor vigente es
  // el guardado. Usar una copia en memoria ya rotada por otra pestana haria que
  // el backend cerrara la sesion completa por reutilizacion.
  return leerRefreshGuardado() ?? refreshToken;
}

export function guardarTokens(token: string, nuevoRefreshToken: string): void {
  accessToken = token;
  refreshToken = nuevoRefreshToken;
  expiracionNotificada = false;
  try {
    localStorage.setItem(CLAVE_REFRESH, nuevoRefreshToken);
  } catch {
    void 0;
  }
}

export function limpiarSesion(): void {
  accessToken = null;
  refreshToken = null;
  try {
    localStorage.removeItem(CLAVE_REFRESH);
  } catch {
    void 0;
  }
}

export function establecerManejadorExpiracion(
  manejador: (() => void) | null,
): void {
  alExpirarSesion = manejador;
}

export function notificarExpiracionSesion(): void {
  if (expiracionNotificada) {
    return;
  }
  expiracionNotificada = true;
  alExpirarSesion?.();
}

async function ejecutarRefresco(): Promise<boolean> {
  const actual = obtenerRefreshToken();

  if (!actual) {
    return false;
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(
    () => controlador.abort(),
    TIEMPO_LIMITE_MS,
  );

  try {
    const respuesta = await fetch(construirUrlApi("/api/auth/refresh"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken: actual }),
      signal: controlador.signal,
    });

    if (respuesta.status === 401 || respuesta.status === 422) {
      limpiarSesion();
      return false;
    }
    if (!respuesta.ok) {
      return false;
    }

    const datos = (await respuesta.json()) as TokenPair;
    guardarTokens(datos.token, datos.refreshToken);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}

/** Evita que dos pestanas roten el mismo refresh token a la vez. */
async function conBloqueoEntrePestanas(
  tarea: () => Promise<boolean>,
): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return await navigator.locks.request("hotel_web.refresh", tarea);
  }
  return tarea();
}

/**
 * Renueva la sesion. Devuelve false tanto si el servidor la rechazo como si no
 * hubo respuesta; en el segundo caso el refresh token se conserva, asi que
 * `obtenerRefreshToken()` permite distinguirlos.
 */
export function renovarSesion(): Promise<boolean> {
  if (refrescoEnCurso) {
    return refrescoEnCurso;
  }

  refrescoEnCurso = conBloqueoEntrePestanas(ejecutarRefresco).finally(() => {
    refrescoEnCurso = null;
  });

  return refrescoEnCurso;
}
