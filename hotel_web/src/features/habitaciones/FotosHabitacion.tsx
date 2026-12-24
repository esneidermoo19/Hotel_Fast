import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";

import {
  eliminarFoto,
  marcarFotoPrincipal,
  subirFoto,
  type Habitacion,
} from "@/api/habitaciones";
import { resolverUrlMedia } from "@/api/media";
import { AvisoError } from "@/components/estados/AvisoError";
import { Boton } from "@/components/ui/button";
import { useOperacion } from "@/lib/useOperacion";

const MAXIMO_FOTOS = 10;

export function FotosHabitacion({ habitacion }: { habitacion: Habitacion }) {
  const subir = useOperacion({
    ejecutar: (archivo: File) => subirFoto(habitacion.id, archivo),
    exito: "Foto agregada.",
  });
  const eliminar = useOperacion({
    ejecutar: (fotoId: number) => eliminarFoto(habitacion.id, fotoId),
    exito: "Foto eliminada.",
  });
  const marcar = useOperacion({
    ejecutar: (fotoId: number) => marcarFotoPrincipal(habitacion.id, fotoId),
    exito: "Foto principal actualizada.",
  });
  const fotos = habitacion.imagenes ?? [];
  const ocupado = eliminar.isPending || marcar.isPending;

  return (
    <section className="border-t pt-5" aria-label="Fotos">
      <h3 className="mb-3 font-semibold">Fotos</h3>
      <ul className="grid grid-cols-2 gap-3">
        {fotos.map((foto, indice) => (
          <li key={foto.id}>
            <img
              src={resolverUrlMedia(foto.url) ?? undefined}
              alt={`Foto ${indice + 1} de la habitación ${habitacion.numero}`}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-md bg-muted object-cover"
            />
            <div className="mt-1 flex items-center justify-between">
              {foto.esPrincipal ? (
                <span className="px-1 text-sm font-semibold">Principal</span>
              ) : (
                <Boton
                  variant="ghost"
                  size="sm"
                  disabled={ocupado}
                  onClick={() => marcar.mutate(foto.id)}
                >
                  <Star aria-hidden />
                  Principal
                </Boton>
              )}
              <Boton
                variant="ghost"
                size="sm"
                disabled={ocupado}
                aria-label={`Eliminar foto ${indice + 1}`}
                onClick={() => eliminar.mutate(foto.id)}
              >
                <Trash2 aria-hidden />
              </Boton>
            </div>
          </li>
        ))}
        {fotos.length < MAXIMO_FOTOS ? (
          <li>
            <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input text-sm font-semibold hover:bg-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
              {subir.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <ImagePlus className="h-5 w-5" aria-hidden />
              )}
              {subir.isPending ? "Subiendo…" : "Agregar foto"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={subir.isPending}
                onChange={(evento) => {
                  const archivo = evento.target.files?.[0];
                  evento.target.value = "";
                  if (archivo) {
                    subir.mutate(archivo);
                  }
                }}
              />
            </label>
          </li>
        ) : null}
      </ul>
      <div className="mt-3">
        <AvisoError error={subir.error ?? eliminar.error ?? marcar.error} />
      </div>
    </section>
  );
}
