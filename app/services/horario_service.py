from datetime import date, time

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictoError, NoEncontradoError, ValidacionError
from app.core.pagination import paginar_consulta
from app.models import HorarioEmpleado, Usuario
from app.schemas.horario import HorarioCreate, HorarioUpdate


class HorarioNoEncontradoError(NoEncontradoError):
    def __init__(self) -> None:
        super().__init__("No se encontro el horario")


class EmpleadoNoEncontradoError(NoEncontradoError):
    def __init__(self) -> None:
        super().__init__("No se encontro el empleado")


class HorarioSolapadoError(ConflictoError):
    def __init__(self) -> None:
        super().__init__(
            "HORARIO_SOLAPADO: el empleado ya tiene un turno que se cruza "
            "con el horario indicado"
        )


def _verificar_empleado(db: Session, usuario_id: int) -> None:
    if db.get(Usuario, usuario_id) is None:
        raise EmpleadoNoEncontradoError


def _existe_solape(
    db: Session,
    usuario_id: int,
    fecha: date,
    hora_inicio: time,
    hora_fin: time,
    excluir_id: int | None = None,
) -> bool:
    consulta = select(HorarioEmpleado.id).where(
        HorarioEmpleado.usuario_id == usuario_id,
        HorarioEmpleado.fecha == fecha,
        HorarioEmpleado.hora_inicio < hora_fin,
        HorarioEmpleado.hora_fin > hora_inicio,
    )
    if excluir_id is not None:
        consulta = consulta.where(HorarioEmpleado.id != excluir_id)
    return db.scalar(consulta.limit(1)) is not None


def listar_horarios(
    db: Session,
    usuario_id: int | None = None,
    fecha: date | None = None,
    desde: date | None = None,
    hasta: date | None = None,
    pagina: int = 1,
    tamano: int = 20,
) -> tuple[list[HorarioEmpleado], int]:
    if desde is not None and hasta is not None and desde > hasta:
        raise ValidacionError(
            "La fecha desde no puede ser posterior a la fecha hasta",
            errors=[],
        )
    consulta = select(HorarioEmpleado)
    if usuario_id is not None:
        consulta = consulta.where(HorarioEmpleado.usuario_id == usuario_id)
    if fecha is not None:
        consulta = consulta.where(HorarioEmpleado.fecha == fecha)
    if desde is not None:
        consulta = consulta.where(HorarioEmpleado.fecha >= desde)
    if hasta is not None:
        consulta = consulta.where(HorarioEmpleado.fecha <= hasta)
    total = db.scalar(
        select(func.count()).select_from(consulta.subquery())
    ) or 0
    items = list(
        db.scalars(
            paginar_consulta(
                consulta.order_by(
                    HorarioEmpleado.fecha.desc(),
                    HorarioEmpleado.hora_inicio.desc(),
                    HorarioEmpleado.id.desc(),
                ),
                pagina=pagina,
                tamano=tamano,
            )
        ).all()
    )
    return items, total


def obtener_horario(db: Session, horario_id: int) -> HorarioEmpleado:
    horario = db.get(HorarioEmpleado, horario_id)
    if horario is None:
        raise HorarioNoEncontradoError
    return horario


def _validar_sin_solape(
    db: Session,
    usuario_id: int,
    fecha: date,
    hora_inicio: time,
    hora_fin: time,
    excluir_id: int | None = None,
) -> None:
    if _existe_solape(
        db,
        usuario_id,
        fecha,
        hora_inicio,
        hora_fin,
        excluir_id=excluir_id,
    ):
        raise HorarioSolapadoError


def crear_horario(db: Session, datos: HorarioCreate) -> HorarioEmpleado:
    _verificar_empleado(db, datos.usuario_id)
    _validar_sin_solape(
        db,
        datos.usuario_id,
        datos.fecha,
        datos.hora_inicio,
        datos.hora_fin,
    )
    horario = HorarioEmpleado(**datos.model_dump())
    db.add(horario)
    db.commit()
    db.refresh(horario)
    return horario


def actualizar_horario(
    db: Session,
    horario_id: int,
    datos: HorarioUpdate,
) -> HorarioEmpleado:
    horario = obtener_horario(db, horario_id)
    _verificar_empleado(db, datos.usuario_id)
    _validar_sin_solape(
        db,
        datos.usuario_id,
        datos.fecha,
        datos.hora_inicio,
        datos.hora_fin,
        excluir_id=horario_id,
    )
    for campo, valor in datos.model_dump().items():
        setattr(horario, campo, valor)
    db.commit()
    db.refresh(horario)
    return horario


def eliminar_horario(db: Session, horario_id: int) -> None:
    horario = obtener_horario(db, horario_id)
    db.delete(horario)
    db.commit()
