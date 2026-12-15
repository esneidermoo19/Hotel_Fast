from datetime import date, datetime, time

from pydantic import Field, model_validator

from app.core.pagination import Pagina
from app.models import TipoTurno
from app.schemas.base import CamelCaseSchema


class HorarioCreate(CamelCaseSchema):
    usuario_id: int = Field(gt=0)
    fecha: date
    hora_inicio: time
    hora_fin: time
    tipo_turno: TipoTurno
    notas: str | None = None

    @model_validator(mode="after")
    def fin_posterior_al_inicio(self) -> "HorarioCreate":
        if self.hora_fin <= self.hora_inicio:
            raise ValueError(
                "La hora de fin debe ser posterior a la hora de inicio"
            )
        return self


class HorarioUpdate(HorarioCreate):
    pass


class HorarioRead(HorarioCreate):
    id: int
    created_at: datetime
    updated_at: datetime


HorarioPagina = Pagina[HorarioRead]
