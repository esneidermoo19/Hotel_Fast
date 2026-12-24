"""Calendario, movimientos del dia, busqueda y protecciones de borrado."""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event, select
from sqlalchemy.orm import Session

from app.core.tiempo import obtener_hoy
from app.main import app
from app.models import (
    Auditoria,
    EstadoHabitacion,
    EstadoReserva,
    Habitacion,
    TipoPago,
    Usuario,
)
from app.services.cuenta_service import calcular_cuenta, saldos_pendientes
from tests.conftest import test_engine as motor
from tests.factories import (
    crear_consumo,
    crear_habitacion,
    crear_huesped,
    crear_pago,
    crear_reserva,
    crear_usuario,
)

HOY = date(2026, 10, 10)


@pytest.fixture(autouse=True)
def hoy_fijo():
    app.dependency_overrides[obtener_hoy] = lambda: HOY
    yield
    app.dependency_overrides.pop(obtener_hoy, None)


def _dia(desplazamiento: int) -> date:
    return HOY + timedelta(days=desplazamiento)


@pytest.fixture
def empleado(db_session: Session) -> Usuario:
    return crear_usuario(db_session, username="turno", email="turno@example.com")


@pytest.fixture
def nueva_reserva(db_session: Session, empleado: Usuario):
    """Crea una reserva en su propia habitacion y con su propio huesped."""
    contador = iter(range(101, 199))

    def crear(entrada: int, salida: int, estado: EstadoReserva, **huesped):
        numero = next(contador)
        return crear_reserva(
            db_session,
            huesped=crear_huesped(
                db_session, numero_documento=f"9000{numero}", **huesped
            ),
            habitacion=crear_habitacion(db_session, numero=numero),
            usuario=empleado,
            codigo=f"RES-2026-{numero:06d}",
            fecha_entrada=_dia(entrada),
            fecha_salida=_dia(salida),
            estado=estado,
        )

    return crear


# --- Calendario ---------------------------------------------------------------


def test_calendario_incluye_solo_lo_que_ocupa_noches_del_rango(
    client: TestClient, recepcion_headers: dict[str, str], nueva_reserva
) -> None:
    en_curso = nueva_reserva(-5, 2, EstadoReserva.CHECK_IN)
    ultimo_dia = nueva_reserva(6, 9, EstadoReserva.PENDIENTE)
    finalizada = nueva_reserva(0, 1, EstadoReserva.CHECK_OUT)
    nueva_reserva(-3, 0, EstadoReserva.CHECK_OUT)  # sale el primer dia
    nueva_reserva(7, 9, EstadoReserva.CONFIRMADA)  # entra despues del rango
    nueva_reserva(1, 3, EstadoReserva.CANCELADA)
    nueva_reserva(1, 3, EstadoReserva.NO_SHOW)

    respuesta = client.get(
        "/api/reservas/calendario",
        params={"desde": _dia(0).isoformat(), "hasta": _dia(6).isoformat()},
        headers=recepcion_headers,
    )

    assert respuesta.status_code == 200
    assert [r["id"] for r in respuesta.json()] == [
        en_curso.id,
        finalizada.id,
        ultimo_dia.id,
    ]


@pytest.mark.parametrize(
    ("dias", "codigo"),
    [(-1, "RANGO_FILTROS_INVALIDO"), (62, "RANGO_CALENDARIO_EXCEDIDO")],
)
def test_calendario_rechaza_rangos_invalidos(
    client: TestClient, recepcion_headers: dict[str, str], dias: int, codigo: str
) -> None:
    respuesta = client.get(
        "/api/reservas/calendario",
        params={"desde": HOY.isoformat(), "hasta": _dia(dias).isoformat()},
        headers=recepcion_headers,
    )

    assert respuesta.status_code == 422
    assert respuesta.json()["code"] == codigo


# --- Movimientos ----------------------------------------------------------------


def test_movimientos_incluye_atrasados_y_saldo(
    client: TestClient,
    recepcion_headers: dict[str, str],
    db_session: Session,
    empleado: Usuario,
    nueva_reserva,
) -> None:
    atrasada = nueva_reserva(-1, 2, EstadoReserva.CONFIRMADA)
    de_hoy = nueva_reserva(0, 1, EstadoReserva.PENDIENTE)
    salida_vencida = nueva_reserva(-4, -1, EstadoReserva.CHECK_IN)
    nueva_reserva(1, 3, EstadoReserva.CONFIRMADA)  # llega manana
    nueva_reserva(-3, 0, EstadoReserva.CONFIRMADA)  # estancia ya vencida
    nueva_reserva(-1, 1, EstadoReserva.CHECK_IN)  # sale manana
    crear_pago(
        db_session, reserva=atrasada, usuario=empleado, monto=Decimal("450000")
    )

    cuerpo = client.get(
        "/api/reservas/movimientos", headers=recepcion_headers
    ).json()

    assert cuerpo["fecha"] == HOY.isoformat()
    assert [(r["id"], r["saldoPendiente"]) for r in cuerpo["llegadas"]] == [
        (atrasada.id, 0.0),
        (de_hoy.id, 150000.0),
    ]
    assert [r["id"] for r in cuerpo["salidas"]] == [salida_vencida.id]


# --- Saldos agregados -------------------------------------------------------------


def test_saldos_pendientes_coincide_con_calcular_cuenta(
    db_session: Session, empleado: Usuario, nueva_reserva
) -> None:
    con_todo = nueva_reserva(-2, 1, EstadoReserva.CHECK_IN)
    sin_nada = nueva_reserva(0, 2, EstadoReserva.PENDIENTE)
    for anulado in (False, True):
        crear_consumo(
            db_session, reserva=con_todo, usuario=empleado, anulado=anulado
        )
        crear_pago(
            db_session,
            reserva=con_todo,
            usuario=empleado,
            monto=Decimal("99999.99"),
            anulado=anulado,
        )
    crear_pago(
        db_session,
        reserva=con_todo,
        usuario=empleado,
        monto=Decimal("20000.50"),
        tipo=TipoPago.REEMBOLSO,
    )

    saldos = saldos_pendientes(db_session, reserva_ids=[con_todo.id, sin_nada.id])

    assert saldos == {
        reserva.id: calcular_cuenta(db_session, reserva.id).saldo_pendiente
        for reserva in (con_todo, sin_nada)
    }
    assert saldos_pendientes(db_session, reserva_ids=[]) == {}


def test_dashboard_no_consulta_reserva_por_reserva(
    client: TestClient, admin_headers: dict[str, str], nueva_reserva
) -> None:
    def contar_consultas() -> int:
        consultas: list[str] = []

        def anotar(conn, cursor, sentencia, *resto) -> None:
            consultas.append(sentencia)

        event.listen(motor, "before_cursor_execute", anotar)
        try:
            respuesta = client.get("/api/dashboard", headers=admin_headers)
        finally:
            event.remove(motor, "before_cursor_execute", anotar)
        assert respuesta.status_code == 200
        return len(consultas)

    nueva_reserva(0, 1, EstadoReserva.CONFIRMADA)
    con_una = contar_consultas()
    for _ in range(5):
        nueva_reserva(0, 1, EstadoReserva.CONFIRMADA)

    assert contar_consultas() == con_una


# --- Busqueda ----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("texto", "encontradas"),
    [
        ("000101", [101]),
        ("ana gomez", [101]),
        ("9000102", [102]),
        ("inexistente", []),
        ("%", []),
        ("_", []),
        ("   ", [102, 101]),
    ],
)
def test_buscar_reservas_por_texto(
    client: TestClient,
    recepcion_headers: dict[str, str],
    nueva_reserva,
    texto: str,
    encontradas: list[int],
) -> None:
    nueva_reserva(1, 2, EstadoReserva.CONFIRMADA, nombres="Ana", apellidos="Gomez")
    nueva_reserva(3, 4, EstadoReserva.CONFIRMADA, nombres="Luis", apellidos="Rojas")

    cuerpo = client.get(
        "/api/reservas", params={"q": texto}, headers=recepcion_headers
    ).json()

    assert [r["habitacion"]["numero"] for r in cuerpo["items"]] == encontradas
    assert cuerpo["total"] == len(encontradas)


def test_buscar_huesped_por_nombre_y_apellido_juntos(
    client: TestClient, recepcion_headers: dict[str, str], db_session: Session
) -> None:
    crear_huesped(db_session, nombres="Ana Maria", apellidos="Gomez Ruiz")

    for texto, total in (("ana gomez", 1), ("ana perez", 0), ("%", 0)):
        cuerpo = client.get(
            "/api/huespedes", params={"q": texto}, headers=recepcion_headers
        ).json()
        assert cuerpo["total"] == total, texto


def test_disponibilidad_puede_excluir_la_reserva_en_edicion(
    client: TestClient, recepcion_headers: dict[str, str], nueva_reserva
) -> None:
    reserva = nueva_reserva(1, 4, EstadoReserva.CONFIRMADA)
    rango = {"entrada": _dia(2).isoformat(), "salida": _dia(5).isoformat()}

    def libres(**extra: int) -> list[int]:
        return [
            h["numero"]
            for h in client.get(
                "/api/reservas/disponibilidad",
                params={**rango, **extra},
                headers=recepcion_headers,
            ).json()
        ]

    assert libres() == []
    assert libres(excluirReservaId=reserva.id) == [101]


# --- Habitaciones -------------------------------------------------------------------


def test_no_se_elimina_una_habitacion_con_reservas(
    client: TestClient,
    admin_headers: dict[str, str],
    db_session: Session,
    nueva_reserva,
) -> None:
    reserva = nueva_reserva(-9, -7, EstadoReserva.CHECK_OUT)

    respuesta = client.delete(
        f"/api/habitaciones/{reserva.habitacion_id}", headers=admin_headers
    )

    assert respuesta.status_code == 409
    assert respuesta.json()["code"] == "HABITACION_CON_RESERVAS"
    assert db_session.get(Habitacion, reserva.habitacion_id) is not None


def test_no_se_libera_a_mano_una_habitacion_con_huesped(
    client: TestClient,
    admin_headers: dict[str, str],
    db_session: Session,
    nueva_reserva,
) -> None:
    reserva = nueva_reserva(-1, 2, EstadoReserva.CHECK_IN)
    habitacion = db_session.get_one(Habitacion, reserva.habitacion_id)
    habitacion.estado = EstadoHabitacion.OCUPADA
    db_session.commit()
    ruta = f"/api/habitaciones/{habitacion.id}"
    datos = {"numero": 101, "piso": 1, "tipo": "DOBLE", "capacidad": 2}

    por_estado = client.patch(
        f"{ruta}/estado", json={"estado": "DISPONIBLE"}, headers=admin_headers
    )
    por_edicion = client.put(
        ruta,
        json={**datos, "precioPorNoche": 1, "estado": "DISPONIBLE"},
        headers=admin_headers,
    )
    sin_estado = client.put(
        ruta, json={**datos, "precioPorNoche": 180000}, headers=admin_headers
    )

    for respuesta in (por_estado, por_edicion):
        assert respuesta.status_code == 409
        assert respuesta.json()["code"] == "HABITACION_CON_HUESPED"
    assert sin_estado.status_code == 200
    assert sin_estado.json()["estado"] == "OCUPADA"
    assert sin_estado.json()["precioPorNoche"] == 180000


def test_cambiar_estado_de_habitacion_se_audita(
    client: TestClient, admin_headers: dict[str, str], db_session: Session
) -> None:
    habitacion = crear_habitacion(db_session)

    client.patch(
        f"/api/habitaciones/{habitacion.id}/estado",
        json={"estado": "MANTENIMIENTO"},
        headers=admin_headers,
    )

    registro = db_session.scalars(select(Auditoria)).one()
    assert (registro.accion, registro.entidad) == ("CAMBIAR_ESTADO", "Habitacion")
    assert registro.detalle == {
        "estado_anterior": "DISPONIBLE",
        "estado_nuevo": "MANTENIMIENTO",
    }


def test_auditoria_de_huesped_no_guarda_datos_personales(
    client: TestClient, recepcion_headers: dict[str, str], db_session: Session
) -> None:
    client.post(
        "/api/huespedes",
        json={
            "tipoDocumento": "CC",
            "numeroDocumento": "55667788",
            "nombres": "Ana",
            "apellidos": "Gomez",
        },
        headers=recepcion_headers,
    )

    registro = db_session.scalars(select(Auditoria)).one()
    assert (registro.accion, registro.entidad) == ("CREATE", "Huesped")
    assert registro.detalle is None


# --- Usuarios -------------------------------------------------------------------------


def test_no_se_elimina_un_usuario_con_actividad(
    client: TestClient,
    admin_headers: dict[str, str],
    db_session: Session,
    empleado: Usuario,
    nueva_reserva,
) -> None:
    nueva_reserva(0, 1, EstadoReserva.PENDIENTE)

    respuesta = client.delete(f"/api/usuarios/{empleado.id}", headers=admin_headers)

    assert respuesta.status_code == 409
    assert respuesta.json()["code"] == "USUARIO_CON_ACTIVIDAD"
    assert db_session.get(Usuario, empleado.id) is not None


def test_restablecer_password_cierra_sesiones_y_permite_entrar(
    client: TestClient, admin_headers: dict[str, str], empleado: Usuario
) -> None:
    def entrar(password: str):
        return client.post(
            "/api/auth/login", json={"username": "turno", "password": password}
        )

    sesion = entrar("test-password-123").json()
    respuesta = client.post(
        f"/api/usuarios/{empleado.id}/restablecer-password",
        json={"passwordNuevo": "clave-nueva-2026"},
        headers=admin_headers,
    )

    assert respuesta.status_code == 204
    assert entrar("test-password-123").status_code == 401
    assert entrar("clave-nueva-2026").status_code == 200
    renovar = client.post(
        "/api/auth/refresh", json={"refreshToken": sesion["refreshToken"]}
    )
    assert renovar.status_code == 401


def test_restablecer_password_valida_permisos_y_reglas(
    client: TestClient,
    admin_headers: dict[str, str],
    admin_user: Usuario,
    recepcion_headers: dict[str, str],
    empleado: Usuario,
) -> None:
    def restablecer(usuario_id: int, password: str, headers: dict[str, str]) -> int:
        return client.post(
            f"/api/usuarios/{usuario_id}/restablecer-password",
            json={"passwordNuevo": password},
            headers=headers,
        ).status_code

    valida = "clave-nueva-2026"
    assert restablecer(empleado.id, "corta1", admin_headers) == 422
    assert restablecer(admin_user.id, valida, admin_headers) == 409
    assert restablecer(9999, valida, admin_headers) == 404
    assert restablecer(empleado.id, valida, recepcion_headers) == 403


def test_refresh_de_usuario_inactivo_se_rechaza(
    client: TestClient, db_session: Session, empleado: Usuario
) -> None:
    sesion = client.post(
        "/api/auth/login",
        json={"username": "turno", "password": "test-password-123"},
    ).json()
    empleado.activo = False
    db_session.commit()

    respuesta = client.post(
        "/api/auth/refresh", json={"refreshToken": sesion["refreshToken"]}
    )

    assert respuesta.status_code == 401
    assert respuesta.json()["code"] == "REFRESH_TOKEN_INVALIDO"
