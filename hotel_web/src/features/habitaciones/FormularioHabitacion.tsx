import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  actualizarHabitacion,
  crearHabitacion,
  type Habitacion,
} from "@/api/habitaciones";
import { AvisoError } from "@/components/estados/AvisoError";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { AccionesDialogo, Dialogo } from "@/components/ui/dialogo";
import { AreaTexto, Input, Selector } from "@/components/ui/input";
import { TIPO_HABITACION, opciones } from "@/lib/etiquetas";
import { useOperacion } from "@/lib/useOperacion";

const entero = (mensaje: string) =>
  z.number({ error: mensaje }).int(mensaje).min(1, mensaje);

const esquema = z.object({
  numero: entero("Escribe el número de la puerta."),
  piso: entero("Escribe el piso."),
  tipo: z.enum(["SIMPLE", "DOBLE", "SUITE", "PRESIDENCIAL"]),
  capacidad: entero("Debe admitir al menos 1 persona."),
  precioPorNoche: z
    .number({ error: "Escribe el precio por noche." })
    .positive("El precio debe ser mayor que cero."),
  descripcion: z.string().trim(),
});

type Valores = z.infer<typeof esquema>;

export function FormularioHabitacion({
  habitacion,
  onCerrar,
}: {
  habitacion?: Habitacion;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: habitacion
      ? { ...habitacion, descripcion: habitacion.descripcion ?? "" }
      : { tipo: "DOBLE", capacidad: 2, descripcion: "" },
  });
  const guardar = useOperacion({
    ejecutar: (valores: Valores) => {
      const datos = {
        ...valores,
        descripcion: valores.descripcion || null,
        estado: habitacion?.estado ?? ("DISPONIBLE" as const),
      };
      return habitacion
        ? actualizarHabitacion(habitacion.id, datos)
        : crearHabitacion(datos);
    },
    exito: ({ numero }) =>
      `Habitación ${numero} ${habitacion ? "actualizada" : "creada"}.`,
    alTerminar: onCerrar,
  });
  const numerico = { valueAsNumber: true };

  return (
    <Dialogo
      titulo={
        habitacion ? `Editar habitación ${habitacion.numero}` : "Nueva habitación"
      }
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}
      >
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Número" error={errors.numero?.message}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              {...register("numero", numerico)}
            />
          </Campo>
          <Campo etiqueta="Piso" error={errors.piso?.message}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              {...register("piso", numerico)}
            />
          </Campo>
          <Campo etiqueta="Tipo">
            <Selector {...register("tipo")}>
              {opciones(TIPO_HABITACION).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo etiqueta="Capacidad" error={errors.capacidad?.message}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              {...register("capacidad", numerico)}
            />
          </Campo>
          <Campo
            etiqueta="Precio por noche (COP)"
            ayuda={
              habitacion
                ? "Las reservas ya creadas conservan su precio."
                : undefined
            }
            error={errors.precioPorNoche?.message}
            className="col-span-2"
          >
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              {...register("precioPorNoche", numerico)}
            />
          </Campo>
          <Campo etiqueta="Descripción" opcional className="col-span-2">
            <AreaTexto
              placeholder="Cama queen, balcón, vista al jardín"
              {...register("descripcion")}
            />
          </Campo>
          <div className="col-span-2">
            <AvisoError error={guardar.error} />
          </div>
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            {habitacion ? "Guardar cambios" : "Crear habitación"}
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}
