import {
  BedDouble,
  CalendarRange,
  ChartNoAxesColumn,
  KeyRound,
  NotebookText,
  ScrollText,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface ItemNavegacion {
  to: string;
  etiqueta: string;
  icono: LucideIcon;
  soloAdmin?: boolean;
}

export const NAVEGACION: ItemNavegacion[] = [
  { to: "/", etiqueta: "Hoy", icono: KeyRound },
  { to: "/calendario", etiqueta: "Calendario", icono: CalendarRange },
  { to: "/reservas", etiqueta: "Reservas", icono: NotebookText },
  { to: "/habitaciones", etiqueta: "Habitaciones", icono: BedDouble },
  { to: "/huespedes", etiqueta: "Huéspedes", icono: Users },
  { to: "/reportes", etiqueta: "Reportes", icono: ChartNoAxesColumn, soloAdmin: true },
  { to: "/usuarios", etiqueta: "Usuarios", icono: UserCog, soloAdmin: true },
  { to: "/auditoria", etiqueta: "Auditoría", icono: ScrollText, soloAdmin: true },
];

/** Las primeras caben en la barra inferior del movil; el resto va en "Más". */
export const CANTIDAD_BARRA_MOVIL = 4;
