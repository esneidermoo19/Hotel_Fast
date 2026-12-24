import { useState } from "react";
import { Plus } from "lucide-react";

import type { Habitacion } from "@/api/habitaciones";
import { EstadoError } from "@/components/estados/EstadoError";
import { EstadoVacio } from "@/components/estados/EstadoVacio";
import { Esqueleto } from "@/components/estados/Esqueleto";
import { EncabezadoPagina } from "@/components/layout/EncabezadoPagina";
import { Boton } from "@/components/ui/button";
import { FiltroOpciones } from "@/components/ui/filtros";
import { Superficie } from "@/components/ui/tabla";
import { useAuth } from "@/features/auth/auth-context";
import { Tablero } from "@/features/tablero/Tablero";
import { useTablero } from "@/features/tablero/useTablero";
import { plural } from "@/lib/formato";

import { FormularioHabitacion } from "./FormularioHabitacion";

type Filtro = "todas" | "listas" | "limpiar" | "ocupadas" | "mantenimiento";

const FILTROS: {
  valor: Filtro;
  etiqueta: string;
  cumple: (habitacion: Habitacion) => boolean;
}[] = [
  { valor: "todas", etiqueta: "Todas", cumple: () => true },
  {
    valor: "listas",
    etiqueta: "Listas",
    cumple: (h) => h.estado === "DISPONIBLE" && h.limpieza === "LIMPIA",
  },
  {
    valor: "limpiar",
    etiqueta: "Por limpiar",
    cumple: (h) => h.limpieza === "SUCIA",
  },
  {
    valor: "ocupadas",
    etiqueta: "Ocupadas",
    cumple: (h) => h.estado === "OCUPADA",
  },
  {
    valor: "mantenimiento",
    etiqueta: "Mantenimiento",
    cumple: (h) => h.estado === "MANTENIMIENTO",
  },
];

export function HabitacionesPage() {
  const { usuario } = useAuth();
  const datos = useTablero();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [creando, setCreando] = useState(false);
  const esAdmin = usuario?.role === "ADMIN";
  const todas = datos.habitaciones.data;
  const visibles = todas?.filter(
    FILTROS.find(({ valor }) => valor === filtro)?.cumple ?? (() => true),
  );

  const botonNueva = esAdmin ? (
    <Boton variant="outline" onClick={() => setCreando(true)}>
      <Plus aria-hidden />
      Nueva habitación
    </Boton>
  ) : null;

  return (
    <>
      <EncabezadoPagina
        titulo="Habitaciones"
        descripcion={todas ? plural(todas.length, "habitación", "habitaciones") : null}
      >
        {botonNueva}
      </EncabezadoPagina>

      {datos.habitaciones.isPending ? <Esqueleto className="h-96" /> : null}
      {datos.habitaciones.isError ? (
        <Superficie>
          <EstadoError
            titulo="No se pudieron cargar las habitaciones"
            error={datos.habitaciones.error}
            onReintentar={() => void datos.habitaciones.refetch()}
          />
        </Superficie>
      ) : null}

      {todas && visibles ? (
        todas.length === 0 ? (
          <Superficie>
            <EstadoVacio
              titulo="Aún no hay habitaciones"
              descripcion="Crea la primera para empezar a recibir reservas."
            >
              {botonNueva}
            </EstadoVacio>
          </Superficie>
        ) : (
          <div className="space-y-4">
            <FiltroOpciones
              etiqueta="Filtrar habitaciones"
              valor={filtro}
              onCambiar={setFiltro}
              opciones={FILTROS.map(({ valor, etiqueta, cumple }) => ({
                valor,
                etiqueta,
                cantidad: todas.filter(cumple).length,
              }))}
            />
            {visibles.length > 0 ? (
              <Tablero habitaciones={visibles} datos={datos} />
            ) : (
              <Superficie>
                <EstadoVacio titulo="Ninguna habitación en este estado" />
              </Superficie>
            )}
          </div>
        )
      ) : null}

      {creando ? <FormularioHabitacion onCerrar={() => setCreando(false)} /> : null}
    </>
  );
}
