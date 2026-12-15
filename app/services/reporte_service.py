"""Reportes operativos y financieros sobre los modelos existentes.

Todos los reportes trabajan sobre un rango cerrado [desde, hasta] de fechas
en America/Bogota y no crean tablas ni campos nuevos.
"""

from collections import defaultdict
from datetime import date, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ValidacionError
from app.core.tiempo import ZONA, como_utc, limites_utc_de_rango
from app.models import (
    Consumo,
    EstadoReserva,
    Habitacion,
    MetodoPago,
    Pago,
    Reserva,
    TipoHabitacion,
    TipoPago,
)
from app.schemas.reporte import (
    ConsumoPorDescripcion,
    IngresoPorDia,
    IngresoPorMetodo,
    OcupacionPorTipo,
    ReporteConsumosRead,
    ReporteIngresosRead,
    ReporteOcupacionRead,
)

TWO_DECIMALS = Decimal("0.01")

# Reservas que ocupan habitacion a efectos del reporte de ocupacion.
ESTADOS_OCUPANTES: tuple[EstadoReserva, ...] = (
    EstadoReserva.PENDIENTE,
    EstadoReserva.CONFIRMADA,
    EstadoReserva.CHECK_IN,
    EstadoReserva.CHECK_OUT,
)


def _cuantizar(valor: Decimal) -> Decimal:
    return valor.quantize(TWO_DECIMALS, rounding=ROUND_HALF_UP)


def _validar_rango(desde: date, hasta: date) -> None:
    if desde > hasta:
        raise ValidacionError(
            "La fecha desde no puede ser posterior a la fecha hasta",
            errors=[],
        )


def _fecha_bogota_de(valor: datetime) -> date:
    return como_utc(valor).astimezone(ZONA).date()


def reporte_ingresos(
    db: Session,
    desde: date,
    hasta: date,
) -> ReporteIngresosRead:
    _validar_rango(desde, hasta)
    inicio_utc, fin_utc = limites_utc_de_rango(desde, hasta)

    consulta = select(Pago).where(Pago.anulado.is_(False))
    if inicio_utc is not None:
        consulta = consulta.where(Pago.fecha_pago >= inicio_utc)
    if fin_utc is not None:
        consulta = consulta.where(Pago.fecha_pago < fin_utc)

    total_neto = Decimal("0")
    total_reembolsos = Decimal("0")
    por_metodo: dict[MetodoPago, Decimal] = defaultdict(lambda: Decimal("0"))
    por_dia: dict[date, Decimal] = defaultdict(lambda: Decimal("0"))

    for pago in db.scalars(consulta).all():
        es_reembolso = pago.tipo == TipoPago.REEMBOLSO
        monto_neto = -pago.monto if es_reembolso else pago.monto
        total_neto += monto_neto
        if es_reembolso:
            total_reembolsos += pago.monto
        por_metodo[pago.metodo] += monto_neto
        por_dia[_fecha_bogota_de(pago.fecha_pago)] += monto_neto

    return ReporteIngresosRead(
        desde=desde,
        hasta=hasta,
        total_neto=_cuantizar(total_neto),
        total_reembolsos=_cuantizar(total_reembolsos),
        por_metodo=[
            IngresoPorMetodo(metodo=metodo, total=_cuantizar(total))
            for metodo, total in sorted(
                por_metodo.items(), key=lambda item: item[0].value
            )
        ],
        por_dia=[
            IngresoPorDia(fecha=fecha, total=_cuantizar(total))
            for fecha, total in sorted(por_dia.items())
        ],
    )


def reporte_ocupacion(
    db: Session,
    desde: date,
    hasta: date,
) -> ReporteOcupacionRead:
    _validar_rango(desde, hasta)
    inicio_utc, fin_utc = limites_utc_de_rango(desde, hasta)

    check_ins = int(
        db.scalar(
            select(func.count())
            .select_from(Reserva)
            .where(
                Reserva.check_in_real.is_not(None),
                Reserva.check_in_real >= inicio_utc,
                Reserva.check_in_real < fin_utc,
            )
        )
        or 0
    )
    check_outs = int(
        db.scalar(
            select(func.count())
            .select_from(Reserva)
            .where(
                Reserva.check_out_real.is_not(None),
                Reserva.check_out_real >= inicio_utc,
                Reserva.check_out_real < fin_utc,
            )
        )
        or 0
    )

    hasta_exclusivo = hasta + timedelta(days=1)
    consulta = (
        select(Reserva, Habitacion.tipo)
        .join(Habitacion, Habitacion.id == Reserva.habitacion_id)
        .where(
            Reserva.estado.in_(ESTADOS_OCUPANTES),
            Reserva.fecha_entrada <= hasta,
            Reserva.fecha_salida > desde,
        )
    )

    noches_estancia = 0
    por_tipo: dict[TipoHabitacion, dict[str, int]] = defaultdict(
        lambda: {"reservas": 0, "noches": 0}
    )
    for reserva, tipo in db.execute(consulta).all():
        inicio = max(reserva.fecha_entrada, desde)
        fin = min(reserva.fecha_salida, hasta_exclusivo)
        noches = (fin - inicio).days
        if noches <= 0:
            continue
        noches_estancia += noches
        por_tipo[tipo]["reservas"] += 1
        por_tipo[tipo]["noches"] += noches

    return ReporteOcupacionRead(
        desde=desde,
        hasta=hasta,
        check_ins=check_ins,
        check_outs=check_outs,
        noches_estancia=noches_estancia,
        por_tipo=[
            OcupacionPorTipo(tipo=tipo, **conteo)
            for tipo, conteo in sorted(
                por_tipo.items(), key=lambda item: item[0].value
            )
        ],
    )


def reporte_consumos(
    db: Session,
    desde: date,
    hasta: date,
) -> ReporteConsumosRead:
    _validar_rango(desde, hasta)
    inicio_utc, fin_utc = limites_utc_de_rango(desde, hasta)

    consulta = select(Consumo).where(Consumo.anulado.is_(False))
    if inicio_utc is not None:
        consulta = consulta.where(Consumo.created_at >= inicio_utc)
    if fin_utc is not None:
        consulta = consulta.where(Consumo.created_at < fin_utc)

    total = Decimal("0")
    cantidades: dict[str, int] = defaultdict(int)
    totales: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
    for consumo in db.scalars(consulta).all():
        subtotal = Decimal(consumo.cantidad) * consumo.precio_unitario
        total += subtotal
        cantidades[consumo.descripcion] += consumo.cantidad
        totales[consumo.descripcion] += subtotal

    return ReporteConsumosRead(
        desde=desde,
        hasta=hasta,
        total=_cuantizar(total),
        por_descripcion=[
            ConsumoPorDescripcion(
                descripcion=descripcion,
                cantidad=cantidades[descripcion],
                total=_cuantizar(totales[descripcion]),
            )
            for descripcion in sorted(totales)
        ],
    )
