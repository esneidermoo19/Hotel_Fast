import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { listarReservas, type EstadoReserva } from "@/api/reservas";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { estilosBoton } from "@/components/ui/boton-estilos";
import { Estado } from "@/components/ui/estado";
import { Buscador, FiltroOpciones } from "@/components/ui/filtros";
import { Paginacion } from "@/components/ui/paginacion";
import { Superficie, Tabla, Td, Th } from "@/components/ui/tabla";
import { ESTADO_RESERVA, documento, opciones } from "@/lib/etiquetas";
import { contarNoches, formatearRango } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import { useValorDiferido } from "@/lib/useValorDiferido";

const TAMANO = 15;

export function ReservasPage() {
  const [parametros, setParametros] = useSearchParams();
  // La busqueda global del encabezado cambia ?q= desde fuera: `key` reinicia
  // el campo de texto con el valor nuevo.
  const q = parametros.get("q") ?? "";
  return (
    <ListaReservas
      key={q}
      busquedaInicial={q}
      onLimpiar={() => setParametros({}, { replace: true })}
    />
  );
}

function ListaReservas({
  busquedaInicial,
  onLimpiar,
}: {
  busquedaInicial: string;
  onLimpiar: () => void;
}) {
  const navigate = useNavigate();
  const [texto, setTexto] = useState(busquedaInicial);
  const [estado, setEstado] = useState<EstadoReserva | "TODAS">("TODAS");
  const [pagina, setPagina] = useState(1);
  const q = useValorDiferido(texto.trim());

  const consulta = useQuery({
    queryKey: ["reservas", "lista", q, estado, pagina],
    queryFn: () =>
      listarReservas({
        q,
        estado: estado === "TODAS" ? undefined : estado,
        pagina,
        tamano: TAMANO,
      }),
    placeholderData: keepPreviousData,
  });
  const filtrando = q !== "" || estado !== "TODAS";

  return (
    <>
      <EncabezadoPagina titulo="Reservas" />
      <div className="mb-4 space-y-3">
        <Buscador
          aria-label="Buscar reservas"
          placeholder="Huésped, documento o código"
          className="max-w-md"
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setPagina(1);
          }}
        />
        <FiltroOpciones
          etiqueta="Filtrar por estado"
          valor={estado}
          onCambiar={(valor) => {
            setEstado(valor);
            setPagina(1);
          }}
          opciones={[
            { valor: "TODAS" as const, etiqueta: "Todas" },
            ...opciones(ESTADO_RESERVA).map(([valor, etiqueta]) => ({
              valor,
              etiqueta,
            })),
          ]}
        />
      </div>

      <Superficie aria-busy={consulta.isFetching}>
        {consulta.isPending ? <EsqueletoLista filas={8} /> : null}
        {consulta.isError ? (
          <EstadoError
            titulo="No se pudieron cargar las reservas"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data?.items.length === 0 ? (
          filtrando ? (
            <EstadoVacio
              titulo="Ninguna reserva coincide"
              descripcion="Prueba con el apellido, el número de documento o quita los filtros."
            >
              <button
                type="button"
                className={estilosBoton({ variant: "outline", size: "sm" })}
                onClick={() => {
                  setTexto("");
                  setEstado("TODAS");
                  setPagina(1);
                  if (busquedaInicial) {
                    onLimpiar();
                  }
                }}
              >
                Quitar filtros
              </button>
            </EstadoVacio>
          ) : (
            <EstadoVacio
              titulo="Aún no hay reservas"
              descripcion="Cuando registres la primera, aparecerá aquí y en el calendario."
            >
              <Link to="/reservas/nueva" className={estilosBoton()}>
                Nueva reserva
              </Link>
            </EstadoVacio>
          )
        ) : null}

        {consulta.data && consulta.data.items.length > 0 ? (
          <>
            <ul className="divide-y md:hidden">
              {consulta.data.items.map((reserva) => (
                <li key={reserva.id}>
                  <Link
                    to={`/reservas/${reserva.id}`}
                    className="flex gap-4 px-4 py-3.5 hover:bg-accent"
                  >
                    <span className="ancho-estrecho w-10 text-xl font-extrabold leading-6">
                      {reserva.habitacion.numero}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {reserva.huesped.nombres} {reserva.huesped.apellidos}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)},{" "}
                        {moneda(reserva.totalEstimado)}
                      </span>
                      <Estado
                        tono={ESTADO_RESERVA[reserva.estado].tono}
                        className="mt-1.5"
                      >
                        {ESTADO_RESERVA[reserva.estado].etiqueta}
                      </Estado>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Tabla titulo="Reservas">
                <thead>
                  <tr>
                    <Th>Huésped</Th>
                    <Th>Habitación</Th>
                    <Th>Estancia</Th>
                    <Th>Estado</Th>
                    <Th className="text-right">Alojamiento</Th>
                    <Th>Código</Th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {consulta.data.items.map((reserva) => (
                    <tr
                      key={reserva.id}
                      className="cursor-pointer hover:bg-accent/60"
                      onClick={() => navigate(`/reservas/${reserva.id}`)}
                    >
                      <Td>
                        <Link
                          to={`/reservas/${reserva.id}`}
                          className="font-semibold hover:underline"
                          onClick={(evento) => evento.stopPropagation()}
                        >
                          {reserva.huesped.nombres} {reserva.huesped.apellidos}
                        </Link>
                        <span className="block text-muted-foreground">
                          {documento(reserva.huesped)}
                        </span>
                      </Td>
                      <Td className="ancho-estrecho text-lg font-extrabold">
                        {reserva.habitacion.numero}
                      </Td>
                      <Td className="whitespace-nowrap">
                        {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)}
                        <span className="block text-muted-foreground">
                          {plural(
                            contarNoches(reserva.fechaEntrada, reserva.fechaSalida),
                            "noche",
                          )}
                          , {plural(reserva.numeroHuespedes, "persona")}
                        </span>
                      </Td>
                      <Td>
                        <Estado tono={ESTADO_RESERVA[reserva.estado].tono}>
                          {ESTADO_RESERVA[reserva.estado].etiqueta}
                        </Estado>
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold">
                        {moneda(reserva.totalEstimado)}
                      </Td>
                      <Td className="whitespace-nowrap text-muted-foreground">
                        {reserva.codigo}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Tabla>
            </div>
            <div className="border-t px-4 py-3">
              <Paginacion
                pagina={pagina}
                tamano={TAMANO}
                total={consulta.data.total}
                nombre={["reserva", "reservas"]}
                onCambiar={setPagina}
              />
            </div>
          </>
        ) : null}
      </Superficie>
    </>
  );
}
