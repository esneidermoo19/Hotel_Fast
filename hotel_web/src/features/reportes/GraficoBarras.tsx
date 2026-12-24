import { useState } from "react";

import { formatearFecha, formatearFechaCorta } from "@/lib/fechas";
import { moneda } from "@/lib/formato";
import { cn } from "@/lib/utils";

const formatoCompacto = new Intl.NumberFormat("es-CO", {
  notation: "compact",
  maximumFractionDigits: 2,
});

/** Redondea hacia arriba a 1, 2, 2,5 o 5 por potencia de diez. */
function techo(valor: number): number {
  if (valor <= 0) {
    return 0;
  }
  const potencia = 10 ** Math.floor(Math.log10(valor));
  const paso = [1, 2, 2.5, 5, 10].find((p) => p * potencia >= valor) ?? 10;
  return paso * potencia;
}

export interface PuntoDia {
  fecha: string;
  total: number;
}

/** Recaudo neto por dia. Un dia con mas reembolsos que pagos baja del cero. */
export function GraficoBarras({ datos }: { datos: PuntoDia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const maximo = techo(Math.max(0, ...datos.map(({ total }) => total)));
  const minimo = -techo(Math.max(0, ...datos.map(({ total }) => -total)));
  const rango = maximo - minimo || 1;
  const altura = (valor: number) => (valor / rango) * 100;
  const cero = altura(-minimo);
  const marcas = [...new Set([maximo, maximo / 2, 0, minimo])];
  const cadaCuantos = Math.ceil(datos.length / 6);
  const elegido = activo === null ? null : datos[activo];

  return (
    <div>
      <p aria-hidden className="mb-3 h-6 text-sm">
        {elegido ? (
          <>
            <strong>{moneda(elegido.total)}</strong>{" "}
            <span className="text-muted-foreground">
              {formatearFecha(elegido.fecha)}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">
            Elige una barra para ver su día.
          </span>
        )}
      </p>
      <div className="flex gap-2" aria-hidden>
        <div className="relative h-52 w-12 shrink-0 text-right text-xs text-muted-foreground">
          {marcas.map((marca) => (
            <span
              key={marca}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap"
              style={{ bottom: `${cero + altura(marca)}%` }}
            >
              {formatoCompacto.format(marca)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="relative flex h-52"
            onMouseLeave={() => setActivo(null)}
          >
            {marcas.map((marca) => (
              <span
                key={marca}
                className={cn(
                  "absolute inset-x-0 border-t",
                  marca === 0 && "border-input",
                )}
                style={{ bottom: `${cero + altura(marca)}%` }}
              />
            ))}
            {datos.map(({ fecha, total }, indice) => (
              <div
                key={fecha}
                className="relative h-full flex-1"
                onMouseEnter={() => setActivo(indice)}
                onClick={() => setActivo(indice)}
              >
                <span
                  className={cn(
                    "absolute inset-x-px mx-auto max-w-6 bg-primary transition-opacity",
                    total >= 0 ? "rounded-t-sm" : "rounded-b-sm",
                    activo !== null && activo !== indice && "opacity-40",
                  )}
                  style={{
                    height: `${altura(Math.abs(total))}%`,
                    bottom: `${total >= 0 ? cero : cero + altura(total)}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex h-4 text-xs text-muted-foreground">
            {datos.map(({ fecha }, indice) => (
              <span key={fecha} className="relative flex-1">
                {indice % cadaCuantos === 0 ? (
                  <span className="absolute left-0 whitespace-nowrap">
                    {formatearFechaCorta(fecha).replace(/^\S+ /, "")}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
