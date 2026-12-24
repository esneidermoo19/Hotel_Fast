import { Llavero } from "@/components/llavero/Llavero";

const PISOS = [4, 3, 2, 1];
const PUERTAS = [1, 2, 3, 4, 5];
/** Llaves que se llevaron los huespedes: su casillero queda vacio. */
const LLAVES_FUERA = new Set([403, 302, 304, 205, 201, 104]);

/** Casillero de llaves de la recepcion. Decorativo. */
export function TableroLogin() {
  return (
    <div aria-hidden className="grid grid-cols-5 gap-2 xl:gap-3">
      {PISOS.flatMap((piso) =>
        PUERTAS.map((puerta) => {
          const habitacion = piso * 100 + puerta;
          const colgada = !LLAVES_FUERA.has(habitacion);
          return (
            <div
              key={habitacion}
              className="relative flex aspect-[4/5] items-start justify-center rounded-sm bg-tablero-hueco pt-[14%]"
            >
              <span className="absolute top-[11%] h-1.5 w-1.5 rounded-full bg-tablero-muted" />
              {colgada ? (
                <Llavero
                  texto={habitacion}
                  className="h-[78%] w-auto animate-colgar text-tablero-foreground [&_.fill-card]:fill-tablero"
                />
              ) : (
                <span className="ancho-estrecho absolute bottom-2 text-sm font-semibold text-tablero-muted/60">
                  {habitacion}
                </span>
              )}
            </div>
          );
        }),
      )}
    </div>
  );
}
