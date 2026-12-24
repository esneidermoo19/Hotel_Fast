import { cn, iniciales } from "@/lib/utils";

/** Iniciales decorativas: el nombre completo siempre se muestra al lado. */
export function Avatar({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground",
        className,
      )}
    >
      {iniciales(nombre)}
    </span>
  );
}
