import { useEffect, useState } from "react";

/** Devuelve `valor` cuando deja de cambiar, para no consultar en cada tecla. */
export function useValorDiferido<T>(valor: T, ms = 300): T {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const temporizador = window.setTimeout(() => setDiferido(valor), ms);
    return () => window.clearTimeout(temporizador);
  }, [valor, ms]);
  return diferido;
}
