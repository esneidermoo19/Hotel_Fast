import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  anularMovimiento,
  obtenerCuenta,
  registrarConsumo,
  registrarPago,
  type Cuenta,
} from "@/api/cuentas";
import type { Reserva } from "@/api/reservas";
import { AvisoError } from "@/components/estados/AvisoError";
import { EstadoError } from "@/components/estados/EstadoError";
import { EsqueletoLista } from "@/components/estados/Esqueleto";
import { Boton } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { Confirmacion } from "@/components/ui/confirmacion";
import { AccionesDialogo, Dialogo } from "@/components/ui/dialogo";
import { Input, Selector } from "@/components/ui/input";
import { Superficie } from "@/components/ui/tabla";
import { useAuth } from "@/features/auth/auth-context";
import { METODO_PAGO, TIPO_PAGO, opciones } from "@/lib/etiquetas";
import { contarNoches, formatearFechaHora } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import { useOperacion } from "@/lib/useOperacion";
import { cn } from "@/lib/utils";

const importe = z
  .number({ error: "Escribe el valor." })
  .positive("El valor debe ser mayor que cero.");

const esquemaPago = z.object({
  monto: importe,
  metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA", "OTRO"]),
  tipo: z.enum(["ABONO", "PAGO_FINAL", "REEMBOLSO"]),
  referencia: z.string().trim().max(100, "Usa máximo 100 caracteres."),
});
type ValoresPago = z.infer<typeof esquemaPago>;

function FormularioPago({
  reservaId,
  saldo,
  onCerrar,
}: {
  reservaId: number;
  saldo: number;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresPago>({
    resolver: zodResolver(esquemaPago),
    defaultValues: {
      monto: saldo === 0 ? undefined : Math.abs(saldo),
      metodo: "EFECTIVO",
      tipo: saldo > 0 ? "PAGO_FINAL" : saldo < 0 ? "REEMBOLSO" : "ABONO",
      referencia: "",
    },
  });
  const guardar = useOperacion({
    ejecutar: (valores: ValoresPago) =>
      registrarPago(reservaId, {
        ...valores,
        referencia: valores.referencia || null,
      }),
    exito: (_, { tipo, monto }) =>
      `${tipo === "REEMBOLSO" ? "Reembolso" : "Pago"} de ${moneda(monto)} registrado.`,
    alTerminar: onCerrar,
  });

  return (
    <Dialogo
      titulo="Registrar pago"
      descripcion={
        saldo > 0
          ? `Saldo por cobrar: ${moneda(saldo)}`
          : saldo < 0
            ? `Saldo a favor del huésped: ${moneda(-saldo)}`
            : "La cuenta está al día"
      }
      onCerrar={onCerrar}
    >
      <form
        noValidate
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Valor (COP)"
            error={errors.monto?.message}
            className="sm:col-span-2"
          >
            <Input
              type="number"
              inputMode="decimal"
              step="any"
              min={0}
              autoFocus
              className="text-lg font-semibold sm:text-lg"
              {...register("monto", { valueAsNumber: true })}
            />
          </Campo>
          <Campo etiqueta="Medio de pago">
            <Selector {...register("metodo")}>
              {opciones(METODO_PAGO).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo etiqueta="Concepto">
            <Selector {...register("tipo")}>
              {opciones(TIPO_PAGO).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo
            etiqueta="Referencia"
            opcional
            ayuda="Número de voucher o de la transferencia."
            error={errors.referencia?.message}
            className="sm:col-span-2"
          >
            <Input {...register("referencia")} />
          </Campo>
          <div className="sm:col-span-2">
            <AvisoError error={guardar.error} />
          </div>
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            Registrar pago
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}

const esquemaConsumo = z.object({
  descripcion: z
    .string()
    .trim()
    .min(1, "Escribe qué consumió.")
    .max(200, "Usa máximo 200 caracteres."),
  cantidad: z
    .number({ error: "Escribe la cantidad." })
    .int("Usa un número entero.")
    .min(1, "Mínimo 1."),
  precioUnitario: importe,
});
type ValoresConsumo = z.infer<typeof esquemaConsumo>;

function FormularioConsumo({
  reservaId,
  onCerrar,
}: {
  reservaId: number;
  onCerrar: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresConsumo>({
    resolver: zodResolver(esquemaConsumo),
    defaultValues: { descripcion: "", cantidad: 1 },
  });
  const guardar = useOperacion({
    ejecutar: (valores: ValoresConsumo) => registrarConsumo(reservaId, valores),
    exito: "Consumo cargado a la habitación.",
    alTerminar: onCerrar,
  });

  return (
    <Dialogo titulo="Agregar consumo" onCerrar={onCerrar}>
      <form
        noValidate
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}
      >
        <div className="grid grid-cols-3 gap-4">
          <Campo
            etiqueta="Qué consumió"
            error={errors.descripcion?.message}
            className="col-span-3"
          >
            <Input
              autoFocus
              list="consumos-frecuentes"
              autoComplete="off"
              {...register("descripcion")}
            />
          </Campo>
          <datalist id="consumos-frecuentes">
            {["Minibar", "Restaurante", "Lavandería", "Parqueadero", "Servicio a la habitación"].map(
              (nombre) => (
                <option key={nombre} value={nombre} />
              ),
            )}
          </datalist>
          <Campo etiqueta="Cantidad" error={errors.cantidad?.message}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              {...register("cantidad", { valueAsNumber: true })}
            />
          </Campo>
          <Campo
            etiqueta="Precio por unidad (COP)"
            error={errors.precioUnitario?.message}
            className="col-span-2"
          >
            <Input
              type="number"
              inputMode="decimal"
              step="any"
              min={0}
              {...register("precioUnitario", { valueAsNumber: true })}
            />
          </Campo>
          <div className="col-span-3">
            <AvisoError error={guardar.error} />
          </div>
        </div>
        <AccionesDialogo>
          <Boton variant="outline" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" ocupado={guardar.isPending}>
            Agregar consumo
          </Boton>
        </AccionesDialogo>
      </form>
    </Dialogo>
  );
}

interface Linea {
  clase: "pagos" | "consumos";
  id: number;
  titulo: string;
  detalle: string;
  valor: number;
  anulado: boolean;
  motivo?: string | null;
  fecha: string;
}

function armarLineas(cuenta: Cuenta): Linea[] {
  return [
    ...cuenta.detalleConsumos.map((consumo): Linea => ({
      clase: "consumos",
      id: consumo.id,
      titulo: consumo.descripcion,
      detalle: `${consumo.cantidad} × ${moneda(consumo.precioUnitario)}`,
      valor: consumo.cantidad * consumo.precioUnitario,
      anulado: consumo.anulado,
      motivo: consumo.motivoAnulacion,
      fecha: consumo.createdAt,
    })),
    ...cuenta.detallePagos.map((pago): Linea => ({
      clase: "pagos",
      id: pago.id,
      titulo: `${TIPO_PAGO[pago.tipo]}, ${METODO_PAGO[pago.metodo].toLowerCase()}`,
      detalle: pago.referencia ? `Ref. ${pago.referencia}` : "",
      valor: pago.tipo === "REEMBOLSO" ? pago.monto : -pago.monto,
      anulado: pago.anulado,
      motivo: pago.motivoAnulacion,
      fecha: pago.fechaPago,
    })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Estado de cuenta de la reserva, como un recibo: cargos, pagos y saldo. */
export function CuentaReserva({ reserva }: { reserva: Reserva }) {
  const { usuario } = useAuth();
  const [abierto, setAbierto] = useState<"pago" | "consumo" | null>(null);
  const [anulando, setAnulando] = useState<Linea | null>(null);
  const consulta = useQuery({
    queryKey: ["cuentas", reserva.id],
    queryFn: () => obtenerCuenta(reserva.id),
  });
  const anular = useOperacion({
    ejecutar: ({ linea, motivo }: { linea: Linea; motivo: string }) =>
      anularMovimiento(reserva.id, linea.clase, linea.id, motivo),
    exito: (_, { linea }) =>
      linea.clase === "pagos" ? "Pago anulado." : "Consumo anulado.",
    alTerminar: () => setAnulando(null),
  });

  const cuenta = consulta.data;
  const admitePagos = !["CANCELADA", "NO_SHOW"].includes(reserva.estado);
  const saldo = cuenta?.saldoPendiente ?? 0;

  return (
    <Superficie aria-labelledby="titulo-cuenta">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h2 id="titulo-cuenta" className="ancho-rotulo text-lg font-bold">
          Cuenta
        </h2>
        <div className="flex flex-wrap gap-2">
          {reserva.estado === "CHECK_IN" ? (
            <Boton size="sm" variant="outline" onClick={() => setAbierto("consumo")}>
              Agregar consumo
            </Boton>
          ) : null}
          {admitePagos ? (
            <Boton
              size="sm"
              disabled={!cuenta}
              onClick={() => setAbierto("pago")}
            >
              Registrar pago
            </Boton>
          ) : null}
        </div>
      </header>

      {consulta.isPending ? <EsqueletoLista filas={3} /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo="No se pudo cargar la cuenta"
          error={consulta.error}
          onReintentar={() => void consulta.refetch()}
        />
      ) : null}

      {cuenta ? (
        <>
          <ul className="divide-y border-t">
            <li className="flex items-baseline justify-between gap-4 px-5 py-3.5">
              <span>
                <span className="block font-semibold">Alojamiento</span>
                <span className="block text-sm text-muted-foreground">
                  {plural(
                    contarNoches(reserva.fechaEntrada, reserva.fechaSalida),
                    "noche",
                  )}{" "}
                  × {moneda(reserva.precioNocheAplicado)}
                </span>
              </span>
              <span className="font-semibold">{moneda(cuenta.totalAlojamiento)}</span>
            </li>
            {armarLineas(cuenta).map((linea) => (
              <li
                key={`${linea.clase}-${linea.id}`}
                className="flex items-baseline justify-between gap-4 px-5 py-3.5"
              >
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block font-semibold",
                      linea.anulado && "text-muted-foreground line-through",
                    )}
                  >
                    {linea.titulo}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {[formatearFechaHora(linea.fecha), linea.detalle]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                  {linea.anulado ? (
                    <span className="block text-sm text-muted-foreground">
                      Anulado: {linea.motivo}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 items-baseline gap-3">
                  {usuario?.role === "ADMIN" && !linea.anulado ? (
                    <button
                      type="button"
                      className="text-sm text-muted-foreground underline underline-offset-4 hover:text-destructive"
                      onClick={() => {
                        anular.reset();
                        setAnulando(linea);
                      }}
                    >
                      Anular
                      <span className="sr-only"> {linea.titulo}</span>
                    </button>
                  ) : null}
                  <span
                    className={cn(
                      "font-semibold",
                      linea.anulado
                        ? "text-muted-foreground line-through"
                        : linea.valor < 0 && "text-disponible",
                    )}
                  >
                    {linea.valor < 0
                      ? `− ${moneda(-linea.valor)}`
                      : moneda(linea.valor)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-baseline justify-between gap-4 rounded-b-lg border-t bg-muted px-5 py-4">
            <span className="font-semibold">
              {saldo > 0
                ? "Falta por cobrar"
                : saldo < 0
                  ? "Saldo a favor del huésped"
                  : "Cuenta al día"}
            </span>
            <span className="ancho-estrecho text-2xl font-extrabold">
              {moneda(Math.abs(saldo))}
            </span>
          </div>
        </>
      ) : null}

      {abierto === "pago" ? (
        <FormularioPago
          reservaId={reserva.id}
          saldo={saldo}
          onCerrar={() => setAbierto(null)}
        />
      ) : null}
      {abierto === "consumo" ? (
        <FormularioConsumo
          reservaId={reserva.id}
          onCerrar={() => setAbierto(null)}
        />
      ) : null}
      {anulando ? (
        <Confirmacion
          titulo={anulando.clase === "pagos" ? "Anular pago" : "Anular consumo"}
          accion={anulando.clase === "pagos" ? "Anular pago" : "Anular consumo"}
          destructiva
          motivo={{ etiqueta: "Motivo de la anulación" }}
          ocupado={anular.isPending}
          error={anular.error}
          onConfirmar={(motivo) => anular.mutate({ linea: anulando, motivo })}
          onCerrar={() => setAnulando(null)}
        >
          <p>
            {anulando.titulo}, {moneda(Math.abs(anulando.valor))}. Seguirá visible en
            la cuenta como anulado, sin sumar.
          </p>
        </Confirmacion>
      ) : null}
    </Superficie>
  );
}
