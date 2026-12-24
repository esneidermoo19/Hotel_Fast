import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { obtenerReportes } from "@/api/reportes";
import { EstadoError } from "@/components/estados/EstadoError";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { FiltroOpciones } from "@/components/ui/filtros";
import { Input } from "@/components/ui/input";
import { Superficie, Tabla, Td, Th } from "@/components/ui/tabla";
import { METODO_PAGO, TIPO_HABITACION } from "@/lib/etiquetas";
import {
  contarNoches,
  formatearFecha,
  formatearRango,
  hoyEnHotel,
  sumarDias,
} from "@/lib/fechas";
import { moneda, numero, plural } from "@/lib/formato";

import { GraficoBarras, type PuntoDia } from "./GraficoBarras";

type Periodo = "7" | "30" | "mes" | "mes-anterior" | "otro";

const MAXIMO_BARRAS = 92;

function rangoDe(periodo: Exclude<Periodo, "otro">): [string, string] {
  const hoy = hoyEnHotel();
  const inicioDeMes = `${hoy.slice(0, 7)}-01`;
  switch (periodo) {
    case "7":
      return [sumarDias(hoy, -6), hoy];
    case "30":
      return [sumarDias(hoy, -29), hoy];
    case "mes":
      return [inicioDeMes, hoy];
    case "mes-anterior": {
      const ultimo = sumarDias(inicioDeMes, -1);
      return [`${ultimo.slice(0, 7)}-01`, ultimo];
    }
  }
}

/** La API solo devuelve dias con pagos: los demas se completan en cero. */
function completarDias(desde: string, hasta: string, datos: PuntoDia[]): PuntoDia[] {
  const porFecha = new Map(datos.map(({ fecha, total }) => [fecha, total]));
  return Array.from({ length: contarNoches(desde, hasta) + 1 }, (_, i) => {
    const fecha = sumarDias(desde, i);
    return { fecha, total: porFecha.get(fecha) ?? 0 };
  });
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Superficie>
      <h2 className="ancho-rotulo px-5 pb-3 pt-5 text-lg font-bold">{titulo}</h2>
      {children}
    </Superficie>
  );
}

function SinDatos({ children }: { children: ReactNode }) {
  return <p className="px-5 pb-5 text-sm text-muted-foreground">{children}</p>;
}

export function ReportesPage() {
  const [periodo, setPeriodo] = useState<Periodo>("30");
  const [[desde, hasta], setRango] = useState(() => rangoDe("30"));
  const rangoValido = Boolean(desde && hasta && desde <= hasta);

  const consulta = useQuery({
    queryKey: ["reportes", desde, hasta],
    queryFn: () => obtenerReportes(desde, hasta),
    enabled: rangoValido,
    placeholderData: keepPreviousData,
  });
  const datos = consulta.data;

  return (
    <>
      <EncabezadoPagina
        titulo="Reportes"
        descripcion={rangoValido ? formatearRango(desde, hasta) : null}
      />
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <FiltroOpciones<Periodo>
          etiqueta="Periodo"
          valor={periodo}
          onCambiar={(valor) => {
            setPeriodo(valor);
            if (valor !== "otro") {
              setRango(rangoDe(valor));
            }
          }}
          opciones={[
            { valor: "7", etiqueta: "7 días" },
            { valor: "30", etiqueta: "30 días" },
            { valor: "mes", etiqueta: "Este mes" },
            { valor: "mes-anterior", etiqueta: "Mes anterior" },
            { valor: "otro", etiqueta: "Otras fechas" },
          ]}
        />
        {periodo === "otro" ? (
          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Desde"
              className="w-36"
              value={desde}
              max={hasta}
              onChange={(evento) => setRango([evento.target.value, hasta])}
            />
            <span className="text-sm text-muted-foreground">a</span>
            <Input
              type="date"
              aria-label="Hasta"
              className="w-36"
              value={hasta}
              min={desde}
              onChange={(evento) => setRango([desde, evento.target.value])}
            />
          </div>
        ) : null}
      </div>

      {rangoValido ? null : (
        <p role="alert" className="mb-4 font-medium text-destructive">
          La fecha inicial debe ser anterior a la final.
        </p>
      )}
      {consulta.isError ? (
        <Superficie>
          <EstadoError
            titulo="No se pudieron cargar los reportes"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        </Superficie>
      ) : null}
      {consulta.isLoading ? <Esqueleto className="h-96" /> : null}

      {datos && !consulta.isError ? (
        <div className="space-y-5" aria-busy={consulta.isFetching}>
          <Superficie className="p-5">
            <h2 className="text-sm text-muted-foreground">Recaudo neto</h2>
            <p className="ancho-estrecho text-4xl font-extrabold leading-tight">
              {moneda(datos.ingresos.totalNeto)}
            </p>
            {datos.ingresos.totalReembolsos > 0 ? (
              <p className="text-sm text-muted-foreground">
                Ya descontados {moneda(datos.ingresos.totalReembolsos)} en
                reembolsos.
              </p>
            ) : null}
            {datos.ingresos.porDia.length > 0 ? (
              <div className="mt-6">
                {contarNoches(datos.ingresos.desde, datos.ingresos.hasta) <
                MAXIMO_BARRAS ? (
                  <GraficoBarras
                    datos={completarDias(
                      datos.ingresos.desde,
                      datos.ingresos.hasta,
                      datos.ingresos.porDia,
                    )}
                  />
                ) : null}
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Ver los días en tabla
                  </summary>
                  <div className="mt-2 max-h-80 overflow-y-auto">
                    <Tabla titulo="Recaudo neto por día">
                      <thead>
                        <tr>
                          <Th className="pl-0">Día</Th>
                          <Th className="text-right">Recaudo</Th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {datos.ingresos.porDia.map(({ fecha, total }) => (
                          <tr key={fecha}>
                            <Td className="py-2 pl-0">{formatearFecha(fecha)}</Td>
                            <Td className="py-2 text-right font-semibold">
                              {moneda(total)}
                            </Td>
                          </tr>
                        ))}
                      </tbody>
                    </Tabla>
                  </div>
                </details>
              </div>
            ) : (
              <p className="mt-2 text-muted-foreground">
                No se registraron pagos en estas fechas.
              </p>
            )}
          </Superficie>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
            <Bloque titulo="Por medio de pago">
              {datos.ingresos.porMetodo.length === 0 ? (
                <SinDatos>Sin pagos en estas fechas.</SinDatos>
              ) : (
                <Tabla titulo="Recaudo por medio de pago">
                  <tbody className="divide-y border-t">
                    {datos.ingresos.porMetodo.map(({ metodo, total }) => (
                      <tr key={metodo}>
                        <Td className="pl-5">{METODO_PAGO[metodo]}</Td>
                        <Td className="pr-5 text-right font-semibold">
                          {moneda(total)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
              )}
            </Bloque>

            <Bloque titulo="Ocupación">
              <p className="px-5 pb-4 text-sm">
                {plural(datos.ocupacion.nochesEstancia, "noche reservada", "noches reservadas")},{" "}
                {plural(datos.ocupacion.checkIns, "check-in")} y{" "}
                {plural(datos.ocupacion.checkOuts, "check-out")}.
              </p>
              {datos.ocupacion.porTipo.length > 0 ? (
                <Tabla titulo="Ocupación por tipo de habitación">
                  <thead className="border-t">
                    <tr>
                      <Th className="pl-5">Tipo</Th>
                      <Th className="text-right">Reservas</Th>
                      <Th className="pr-5 text-right">Noches</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {datos.ocupacion.porTipo.map(({ tipo, reservas, noches }) => (
                      <tr key={tipo}>
                        <Td className="pl-5">{TIPO_HABITACION[tipo]}</Td>
                        <Td className="text-right">{numero(reservas)}</Td>
                        <Td className="pr-5 text-right font-semibold">
                          {numero(noches)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
              ) : null}
            </Bloque>

            <Bloque titulo="Consumos">
              {datos.consumos.porDescripcion.length === 0 ? (
                <SinDatos>Sin consumos en estas fechas.</SinDatos>
              ) : (
                <Tabla titulo="Consumos por concepto">
                  <tbody className="divide-y border-t">
                    {[...datos.consumos.porDescripcion]
                      .sort((a, b) => b.total - a.total)
                      .map(({ descripcion, cantidad, total }) => (
                        <tr key={descripcion}>
                          <Td className="pl-5">
                            {descripcion}
                            <span className="block text-muted-foreground">
                              {plural(cantidad, "unidad", "unidades")}
                            </span>
                          </Td>
                          <Td className="pr-5 text-right font-semibold">
                            {moneda(total)}
                          </Td>
                        </tr>
                      ))}
                    <tr>
                      <Td className="pl-5 font-semibold">Total</Td>
                      <Td className="pr-5 text-right font-semibold">
                        {moneda(datos.consumos.total)}
                      </Td>
                    </tr>
                  </tbody>
                </Tabla>
              )}
            </Bloque>
          </div>
        </div>
      ) : null}
    </>
  );
}
