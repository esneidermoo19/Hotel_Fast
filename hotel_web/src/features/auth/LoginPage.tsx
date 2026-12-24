import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Lock, Moon, Sun, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router";
import { z } from "zod";

import { AvisoError } from "@/components/estados/AvisoError";
import { Marca } from "@/components/llavero/Marca";
import { useTema } from "@/components/layout/tema-context";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { CampoPassword } from "@/components/ui/campo-password";
import { Input } from "@/components/ui/input";
import { useTituloPagina } from "@/lib/useTituloPagina";

import { SaludoLogin } from "./SaludoLogin";
import { TableroLogin } from "./TableroLogin";
import { useAuth } from "./auth-context";

const esquema = z.object({
  identificador: z
    .string()
    .trim()
    .min(1, "Escribe tu usuario o correo.")
    .max(120, "El usuario o correo es demasiado largo."),
  password: z.string().min(1, "Escribe tu contraseña."),
});

type Formulario = z.infer<typeof esquema>;

const AYUDAS = [
  {
    icono: KeyRound,
    pregunta: "¿Olvidaste tu contraseña?",
    respuesta: "Un administrador puede darte una nueva.",
  },
  {
    icono: UserPlus,
    pregunta: "¿Es tu primer turno?",
    respuesta: "Pide a un administrador que cree tu usuario.",
  },
];

interface EstadoNavegacion {
  desde?: string;
}

export function LoginPage() {
  useTituloPagina("Iniciar sesión");
  const { login } = useAuth();
  const { oscuro, alternarTema } = useTema();
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const [error, setError] = useState<unknown>(null);
  const {
    register,
    handleSubmit,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(esquema),
    defaultValues: { identificador: "", password: "" },
  });

  const enviar = async ({ identificador, password }: Formulario) => {
    setError(null);
    try {
      await login({
        ...(identificador.includes("@")
          ? { email: identificador }
          : { username: identificador }),
        password,
      });
      const destino = (ubicacion.state as EstadoNavegacion | null)?.desde ?? "/";
      navigate(destino, { replace: true });
    } catch (fallo) {
      setError(fallo);
      resetField("password");
      setFocus("password");
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col lg:grid lg:grid-cols-[1.15fr_1fr]">
      <div className="flex flex-col justify-between gap-5 border-b bg-tablero px-6 py-5 text-tablero-foreground lg:border-b-0 lg:border-r lg:gap-8 lg:p-10 xl:p-14">
        <Marca />
        <div className="mx-auto w-full max-w-sm lg:max-w-[min(36rem,72vh)]">
          <TableroLogin entrando={isSubmitting} />
        </div>
        <p className="hidden max-w-sm text-balance text-tablero-muted lg:block">
          Reservas, habitaciones y cuentas del hotel, listas para el turno.
        </p>
      </div>

      <main className="flex flex-1 items-start justify-center px-6 py-10 sm:items-center">
        <Boton
          variant="ghost"
          size="icon"
          aria-label={oscuro ? "Usar tema claro" : "Usar tema oscuro"}
          onClick={alternarTema}
          className="absolute right-4 top-4 lg:right-6 lg:top-6"
        >
          {oscuro ? <Sun aria-hidden /> : <Moon aria-hidden />}
        </Boton>
        <div className="w-full max-w-md sm:rounded-lg sm:border sm:bg-card sm:p-8 sm:shadow-xl sm:shadow-black/5">
          <SaludoLogin />
          <p className="mt-6 border-t pt-6">
            Escribe tus datos para entrar a tu turno.
          </p>
          <form
            onSubmit={handleSubmit(enviar)}
            noValidate
            className="mt-5 space-y-5"
          >
            <Campo
              etiqueta="Usuario o correo"
              error={errors.identificador?.message}
            >
              <Input
                icono={User}
                placeholder="ana.perez o ana@hotel.com"
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                {...register("identificador")}
              />
            </Campo>
            <Campo etiqueta="Contraseña" error={errors.password?.message}>
              <CampoPassword
                icono={Lock}
                placeholder="Escribe tu contraseña"
                autoComplete="current-password"
                {...register("password")}
              />
            </Campo>
            <AvisoError error={error} />
            <Boton
              type="submit"
              size="lg"
              className="w-full"
              ocupado={isSubmitting}
            >
              {isSubmitting ? "Entrando…" : "Iniciar sesión"}
            </Boton>
          </form>
          <dl className="mt-7 space-y-4 border-t pt-6 text-sm">
            {AYUDAS.map(({ icono: Icono, pregunta, respuesta }) => (
              <div key={pregunta} className="grid grid-cols-[auto_1fr] gap-x-3">
                <Icono
                  className="row-span-2 mt-0.5 h-4 w-4 text-muted-foreground"
                  aria-hidden
                />
                <dt className="font-semibold">{pregunta}</dt>
                <dd className="text-muted-foreground">{respuesta}</dd>
              </div>
            ))}
          </dl>
        </div>
      </main>
    </div>
  );
}
