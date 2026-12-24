import { Llavero } from "@/components/llavero/Llavero";
import { cn } from "@/lib/utils";

const PISOS = [4, 3, 2, 1];
const PUERTAS = [1, 2, 3, 4, 5];
/** Llaves que se llevaron los huespedes: su casillero queda vacio. */
const LLAVES_FUERA = new Set([403, 302, 304, 205, 201, 104]);

/** La llave del turno: el unico color del tablero. */
const LLAVE_TURNO = 303;

/**
 * Casillero de llaves de la recepcion. Decorativo: al entrar, la llave del
 * turno se descuelga.
 */
export function TableroLogin({ entrando }: { entrando: boolean }) {
  return (
    <div aria-hidden className="grid grid-cols-5 gap-2 xl:gap-3">
      {PISOS.flatMap((piso) =>
        PUERTAS.map((puerta) => {
          const habitacion = piso * 100 + puerta;
          const colgada = !LLAVES_FUERA.has(habitacion);
          return (
            <div
              key={habitacion}
              className={cn(
                "relative flex aspect-[4/5] items-start justify-center rounded-md border bg-tablero-hueco pt-[14%]",
                // En movil basta el piso de la llave del turno.
                piso !== Math.floor(LLAVE_TURNO / 100) && "hidden lg:flex",
              )}
            >
              <span className="absolute top-[11%] h-1.5 w-1.5 rounded-full bg-tablero-muted" />
              {colgada ? (
                <span
                  className={cn(
                    "flex h-[78%] justify-center transition duration-300",
                    entrando &&
                      habitacion === LLAVE_TURNO &&
                      "-translate-y-3 opacity-0",
                  )}
                >
                  <Llavero
                    texto={habitacion}
                    className={cn(
                      "h-full w-auto animate-colgar text-tablero-foreground [&_.fill-card]:fill-tablero-hueco",
                      habitacion === LLAVE_TURNO && "text-disponible",
                    )}
                  />
                </span>
              ) : (
                <span className="ancho-estrecho absolute bottom-1 text-xs lg:bottom-2 lg:text-sm font-semibold text-tablero-muted">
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
