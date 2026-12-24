import { useState, type ReactNode } from "react";

import { AvisoError } from "@/components/estados/AvisoError";

import { Boton } from "./button";
import { Campo } from "./campo";
import { AccionesDialogo, Dialogo } from "./dialogo";
import { AreaTexto } from "./input";

export interface ConfirmacionProps {
  titulo: string;
  children?: ReactNode;
  accion: string;
  volver?: string;
  destructiva?: boolean;
  /** Si se define, pide un motivo escrito con esta etiqueta. */
  motivo?: { etiqueta: string; ejemplo?: string };
  ocupado: boolean;
  error: unknown;
  onConfirmar: (motivo: string) => void;
  onCerrar: () => void;
}

const MINIMO_MOTIVO = 3;

export function Confirmacion({
  titulo,
  children,
  accion,
  volver = "Volver",
  destructiva,
  motivo,
  ocupado,
  error,
  onConfirmar,
  onCerrar,
}: ConfirmacionProps) {
  const [texto, setTexto] = useState("");
  const [faltaMotivo, setFaltaMotivo] = useState(false);

  return (
    <Dialogo titulo={titulo} onCerrar={onCerrar}>
      <form
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault();
          if (motivo && texto.trim().length < MINIMO_MOTIVO) {
            setFaltaMotivo(true);
            return;
          }
          onConfirmar(texto.trim());
        }}
      >
        <div className="space-y-4">
          {children}
          {motivo ? (
            <Campo
              etiqueta={motivo.etiqueta}
              error={faltaMotivo ? "Escribe el motivo (mínimo 3 letras)." : undefined}
            >
              <AreaTexto
                autoFocus
                maxLength={500}
                placeholder={motivo.ejemplo}
                value={texto}
                onChange={(evento) => {
                  setTexto(evento.target.value);
                  setFaltaMotivo(false);
                }}
              />
            </Campo>
          ) : null}
          <AvisoError error={error} />
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            {volver}
          </Boton>
          <Boton
            type="submit"
            variant={destructiva ? "destructive" : "default"}
            ocupado={ocupado}
          >
            {accion}
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}
