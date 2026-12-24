import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { listarHuespedes } from "@/api/huespedes";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Avatar } from "@/components/ui/avatar";
import { Boton } from "@/components/ui/button";
import { Buscador } from "@/components/ui/filtros";
import { Paginacion } from "@/components/ui/paginacion";
import { Superficie } from "@/components/ui/tabla";
import { documento } from "@/lib/etiquetas";
import { useValorDiferido } from "@/lib/useValorDiferido";

import { FichaHuesped } from "./FichaHuesped";
import { FormularioHuesped } from "./FormularioHuesped";

const TAMANO = 15;

export function HuespedesPage() {
  const [parametros, setParametros] = useSearchParams();
  const abierto = Number(parametros.get("ver")) || null;
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState(1);
  const [creando, setCreando] = useState(false);
  const q = useValorDiferido(texto.trim());

  const consulta = useQuery({
    queryKey: ["huespedes", "lista", q, pagina],
    queryFn: () => listarHuespedes({ q, pagina, tamano: TAMANO }),
    placeholderData: keepPreviousData,
  });

  const botonNuevo = (
    <Boton variant="outline" onClick={() => setCreando(true)}>
      <Plus aria-hidden />
      Registrar huésped
    </Boton>
  );

  return (
    <>
      <EncabezadoPagina titulo="Huéspedes">{botonNuevo}</EncabezadoPagina>
      <Buscador
        aria-label="Buscar huéspedes"
        placeholder="Nombre, apellido o documento"
        className="mb-4 max-w-md"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setPagina(1);
        }}
      />

      <Superficie aria-busy={consulta.isFetching}>
        {consulta.isPending ? <EsqueletoLista filas={8} /> : null}
        {consulta.isError ? (
          <EstadoError
            titulo="No se pudieron cargar los huéspedes"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data?.items.length === 0 ? (
          <EstadoVacio
            titulo={q ? `Nadie coincide con “${q}”` : "Aún no hay huéspedes"}
            descripcion={
              q
                ? "Revisa la escritura o regístralo si es su primera visita."
                : "Regístralos aquí o al crear una reserva."
            }
          >
            {botonNuevo}
          </EstadoVacio>
        ) : null}
        {consulta.data && consulta.data.items.length > 0 ? (
          <>
            <ul className="divide-y">
              {consulta.data.items.map((huesped) => (
                <li key={huesped.id}>
                  <button
                    type="button"
                    onClick={() => setParametros({ ver: String(huesped.id) })}
                    className="grid w-full grid-cols-[auto_1fr] items-center gap-x-4 px-4 py-3 text-left hover:bg-accent/60 focus-visible:-outline-offset-2 md:grid-cols-[auto_1.3fr_1fr_1.4fr]"
                  >
                    <Avatar
                      nombre={`${huesped.nombres} ${huesped.apellidos}`}
                      className="row-span-2 md:row-span-1"
                    />
                    <span className="truncate font-semibold">
                      {huesped.nombres} {huesped.apellidos}
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {documento(huesped)}
                    </span>
                    <span className="hidden truncate text-sm text-muted-foreground md:block">
                      {[huesped.telefono, huesped.email].filter(Boolean).join(", ") ||
                        "Sin datos de contacto"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t px-4 py-3">
              <Paginacion
                pagina={pagina}
                tamano={TAMANO}
                total={consulta.data.total}
                nombre={["huésped", "huéspedes"]}
                onCambiar={setPagina}
              />
            </div>
          </>
        ) : null}
      </Superficie>

      {creando ? <FormularioHuesped onCerrar={() => setCreando(false)} /> : null}
      {abierto ? (
        <FichaHuesped
          key={abierto}
          id={abierto}
          onCerrar={() => setParametros({}, { replace: true })}
        />
      ) : null}
    </>
  );
}
