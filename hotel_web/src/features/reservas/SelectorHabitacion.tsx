import { useQuery } from "@tanstack/react-query";
import { BedDouble } from "lucide-react";

import { listarHabitaciones } from "@/api/habitaciones";
import { resolverUrlMedia } from "@/api/media";
import type { HabitacionLibre } from "@/api/reservas";
import { TIPO_HABITACION } from "@/lib/etiquetas";
import { moneda, plural } from "@/lib/formato";

export function SelectorHabitacion({
  libres,
  valor,
  onCambiar,
}: {
  libres: HabitacionLibre[];
  valor: number | null;
  onCambiar: (id: number) => void;
}) {
  // Solo aporta las fotos; la disponibilidad manda en que se puede elegir.
  const { data: habitaciones } = useQuery({
    queryKey: ["habitaciones"],
    queryFn: listarHabitaciones,
  });
  const fotos = new Map(
    habitaciones?.map(({ id, imagenPrincipalUrl }) => [id, imagenPrincipalUrl]),
  );

  return (
    <fieldset>
      <legend className="sr-only">Habitación</legend>
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {libres.map((habitacion) => {
          const foto = resolverUrlMedia(fotos.get(habitacion.id));
          return (
            <label
              key={habitacion.id}
              className="group relative flex cursor-pointer overflow-hidden rounded-md border border-input bg-card transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:ring-1 has-[:checked]:ring-primary has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
            >
              <input
                type="radio"
                name="habitacion"
                value={habitacion.id}
                checked={valor === habitacion.id}
                onChange={() => onCambiar(habitacion.id)}
                className="sr-only"
              />
              <span className="relative flex w-24 shrink-0 items-center justify-center bg-muted">
                {foto ? (
                  <img src={foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <BedDouble className="h-6 w-6 text-muted-foreground" aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1 px-3 py-2.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="ancho-estrecho text-2xl font-extrabold leading-none">
                    {habitacion.numero}
                  </span>
                  <span
                    aria-hidden
                    className="invisible text-xs font-semibold text-primary group-has-[:checked]:visible"
                  >
                    Elegida
                  </span>
                </span>
                <span className="mt-1.5 block text-sm">
                  {TIPO_HABITACION[habitacion.tipo]},{" "}
                  {plural(habitacion.capacidad, "persona")}
                </span>
                <span className="block text-sm font-semibold">
                  {moneda(habitacion.precioPorNoche)}
                  <span className="font-normal text-muted-foreground"> / noche</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
