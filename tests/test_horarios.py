import pytest
from conftest import TestingSessionLocal
from fastapi.testclient import TestClient

from tests.factories import crear_usuario


def horario_payload(usuario_id: int, **cambios: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "usuarioId": usuario_id,
        "fecha": "2026-10-15",
        "horaInicio": "07:00:00",
        "horaFin": "15:00:00",
        "tipoTurno": "MANANA",
        "notas": "Turno de prueba",
    }
    payload.update(cambios)
    return payload


def _crear_empleado(username: str, email: str) -> int:
    db = TestingSessionLocal()
    try:
        empleado = crear_usuario(db, username=username, email=email)
        return empleado.id
    finally:
        db.close()


def test_crud_completo_horarios(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("empcrud", "empcrud@example.com")

    creado = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id),
        headers=admin_headers,
    )
    assert creado.status_code == 201
    horario = creado.json()
    assert horario["usuarioId"] == empleado_id
    assert horario["tipoTurno"] == "MANANA"
    assert horario["horaInicio"] == "07:00:00"
    horario_id = horario["id"]

    listado = client.get("/api/horarios", headers=admin_headers)
    assert listado.status_code == 200
    pagina = listado.json()
    assert pagina["total"] == 1
    assert [item["id"] for item in pagina["items"]] == [horario_id]

    detalle = client.get(f"/api/horarios/{horario_id}", headers=admin_headers)
    assert detalle.status_code == 200
    assert detalle.json()["notas"] == "Turno de prueba"

    actualizado = client.put(
        f"/api/horarios/{horario_id}",
        json=horario_payload(empleado_id, horaInicio="08:00:00"),
        headers=admin_headers,
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["horaInicio"] == "08:00:00"

    eliminado = client.delete(
        f"/api/horarios/{horario_id}", headers=admin_headers
    )
    assert eliminado.status_code == 204
    assert (
        client.get(
            f"/api/horarios/{horario_id}", headers=admin_headers
        ).status_code
        == 404
    )


def test_listar_horarios_con_filtros(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_a = _crear_empleado("empa", "empa@example.com")
    empleado_b = _crear_empleado("empb", "empb@example.com")

    client.post(
        "/api/horarios",
        json=horario_payload(empleado_a, fecha="2026-10-10"),
        headers=admin_headers,
    )
    client.post(
        "/api/horarios",
        json=horario_payload(empleado_a, fecha="2026-10-20"),
        headers=admin_headers,
    )
    client.post(
        "/api/horarios",
        json=horario_payload(empleado_b, fecha="2026-10-15"),
        headers=admin_headers,
    )

    por_empleado = client.get(
        "/api/horarios",
        params={"usuarioId": empleado_a},
        headers=admin_headers,
    )
    assert por_empleado.json()["total"] == 2

    por_fecha = client.get(
        "/api/horarios",
        params={"fecha": "2026-10-15"},
        headers=admin_headers,
    )
    assert por_fecha.json()["total"] == 1
    assert por_fecha.json()["items"][0]["usuarioId"] == empleado_b

    por_rango = client.get(
        "/api/horarios",
        params={"desde": "2026-10-12", "hasta": "2026-10-20"},
        headers=admin_headers,
    )
    assert por_rango.json()["total"] == 2


def test_paginacion_horarios(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("empag", "empag@example.com")
    for dia in range(1, 4):
        client.post(
            "/api/horarios",
            json=horario_payload(
                empleado_id,
                fecha=f"2026-10-{dia:02d}",
                horaInicio="07:00:00",
            ),
            headers=admin_headers,
        )

    primera = client.get(
        "/api/horarios",
        params={"pagina": 1, "tamano": 2},
        headers=admin_headers,
    )
    segunda = client.get(
        "/api/horarios",
        params={"pagina": 2, "tamano": 2},
        headers=admin_headers,
    )
    assert primera.json()["total"] == 3
    assert len(primera.json()["items"]) == 2
    assert segunda.json()["total"] == 3
    assert len(segunda.json()["items"]) == 1


@pytest.mark.parametrize("tamano", [0, 101])
def test_listar_horarios_rechaza_tamano_fuera_de_rango(
    client: TestClient,
    admin_headers: dict[str, str],
    tamano: int,
) -> None:
    respuesta = client.get(
        "/api/horarios",
        params={"pagina": 1, "tamano": tamano},
        headers=admin_headers,
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["code"] == "VALIDACION"


@pytest.mark.parametrize(
    "hora_inicio, hora_fin",
    [("15:00:00", "15:00:00"), ("15:00:00", "07:00:00")],
)
def test_hora_fin_no_posterior_a_inicio_devuelve_422(
    client: TestClient,
    admin_headers: dict[str, str],
    hora_inicio: str,
    hora_fin: str,
) -> None:
    empleado_id = _crear_empleado("emphora", "emphora@example.com")
    respuesta = client.post(
        "/api/horarios",
        json=horario_payload(
            empleado_id,
            horaInicio=hora_inicio,
            horaFin=hora_fin,
        ),
        headers=admin_headers,
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["code"] == "VALIDACION"


def test_crear_horario_solapado_devuelve_409(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("empsol", "empsol@example.com")
    primero = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id),
        headers=admin_headers,
    )
    assert primero.status_code == 201

    solapado = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id, horaInicio="14:00:00", horaFin="22:00:00"),
        headers=admin_headers,
    )
    assert solapado.status_code == 409
    assert solapado.json()["code"] == "CONFLICTO"
    assert "HORARIO_SOLAPADO" in solapado.json()["detail"]


def test_actualizar_horario_solapado_devuelve_409(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("empact", "empact@example.com")
    client.post(
        "/api/horarios",
        json=horario_payload(empleado_id, horaInicio="07:00:00", horaFin="15:00:00"),
        headers=admin_headers,
    )
    segundo = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id, horaInicio="16:00:00", horaFin="22:00:00"),
        headers=admin_headers,
    )
    segundo_id = segundo.json()["id"]

    solapado = client.put(
        f"/api/horarios/{segundo_id}",
        json=horario_payload(empleado_id, horaInicio="14:00:00", horaFin="22:00:00"),
        headers=admin_headers,
    )
    assert solapado.status_code == 409
    assert solapado.json()["code"] == "CONFLICTO"


def test_actualizar_horario_a_hueco_libre_es_valido(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("emphueco", "emphueco@example.com")
    client.post(
        "/api/horarios",
        json=horario_payload(empleado_id, horaInicio="07:00:00", horaFin="15:00:00"),
        headers=admin_headers,
    )
    segundo = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id, horaInicio="16:00:00", horaFin="22:00:00"),
        headers=admin_headers,
    )
    segundo_id = segundo.json()["id"]

    actualizado = client.put(
        f"/api/horarios/{segundo_id}",
        json=horario_payload(empleado_id, horaInicio="15:00:00", horaFin="16:00:00"),
        headers=admin_headers,
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["horaInicio"] == "15:00:00"


def test_horario_inexistente_devuelve_404(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    lectura = client.get("/api/horarios/9999", headers=admin_headers)
    eliminacion = client.delete("/api/horarios/9999", headers=admin_headers)
    assert lectura.status_code == 404
    assert eliminacion.status_code == 404
    assert lectura.json()["code"] == "NO_ENCONTRADO"


def test_empleado_inexistente_devuelve_404(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    respuesta = client.post(
        "/api/horarios",
        json=horario_payload(9999),
        headers=admin_headers,
    )
    assert respuesta.status_code == 404
    assert respuesta.json()["code"] == "NO_ENCONTRADO"


def test_desde_posterior_a_hasta_devuelve_422(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    respuesta = client.get(
        "/api/horarios",
        params={"desde": "2026-10-20", "hasta": "2026-10-10"},
        headers=admin_headers,
    )
    assert respuesta.status_code == 422
    assert respuesta.json()["code"] == "VALIDACION"


def test_recepcion_puede_listar_y_ver_pero_no_crear(
    client: TestClient,
    admin_headers: dict[str, str],
    recepcion_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("emprv", "emprv@example.com")
    creado = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id),
        headers=admin_headers,
    )
    horario_id = creado.json()["id"]

    assert client.get("/api/horarios", headers=recepcion_headers).status_code == 200
    assert (
        client.get(f"/api/horarios/{horario_id}", headers=recepcion_headers).status_code
        == 200
    )
    assert (
        client.post(
            "/api/horarios",
            json=horario_payload(empleado_id, horaInicio="16:00:00", horaFin="22:00:00"),
            headers=recepcion_headers,
        ).status_code
        == 403
    )


def test_eliminar_requiere_admin(
    client: TestClient,
    admin_headers: dict[str, str],
    recepcion_headers: dict[str, str],
) -> None:
    empleado_id = _crear_empleado("empdel", "empdel@example.com")
    creado = client.post(
        "/api/horarios",
        json=horario_payload(empleado_id),
        headers=admin_headers,
    )
    horario_id = creado.json()["id"]

    respuesta = client.delete(
        f"/api/horarios/{horario_id}", headers=recepcion_headers
    )
    assert respuesta.status_code == 403


def test_rutas_requieren_token(client: TestClient) -> None:
    assert client.get("/api/horarios").status_code == 401
    assert client.post(
        "/api/horarios", json=horario_payload(1)
    ).status_code == 401
