import { useState } from "react";

import type { Habitacion } from "@/api/habitaciones";
import { FichaHabitacion } from "@/features/habitaciones/FichaHabitacion";

import { Casillero } from "./Casillero";
import type { useTablero } from "./useTablero";

function agruparPorPiso(habitaciones: Habitacion[]): [number, Habitacion[]][] {
  const pisos = new Map<number, Habitacion[]>();
  for (const habitacion of habitaciones) {
    pisos.set(habitacion.piso, [...(pisos.get(habitacion.piso) ?? []), habitacion]);
  }
  return [...pisos.entries()].sort(([a], [b]) => a - b);
}

/** Casillero de llaves por piso. Siempre usa los tonos del tema oscuro. */
export function Tablero({
  habitaciones,
  datos,
}: {
  habitaciones: Habitacion[];
  datos: Pick<ReturnType<typeof useTablero>, "hoy" | "ocupantes" | "llegadas">;
}) {
  const [abierta, setAbierta] = useState<number | null>(null);
  const seleccionada = habitaciones.find(({ id }) => id === abierta);

  return (
    <>
      <div className="rounded-lg bg-tablero">
        <div className="dark space-y-5 p-4 text-foreground sm:p-5">
          {agruparPorPiso(habitaciones).map(([piso, delPiso]) => (
            <section key={piso} aria-label={`Piso ${piso}`}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                Piso {piso}
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
                {delPiso.map((habitacion) => (
                  <Casillero
                    key={habitacion.id}
                    habitacion={habitacion}
                    ocupante={datos.ocupantes.get(habitacion.id)}
                    llegada={datos.llegadas.get(habitacion.id)}
                    hoy={datos.hoy}
                    onAbrir={() => setAbierta(habitacion.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      {seleccionada ? (
        <FichaHabitacion
          habitacion={seleccionada}
          ocupante={datos.ocupantes.get(seleccionada.id)}
          llegada={datos.llegadas.get(seleccionada.id)}
          onCerrar={() => setAbierta(null)}
        />
      ) : null}
    </>
  );
}
