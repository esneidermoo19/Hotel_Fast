import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";

import { listarHuespedes } from "@/api/huespedes";
import type { Reserva } from "@/api/reservas";
import { AvisoError } from "@/components/estados/AvisoError";
import { Avatar } from "@/components/ui/avatar";
import { Boton } from "@/components/ui/button";
import { Buscador } from "@/components/ui/filtros";
import { FormularioHuesped } from "@/features/huespedes/FormularioHuesped";
import { documento } from "@/lib/etiquetas";
import { useValorDiferido } from "@/lib/useValorDiferido";

export type HuespedElegido = Reserva["huesped"];

const RESULTADOS = 6;

export function SelectorHuesped({
  valor,
  onCambiar,
}: {
  valor: HuespedElegido | null;
  onCambiar: (huesped: HuespedElegido | null) => void;
}) {
  const [texto, setTexto] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const q = useValorDiferido(texto.trim());
  const consulta = useQuery({
    queryKey: ["huespedes", "selector", q],
    queryFn: () => listarHuespedes({ q, pagina: 1, tamano: RESULTADOS }),
    enabled: !valor && q.length >= 2,
  });

  if (valor) {
    return (
      <div className="flex items-center gap-3 rounded-md bg-muted px-4 py-3">
        <Avatar nombre={`${valor.nombres} ${valor.apellidos}`} className="bg-card" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">
            {valor.nombres} {valor.apellidos}
          </p>
          <p className="text-sm text-muted-foreground">{documento(valor)}</p>
        </div>
        <Boton variant="outline" size="sm" onClick={() => onCambiar(null)}>
          Cambiar
        </Boton>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Buscador
          aria-label="Buscar huésped"
          placeholder="Nombre, apellido o documento"
          className="flex-1"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={(evento) => {
            // Enter busca; no debe enviar el formulario de la reserva.
            if (evento.key === "Enter") {
              evento.preventDefault();
            }
          }}
        />
        <Boton variant="outline" onClick={() => setRegistrando(true)}>
          <UserPlus aria-hidden />
          Registrar huésped
        </Boton>
      </div>
      <AvisoError error={consulta.error} />
      <div aria-live="polite">
        {consulta.data?.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nadie coincide con “{q}”. Regístralo si es su primera visita.
          </p>
        ) : null}
        {consulta.data && consulta.data.items.length > 0 ? (
          <ul className="divide-y rounded-md border">
            {consulta.data.items.map((huesped) => (
              <li key={huesped.id}>
                <button
                  type="button"
                  onClick={() => {
                    onCambiar(huesped);
                    setTexto("");
                  }}
                  className="flex w-full flex-wrap items-baseline justify-between gap-x-4 px-4 py-2.5 text-left hover:bg-accent focus-visible:-outline-offset-2"
                >
                  <span className="font-semibold">
                    {huesped.nombres} {huesped.apellidos}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {documento(huesped)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {registrando ? (
        <FormularioHuesped
          onGuardado={onCambiar}
          onCerrar={() => setRegistrando(false)}
        />
      ) : null}
    </div>
  );
}
