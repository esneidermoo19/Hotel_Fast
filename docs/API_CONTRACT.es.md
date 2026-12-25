# Contrato de la API - Hotel Fast

[English](API_CONTRACT.md) | **Español**

Documento generado a partir del backend FastAPI existente (rama `main`) y del
esquema OpenAPI real, regenerado desde el codigo con `app.openapi()`. No describe
funcionalidades que el backend no implemente.

Las rutas, los campos, los codigos y los valores estan en espanol porque asi los
define la API.

- Titulo: `Hotel Fast - API de gestion hotelera`
- Version: `1.0.0` - OpenAPI `3.1.0`
- Fuente de verdad: `app/main.py`, `app/routers/*`, `app/schemas/*`, `app/models/*`
- Esquema exportable con: `python -m app.export_openapi` (escribe `openapi.json`)

> El `openapi.json` versionado en la raiz coincide con el codigo (revisado el
> 2026-12-25: 64 operaciones en 48 rutas). Regeneralo con el comando anterior al
> cambiar la API.

---

## 1. Convenciones generales

- **Prefijo**: la mayoria de rutas cuelga de `/api`. Excepciones confirmadas:
  `GET /` (datos del servicio), `GET /media/{ruta}` (fotos de habitaciones) y
  `GET /docs`, `GET /redoc`, `GET /openapi.json` (documentacion). Estas tres
  ultimas estan ocultas en produccion salvo con `DOCS_ENABLED=true`.
- **JSON en camelCase**: los schemas heredan de `CamelCaseSchema` (alias `toCamel`).
  El campo del cuerpo y de las respuestas se envia en camelCase
  (`precioPorNoche`, `refreshToken`, `numeroHuespedes`, `fechaEntrada`, ...).
- **Identificadores**: enteros autoincrementales (`id`, `huespedId`, etc.).
- **Contenido**: `Content-Type: application/json` y `Accept: application/json`.
- **Paginacion** (solo listas marcadas como paginadas):
  - Query: `pagina` (>= 1, default 1) y `tamano` (1..100, default 20).
  - Respuesta: `{ "items": [...], "total": int, "pagina": int, "tamano": int }`.
- **Listas sin paginar**: devuelven un arreglo plano (`lista` completa).
- **Fechas de estancia**: `date` en formato ISO `YYYY-MM-DD` (`fechaEntrada`, `fechaSalida`).
- **Marcas de tiempo**: `datetime` en ISO-8601 (`createdAt`, `checkInReal`, `fechaPago`,
  `anuladoEn`). En base de datos se almacenan con zona UTC; ver seccion 3.
- **Dinero**: `Decimal` (BD `Numeric(12,2)`) en **COP**. Se serializa a JSON como
  **numero** (se aplica `float` en los serializers), p. ej. `120.5`. No se envia
  simbolo de moneda ni cadena de texto.
- **Reglas de "hoy" y semanas**: usan zona `America/Bogota` (`app/core/tiempo.py`).
- **Autenticacion**: `Authorization: Bearer <access_token>` (esquema HTTPBearer).

---

## 2. Sobre de error uniforme

Todas las respuestas de error usan:

```json
{ "detail": "Credenciales incorrectas", "code": "NO_AUTORIZADO" }
```

Los errores de validacion (422) agregan `errors` con detalle por campo (nombres en camelCase):

```json
{
  "detail": "Datos invalidos: ...",
  "code": "VALIDACION",
  "errors": [{ "campo": "precioPorNoche", "mensaje": "...", "tipo": "greater_than" }]
}
```

Codigos generales (ver `app/core/errors.py`):

| code | HTTP | Significado |
| --- | --- | --- |
| `VALIDACION` | 422 | Datos o parametros invalidos |
| `NO_AUTORIZADO` | 401 | Credenciales incorrectas (incluye `WWW-Authenticate: Bearer`) |
| `TOKEN_INVALIDO` | 401 | Access token ausente/invalido/expirado |
| `REFRESH_TOKEN_INVALIDO` | 401 | Refresh token invalido, expirado, rotado o de familia revocada |
| `SIN_PERMISOS` | 403 | Rol sin permisos |
| `NO_ENCONTRADO` | 404 | Recurso inexistente |
| `CONFLICTO` | 409 | Conflicto con el estado actual |
| `REGLA_NEGOCIO` | 409 | Regla de negocio violada (subclase de conflicto) |
| `FORMATO_IMAGEN_INVALIDO` | 422 | Imagen con formato no permitido (solo JPEG, PNG o WEBP) |
| `IMAGEN_MUY_GRANDE` | 422 | Imagen supera el tamano maximo (5 MB) |
| `MAXIMO_IMAGENES` | 409 | La habitacion alcanzo el maximo de imagenes (10) |
| `CUERPO_MUY_GRANDE` | 413 | La peticion supera `MAX_REQUEST_BODY_BYTES` (6 MB por defecto) |
| `DEMASIADAS_SOLICITUDES` | 429 | Rate limit (incluye `Retry-After: 60`) |
| `CUENTA_BLOQUEADA` | 429 | Demasiados intentos fallidos de login (incluye `Retry-After`) |
| `NO_DISPONIBLE` | 503 | `GET /api/health` sin BD |
| `BASE_DATOS` | 503 | Error de base de datos |

Codigos especificos de cada recurso:

| code | HTTP | Cuando |
| --- | --- | --- |
| `HABITACION_CON_RESERVAS` | 409 | Eliminar una habitacion que tuvo reservas |
| `HABITACION_CON_HUESPED` | 409 | Liberar una habitacion con check-in vigente |
| `USUARIO_CON_ACTIVIDAD` | 409 | Eliminar un usuario que registro reservas, pagos o consumos |
| `RESERVA_NO_ENCONTRADA` | 404 | La reserva no existe |
| `HUESPED_NO_ENCONTRADO` | 404 | El huesped de la reserva no existe |
| `HABITACION_NO_ENCONTRADA` | 404 | La habitacion de la reserva no existe |
| `TRANSICION_INVALIDA` | 409 | El estado de la reserva no permite la accion |
| `RESERVA_NO_EDITABLE` | 409 | Editar fuera de `PENDIENTE` o `CONFIRMADA` |
| `RESERVA_SOLAPADA` | 409 | La habitacion ya esta reservada en esas fechas |
| `CAPACIDAD_EXCEDIDA` | 409 | Mas huespedes que la capacidad de la habitacion |
| `HABITACION_INACTIVA` | 409 | La habitacion no admite reservas |
| `HABITACION_NO_LISTA` | 409 | Check-in en una habitacion ocupada, sucia o en mantenimiento |
| `RANGO_FECHAS_INVALIDO` | 409 | La salida no es posterior a la entrada |
| `ENTRADA_EN_PASADO` | 409 | La entrada es anterior a hoy en Bogota |
| `CHECKIN_ANTES_DE_FECHA` | 409 | Check-in antes de la fecha de entrada |
| `ESTANCIA_VENCIDA` | 409 | Check-in cuando ya paso la fecha de salida |
| `NO_SHOW_ANTES_DE_FECHA` | 409 | No-show antes de la fecha de entrada |
| `CODIGO_RESERVA_NO_DISPONIBLE` | 409 | No se pudo generar un codigo unico; reintentar |
| `RANGO_FILTROS_INVALIDO` | 422 | `desde` posterior a `hasta` en reservas |
| `RANGO_CALENDARIO_EXCEDIDO` | 422 | Calendario de mas de 62 dias |
| `RESERVA_NO_PERMITE_CARGOS` | 409 | Consumo en una reserva que no esta en `CHECK_IN` |
| `CONSUMO_YA_ANULADO` | 409 | Anular un consumo ya anulado |
| `RESERVA_NO_PERMITE_PAGOS` | 409 | Pago en una reserva `CANCELADA` o `NO_SHOW` |
| `PAGO_YA_ANULADO` | 409 | Anular un pago ya anulado |

Una ruta inexistente responde 404 con `{ "detail": "Not Found" }`, sin `code`.

---

## 3. Fechas, hora y formatos

- `date` (estancia, filtros `desde`/`hasta`, `fechaNacimiento`): `YYYY-MM-DD`.
- `datetime` (marcas): ISO-8601. El backend normaliza a UTC y `auditoria.created_at`
  se devuelve con `tzinfo=UTC`.
  - **Pendiente de verificar**: con SQLite de desarrollo algunos `datetime` pueden
    llegar sin offset (`2026-10-08T14:30:00` en vez de `...Z`). En produccion
    (PostgreSQL, `DateTime(timezone=True)`) se espera offset UTC. El cliente no
    debe asumir la zona: interpretar lo que llegue y, si no trae offset, tratarlo
    como UTC.
- Filtros `desde`/`hasta` de reservas y auditoria son **fechas inclusivas** en
  `America/Bogota` (se convierten a limites UTC en el backend).
- Montos: numero JSON, 2 decimales, COP.

---

## 4. Autenticacion y sesiones

Implementacion real (`app/routers/auth.py`, `app/core/security.py`,
`app/services/refresh_token_service.py`):

- Esquema: **JWT** firmado con `HS256` (`SECRET_KEY`). El access token lleva
  `sub` (id de usuario), `role` y `exp`.
- **Access token**: expira segun `ACCESS_TOKEN_EXPIRE_MINUTES` (default 30 min).
  El login/refresh devuelven `expiresIn` en **segundos** (default `1800`).
- **Refresh token**: cadena aleatoria opaca (32 bytes, `token_urlsafe`), no JWT.
  Se guarda solo su hash SHA-256. Expira segun `REFRESH_TOKEN_EXPIRE_DAYS`
  (default en codigo 30; `.env.example` sugiere 7 - depende del entorno).
- **Rotacion**: `POST /api/auth/refresh` emite un refresh nuevo e invalida el anterior
  (misma familia). Reutilizar un token rotado revoca **toda la familia** (posible robo).
  El cliente debe guardar siempre el ultimo `refreshToken` recibido.
- **Logout**: `POST /api/auth/logout` revoca el refresh token enviado (idempotente, 204).
  No revoca el access token (sigue valido hasta expirar; es lo normal en JWT).
- **Cambiar contrasena**: revoca **todos** los refresh tokens del usuario, incluido
  el de la sesion actual. El access token vigente sirve hasta que expire; despues
  hay que iniciar sesion de nuevo.
- **Bloqueo temporal**: tras `LOGIN_MAX_ATTEMPTS` intentos fallidos (default 10) en
  `LOGIN_LOCKOUT_MINUTES` (default 15), el login de esa cuenta responde 429
  `CUENTA_BLOQUEADA`.
- **Usuario desactivado**: no puede iniciar sesion y sus sesiones se revocan.
- **Rate limit** por IP: login `LOGIN_RATE_LIMIT_PER_MINUTE` (default 5/min) y
  refresh `REFRESH_RATE_LIMIT_PER_MINUTE` (default 60/min). Al exceder: 429
  `DEMASIADAS_SOLICITUDES`. Un 429 en el refresh no invalida la sesion.

### Endpoints de autenticacion

| Metodo | Ruta | Auth | Cuerpo | Respuesta |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | No | `{ username?, email?, password }` (requiere al menos uno de username/email) | 200 `LoginResponse` |
| POST | `/api/auth/refresh` | No (usa refresh token) | `{ refreshToken }` | 200 `TokenPair` |
| POST | `/api/auth/logout` | No (usa refresh token) | `{ refreshToken }` | 204 sin cuerpo |
| POST | `/api/auth/cambiar-password` | Bearer | `{ passwordActual, passwordNuevo }` | 200 `{ mensaje }` |
| GET | `/api/auth/me` | Bearer | - | 200 `UsuarioRead` |

**LoginResponse**:
`token`, `refreshToken`, `tokenType` (`"bearer"`), `expiresIn` (int segundos),
`id`, `username`, `email`, `nombre`, `role`.

**TokenPair** (refresh): `token`, `refreshToken`, `tokenType`, `expiresIn`.

Errores: login `401 NO_AUTORIZADO` / `429`; refresh `401 REFRESH_TOKEN_INVALIDO` /
`429`; cambiar-password `401 TOKEN_INVALIDO`, `409 CONFLICTO` si la contrasena
actual no es correcta y `422 VALIDACION`. Logout responde 204 aunque el token no
exista.

Reglas de contrasena (crear usuario, cambiar y restablecer): minimo 12 y maximo 128
caracteres, al menos una letra y al menos un numero.

---

## 5. Roles y permisos

Unicos roles existentes (`RolUsuario`): `ADMIN` y `RECEPCION`.

- `ADMIN`: todo.
- `RECEPCION`: operacion diaria. No puede gestionar usuarios ni horarios, crear,
  editar o eliminar habitaciones, eliminar huespedes, anular pagos o consumos, ni
  consultar reportes o auditoria.

| Recurso | ADMIN | RECEPCION |
| --- | --- | --- |
| Habitaciones: consultar | Si | Si |
| Habitaciones: crear/editar/eliminar y fotos | Si | No (`403 SIN_PERMISOS`) |
| Habitaciones: cambiar estado/limpieza | Si | Si |
| Huespedes: listar/crear/editar | Si | Si |
| Huespedes: eliminar | Si | No |
| Reservas (todas las operaciones) | Si | Si |
| Consumos: listar/crear | Si | Si |
| Consumos: anular | Si | No |
| Pagos: listar/crear | Si | Si |
| Pagos: anular | Si | No |
| Cuentas: consultar | Si | Si |
| Dashboard | Si | Si |
| Horarios: consultar | Si | Si |
| Horarios: crear/editar/eliminar | Si | No |
| Reportes | Si | No |
| Usuarios (todas) | Si | No |
| Auditoria | Si | No |
| Catalogos | Si | Si (cualquier usuario autenticado) |

---

## 6. Catalogo de endpoints

### 6.1 Salud

| Metodo | Ruta | Auth | Respuesta / errores |
| --- | --- | --- | --- |
| GET | `/` | No | 200 `{ nombre, version, estado, salud, documentacion }` |
| GET | `/api/health` | No | 200 `{ "status": "ok" }`; 503 `NO_DISPONIBLE` si la BD falla |

### 6.2 Habitaciones (`/api/habitaciones`)

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/habitaciones` | Bearer (ADMIN/RECEPCION) | Arreglo completo. Filtros: `estado`, `tipo`, `limpieza` |
| GET | `/api/habitaciones/room-rack` | Bearer (ADMIN/RECEPCION) | Habitaciones agrupadas por `piso` (arreglo de `{ piso, habitaciones[] }`), ordenadas por numero |
| GET | `/api/habitaciones/{habitacionId}` | Bearer | 404 si no existe |
| POST | `/api/habitaciones` | ADMIN | 201. 409 si el `numero` ya existe |
| PUT | `/api/habitaciones/{habitacionId}` | ADMIN | Reemplazo con `HabitacionUpdate` (= Create) |
| PATCH | `/api/habitaciones/{habitacionId}/estado` | Bearer | Cuerpo `{ estado }`. 409 `HABITACION_CON_HUESPED` al liberar una habitacion con check-in vigente |
| PATCH | `/api/habitaciones/{habitacionId}/limpieza` | Bearer | Cuerpo `{ limpieza }` (permitido aunque `OCUPADA`) |
| POST | `/api/habitaciones/{habitacionId}/imagenes` | ADMIN | `multipart/form-data`, campo `archivo` (JPEG/PNG/WEBP, max 5 MB). 201. Primera imagen queda principal |
| DELETE | `/api/habitaciones/{habitacionId}/imagenes/{imagenId}` | ADMIN | 204. Si era principal, promueve otra |
| PATCH | `/api/habitaciones/{habitacionId}/imagenes/{imagenId}/principal` | ADMIN | Marca la imagen como principal |
| DELETE | `/api/habitaciones/{habitacionId}` | ADMIN | 204. 409 `HABITACION_CON_RESERVAS` si alguna vez tuvo reservas |

**HabitacionCreate/Update**: `numero` (> 0), `piso` (> 0), `tipo`,
`capacidad` (>= 1), `precioPorNoche` (> 0, 2 decimales), `estado`
(default `DISPONIBLE`), `descripcion` (opcional).

**HabitacionRead**: lo anterior + `id`, `limpieza`, `createdAt`, `updatedAt`,
`imagenes` (arreglo de `HabitacionImagenRead`) e `imagenPrincipalUrl`
(`null` si no hay principal). `precioPorNoche` en JSON es numero.

**HabitacionImagenRead**: `id`, `orden`, `esPrincipal`, `url` (relativa a la API,
`/media/{ruta}`).

### 6.3 Huespedes (`/api/huespedes`) - paginado

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/huespedes` | Bearer | Paginado. Query: `q`, `tipoDocumento`, `numeroDocumento`, `pagina`, `tamano` |
| GET | `/api/huespedes/{huespedId}` | Bearer | 404 si no existe |
| POST | `/api/huespedes` | Bearer | 201. 409 documento duplicado (unico por tipo) |
| PUT | `/api/huespedes/{huespedId}` | Bearer | 409 documento duplicado |
| DELETE | `/api/huespedes/{huespedId}` | ADMIN | 204. 409 si tiene reservas |
| GET | `/api/huespedes/{huespedId}/reservas` | Bearer | Paginado; orden por entrada descendente |

**HuespedCreate/Update**: `tipoDocumento`, `numeroDocumento` (4-20 alfanumericos),
`nombres` (1-120), `apellidos` (1-120), `email` (opcional), `telefono`
(opcional, `^\+?\d{7,15}$`), `nacionalidad` (opcional, <=80), `fechaNacimiento`
(opcional, no futura), `direccion` (opcional), `observaciones` (opcional).

**HuespedRead**: lo anterior + `id`, `createdAt`, `updatedAt`.

**HuespedResumen** (usado dentro de reservas): `id`, `nombres`, `apellidos`,
`tipoDocumento`, `numeroDocumento`.

**ReservaDeHuespedRead**: `id`, `codigo`, `habitacionId`, `fechaEntrada`,
`fechaSalida`, `estado`.

### 6.4 Reservas (`/api/reservas`)

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/reservas/disponibilidad` | Bearer | Ruta fija declarada antes de `/{id}`. Query: `entrada`, `salida`, `huespedes` (default 1), `tipo`, `excluirReservaId` (al editar una reserva) |
| GET | `/api/reservas/calendario` | Bearer | Query: `desde`, `hasta` (maximo 62 dias). Arreglo de `ReservaRead` que ocupan alguna noche del rango; sin `CANCELADA` ni `NO_SHOW` |
| GET | `/api/reservas/movimientos` | Bearer | `{ fecha, llegadas[], salidas[] }` pendientes de hoy en Bogota, con las atrasadas. Cada item es `ReservaRead` + `saldoPendiente` |
| POST | `/api/reservas` | Bearer | 201, estado inicial `PENDIENTE` |
| GET | `/api/reservas` | Bearer | Paginado. Query: `estado`, `habitacionId`, `huespedId`, `desde`, `hasta`, `q` (codigo, nombre o documento), `pagina`, `tamano` |
| GET | `/api/reservas/{reservaId}` | Bearer | 404 |
| PUT | `/api/reservas/{reservaId}` | Bearer | Editable solo en `PENDIENTE`/`CONFIRMADA` |
| POST | `/api/reservas/{reservaId}/confirmar` | Bearer | `PENDIENTE` -> `CONFIRMADA` |
| POST | `/api/reservas/{reservaId}/cancelar` | Bearer | Cuerpo `{ motivo }` (3-500) |
| POST | `/api/reservas/{reservaId}/no-show` | Bearer | `CONFIRMADA` -> `NO_SHOW` |
| POST | `/api/reservas/{reservaId}/check-in` | Bearer | `CONFIRMADA` -> `CHECK_IN`, habitacion `OCUPADA` |
| POST | `/api/reservas/{reservaId}/check-out` | Bearer | `CHECK_IN` -> `CHECK_OUT`; la habitacion queda `SUCIA` y pasa a `DISPONIBLE` si estaba `OCUPADA`. No exige saldo cero. Respuesta `CheckOutRead` |
| POST | `/api/reservas/{reservaId}/extender` | Bearer | Solo en `CHECK_IN`. Cuerpo `{ nuevaFechaSalida }` |

**ReservaCreate**: `huespedId` (>=1), `habitacionId` (>=1), `fechaEntrada`,
`fechaSalida`, `numeroHuespedes` (>=1), `observaciones` (opcional, <=1000).

**ReservaUpdate**: todos los campos anteriores opcionales (comportamiento de
actualizacion parcial aunque el metodo sea PUT).

**ReservaRead**: `id`, `codigo`, `huesped` (`HuespedResumen`), `habitacion`
(`HabitacionResumen`), `fechaEntrada`, `fechaSalida`, `numeroHuespedes`, `estado`,
`precioNocheAplicado`, `totalEstimado`, `observaciones`, `motivoCancelacion`,
`checkInReal`, `checkOutReal`, `creadaPor`, `createdAt`, `updatedAt`.

**HabitacionResumen** (disponibilidad y reserva): `id`, `numero`, `tipo`,
`capacidad`, `precioPorNoche`.

**CheckOutRead** = `ReservaRead` + `totalCuenta`, `totalPagado`, `saldoPendiente`.

Reglas relevantes:
- Una salida el mismo dia que otra entrada **no** se considera solapamiento.
- `CHECK_OUT`, `CANCELADA` y `NO_SHOW` no bloquean disponibilidad.
- El check-in exige una habitacion `DISPONIBLE` y `LIMPIA`.
- La entrada no puede ser anterior a "hoy" en Bogota.
- La fecha de salida debe ser posterior a la de entrada.
- El precio por noche se **congela** al crear; cambiar fechas/habitacion recalcula.
- Extender no revalida estado de la habitacion ni que la salida actual siga en el futuro.

Errores: `403 SIN_PERMISOS`, `422 VALIDACION` y los codigos especificos de reservas
de la seccion 2.

### 6.5 Consumos (`/api/reservas/{reservaId}/consumos`) - paginado

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/reservas/{reservaId}/consumos` | Bearer | Paginado. Query `soloVigentes` (bool, default false) |
| POST | `/api/reservas/{reservaId}/consumos` | Bearer | 201. Solo si la reserva esta en `CHECK_IN` |
| POST | `/api/reservas/{reservaId}/consumos/{consumoId}/anular` | ADMIN | Cuerpo `{ motivoAnulacion }` |

**ConsumoCreate**: `descripcion` (1-200), `cantidad` (> 0), `precioUnitario` (> 0, 2 dec).
**ConsumoAnular**: `motivoAnulacion` (1-500).
**ConsumoRead**: `id`, `reservaId`, `descripcion`, `cantidad`, `precioUnitario`,
`total` (calculado = `precioUnitario * cantidad`), `anulado`, `registradoPor`,
`anuladoPor`, `anuladoEn`, `motivoAnulacion`, `createdAt`, `updatedAt`.

### 6.6 Pagos (`/api/reservas/{reservaId}/pagos`) - paginado

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/reservas/{reservaId}/pagos` | Bearer | Paginado. Query `soloVigentes` (bool, default false) |
| POST | `/api/reservas/{reservaId}/pagos` | Bearer | 201. Permitido salvo `CANCELADA` y `NO_SHOW` |
| POST | `/api/reservas/{reservaId}/pagos/{pagoId}/anular` | ADMIN | Cuerpo `{ motivoAnulacion }` |

**PagoCreate**: `monto` (> 0, 2 dec), `metodo` (`MetodoPago`), `tipo` (`TipoPago`),
`referencia` (opcional, <=100), `fechaPago` (datetime opcional).
**PagoAnular**: `motivoAnulacion` (1-500).
**PagoRead**: `id`, `reservaId`, `monto`, `metodo`, `tipo`, `referencia`, `anulado`,
`motivoAnulacion`, `fechaPago`, `registradoPor`, `anuladoPor`, `anuladoEn`,
`createdAt`, `updatedAt`.

### 6.7 Cuentas

| Metodo | Ruta | Auth | Respuesta |
| --- | --- | --- | --- |
| GET | `/api/cuentas/{reservaId}` | Bearer (ADMIN/RECEPCION) | 200 `CuentaRead`; 404 si no existe la reserva |

**CuentaRead**: `totalAlojamiento` (noches x precio aplicado),
`totalConsumosVigentes` (consumos no anulados), `totalPagosVigentes` (pagos no
anulados; los `REEMBOLSO` se restan), `saldoPendiente`
(`alojamiento + consumos - pagos`), `detalleConsumos[]`, `detallePagos[]`.

### 6.8 Dashboard

| Metodo | Ruta | Auth | Respuesta |
| --- | --- | --- | --- |
| GET | `/api/dashboard` | Bearer (ADMIN/RECEPCION) | 200 `DashboardRead` |

**DashboardRead**: `reservasActivas` (PENDIENTE+CONFIRMADA+CHECK_IN),
`reservasPendientesCheckIn` (PENDIENTE+CONFIRMADA), `huespedesAlojados`
(suma de huespedes en CHECK_IN), `checkOutsDelDia` (por `checkOutReal` del dia
en Bogota), `habitacionesDisponibles`, `habitacionesOcupadas`,
`habitacionesEnMantenimiento`, `cuentasConSaldoPendiente`, `tasaOcupacion`
(porcentaje de ocupadas sobre operativas), `ingresosDelDia` (pagos vigentes
de hoy, restando reembolsos), `revpar` (ingresos del dia por habitacion
operativa) y `balanceCaja` (saldo neto de caja acumulado). Los importes van
como numero.

### 6.9 Usuarios (`/api/usuarios`) - solo ADMIN

| Metodo | Ruta | Notas |
| --- | --- | --- |
| GET | `/api/usuarios` | Paginado. Query: `rol`, `activo`, `q`, `soloActivos`, `pagina`, `tamano` |
| GET | `/api/usuarios/{usuarioId}` | 404 |
| POST | `/api/usuarios` | 201; 409 username/email existente |
| PUT | `/api/usuarios/{usuarioId}` | 409 reglas (ultimo admin, duplicados) |
| POST | `/api/usuarios/{usuarioId}/desactivar` | 409 reglas |
| POST | `/api/usuarios/{usuarioId}/reactivar` | - |
| DELETE | `/api/usuarios/{usuarioId}` | 204; 409 si es la propia cuenta o `USUARIO_CON_ACTIVIDAD` si ya registro reservas, pagos o consumos |
| POST | `/api/usuarios/{usuarioId}/restablecer-password` | 204. Cuerpo `{ passwordNuevo }`. Cierra las sesiones del usuario; 409 si es la propia cuenta |

**UsuarioRead**: `id`, `username`, `email`, `nombre`, `role`, `activo`,
`createdAt`, `updatedAt`.

**UsuarioCrear**: `username` (3-64, `^[A-Za-z0-9._-]+$`), `email`, `nombre`
(1-120), `password` (regla de fortaleza), `role` (default `RECEPCION`).

**UsuarioActualizar**: todos opcionales (`username`, `email`, `nombre`, `role`, `activo`).

Reglas: no se puede desactivar ni degradar al ultimo ADMIN activo; no se puede
modificar la propia cuenta en esa pantalla; un usuario desactivado no puede
iniciar sesion.

### 6.10 Auditoria (`/api/auditoria`) - solo ADMIN, paginado

| Metodo | Ruta | Notas |
| --- | --- | --- |
| GET | `/api/auditoria` | Query: `entidad`, `entidadId`, `accion`, `usuarioId`, `desde`, `hasta`, `pagina`, `tamano` |

Orden descendente por `createdAt`/`id`. `desde` > `hasta` devuelve
422 `VALIDACION`. Los campos sensibles del detalle se guardan como `[REDACTADO]`.

**AuditoriaRead**: `id`, `usuarioId` (nullable), `accion`, `entidad`,
`entidadId` (nullable), `ip` (nullable), `detalle` (objeto JSON o null), `createdAt`.

### 6.11 Catalogos (`/api/catalogos`) - cualquier usuario autenticado

| Metodo | Ruta | Respuesta |
| --- | --- | --- |
| GET | `/api/catalogos` | Arreglo de `CatalogoRead` |
| GET | `/api/catalogos/{nombre}` | `CatalogoRead`; 404 si no existe |

**CatalogoRead**: `nombre`, `etiqueta`, `valores[]` (lista de strings).

Nombres reales de catalogo (usar estos para poblar desplegables):

| nombre | etiqueta |
| --- | --- |
| `roles` | Roles de usuario |
| `tipos_habitacion` | Tipos de habitacion |
| `estados_habitacion` | Estados de habitacion |
| `estados_limpieza` | Estados de limpieza |
| `estados_reserva` | Estados de reserva |
| `metodos_pago` | Metodos de pago |
| `tipos_pago` | Tipos de pago |
| `tipos_turno` | Tipos de turno |
| `tipos_documento` | Tipos de documento |

> No existe un catalogo de tipos de consumo: los consumos usan una descripcion libre.

### 6.12 Horarios del personal (`/api/horarios`) - paginado

| Metodo | Ruta | Auth | Notas |
| --- | --- | --- | --- |
| GET | `/api/horarios` | Bearer (ADMIN/RECEPCION) | Query: `usuarioId`, `fecha`, `desde`, `hasta`, `pagina`, `tamano`. Orden descendente por fecha y hora |
| GET | `/api/horarios/{horarioId}` | Bearer (ADMIN/RECEPCION) | 404 si no existe |
| POST | `/api/horarios` | ADMIN | 201. 404 si el empleado no existe; 409 `CONFLICTO` si el turno se cruza con otro suyo |
| PUT | `/api/horarios/{horarioId}` | ADMIN | Reemplazo completo, con las mismas validaciones |
| DELETE | `/api/horarios/{horarioId}` | ADMIN | 204 |

**HorarioCreate/Update**: `usuarioId` (> 0), `fecha`, `horaInicio`, `horaFin`
(`HH:MM` o `HH:MM:SS`, posterior a `horaInicio`), `tipoTurno` (`TipoTurno`),
`notas` (opcional).

**HorarioRead**: lo anterior + `id`, `createdAt`, `updatedAt`.

> Un turno no puede cruzar la medianoche, porque `horaFin` debe ser posterior a
> `horaInicio`. Un turno de noche se registra en dos partes, una por fecha.

### 6.13 Reportes (`/api/reportes`) - solo ADMIN

Los tres exigen `desde` y `hasta`, fechas inclusivas en `America/Bogota`.
`desde` > `hasta` devuelve 422 `VALIDACION`.

| Metodo | Ruta | Respuesta |
| --- | --- | --- |
| GET | `/api/reportes/ingresos` | `ReporteIngresosRead` |
| GET | `/api/reportes/ocupacion` | `ReporteOcupacionRead` |
| GET | `/api/reportes/consumos` | `ReporteConsumosRead` |

**ReporteIngresosRead**: `desde`, `hasta`, `totalNeto` (pagos vigentes menos
reembolsos), `totalReembolsos`, `porMetodo[]` (`{ metodo, total }`) y `porDia[]`
(`{ fecha, total }`, solo dias con movimientos).

**ReporteOcupacionRead**: `desde`, `hasta`, `checkIns`, `checkOuts` (realizados en
el rango), `nochesEstancia` y `porTipo[]` (`{ tipo, reservas, noches }`). Las
noches incluyen reservas `PENDIENTE`, `CONFIRMADA`, `CHECK_IN` y `CHECK_OUT`.

**ReporteConsumosRead**: `desde`, `hasta`, `total` y `porDescripcion[]`
(`{ descripcion, cantidad, total }`), sin los consumos anulados.

---

## 7. Enums (estados y valores confirmados)

- **RolUsuario**: `ADMIN`, `RECEPCION`
- **TipoDocumento**: `CC`, `CE`, `PASAPORTE`, `TI`, `OTRO`
- **TipoHabitacion**: `SIMPLE`, `DOBLE`, `SUITE`, `PRESIDENCIAL`
- **EstadoHabitacion**: `DISPONIBLE`, `OCUPADA`, `MANTENIMIENTO`
- **EstadoLimpieza**: `LIMPIA`, `SUCIA`
- **EstadoReserva**: `PENDIENTE`, `CONFIRMADA`, `CHECK_IN`, `CHECK_OUT`, `CANCELADA`, `NO_SHOW`
- **MetodoPago**: `EFECTIVO`, `TARJETA`, `TRANSFERENCIA`, `OTRO`
- **TipoPago**: `ABONO`, `PAGO_FINAL`, `REEMBOLSO`
- **TipoTurno**: `MANANA`, `TARDE`, `NOCHE`, `PERSONALIZADO`

---

## 8. CORS para los clientes web

Configurado en `app/main.py` con `CORSMiddleware`:

- `allow_origins = settings.cors_origins` (variable `CORS_ORIGINS`, lista JSON).
  Valor por defecto y en `.env.example`: `["http://localhost:5173"]`.
- `allow_origin_regex = settings.resolved_cors_origin_regex`: variable opcional
  `CORS_ORIGIN_REGEX`. En **desarrollo**, si no se define, se usa
  `^https?://(localhost|127\.0\.0\.1)(:\d+)?$`, que admite cualquier puerto de
  los clientes locales. En **produccion** es `None` salvo que se configure de forma
  explicita, de modo que `CORS_ORIGINS` sigue siendo la fuente de verdad.
- `allow_credentials`: `True`, salvo que `CORS_ORIGINS` contenga `"*"`.
- `allow_methods`: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
- `allow_headers`: `Accept`, `Authorization`, `Content-Type`.
- `expose_headers`: `Retry-After`, `WWW-Authenticate`.

Implicaciones para el frontend:

- En desarrollo, un cliente web puede correr en cualquier puerto sin tocar la
  configuracion (localhost y 127.0.0.1 aceptados).
- En produccion hay que declarar el origen real (esquema + host + puerto) en
  `CORS_ORIGINS`. Evita `"*"`: acepta cualquier origen.
- La autenticacion es por header `Authorization` (no cookies), por lo que en
  teoria no se necesitan credenciales CORS; aun asi el backend las permite.

---

## 9. Puntos a tener en cuenta

1. **Zona horaria de `datetime`**: con SQLite llegan sin offset. Tratarlos como UTC.
   Falta confirmar el formato exacto en produccion (PostgreSQL).
2. **`REFRESH_TOKEN_EXPIRE_DAYS`**: el codigo usa 30 por defecto y `.env.example`
   trae 7. Manda el valor configurado en cada entorno.
3. **CORS en produccion**: cada cliente publicado debe figurar en `CORS_ORIGINS`.
4. **Contrasena olvidada**: no hay recuperacion por correo ni registro publico. Un
   `ADMIN` la restablece con `POST /api/usuarios/{usuarioId}/restablecer-password`.
5. **Horarios**: la API esta completa, pero ningun cliente tiene pantalla todavia.
