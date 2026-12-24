import { solicitar } from "./client";
import { conParametros } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type EventoAuditoria = Esquemas["AuditoriaRead"];

export interface FiltrosAuditoria {
  entidad?: string;
  usuarioId?: string;
  desde?: string;
  hasta?: string;
  pagina: number;
  tamano: number;
}

export function listarAuditoria(filtros: FiltrosAuditoria) {
  return solicitar<Esquemas["Pagina_AuditoriaRead_"]>(
    conParametros("/api/auditoria", { ...filtros }),
  );
}
