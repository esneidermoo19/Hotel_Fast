import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { obtenerResumenDashboard } from "@/api/dashboard";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { estilosBoton } from "@/components/ui/boton-estilos";
import { Superficie } from "@/components/ui/tabla";
import { Tablero } from "@/features/tablero/Tablero";
import { useTablero } from "@/features/tablero/useTablero";
import { formatearDiaLargo } from "@/lib/fechas";
import { moneda, numero } from "@/lib/formato";

import { ListaMovimientos } from "./ListaMovimientos";

function Resumen() {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: obtenerResumenDashboard,
  });
  const cifras: [string, string][] = data
    ? [
        ["Ocupación", `${numero(data.tasaOcupacion)} %`],
        ["Personas alojadas", numero(data.huespedesAlojados)],
        ["Recaudo de hoy", moneda(data.ingresosDelDia)],
        ["Cuentas por cobrar", numero(data.cuentasConSaldoPendiente)],
      ]
    : [];

  if (!data) {
    return null;
  }
  return (
    <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10">
      {cifras.map(([etiqueta, valor]) => (
        <div key={etiqueta}>
          <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
          <dd className="ancho-estrecho text-2xl font-extrabold leading-tight">
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function HoyPage() {
  const datos = useTablero();
  const { habitaciones, movimientos, hoy } = datos;
  const dia = formatearDiaLargo(hoy);

  return (
    <>
      <EncabezadoPagina titulo={`Hoy, ${dia}`} />
      <Resumen />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="space-y-5 xl:order-2">
          {movimientos.isError ? (
            <Superficie>
              <EstadoError
                titulo="No se pudieron cargar las llegadas y salidas"
                error={movimientos.error}
                onReintentar={() => void movimientos.refetch()}
              />
            </Superficie>
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-1">
              <ListaMovimientos
                titulo="Llegadas"
                vacio="No quedan llegadas por atender."
                tipo="llegada"
                reservas={movimientos.data?.llegadas}
                hoy={hoy}
              />
              <ListaMovimientos
                titulo="Salidas"
                vacio="No quedan salidas por atender."
                tipo="salida"
                reservas={movimientos.data?.salidas}
                hoy={hoy}
              />
            </div>
          )}
        </div>

        <section aria-label="Llaves" className="xl:order-1">
          {habitaciones.isPending ? <Esqueleto className="h-96" /> : null}
          {habitaciones.isError ? (
            <Superficie>
              <EstadoError
                titulo="No se pudieron cargar las habitaciones"
                error={habitaciones.error}
                onReintentar={() => void habitaciones.refetch()}
              />
            </Superficie>
          ) : null}
          {habitaciones.data?.length === 0 ? (
            <Superficie>
              <EstadoVacio
                titulo="El tablero está vacío"
                descripcion="Agrega las habitaciones del hotel para ver aquí sus llaves."
              >
                <Link to="/habitaciones" className={estilosBoton()}>
                  Ir a Habitaciones
                </Link>
              </EstadoVacio>
            </Superficie>
          ) : null}
          {habitaciones.data && habitaciones.data.length > 0 ? (
            <Tablero habitaciones={habitaciones.data} datos={datos} />
          ) : null}
        </section>
      </div>
    </>
  );
}
