import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";

import {
  eliminarHuesped,
  listarReservasDeHuesped,
  obtenerHuesped,
} from "@/api/huespedes";
import { EstadoError } from "@/components/estados/EstadoError";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { estilosBoton } from "@/components/ui/boton-estilos";
import { Boton } from "@/components/ui/button";
import { Confirmacion } from "@/components/ui/confirmacion";
import { Dialogo } from "@/components/ui/dialogo";
import { Estado } from "@/components/ui/estado";
import { useAuth } from "@/features/auth/auth-context";
import { ESTADO_RESERVA, documento } from "@/lib/etiquetas";
import { formatearFecha, formatearRango } from "@/lib/fechas";
import { useOperacion } from "@/lib/useOperacion";

import { FormularioHuesped } from "./FormularioHuesped";

export function FichaHuesped({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { usuario } = useAuth();
  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const consulta = useQuery({
    queryKey: ["huespedes", "detalle", id],
    queryFn: () => obtenerHuesped(id),
  });
  const reservas = useQuery({
    queryKey: ["huespedes", "reservas", id],
    queryFn: () => listarReservasDeHuesped(id),
  });
  const eliminar = useOperacion({
    ejecutar: () => eliminarHuesped(id),
    exito: "Huésped eliminado.",
    alTerminar: onCerrar,
  });
  const huesped = consulta.data;

  const datos: [string, string | null | undefined, string?][] = huesped
    ? [
        ["Teléfono", huesped.telefono, `tel:${huesped.telefono}`],
        ["Correo", huesped.email, `mailto:${huesped.email}`],
        ["Nacionalidad", huesped.nacionalidad],
        [
          "Fecha de nacimiento",
          huesped.fechaNacimiento && formatearFecha(huesped.fechaNacimiento),
        ],
        ["Dirección", huesped.direccion],
        ["Observaciones", huesped.observaciones],
      ]
    : [];

  return (
    <Dialogo
      forma="lateral"
      titulo={huesped ? `${huesped.nombres} ${huesped.apellidos}` : "Huésped"}
      descripcion={huesped ? documento(huesped) : null}
      onCerrar={onCerrar}
    >
      {consulta.isPending ? <EsqueletoLista /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo="No se pudo abrir la ficha"
          error={consulta.error}
          onReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {huesped ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/reservas/nueva?huesped=${id}`}
              className={estilosBoton()}
            >
              Crear reserva
            </Link>
            <Boton variant="outline" onClick={() => setEditando(true)}>
              Editar
            </Boton>
            {usuario?.role === "ADMIN" && reservas.data?.total === 0 ? (
              <Boton
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setEliminando(true)}
              >
                Eliminar
              </Boton>
            ) : null}
          </div>

          <dl className="space-y-4">
            {datos
              .filter(([, valor]) => valor)
              .map(([titulo, valor, enlace]) => (
                <div key={titulo}>
                  <dt className="text-sm text-muted-foreground">{titulo}</dt>
                  <dd className="break-words font-semibold">
                    {enlace ? (
                      <a href={enlace} className="underline underline-offset-4">
                        {valor}
                      </a>
                    ) : (
                      valor
                    )}
                  </dd>
                </div>
              ))}
          </dl>

          <section aria-label="Historial de reservas" className="border-t pt-5">
            <h3 className="mb-2 font-semibold">Reservas</h3>
            {reservas.data?.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Este huésped aún no tiene reservas.
              </p>
            ) : null}
            <ul className="-mx-2">
              {reservas.data?.items.map((reserva) => (
                <li key={reserva.id}>
                  <Link
                    to={`/reservas/${reserva.id}`}
                    className="flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-accent"
                  >
                    <span>
                      <span className="block font-semibold">
                        {formatearRango(reserva.fechaEntrada, reserva.fechaSalida)}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {reserva.codigo}
                      </span>
                    </span>
                    <Estado tono={ESTADO_RESERVA[reserva.estado].tono}>
                      {ESTADO_RESERVA[reserva.estado].etiqueta}
                    </Estado>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {editando && huesped ? (
        <FormularioHuesped huesped={huesped} onCerrar={() => setEditando(false)} />
      ) : null}
      {eliminando && huesped ? (
        <Confirmacion
          titulo={`¿Eliminar a ${huesped.nombres} ${huesped.apellidos}?`}
          accion="Eliminar huésped"
          destructiva
          ocupado={eliminar.isPending}
          error={eliminar.error}
          onConfirmar={() => eliminar.mutate()}
          onCerrar={() => setEliminando(false)}
        >
          <p>Se borran sus datos y no se puede deshacer.</p>
        </Confirmacion>
      ) : null}
    </Dialogo>
  );
}
