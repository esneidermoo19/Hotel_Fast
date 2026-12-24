import { Loader2 } from "lucide-react";

export function PantallaCarga({ mensaje = "Abriendo tu sesión…" }: { mensaje?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-muted-foreground"
    >
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      {mensaje}
    </div>
  );
}
