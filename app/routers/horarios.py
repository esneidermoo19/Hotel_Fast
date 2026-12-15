from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.core.pagination import Pagina, PaginacionParams
from app.models import RolUsuario, Usuario
from app.schemas.horario import HorarioCreate, HorarioPagina, HorarioRead, HorarioUpdate
from app.services import auditoria_service, horario_service

router = APIRouter(prefix="/api/horarios", tags=["horarios"])

usuarios_autorizados = require_roles(RolUsuario.ADMIN, RolUsuario.RECEPCION)
solo_administradores = require_roles(RolUsuario.ADMIN)


@router.get(
    "",
    response_model=Pagina[HorarioRead],
    summary="Listar horarios del personal",
    description=(
        "Lista paginada de horarios de empleados, con filtros opcionales "
        "por empleado, fecha exacta o rango de fechas."
    ),
    responses={
        200: {"description": "Pagina de horarios"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Rol sin permisos para consultar horarios"},
    },
)
def listar_horarios(
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(usuarios_autorizados)],
    paginacion: Annotated[PaginacionParams, Depends()],
    usuario_id: Annotated[int | None, Query(alias="usuarioId", ge=1)] = None,
    fecha: Annotated[date | None, Query()] = None,
    desde: Annotated[date | None, Query()] = None,
    hasta: Annotated[date | None, Query()] = None,
) -> HorarioPagina:
    items, total = horario_service.listar_horarios(
        db,
        usuario_id=usuario_id,
        fecha=fecha,
        desde=desde,
        hasta=hasta,
        pagina=paginacion.pagina,
        tamano=paginacion.tamano,
    )
    return HorarioPagina(
        items=items,
        total=total,
        pagina=paginacion.pagina,
        tamano=paginacion.tamano,
    )


@router.get(
    "/{horario_id}",
    response_model=HorarioRead,
    summary="Obtener horario",
    description="Obtiene un horario por su identificador.",
    responses={
        200: {"description": "Horario encontrado"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Rol sin permisos para consultar horarios"},
        404: {"description": "Horario no encontrado"},
    },
)
def obtener_horario(
    horario_id: int,
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(usuarios_autorizados)],
) -> HorarioRead:
    return horario_service.obtener_horario(db, horario_id)


@router.post(
    "",
    response_model=HorarioRead,
    status_code=status.HTTP_201_CREATED,
    summary="Crear horario",
    description=(
        "Registra un turno para un empleado. Valida que la hora de fin sea "
        "posterior a la de inicio y que no se solape con otro turno del "
        "mismo empleado en la misma fecha. Solo ADMIN."
    ),
    responses={
        201: {"description": "Horario creado"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        404: {"description": "Empleado no encontrado"},
        409: {"description": "El turno se solapa con otro existente"},
        422: {"description": "Datos de horario invalidos"},
    },
)
def crear_horario(
    request: Request,
    datos: HorarioCreate,
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
) -> HorarioRead:
    horario = horario_service.crear_horario(db, datos)
    auditoria_service.registrar_auditoria(
        db,
        usuario_id=usuario.id,
        accion="CREAR_HORARIO",
        entidad="horarios",
        entidad_id=horario.id,
        ip=request.client.host if request.client else None,
        detalle={
            "usuario_id": horario.usuario_id,
            "fecha": horario.fecha.isoformat(),
            "tipo_turno": horario.tipo_turno.value,
        },
    )
    return horario


@router.put(
    "/{horario_id}",
    response_model=HorarioRead,
    summary="Actualizar horario",
    description=(
        "Actualiza un turno existente aplicando las mismas validaciones "
        "de horario y solape. Solo ADMIN."
    ),
    responses={
        200: {"description": "Horario actualizado"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        404: {"description": "Horario o empleado no encontrado"},
        409: {"description": "El turno se solapa con otro existente"},
        422: {"description": "Datos de horario invalidos"},
    },
)
def actualizar_horario(
    request: Request,
    horario_id: int,
    datos: HorarioUpdate,
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
) -> HorarioRead:
    horario = horario_service.actualizar_horario(db, horario_id, datos)
    auditoria_service.registrar_auditoria(
        db,
        usuario_id=usuario.id,
        accion="ACTUALIZAR_HORARIO",
        entidad="horarios",
        entidad_id=horario.id,
        ip=request.client.host if request.client else None,
        detalle={
            "usuario_id": horario.usuario_id,
            "fecha": horario.fecha.isoformat(),
            "tipo_turno": horario.tipo_turno.value,
        },
    )
    return horario


@router.delete(
    "/{horario_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar horario",
    description="Elimina un turno del personal. Solo ADMIN.",
    responses={
        204: {"description": "Horario eliminado"},
        401: {"description": "Token de acceso invalido o ausente"},
        403: {"description": "Se requiere el rol administrador"},
        404: {"description": "Horario no encontrado"},
    },
)
def eliminar_horario(
    request: Request,
    horario_id: int,
    db: Annotated[Session, Depends(get_db)],
    usuario: Annotated[Usuario, Depends(solo_administradores)],
) -> Response:
    horario_service.eliminar_horario(db, horario_id)
    auditoria_service.registrar_auditoria(
        db,
        usuario_id=usuario.id,
        accion="ELIMINAR_HORARIO",
        entidad="horarios",
        entidad_id=horario_id,
        ip=request.client.host if request.client else None,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
