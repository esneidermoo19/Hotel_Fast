"""Servicio de cálculo de cuenta de reserva.

Este módulo expone `calcular_cuenta`, de firma estable, para ser reutilizada
por el check-out (A4) y el endpoint de consulta de cuenta.
"""

from collections.abc import Collection
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import ColumnElement, case, func, select
from sqlalchemy.orm import Session

from app.core.errors import NoEncontradoError
from app.models import Consumo, EstadoReserva, Pago, Reserva, TipoPago
from app.schemas.cuenta import CuentaDetalleConsumo, CuentaDetallePago, CuentaRead

TWO_DECIMALS = Decimal("0.01")


def _calcular_noches(entrada: date, salida: date) -> int:
    """Calcula noches de estadía: intervalo [entrada, salida).

    Si salida <= entrada, devuelve 0.
    """
    noches = (salida - entrada).days
    return max(noches, 0)


def _cuantizar(valor: Decimal | int) -> Decimal:
    """Cuantiza a 2 decimales usando redondeo bancario estándar."""
    if isinstance(valor, int):
        valor = Decimal(valor)
    return valor.quantize(TWO_DECIMALS, rounding=ROUND_HALF_UP)


def saldos_pendientes(
    db: Session,
    *,
    reserva_ids: Collection[int] | None = None,
    estados: Collection[EstadoReserva] | None = None,
) -> dict[int, Decimal]:
    """Saldo pendiente de varias reservas, indexado por id de reserva.

    Aplica la misma formula que `calcular_cuenta` con tres consultas en total,
    sin importar cuantas reservas haya, para no calcular cuenta por cuenta.
    """
    reservas = select(
        Reserva.id,
        Reserva.precio_noche_aplicado,
        Reserva.fecha_entrada,
        Reserva.fecha_salida,
    )
    if reserva_ids is not None:
        reservas = reservas.where(Reserva.id.in_(reserva_ids))
    if estados is not None:
        reservas = reservas.where(Reserva.estado.in_(estados))
    saldos: dict[int, Decimal] = {
        reserva_id: precio * _calcular_noches(entrada, salida)
        for reserva_id, precio, entrada, salida in db.execute(reservas)
    }
    if not saldos:
        return {}

    alcance = reservas.with_only_columns(Reserva.id)
    consumos = (
        select(
            Consumo.reserva_id,
            func.sum(Consumo.precio_unitario * Consumo.cantidad),
        )
        .where(Consumo.anulado.is_(False), Consumo.reserva_id.in_(alcance))
        .group_by(Consumo.reserva_id)
    )
    for reserva_id, total in db.execute(consumos):
        saldos[reserva_id] += Decimal(total)

    pagos = (
        select(Pago.reserva_id, suma_neta_de_pagos())
        .where(Pago.anulado.is_(False), Pago.reserva_id.in_(alcance))
        .group_by(Pago.reserva_id)
    )
    for reserva_id, total in db.execute(pagos):
        saldos[reserva_id] -= Decimal(total)

    return {reserva_id: _cuantizar(saldo) for reserva_id, saldo in saldos.items()}


def suma_neta_de_pagos() -> ColumnElement[Decimal]:
    """Expresion SQL que suma los pagos y resta los reembolsos."""
    return func.sum(
        case((Pago.tipo == TipoPago.REEMBOLSO, -Pago.monto), else_=Pago.monto)
    )


def calcular_cuenta(db: Session, reserva_id: int) -> CuentaRead:
    """Calcula la cuenta completa de una reserva.

    Args:
        db: Sesión de base de datos.
        reserva_id: Identificador de la reserva.

    Returns:
        CuentaRead con:
        - total_alojamiento: noches x precio_noche_aplicado (cuantizado a 2
          decimales). Noches = (fecha_salida - fecha_entrada).days; si salida <=
          entrada => 0 noches.
        - total_consumos_vigentes: suma de consumos con anulado=False.
        - total_pagos_vigentes: suma de pagos con anulado=False; los de tipo
          REEMBOLSO se restan (son devoluciones).
        - saldo_pendiente: total_alojamiento + total_consumos_vigentes -
          total_pagos_vigentes (cuantizado).
        - detalle_consumos: TODOS los consumos de la reserva, ordenados por
          created_at, id.
        - detalle_pagos: TODOS los pagos de la reserva, ordenados por
          created_at, id.

    Raises:
        NoEncontradoError: Si la reserva no existe.
    """
    reserva = db.get(Reserva, reserva_id)
    if reserva is None:
        raise NoEncontradoError("Reserva no encontrada")

    # Noches: intervalo [entrada, salida)
    noches = _calcular_noches(reserva.fecha_entrada, reserva.fecha_salida)

    total_alojamiento = _cuantizar(reserva.precio_noche_aplicado * noches)

    # Consumos: todos, ordenados
    consumos_stmt = (
        select(Consumo)
        .where(Consumo.reserva_id == reserva_id)
        .order_by(Consumo.created_at, Consumo.id)
    )
    consumos: list[Consumo] = list(db.scalars(consumos_stmt).all())

    # Totales de consumos vigentes (anulado=False)
    total_consumos_vigentes = _cuantizar(
        sum(
            (c.precio_unitario * c.cantidad)
            for c in consumos
            if not c.anulado
        )
    )

    # Pagos: todos, ordenados
    pagos_stmt = (
        select(Pago)
        .where(Pago.reserva_id == reserva_id)
        .order_by(Pago.created_at, Pago.id)
    )
    pagos: list[Pago] = list(db.scalars(pagos_stmt).all())

    # Totales de pagos vigentes: anulado=False y tipo != REEMBOLSO
    # REEMBOLSO se resta (es devolución)
    total_pagos_vigentes = _cuantizar(
        sum(
            (p.monto if p.tipo != TipoPago.REEMBOLSO else -p.monto)
            for p in pagos
            if not p.anulado
        )
    )

    saldo_pendiente = _cuantizar(
        total_alojamiento + total_consumos_vigentes - total_pagos_vigentes
    )

    # Detalles usando los schemas dedicados con from_attributes
    detalle_consumos = [CuentaDetalleConsumo.model_validate(c) for c in consumos]
    detalle_pagos = [CuentaDetallePago.model_validate(p) for p in pagos]

    return CuentaRead(
        total_alojamiento=total_alojamiento,
        total_consumos_vigentes=total_consumos_vigentes,
        total_pagos_vigentes=total_pagos_vigentes,
        saldo_pendiente=saldo_pendiente,
        detalle_consumos=detalle_consumos,
        detalle_pagos=detalle_pagos,
    )