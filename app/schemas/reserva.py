from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import Field, field_serializer
from pydantic.types import StringConstraints

from app.core.pagination import Pagina
from app.models import EstadoReserva, TipoHabitacion
from app.schemas.base import CamelCaseSchema
from app.schemas.huesped import HuespedResumen

MotivoCancelacion = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=3, max_length=500)
]


class HabitacionResumen(CamelCaseSchema):
    id: int
    numero: int
    tipo: TipoHabitacion
    capacidad: int
    precio_por_noche: Decimal

    @field_serializer("precio_por_noche", when_used="json")
    def serialize_precio_por_noche(self, value: Decimal) -> float:
        return float(value)


class ReservaCreate(CamelCaseSchema):
    huesped_id: int = Field(ge=1)
    habitacion_id: int = Field(ge=1)
    fecha_entrada: date
    fecha_salida: date
    numero_huespedes: int = Field(ge=1)
    observaciones: str | None = Field(default=None, max_length=1000)


class ReservaUpdate(CamelCaseSchema):
    huesped_id: int | None = Field(default=None, ge=1)
    habitacion_id: int | None = Field(default=None, ge=1)
    fecha_entrada: date | None = None
    fecha_salida: date | None = None
    numero_huespedes: int | None = Field(default=None, ge=1)
    observaciones: str | None = Field(default=None, max_length=1000)


class CancelarReservaRequest(CamelCaseSchema):
    motivo: MotivoCancelacion


class ExtenderReservaRequest(CamelCaseSchema):
    nueva_fecha_salida: date


class ReservaRead(CamelCaseSchema):
    id: int
    codigo: str
    huesped: HuespedResumen
    habitacion: HabitacionResumen
    fecha_entrada: date
    fecha_salida: date
    numero_huespedes: int
    estado: EstadoReserva
    precio_noche_aplicado: Decimal
    total_estimado: Decimal
    observaciones: str | None
    motivo_cancelacion: str | None
    check_in_real: datetime | None
    check_out_real: datetime | None
    creada_por: int
    created_at: datetime
    updated_at: datetime

    @field_serializer("precio_noche_aplicado", "total_estimado", when_used="json")
    def serialize_montos(self, value: Decimal) -> float:
        return float(value)


class CheckOutRead(ReservaRead):
    """Reserva en CHECK_OUT con el resultado economico de su cuenta."""

    total_cuenta: Decimal = Field(description="Alojamiento + consumos vigentes")
    total_pagado: Decimal = Field(
        description="Pagos vigentes; los reembolsos se restan"
    )
    saldo_pendiente: Decimal = Field(
        description="Total de la cuenta menos lo ya pagado"
    )

    @field_serializer(
        "total_cuenta", "total_pagado", "saldo_pendiente", when_used="json"
    )
    def serialize_saldos(self, value: Decimal) -> float:
        return float(value)


class ReservaConSaldo(ReservaRead):
    """Reserva con lo que falta por cobrar en su cuenta."""

    saldo_pendiente: Decimal = Field(
        description="Total de la cuenta menos lo ya pagado"
    )

    @field_serializer("saldo_pendiente", when_used="json")
    def serialize_saldo(self, value: Decimal) -> float:
        return float(value)


class MovimientosRead(CamelCaseSchema):
    """Trabajo pendiente de recepcion para un dia."""

    fecha: date
    llegadas: list[ReservaConSaldo] = Field(
        description="PENDIENTE o CONFIRMADA con entrada hasta la fecha y vigentes"
    )
    salidas: list[ReservaConSaldo] = Field(
        description="Alojados cuya salida es en la fecha o ya vencio"
    )


class ReservaFiltros(CamelCaseSchema):
    pagina: int = 1
    tamano: int = 20
    estado: EstadoReserva | None = None
    habitacion_id: int | None = None
    huesped_id: int | None = None
    desde: date | None = None
    hasta: date | None = None
    q: str | None = None


ReservaPagina = Pagina[ReservaRead]