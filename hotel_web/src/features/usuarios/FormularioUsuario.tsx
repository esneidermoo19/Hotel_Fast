import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  actualizarUsuario,
  crearUsuario,
  restablecerPassword,
  type UsuarioAdmin,
} from "@/api/usuarios";
import { AvisoError } from "@/components/estados/AvisoError";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { CampoPassword } from "@/components/ui/campo-password";
import { AccionesDialogo, Dialogo } from "@/components/ui/dialogo";
import { Input, Selector } from "@/components/ui/input";
import { ROL, opciones } from "@/lib/etiquetas";
import { AYUDA_PASSWORD, esquemaPassword } from "@/lib/password";
import { useOperacion } from "@/lib/useOperacion";

const esquemaDatos = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre.").max(120),
  username: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9._-]{3,64}$/,
      "Usa 3 o más letras, números, puntos o guiones, sin espacios.",
    ),
  email: z.email("Revisa el correo, por ejemplo ana@hotel.com."),
  role: z.enum(["ADMIN", "RECEPCION"]),
});
const esquemaNuevo = esquemaDatos.extend({ password: esquemaPassword });
const esquemaEdicion = esquemaDatos.extend({ password: z.string() });

type Valores = z.infer<typeof esquemaNuevo>;

export function FormularioUsuario({
  usuario,
  esPropio,
  onCerrar,
}: {
  usuario?: UsuarioAdmin;
  esPropio?: boolean;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(usuario ? esquemaEdicion : esquemaNuevo),
    defaultValues: {
      nombre: usuario?.nombre ?? "",
      username: usuario?.username ?? "",
      email: usuario?.email ?? "",
      role: usuario?.role ?? "RECEPCION",
      password: "",
    },
  });
  const guardar = useOperacion({
    ejecutar: ({ password, ...datos }: Valores) =>
      usuario
        ? actualizarUsuario(usuario.id, datos)
        : crearUsuario({ ...datos, password }),
    exito: ({ nombre }) =>
      usuario ? "Cambios guardados." : `Usuario creado para ${nombre}.`,
    alTerminar: onCerrar,
  });

  return (
    <Dialogo
      titulo={usuario ? `Editar a ${usuario.nombre}` : "Nuevo usuario"}
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}
      >
        <div className="space-y-4">
          <Campo etiqueta="Nombre completo" error={errors.nombre?.message}>
            <Input autoFocus autoComplete="off" {...register("nombre")} />
          </Campo>
          <Campo
            etiqueta="Usuario"
            ayuda="Con este nombre inicia sesión."
            error={errors.username?.message}
          >
            <Input
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register("username")}
            />
          </Campo>
          <Campo etiqueta="Correo" error={errors.email?.message}>
            <Input type="email" autoComplete="off" {...register("email")} />
          </Campo>
          <Campo
            etiqueta="Rol"
            ayuda={
              esPropio
                ? "Si te quitas el rol de administrador, perderás el acceso a esta sección."
                : "Recepción no ve reportes, usuarios ni auditoría."
            }
          >
            <Selector {...register("role")}>
              {opciones(ROL).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Selector>
          </Campo>
          {usuario ? null : (
            <Campo
              etiqueta="Contraseña inicial"
              ayuda={AYUDA_PASSWORD}
              error={errors.password?.message}
            >
              <CampoPassword autoComplete="new-password" {...register("password")} />
            </Campo>
          )}
          <AvisoError error={guardar.error} />
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            {usuario ? "Guardar cambios" : "Crear usuario"}
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}

const esquemaRestablecer = z.object({ password: esquemaPassword });

export function RestablecerPassword({
  usuario,
  onCerrar,
}: {
  usuario: UsuarioAdmin;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof esquemaRestablecer>>({
    resolver: zodResolver(esquemaRestablecer),
    defaultValues: { password: "" },
  });
  const guardar = useOperacion({
    ejecutar: (password: string) => restablecerPassword(usuario.id, password),
    exito: `Contraseña de ${usuario.nombre} guardada.`,
    alTerminar: onCerrar,
  });

  return (
    <Dialogo
      titulo={`Nueva contraseña para ${usuario.nombre}`}
      descripcion="Se cerrarán sus sesiones abiertas y tendrá que entrar con esta contraseña."
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit(({ password }) => guardar.mutate(password))}
      >
        <div className="space-y-4">
          <Campo
            etiqueta="Contraseña nueva"
            ayuda={AYUDA_PASSWORD}
            error={errors.password?.message}
          >
            <CampoPassword
              autoFocus
              autoComplete="new-password"
              {...register("password")}
            />
          </Campo>
          <AvisoError error={guardar.error} />
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            Guardar contraseña
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}
