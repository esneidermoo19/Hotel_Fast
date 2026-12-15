from datetime import date
from decimal import Decimal

from pydantic import field_serializer

from app.models import MetodoPago, TipoHabitacion
from app.schemas.base import CamelCaseSchema


class IngresoPorMetodo(CamelCaseSchema):
    metodo: MetodoPago
    total: Decimal

    @field_serializer("total", when_used="json")
    def serialize_total(self, value: Decimal) -> float:
        return float(value)


class IngresoPorDia(CamelCaseSchema):
    fecha: date
    total: Decimal

    @field_serializer("total", when_used="json")
    def serialize_total(self, value: Decimal) -> float:
        return float(value)


class ReporteIngresosRead(CamelCaseSchema):
    desde: date
    hasta: date
    total_neto: Decimal
    total_reembolsos: Decimal
    por_metodo: list[IngresoPorMetodo]
    por_dia: list[IngresoPorDia]

    @field_serializer("total_neto", "total_reembolsos", when_used="json")
    def serialize_decimal(self, value: Decimal) -> float:
        return float(value)


class OcupacionPorTipo(CamelCaseSchema):
    tipo: TipoHabitacion
    reservas: int
    noches: int


class ReporteOcupacionRead(CamelCaseSchema):
    desde: date
    hasta: date
    check_ins: int
    check_outs: int
    noches_estancia: int
    por_tipo: list[OcupacionPorTipo]


class ConsumoPorDescripcion(CamelCaseSchema):
    descripcion: str
    cantidad: int
    total: Decimal

    @field_serializer("total", when_used="json")
    def serialize_total(self, value: Decimal) -> float:
        return float(value)


class ReporteConsumosRead(CamelCaseSchema):
    desde: date
    hasta: date
    total: Decimal
    por_descripcion: list[ConsumoPorDescripcion]

    @field_serializer("total", when_used="json")
    def serialize_decimal(self, value: Decimal) -> float:
        return float(value)
