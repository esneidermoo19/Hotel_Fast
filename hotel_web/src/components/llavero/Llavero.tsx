import { cn } from "@/lib/utils";

const CONTORNO =
  "M24 14c1.7 0 3 .8 4.1 2.3l13.5 18.3c1.6 2.2 1.6 4.6 0 6.8L28.1 59.7C27 61.2 25.7 62 24 62s-3-.8-4.1-2.3L6.4 41.4c-1.6-2.2-1.6-4.6 0-6.8l13.5-18.3C21 14.8 22.3 14 24 14Z";

/**
 * Llavero de recepcion: el rombo de plastico con el numero de habitacion.
 * Es la firma visual del producto; toma el color del texto (`currentColor`).
 */
export function Llavero({
  texto,
  className,
}: {
  texto: string | number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 64"
      aria-hidden
      className={cn("origin-top overflow-visible", className)}
    >
      <circle
        cx="24"
        cy="9"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.8"
      />
      <path d={CONTORNO} fill="currentColor" />
      <circle cx="24" cy="20.5" r="2.2" className="fill-card" />
      <text
        x="24"
        y="43.5"
        textAnchor="middle"
        className="fill-card font-bold"
        style={{ fontSize: 16, fontStretch: "78%" }}
      >
        {texto}
      </text>
    </svg>
  );
}
