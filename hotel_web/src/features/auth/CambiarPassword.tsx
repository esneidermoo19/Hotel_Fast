import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useAvisar } from "@/components/avisos/avisos-context";
import { AvisoError } from "@/components/estados/AvisoError";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { CampoPassword } from "@/components/ui/campo-password";
import { AccionesDialogo, Dialogo } from "@/components/ui/dialogo";
import { AYUDA_PASSWORD, esquemaPassword } from "@/lib/password";

import { useAuth } from "./auth-context";

const esquema = z
  .object({
    actual: z.string().min(1, "Escribe tu contraseña actual."),
    nueva: esquemaPassword,
    repetida: z.string(),
  })
  .refine((valores) => valores.nueva === valores.repetida, {
    path: ["repetida"],
    message: "Las contraseñas no coinciden.",
  });

type Valores = z.infer<typeof esquema>;

export function CambiarPassword({ onCerrar }: { onCerrar: () => void }) {
  const { cambiarPassword } = useAuth();
  const avisar = useAvisar();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: { actual: "", nueva: "", repetida: "" },
  });
  const mutacion = useMutation({
    mutationFn: ({ actual, nueva }: Valores) => cambiarPassword(actual, nueva),
    onSuccess: () => avisar("Contraseña cambiada. Entra con la nueva."),
  });

  return (
    <Dialogo
      titulo="Cambiar contraseña"
      descripcion="Se cerrarán todas tus sesiones y tendrás que entrar de nuevo."
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit((valores) => mutacion.mutate(valores))}
      >
        <div className="space-y-4">
          <Campo etiqueta="Contraseña actual" error={errors.actual?.message}>
            <CampoPassword autoComplete="current-password" {...register("actual")} />
          </Campo>
          <Campo
            etiqueta="Contraseña nueva"
            ayuda={AYUDA_PASSWORD}
            error={errors.nueva?.message}
          >
            <CampoPassword autoComplete="new-password" {...register("nueva")} />
          </Campo>
          <Campo
            etiqueta="Repite la contraseña nueva"
            error={errors.repetida?.message}
          >
            <CampoPassword autoComplete="new-password" {...register("repetida")} />
          </Campo>
          <AvisoError error={mutacion.error} />
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={mutacion.isPending}>
            Cambiar contraseña
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}
