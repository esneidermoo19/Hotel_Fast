import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

const ZONA_HOTEL = "America/Bogota";

const formatoIso = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HOTEL,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const formatoFechaHora = new Intl.DateTimeFormat("es-CO", {
  timeZone: ZONA_HOTEL,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const formatoHora = new Intl.DateTimeFormat("es-CO", {
  timeZone: ZONA_HOTEL,
  hour: "numeric",
  minute: "2-digit",
});

const formatoHora24 = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA_HOTEL,
  hour: "2-digit",
  hourCycle: "h23",
});

/** Espacio duro: "8:00 p. m." no debe partirse en dos lineas. */
function sinCorteEnHora(texto: string): string {
  return texto.replace(/\s([ap])\.\s?m\./, "\u00a0$1.\u00a0m.");
}

/** Fecha de hoy en el hotel (Bogota) como AAAA-MM-DD, sin importar el equipo. */
export function hoyEnHotel(): string {
  return formatoIso.format(new Date());
}

/** "Buenas noches" segun la hora del hotel. */
export function saludoDelMomento(): string {
  const hora = Number(formatoHora24.format(new Date()));
  if (hora >= 5 && hora < 12) {
    return "Buenos días";
  }
  return hora >= 12 && hora < 19 ? "Buenas tardes" : "Buenas noches";
}

/** Hora actual en el hotel: "2:24 a. m." */
export function horaEnHotel(): string {
  return sinCorteEnHora(formatoHora.format(new Date()));
}

export function sumarDias(fecha: string, dias: number): string {
  return format(addDays(parseISO(fecha), dias), "yyyy-MM-dd");
}

export function contarNoches(entrada: string, salida: string): number {
  if (!entrada || !salida) {
    return 0;
  }
  return Math.max(0, differenceInCalendarDays(parseISO(salida), parseISO(entrada)));
}

export function formatearFecha(iso: string): string {
  return format(parseISO(iso), "d 'de' MMMM 'de' yyyy", { locale: es });
}

export function formatearFechaCorta(iso: string): string {
  return format(parseISO(iso), "EEE d MMM", { locale: es });
}

export function formatearDiaLargo(iso: string): string {
  return format(parseISO(iso), "EEEE d 'de' MMMM", { locale: es });
}

/** "24 – 27 dic" o "30 dic – 2 ene" */
export function formatearRango(entrada: string, salida: string): string {
  const inicio = parseISO(entrada);
  const fin = parseISO(salida);
  const mismoMes = format(inicio, "yyyy-MM") === format(fin, "yyyy-MM");
  return `${format(inicio, mismoMes ? "d" : "d MMM", { locale: es })} – ${format(fin, "d MMM", { locale: es })}`;
}

export function formatearFechaHora(iso: string): string {
  return sinCorteEnHora(formatoFechaHora.format(new Date(iso)));
}
