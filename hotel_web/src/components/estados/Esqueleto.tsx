import { cn } from "@/lib/utils";

export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-secondary", className)} />;
}

export function EsqueletoLista({ filas = 5 }: { filas?: number }) {
  return (
    <div role="status" className="space-y-3 p-4">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: filas }, (_, fila) => (
        <Esqueleto key={fila} className="h-11" />
      ))}
    </div>
  );
}
