import { solicitar } from "./client";
import { conParametros } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];

export async function obtenerReportes(desde: string, hasta: string) {
  const rango = { desde, hasta };
  const [ingresos, ocupacion, consumos] = await Promise.all([
    solicitar<Esquemas["ReporteIngresosRead"]>(
      conParametros("/api/reportes/ingresos", rango),
    ),
    solicitar<Esquemas["ReporteOcupacionRead"]>(
      conParametros("/api/reportes/ocupacion", rango),
    ),
    solicitar<Esquemas["ReporteConsumosRead"]>(
      conParametros("/api/reportes/consumos", rango),
    ),
  ]);
  return { ingresos, ocupacion, consumos };
}
