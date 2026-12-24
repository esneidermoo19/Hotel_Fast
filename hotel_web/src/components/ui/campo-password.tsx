import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

import { Input, type InputProps } from "./input";

/** Contrasena con boton para verla y aviso de Bloq Mayus. */
export const CampoPassword = forwardRef<
  HTMLInputElement,
  InputProps
>(({ onKeyUp, className, ...props }, ref) => {
  const [visible, setVisible] = useState(false);
  const [mayusculas, setMayusculas] = useState(false);
  const Icono = visible ? EyeOff : Eye;

  return (
    <>
      <span className="relative block">
        <Input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn("pr-12", className)}
          onKeyUp={(evento) => {
            setMayusculas(evento.getModifierState("CapsLock"));
            onKeyUp?.(evento);
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((valor) => !valor)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
        >
          <Icono className="h-4 w-4" aria-hidden />
        </button>
      </span>
      {mayusculas ? (
        <p role="status" className="mt-1.5 text-sm font-medium text-pendiente">
          Bloq Mayús está activado.
        </p>
      ) : null}
    </>
  );
});
CampoPassword.displayName = "CampoPassword";
