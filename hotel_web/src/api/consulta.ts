type Valor = string | number | boolean | null | undefined;

/** Arma una ruta con query string omitiendo los valores vacios. */
export function conParametros(ruta: string, parametros: Record<string, Valor>): string {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== "") {
      consulta.set(clave, String(valor));
    }
  }
  const texto = consulta.toString();
  return texto ? `${ruta}?${texto}` : ruta;
}

export function cuerpo(metodo: "POST" | "PUT" | "PATCH", datos: unknown) {
  return { method: metodo, body: JSON.stringify(datos) };
}
