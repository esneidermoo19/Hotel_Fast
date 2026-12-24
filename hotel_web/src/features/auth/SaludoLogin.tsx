import { useEffect, useState } from "react";

import {
  formatearDiaLargo,
  horaEnHotel,
  hoyEnHotel,
  saludoDelMomento,
} from "@/lib/fechas";

/** Saludo con la fecha y la hora del hotel, al dia mientras la pagina espera. */
export function SaludoLogin() {
  const [, actualizar] = useState(0);

  useEffect(() => {
    const reloj = window.setInterval(() => actualizar((n) => n + 1), 10_000);
    return () => window.clearInterval(reloj);
  }, []);

  return (
    <div>
      <h1 className="ancho-rotulo text-3xl font-extrabold leading-tight">
        {saludoDelMomento()}
      </h1>
      <p className="mt-2 text-muted-foreground">
        <span className="inline-block first-letter:uppercase">
          {formatearDiaLargo(hoyEnHotel())}
        </span>
        , {horaEnHotel()}
      </p>
    </div>
  );
}
