import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import {
  cambiarActivoUsuario,
  listarUsuarios,
  type UsuarioAdmin,
} from "@/api/usuarios";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Avatar } from "@/components/ui/avatar";
import { Boton } from "@/components/ui/button";
import { Confirmacion } from "@/components/ui/confirmacion";
import { Estado } from "@/components/ui/estado";
import { Buscador } from "@/components/ui/filtros";
import { Paginacion } from "@/components/ui/paginacion";
import { Superficie } from "@/components/ui/tabla";
import { useAuth } from "@/features/auth/auth-context";
import { ROL } from "@/lib/etiquetas";
import { useOperacion } from "@/lib/useOperacion";
import { useValorDiferido } from "@/lib/useValorDiferido";

import { FormularioUsuario, RestablecerPassword } from "./FormularioUsuario";

const TAMANO = 15;

type Abierto =
  | { accion: "crear" }
  | { accion: "editar" | "password" | "activo"; usuario: UsuarioAdmin };

export function UsuariosPage() {
  const { usuario: propio } = useAuth();
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const q = useValorDiferido(texto.trim());
  const cerrar = () => setAbierto(null);

  const consulta = useQuery({
    queryKey: ["usuarios", "lista", q, pagina],
    queryFn: () => listarUsuarios({ q, pagina, tamano: TAMANO }),
    placeholderData: keepPreviousData,
  });
  const activar = useOperacion({
    ejecutar: ({ id, activo }: { id: number; activo: boolean }) =>
      cambiarActivoUsuario(id, activo),
    exito: ({ nombre, activo }) =>
      `${nombre} ${activo ? "puede entrar de nuevo" : "ya no puede entrar"}.`,
    alTerminar: cerrar,
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Quién del equipo puede entrar y qué puede ver."
      >
        <Boton variant="outline" onClick={() => setAbierto({ accion: "crear" })}>
          <Plus aria-hidden />
          Nuevo usuario
        </Boton>
      </EncabezadoPagina>
      <Buscador
        aria-label="Buscar usuarios"
        placeholder="Nombre, usuario o correo"
        className="mb-4 max-w-md"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setPagina(1);
        }}
      />

      <Superficie aria-busy={consulta.isFetching}>
        {consulta.isPending ? <EsqueletoLista /> : null}
        {consulta.isError ? (
          <EstadoError
            titulo="No se pudieron cargar los usuarios"
            error={consulta.error}
            onReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data?.items.length === 0 ? (
          <EstadoVacio titulo={`Nadie coincide con “${q}”`} />
        ) : null}
        {consulta.data && consulta.data.items.length > 0 ? (
          <>
            <ul className="divide-y">
              {consulta.data.items.map((usuario) => {
                const esPropio = usuario.id === propio?.id;
                return (
                  <li
                    key={usuario.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5"
                  >
                    <Avatar nombre={usuario.nombre} />
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                        {usuario.nombre}
                        {esPropio ? (
                          <span className="text-sm font-normal text-muted-foreground">
                            (tú)
                          </span>
                        ) : null}
                        {usuario.activo ? null : (
                          <Estado tono="inactiva">Desactivado</Estado>
                        )}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {usuario.username}, {usuario.email}
                      </p>
                      <p className="text-sm md:hidden">{ROL[usuario.role]}</p>
                    </div>
                    <p className="hidden w-32 text-sm md:block">{ROL[usuario.role]}</p>
                    <div className="flex flex-wrap gap-1.5 md:w-[23rem] md:justify-end">
                      <Boton
                        size="sm"
                        variant="outline"
                        onClick={() => setAbierto({ accion: "editar", usuario })}
                      >
                        Editar
                      </Boton>
                      {esPropio ? null : (
                        <>
                          <Boton
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setAbierto({ accion: "password", usuario })
                            }
                          >
                            Nueva contraseña
                          </Boton>
                          <Boton
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              activar.reset();
                              setAbierto({ accion: "activo", usuario });
                            }}
                          >
                            {usuario.activo ? "Desactivar" : "Reactivar"}
                          </Boton>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t px-4 py-3">
              <Paginacion
                pagina={pagina}
                tamano={TAMANO}
                total={consulta.data.total}
                nombre={["usuario", "usuarios"]}
                onCambiar={setPagina}
              />
            </div>
          </>
        ) : null}
      </Superficie>

      {abierto?.accion === "crear" ? <FormularioUsuario onCerrar={cerrar} /> : null}
      {abierto?.accion === "editar" ? (
        <FormularioUsuario
          usuario={abierto.usuario}
          esPropio={abierto.usuario.id === propio?.id}
          onCerrar={cerrar}
        />
      ) : null}
      {abierto?.accion === "password" ? (
        <RestablecerPassword usuario={abierto.usuario} onCerrar={cerrar} />
      ) : null}
      {abierto?.accion === "activo" ? (
        <Confirmacion
          titulo={`${abierto.usuario.activo ? "Desactivar" : "Reactivar"} a ${abierto.usuario.nombre}`}
          accion={abierto.usuario.activo ? "Desactivar" : "Reactivar"}
          destructiva={abierto.usuario.activo}
          ocupado={activar.isPending}
          error={activar.error}
          onConfirmar={() =>
            activar.mutate({
              id: abierto.usuario.id,
              activo: !abierto.usuario.activo,
            })
          }
          onCerrar={cerrar}
        >
          <p>
            {abierto.usuario.activo
              ? "Se cerrarán sus sesiones y no podrá entrar. Su historial se conserva y puedes reactivarlo cuando quieras."
              : "Podrá entrar de nuevo con su usuario y contraseña de antes."}
          </p>
        </Confirmacion>
      ) : null}
    </>
  );
}
