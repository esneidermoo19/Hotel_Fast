import { solicitar } from "./client";
import { cuerpo } from "./consulta";
import type { components } from "./schema";

type Esquemas = components["schemas"];
export type Cuenta = Esquemas["CuentaRead"];
export type DatosPago = Esquemas["PagoCreate"];
export type DatosConsumo = Esquemas["ConsumoCreate"];
export type MetodoPago = Esquemas["MetodoPago"];
export type TipoPago = Esquemas["TipoPago"];

export function obtenerCuenta(reservaId: number) {
  return solicitar<Cuenta>(`/api/cuentas/${reservaId}`);
}

export function registrarPago(reservaId: number, datos: DatosPago) {
  return solicitar<unknown>(`/api/reservas/${reservaId}/pagos`, cuerpo("POST", datos));
}

export function registrarConsumo(reservaId: number, datos: DatosConsumo) {
  return solicitar<unknown>(
    `/api/reservas/${reservaId}/consumos`,
    cuerpo("POST", datos),
  );
}

export function anularMovimiento(
  reservaId: number,
  clase: "pagos" | "consumos",
  id: number,
  motivoAnulacion: string,
) {
  return solicitar<unknown>(
    `/api/reservas/${reservaId}/${clase}/${id}/anular`,
    cuerpo("POST", { motivoAnulacion }),
  );
}
