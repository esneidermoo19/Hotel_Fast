import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAvisar } from "@/components/avisos/avisos-context";

export interface OpcionesOperacion<TDatos, TResultado> {
  ejecutar: (datos: TDatos) => Promise<TResultado>;
  /** Texto del aviso al terminar; puede depender del resultado. */
  exito?: string | ((resultado: TResultado, datos: TDatos) => string);
  alTerminar?: (resultado: TResultado, datos: TDatos) => void;
}

/**
 * Mutacion de negocio. Al terminar refresca todo lo que este en pantalla: una
 * reserva, un pago o una habitacion cambian a la vez el tablero, el calendario
 * y los indicadores.
 */
export function useOperacion<TDatos = void, TResultado = unknown>({
  ejecutar,
  exito,
  alTerminar,
}: OpcionesOperacion<TDatos, TResultado>) {
  const cliente = useQueryClient();
  const avisar = useAvisar();

  return useMutation<TResultado, unknown, TDatos>({
    mutationFn: ejecutar,
    onSuccess: (resultado, datos) => {
      void cliente.invalidateQueries();
      if (exito) {
        avisar(typeof exito === "string" ? exito : exito(resultado, datos));
      }
      alTerminar?.(resultado, datos);
    },
  });
}
