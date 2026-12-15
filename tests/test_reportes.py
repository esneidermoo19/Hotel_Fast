from datetime import UTC, date, datetime
from decimal import Decimal

import pytest
from conftest import TestingSessionLocal
from fastapi.testclient import TestClient

from app.models import EstadoReserva, MetodoPago, TipoHabitacion, TipoPago
from tests.factories import (
    crear_consumo,
    crear_habitacion,
    crear_huesped,
    crear_pago,
    crear_reserva,
    crear_usuario,
)


def _utc(*args: int) -> datetime:
    return datetime(*args, tzinfo=UTC)


def test_reporte_ingresos_neto_metodo_y_dia(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    db = TestingSessionLocal()
    try:
        usuario = crear_usuario(db, username="rep1", email="rep1@example.com")
        huesped = crear_huesped(db, numero_documento="8001")
        habitacion = crear_habitacion(db, numero=601)
        reserva = crear_reserva(
            db, huesped=huesped, habitacion=habitacion, usuario=usuario
        )
        crear_pago(
            db,
            reserva=reserva,
            usuario=usuario,
            monto=Decimal("300000.00"),
            metodo=MetodoPago.EFECTIVO,
            tipo=TipoPago.ABONO,
            fecha_pago=_utc(2026, 10, 1, 10, 0),
        )
        crear_pago(
            db,
            reserva=reserva,
            usuario=usuario,
            monto=Decimal("100000.00"),
            metodo=MetodoPago.EFECTIVO,
            tipo=TipoPago.REEMBOLSO,
            fecha_pago=_utc(2026, 10, 1, 11, 0),
        )
        crear_pago(
            db,
            reserva=reserva,
            usuario=usuario,
            monto=Decimal("50000.00"),
            metodo=MetodoPago.TARJETA,
            tipo=TipoPago.ABONO,
            fecha_pago=_utc(2026, 10, 2, 10, 0),
        )
        # Anulado: no cuenta.
        crear_pago(
            db,
            reserva=reserva,
            usuario=usuario,
            monto=Decimal("999999.00"),
            anulado=True,
            fecha_pago=_utc(2026, 10, 1, 12, 0),
        )
        # Fuera del rango: tampoco cuenta.
        crear_pago(
            db,
            reserva=reserva,
            usuario=usuario,
            monto=Decimal("777777.00"),
            fecha_pago=_utc(2026, 10, 5, 10, 0),
        )
    finally:
        db.close()

    respuesta = client.get(
        "/api/reportes/ingresos",
        params={"desde": "2026-10-01", "hasta": "2026-10-02"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert cuerpo["desde"] == "2026-10-01"
    assert cuerpo["hasta"] == "2026-10-02"
    assert cuerpo["totalNeto"] == 250000.0
    assert cuerpo["totalReembolsos"] == 100000.0
    assert cuerpo["porMetodo"] == [
        {"metodo": "EFECTIVO", "total": 200000.0},
        {"metodo": "TARJETA", "total": 50000.0},
    ]
    assert cuerpo["porDia"] == [
        {"fecha": "2026-10-01", "total": 200000.0},
        {"fecha": "2026-10-02", "total": 50000.0},
    ]


def test_reporte_ingresos_sin_datos(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    respuesta = client.get(
        "/api/reportes/ingresos",
        params={"desde": "2026-10-01", "hasta": "2026-10-02"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert cuerpo["totalNeto"] == 0.0
    assert cuerpo["totalReembolsos"] == 0.0
    assert cuerpo["porMetodo"] == []
    assert cuerpo["porDia"] == []


def test_reporte_ocupacion(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    db = TestingSessionLocal()
    try:
        usuario = crear_usuario(db, username="rep2", email="rep2@example.com")
        huesped = crear_huesped(db, numero_documento="8002")
        doble = crear_habitacion(db, numero=602, tipo=TipoHabitacion.DOBLE)
        suite = crear_habitacion(db, numero=603, tipo=TipoHabitacion.SUITE)
        # Alojada: ocupa 3 noches dentro del rango y tiene check-in.
        crear_reserva(
            db,
            huesped=huesped,
            habitacion=doble,
            usuario=usuario,
            codigo="RES-2026-000602",
            fecha_entrada=date(2026, 10, 1),
            fecha_salida=date(2026, 10, 4),
            estado=EstadoReserva.CHECK_IN,
            check_in_real=_utc(2026, 10, 1, 15, 0),
        )
        # Saliente: ocupa 1 noche y tiene check-out en el rango.
        crear_reserva(
            db,
            huesped=huesped,
            habitacion=suite,
            usuario=usuario,
            codigo="RES-2026-000603",
            fecha_entrada=date(2026, 10, 2),
            fecha_salida=date(2026, 10, 3),
            estado=EstadoReserva.CHECK_OUT,
            check_out_real=_utc(2026, 10, 3, 20, 0),
        )
        # Cancelada: queda fuera de la ocupacion.
        crear_reserva(
            db,
            huesped=huesped,
            habitacion=doble,
            usuario=usuario,
            codigo="RES-2026-000604",
            fecha_entrada=date(2026, 10, 1),
            fecha_salida=date(2026, 10, 3),
            estado=EstadoReserva.CANCELADA,
        )
        # Fuera del rango: tampoco ocupa en el rango.
        crear_reserva(
            db,
            huesped=huesped,
            habitacion=doble,
            usuario=usuario,
            codigo="RES-2026-000605",
            fecha_entrada=date(2026, 10, 10),
            fecha_salida=date(2026, 10, 12),
            estado=EstadoReserva.CONFIRMADA,
        )
    finally:
        db.close()

    respuesta = client.get(
        "/api/reportes/ocupacion",
        params={"desde": "2026-10-01", "hasta": "2026-10-03"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert cuerpo["checkIns"] == 1
    assert cuerpo["checkOuts"] == 1
    assert cuerpo["nochesEstancia"] == 4
    assert cuerpo["porTipo"] == [
        {"tipo": "DOBLE", "reservas": 1, "noches": 3},
        {"tipo": "SUITE", "reservas": 1, "noches": 1},
    ]


def test_reporte_consumos_total_y_desglose(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    db = TestingSessionLocal()
    try:
        usuario = crear_usuario(db, username="rep3", email="rep3@example.com")
        huesped = crear_huesped(db, numero_documento="8003")
        habitacion = crear_habitacion(db, numero=606)
        reserva = crear_reserva(
            db, huesped=huesped, habitacion=habitacion, usuario=usuario
        )
        crear_consumo(
            db,
            reserva=reserva,
            usuario=usuario,
            descripcion="Minibar",
            cantidad=2,
            precio_unitario=Decimal("25000.00"),
            created_at=_utc(2026, 10, 1, 10, 0),
        )
        crear_consumo(
            db,
            reserva=reserva,
            usuario=usuario,
            descripcion="Minibar",
            cantidad=1,
            precio_unitario=Decimal("25000.00"),
            created_at=_utc(2026, 10, 1, 12, 0),
        )
        crear_consumo(
            db,
            reserva=reserva,
            usuario=usuario,
            descripcion="Lavanderia",
            cantidad=3,
            precio_unitario=Decimal("10000.00"),
            created_at=_utc(2026, 10, 2, 10, 0),
        )
        # Anulado: no cuenta.
        crear_consumo(
            db,
            reserva=reserva,
            usuario=usuario,
            descripcion="Minibar",
            cantidad=5,
            precio_unitario=Decimal("25000.00"),
            anulado=True,
            created_at=_utc(2026, 10, 1, 11, 0),
        )
        # Fuera del rango: tampoco cuenta.
        crear_consumo(
            db,
            reserva=reserva,
            usuario=usuario,
            descripcion="Minibar",
            cantidad=5,
            precio_unitario=Decimal("25000.00"),
            created_at=_utc(2026, 10, 5, 10, 0),
        )
    finally:
        db.close()

    respuesta = client.get(
        "/api/reportes/consumos",
        params={"desde": "2026-10-01", "hasta": "2026-10-02"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert cuerpo["total"] == 105000.0
    assert cuerpo["porDescripcion"] == [
        {"descripcion": "Lavanderia", "cantidad": 3, "total": 30000.0},
        {"descripcion": "Minibar", "cantidad": 3, "total": 75000.0},
    ]


@pytest.mark.parametrize(
    "ruta",
    ["/api/reportes/ingresos", "/api/reportes/ocupacion", "/api/reportes/consumos"],
)
def test_rango_invalido_desde_mayor_que_hasta(
    client: TestClient,
    admin_headers: dict[str, str],
    ruta: str,
) -> None:
    respuesta = client.get(
        ruta,
        params={"desde": "2026-10-05", "hasta": "2026-10-01"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["code"] == "VALIDACION"


@pytest.mark.parametrize(
    "ruta",
    ["/api/reportes/ingresos", "/api/reportes/ocupacion", "/api/reportes/consumos"],
)
def test_recepcion_no_puede_consultar_reportes(
    client: TestClient,
    recepcion_headers: dict[str, str],
    ruta: str,
) -> None:
    respuesta = client.get(
        ruta,
        params={"desde": "2026-10-01", "hasta": "2026-10-02"},
        headers=recepcion_headers,
    )
    assert respuesta.status_code == 403


@pytest.mark.parametrize(
    "ruta",
    ["/api/reportes/ingresos", "/api/reportes/ocupacion", "/api/reportes/consumos"],
)
def test_reportes_requieren_token(client: TestClient, ruta: str) -> None:
    respuesta = client.get(
        ruta, params={"desde": "2026-10-01", "hasta": "2026-10-02"}
    )
    assert respuesta.status_code == 401
    assert respuesta.json()["code"] == "TOKEN_INVALIDO"
