from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import RolUsuario, Usuario
from app.schemas.reporte import (
    ReporteConsumosRead,
    ReporteIngresosRead,
    ReporteOcupacionRead,
)
from app.services import reporte_service

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

solo_administradores = require_roles(RolUsuario.ADMIN)


@router.get(
    "/ingresos",
    response_model=ReporteIngresosRead,
    summary="Reporte de ingresos por rango",
    description=(
        "Resume los ingresos del rango [desde, hasta] en America/Bogota: "
        "total neto (pagos vigentes menos reembolsos), total reembolsado y "
        "desglose por metodo de pago y por dia. Solo ADMIN."
    ),
    responses={
        200: {"description": "Reporte de ingresos"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        422: {"description": "Rango invalido o datos incorrectos"},
    },
)
def obtener_reporte_ingresos(
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
    desde: Annotated[date, Query(description="Fecha inicial del rango")],
    hasta: Annotated[date, Query(description="Fecha final del rango")],
) -> ReporteIngresosRead:
    return reporte_service.reporte_ingresos(db, desde, hasta)


@router.get(
    "/ocupacion",
    response_model=ReporteOcupacionRead,
    summary="Reporte de ocupacion por rango",
    description=(
        "Resume la ocupacion del rango [desde, hasta]: check-ins y "
        "check-outs realizados, noches de estancia en el rango y desglose "
        "por tipo de habitacion. Solo ADMIN."
    ),
    responses={
        200: {"description": "Reporte de ocupacion"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        422: {"description": "Rango invalido o datos incorrectos"},
    },
)
def obtener_reporte_ocupacion(
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
    desde: Annotated[date, Query(description="Fecha inicial del rango")],
    hasta: Annotated[date, Query(description="Fecha final del rango")],
) -> ReporteOcupacionRead:
    return reporte_service.reporte_ocupacion(db, desde, hasta)


@router.get(
    "/consumos",
    response_model=ReporteConsumosRead,
    summary="Reporte de consumos por rango",
    description=(
        "Resume los consumos vigentes registrados en el rango "
        "[desde, hasta]: total y desglose por descripcion. Solo ADMIN."
    ),
    responses={
        200: {"description": "Reporte de consumos"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        422: {"description": "Rango invalido o datos incorrectos"},
    },
)
def obtener_reporte_consumos(
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
    desde: Annotated[date, Query(description="Fecha inicial del rango")],
    hasta: Annotated[date, Query(description="Fecha final del rango")],
) -> ReporteConsumosRead:
    return reporte_service.reporte_consumos(db, desde, hasta)
