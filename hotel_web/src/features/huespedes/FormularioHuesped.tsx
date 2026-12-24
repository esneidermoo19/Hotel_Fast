import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  actualizarHuesped,
  crearHuesped,
  type DatosHuesped,
  type Huesped,
} from "@/api/huespedes";
import { AvisoError } from "@/components/estados/AvisoError";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { AccionesDialogo, Dialogo } from "@/components/ui/dialogo";
import { AreaTexto, Input, Selector } from "@/components/ui/input";
import { TIPO_DOCUMENTO, opciones } from "@/lib/etiquetas";
import { hoyEnHotel } from "@/lib/fechas";
import { useOperacion } from "@/lib/useOperacion";

const esquema = z.object({
  tipoDocumento: z.enum(["CC", "CE", "PASAPORTE", "TI", "OTRO"]),
  numeroDocumento: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9]{4,20}$/,
      "Usa de 4 a 20 letras o números, sin puntos ni espacios.",
    ),
  nombres: z.string().trim().min(1, "Escribe los nombres.").max(120),
  apellidos: z.string().trim().min(1, "Escribe los apellidos.").max(120),
  email: z.union([z.literal(""), z.email("Revisa el correo, por ejemplo ana@correo.com.")]),
  // Se aceptan espacios y guiones al escribir; se guardan solo los digitos.
  telefono: z
    .string()
    .transform((valor) => valor.replace(/[\s()-]/g, ""))
    .refine(
      (valor) => !valor || /^\+?\d{7,15}$/.test(valor),
      "Usa entre 7 y 15 números. Puedes empezar con +.",
    ),
  nacionalidad: z.string().trim().max(80),
  fechaNacimiento: z
    .string()
    .refine((valor) => !valor || valor <= hoyEnHotel(), "La fecha no puede ser futura."),
  direccion: z.string().trim(),
  observaciones: z.string().trim(),
});

type Valores = z.infer<typeof esquema>;

function valoresIniciales(huesped?: Huesped): Valores {
  return {
    tipoDocumento: huesped?.tipoDocumento ?? "CC",
    numeroDocumento: huesped?.numeroDocumento ?? "",
    nombres: huesped?.nombres ?? "",
    apellidos: huesped?.apellidos ?? "",
    email: huesped?.email ?? "",
    telefono: huesped?.telefono ?? "",
    nacionalidad: huesped?.nacionalidad ?? "",
    fechaNacimiento: huesped?.fechaNacimiento ?? "",
    direccion: huesped?.direccion ?? "",
    observaciones: huesped?.observaciones ?? "",
  };
}

/** La API espera null, no texto vacio, en los campos opcionales. */
function comoDatosApi(valores: Valores): DatosHuesped {
  return {
    ...valores,
    email: valores.email || null,
    telefono: valores.telefono || null,
    nacionalidad: valores.nacionalidad || null,
    fechaNacimiento: valores.fechaNacimiento || null,
    direccion: valores.direccion || null,
    observaciones: valores.observaciones || null,
  };
}

export function FormularioHuesped({
  huesped,
  onGuardado,
  onCerrar,
}: {
  huesped?: Huesped;
  onGuardado?: (huesped: Huesped) => void;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciales(huesped),
  });
  const guardar = useOperacion({
    ejecutar: (valores: Valores) =>
      huesped
        ? actualizarHuesped(huesped.id, comoDatosApi(valores))
        : crearHuesped(comoDatosApi(valores)),
    exito: huesped ? "Datos del huésped actualizados." : "Huésped registrado.",
    alTerminar: (resultado) => {
      onGuardado?.(resultado);
      onCerrar();
    },
  });

  return (
    <Dialogo
      titulo={huesped ? "Editar huésped" : "Registrar huésped"}
      ancho="sm:max-w-2xl"
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Tipo de documento">
            <Selector autoFocus {...register("tipoDocumento")}>
              {opciones(TIPO_DOCUMENTO).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo
            etiqueta="Número de documento"
            error={errors.numeroDocumento?.message}
          >
            <Input autoComplete="off" {...register("numeroDocumento")} />
          </Campo>
          <Campo etiqueta="Nombres" error={errors.nombres?.message}>
            <Input autoComplete="off" {...register("nombres")} />
          </Campo>
          <Campo etiqueta="Apellidos" error={errors.apellidos?.message}>
            <Input autoComplete="off" {...register("apellidos")} />
          </Campo>
          <Campo etiqueta="Teléfono" opcional error={errors.telefono?.message}>
            <Input type="tel" autoComplete="off" {...register("telefono")} />
          </Campo>
          <Campo etiqueta="Correo" opcional error={errors.email?.message}>
            <Input type="email" autoComplete="off" {...register("email")} />
          </Campo>
          <Campo
            etiqueta="Nacionalidad"
            opcional
            error={errors.nacionalidad?.message}
          >
            <Input autoComplete="off" {...register("nacionalidad")} />
          </Campo>
          <Campo
            etiqueta="Fecha de nacimiento"
            opcional
            error={errors.fechaNacimiento?.message}
          >
            <Input type="date" max={hoyEnHotel()} {...register("fechaNacimiento")} />
          </Campo>
          <Campo etiqueta="Dirección" opcional className="sm:col-span-2">
            <Input autoComplete="off" {...register("direccion")} />
          </Campo>
          <Campo
            etiqueta="Observaciones"
            opcional
            ayuda="Alergias, preferencias o lo que el equipo deba recordar."
            className="sm:col-span-2"
          >
            <AreaTexto {...register("observaciones")} />
          </Campo>
          <div className="sm:col-span-2">
            <AvisoError error={guardar.error} />
          </div>
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            {huesped ? "Guardar cambios" : "Registrar huésped"}
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}
