import { solicitar } from "./client";
import { conParametros, cuerpo } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type UsuarioAdmin = Esquemas["UsuarioRead"];
export type CrearUsuario = Esquemas["UsuarioCrear"];
export type ActualizarUsuario = Esquemas["UsuarioActualizar"];
export type RolUsuario = Esquemas["RolUsuario"];

const RUTA = "/api/usuarios";

export function listarUsuarios(filtros: {
  q?: string;
  pagina: number;
  tamano: number;
}) {
  return solicitar<Esquemas["Pagina_UsuarioRead_"]>(conParametros(RUTA, filtros));
}

export function crearUsuario(datos: CrearUsuario) {
  return solicitar<UsuarioAdmin>(RUTA, cuerpo("POST", datos));
}

export function actualizarUsuario(id: number, datos: ActualizarUsuario) {
  return solicitar<UsuarioAdmin>(`${RUTA}/${id}`, cuerpo("PUT", datos));
}

export function cambiarActivoUsuario(id: number, activo: boolean) {
  return solicitar<UsuarioAdmin>(
    `${RUTA}/${id}/${activo ? "reactivar" : "desactivar"}`,
    { method: "POST" },
  );
}

export function restablecerPassword(id: number, passwordNuevo: string) {
  return solicitar<void>(
    `${RUTA}/${id}/restablecer-password`,
    cuerpo("POST", { passwordNuevo }),
  );
}
