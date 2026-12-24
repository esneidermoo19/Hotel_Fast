import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { listarAuditoria } from "@/api/auditoria";
import { listarHabitaciones } from "@/api/habitaciones";
import { listarUsuarios } from "@/api/usuarios";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Campo } from "@/components/ui/campo";
import { Input, Selector } from "@/components/ui/input";
import { Paginacion } from "@/components/ui/paginacion";
import { Superficie } from "@/components/ui/tabla";
import { formatearFechaHora } from "@/lib/fechas";

import { ENTIDADES, describirEvento, nombreLegible } from "./describir-evento";

const TAMANO = 20;
const SIN_FILTROS = { entidad: "", usuarioId: "", desde: "", hasta: "" };

function textoDeValor(valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") {
    return "Vacío";
  }
  return typeof valor === "object" ? JSON.stringify(valor) : String(valor);
}

export function AuditoriaPage() {
  const [pagina, setPagina] = useState(1);
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const consulta = useQuery({
    queryKey: ["auditoria", pagina, filtros],
    queryFn: () => listarAuditoria({ ...filtros, pagina, tamano: TAMANO }),
    placeholderData: keepPreviousData,
  });
  const usuarios = useQuery({
    queryKey: ["usuarios", "todos"],
    queryFn: () => listarUsuarios({ pagina: 1, tamano: 100 }),
  });
  const habitaciones = useQuery({
    queryKey: ["habitaciones"],
    queryFn: listarHabitaciones,
  });
  const nombres = new Map([
    ...(usuarios.data?.items ?? []).map(
      ({ id, nombre }) => [`usuarios:${id}`, nombre] as const,
    ),
    ...(habitaciones.data ?? []).map(
      ({ id, numero }) => [`Habitacion:${id}`, String(numero)] as const,
    ),
  ]);

  const cambiar = (campo: keyof typeof SIN_FILTROS) => ({
    value: filtros[campo],
    onChange: (evento: { target: { value: string } }) => {
      setFiltros({ ...filtros, [campo]: evento.target.value });
      setPagina(1);
    },
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Auditoría"
        descripcion="Quién hizo qué, y cuándo."
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:max-w-4xl lg:grid-cols-4">
        <Campo etiqueta="Persona">
          <Selector {...cambiar("usuarioId")}>
            <option value="">Todas</option>
            {usuarios.data?.items.map(({ id, nombre }) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Sobre">
          <Selector {...cambiar("entidad")}>
            <option value="">Todo</option>
            {Object.entries(ENTIDADES).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombreLegible(nombre)}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Desde">
          <Input type="date" max={filtros.hasta || undefined} {...cambiar("desde")} />
        </Campo>
        <Campo etiqueta="Hasta">
          <Input type="date" min={filtros.desde || undefined} {...cambiar("hasta")} />
        </Campo>
      </div>

      <Superficie aria-busy={consulta.isFetching}>
        {consulta.isPending ? <EsqueletoLista filas={8} /> : null}
        {consulta.isError ? (
          <EstadoError
            titulo="No se pudo cargar la auditoría"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data?.items.length === 0 ? (
          <EstadoVacio titulo="No hay registros con estos filtros" />
        ) : null}
        {consulta.data && consulta.data.items.length > 0 ? (
          <>
            <ul className="divide-y">
              {consulta.data.items.map((evento) => {
                const detalle = Object.entries(evento.detalle ?? {});
                const resumen = (
                  <>
                    <span className="block font-semibold">
                      {describirEvento(evento, nombres)}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {evento.usuarioId
                        ? (nombres.get(`usuarios:${evento.usuarioId}`) ??
                          `Usuario n.º ${evento.usuarioId}`)
                        : "Sistema"}
                      , {formatearFechaHora(evento.createdAt)}
                    </span>
                  </>
                );
                return (
                  <li key={evento.id}>
                    {detalle.length > 0 ? (
                      <details>
                        <summary className="cursor-pointer px-4 py-3 marker:text-muted-foreground hover:bg-accent/60 focus-visible:-outline-offset-2">
                          <span className="inline-block w-[calc(100%-1.5rem)] align-top">
                            {resumen}
                          </span>
                        </summary>
                        <dl className="grid gap-x-6 gap-y-2 bg-muted px-9 py-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          {detalle.map(([clave, valor]) => (
                            <div key={clave}>
                              <dt className="text-muted-foreground">
                                {nombreLegible(clave)}
                              </dt>
                              <dd className="break-words font-semibold">
                                {textoDeValor(valor)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    ) : (
                      <div className="py-3 pl-9 pr-4">{resumen}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="border-t px-4 py-3">
              <Paginacion
                pagina={pagina}
                tamano={TAMANO}
                total={consulta.data.total}
                nombre={["registro", "registros"]}
                onCambiar={setPagina}
              />
            </div>
          </>
        ) : null}
      </Superficie>
    </>
  );
}
