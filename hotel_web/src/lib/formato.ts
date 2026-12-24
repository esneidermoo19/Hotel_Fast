const formatoMoneda = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatoNumero = new Intl.NumberFormat("es-CO");

export function moneda(valor: number): string {
  return formatoMoneda.format(valor);
}

export function numero(valor: number): string {
  return formatoNumero.format(valor);
}

export function plural(cantidad: number, singular: string, varios?: string): string {
  return `${numero(cantidad)} ${cantidad === 1 ? singular : (varios ?? `${singular}s`)}`;
}
