# API contract - Hotel Fast

**English** | [Español](API_CONTRACT.es.md)

Document generated from the existing FastAPI backend (`main` branch) and the real
OpenAPI schema, regenerated from the code with `app.openapi()`. It does not
describe features that the backend does not implement.

Routes, fields, codes and values are in Spanish because that is how the API
defines them.

- Title: `Hotel Fast - API de gestion hotelera`
- Version: `1.0.0` - OpenAPI `3.1.0`
- Source of truth: `app/main.py`, `app/routers/*`, `app/schemas/*`, `app/models/*`
- Schema can be exported with: `python -m app.export_openapi` (writes `openapi.json`)

> The `openapi.json` versioned in the root matches the code (checked on
> 2026-12-25: 64 operations on 48 routes). Regenerate it with the command above
> when you change the API.

---

## 1. General conventions

- **Prefix**: most routes are under `/api`. Confirmed exceptions:
  `GET /` (service information), `GET /media/{ruta}` (room photos) and
  `GET /docs`, `GET /redoc`, `GET /openapi.json` (documentation). These last
  three are hidden in production unless `DOCS_ENABLED=true`.
- **JSON in camelCase**: the schemas inherit from `CamelCaseSchema` (`toCamel` alias).
  Request and response body fields are sent in camelCase
  (`precioPorNoche`, `refreshToken`, `numeroHuespedes`, `fechaEntrada`, ...).
- **Identifiers**: auto-incrementing integers (`id`, `huespedId`, etc.).
- **Content**: `Content-Type: application/json` and `Accept: application/json`.
- **Pagination** (only lists marked as paginated):
  - Query: `pagina` (>= 1, default 1) and `tamano` (1..100, default 20).
  - Response: `{ "items": [...], "total": int, "pagina": int, "tamano": int }`.
- **Unpaginated lists**: return a flat array (the complete `lista`).
- **Stay dates**: `date` in ISO format `YYYY-MM-DD` (`fechaEntrada`, `fechaSalida`).
- **Timestamps**: `datetime` in ISO-8601 (`createdAt`, `checkInReal`, `fechaPago`,
  `anuladoEn`). Stored in the database with UTC zone; see section 3.
- **Money**: `Decimal` (DB `Numeric(12,2)`) in **COP**. Serialized to JSON as a
  **number** (`float` is applied in the serializers), e.g. `120.5`. No currency
  symbol or text string is sent.
- **"Today" and week rules**: use the `America/Bogota` zone (`app/core/tiempo.py`).
- **Authentication**: `Authorization: Bearer <access_token>` (HTTPBearer scheme).

---

## 2. Uniform error envelope

All error responses use:

```json
{ "detail": "Credenciales incorrectas", "code": "NO_AUTORIZADO" }
```

Validation errors (422) add `errors` with per-field detail (names in camelCase):

```json
{
  "detail": "Datos invalidos: ...",
  "code": "VALIDACION",
  "errors": [{ "campo": "precioPorNoche", "mensaje": "...", "tipo": "greater_than" }]
}
```

General codes (see `app/core/errors.py`):

| code | HTTP | Meaning |
| --- | --- | --- |
| `VALIDACION` | 422 | Invalid data or parameters |
| `NO_AUTORIZADO` | 401 | Wrong credentials (includes `WWW-Authenticate: Bearer`) |
| `TOKEN_INVALIDO` | 401 | Access token missing/invalid/expired |
| `REFRESH_TOKEN_INVALIDO` | 401 | Refresh token invalid, expired, rotated or from a revoked family |
| `SIN_PERMISOS` | 403 | Role without permission |
| `NO_ENCONTRADO` | 404 | Resource does not exist |
| `CONFLICTO` | 409 | Conflict with the current state |
| `REGLA_NEGOCIO` | 409 | Business rule violated (conflict subclass) |
| `FORMATO_IMAGEN_INVALIDO` | 422 | Image in a format that is not allowed (only JPEG, PNG or WEBP) |
| `IMAGEN_MUY_GRANDE` | 422 | Image exceeds the maximum size (5 MB) |
| `MAXIMO_IMAGENES` | 409 | The room reached the maximum number of images (10) |
| `CUERPO_MUY_GRANDE` | 413 | The request exceeds `MAX_REQUEST_BODY_BYTES` (6 MB by default) |
| `DEMASIADAS_SOLICITUDES` | 429 | Rate limit (includes `Retry-After: 60`) |
| `CUENTA_BLOQUEADA` | 429 | Too many failed login attempts (includes `Retry-After`) |
| `NO_DISPONIBLE` | 503 | `GET /api/health` without DB |
| `BASE_DATOS` | 503 | Database error |

Codes specific to each resource:

| code | HTTP | When |
| --- | --- | --- |
| `HABITACION_CON_RESERVAS` | 409 | Deleting a room that has had reservations |
| `HABITACION_CON_HUESPED` | 409 | Freeing a room with an active check-in |
| `USUARIO_CON_ACTIVIDAD` | 409 | Deleting a user who recorded reservations, payments or charges |
| `RESERVA_NO_ENCONTRADA` | 404 | The reservation does not exist |
| `HUESPED_NO_ENCONTRADO` | 404 | The reservation's guest does not exist |
| `HABITACION_NO_ENCONTRADA` | 404 | The reservation's room does not exist |
| `TRANSICION_INVALIDA` | 409 | The reservation's status does not allow the action |
| `RESERVA_NO_EDITABLE` | 409 | Editing outside `PENDIENTE` or `CONFIRMADA` |
| `RESERVA_SOLAPADA` | 409 | The room is already reserved on those dates |
| `CAPACIDAD_EXCEDIDA` | 409 | More guests than the room's capacity |
| `HABITACION_INACTIVA` | 409 | The room does not accept reservations |
| `HABITACION_NO_LISTA` | 409 | Check-in to a room that is occupied, dirty or under maintenance |
| `RANGO_FECHAS_INVALIDO` | 409 | Departure is not after arrival |
| `ENTRADA_EN_PASADO` | 409 | Arrival is before today in Bogota |
| `CHECKIN_ANTES_DE_FECHA` | 409 | Check-in before the arrival date |
| `ESTANCIA_VENCIDA` | 409 | Check-in when the departure date has already passed |
| `NO_SHOW_ANTES_DE_FECHA` | 409 | No-show before the arrival date |
| `CODIGO_RESERVA_NO_DISPONIBLE` | 409 | A unique code could not be generated; retry |
| `RANGO_FILTROS_INVALIDO` | 422 | `desde` later than `hasta` in reservations |
| `RANGO_CALENDARIO_EXCEDIDO` | 422 | Calendar of more than 62 days |
| `RESERVA_NO_PERMITE_CARGOS` | 409 | Charge on a reservation that is not in `CHECK_IN` |
| `CONSUMO_YA_ANULADO` | 409 | Voiding a charge that is already voided |
| `RESERVA_NO_PERMITE_PAGOS` | 409 | Payment on a `CANCELADA` or `NO_SHOW` reservation |
| `PAGO_YA_ANULADO` | 409 | Voiding a payment that is already voided |

A route that does not exist responds 404 with `{ "detail": "Not Found" }`, without `code`.

---

## 3. Dates, times and formats

- `date` (stay, `desde`/`hasta` filters, `fechaNacimiento`): `YYYY-MM-DD`.
- `datetime` (timestamps): ISO-8601. The backend normalizes to UTC and
  `auditoria.created_at` is returned with `tzinfo=UTC`.
  - **To be verified**: with development SQLite some `datetime` values may arrive
    without an offset (`2026-10-08T14:30:00` instead of `...Z`). In production
    (PostgreSQL, `DateTime(timezone=True)`) a UTC offset is expected. The client
    must not assume the zone: interpret what arrives and, if it has no offset,
    treat it as UTC.
- The `desde`/`hasta` filters for reservations and audit log are **inclusive dates**
  in `America/Bogota` (converted to UTC limits in the backend).
- Amounts: JSON number, 2 decimals, COP.

---

## 4. Authentication and sessions

Actual implementation (`app/routers/auth.py`, `app/core/security.py`,
`app/services/refresh_token_service.py`):

- Scheme: **JWT** signed with `HS256` (`SECRET_KEY`). The access token carries
  `sub` (user id), `role` and `exp`.
- **Access token**: expires according to `ACCESS_TOKEN_EXPIRE_MINUTES` (default 30 min).
  Login/refresh return `expiresIn` in **seconds** (default `1800`).
- **Refresh token**: opaque random string (32 bytes, `token_urlsafe`), not a JWT.
  Only its SHA-256 hash is stored. Expires according to `REFRESH_TOKEN_EXPIRE_DAYS`
  (default in code 30; `.env.example` suggests 7 - depends on the environment).
- **Rotation**: `POST /api/auth/refresh` issues a new refresh token and invalidates the
  previous one (same family). Reusing a rotated token revokes **the whole family**
  (possible theft). The client must always store the last `refreshToken` received.
- **Logout**: `POST /api/auth/logout` revokes the refresh token sent (idempotent, 204).
  It does not revoke the access token (still valid until it expires; normal with JWT).
- **Change password**: revokes **all** of the user's refresh tokens, including the
  current session's. The current access token works until it expires; after that the
  user must sign in again.
- **Temporary lockout**: after `LOGIN_MAX_ATTEMPTS` failed attempts (default 10) within
  `LOGIN_LOCKOUT_MINUTES` (default 15), login for that account responds 429
  `CUENTA_BLOQUEADA`.
- **Deactivated user**: cannot sign in and their sessions are revoked.
- **Rate limit** per IP: login `LOGIN_RATE_LIMIT_PER_MINUTE` (default 5/min) and
  refresh `REFRESH_RATE_LIMIT_PER_MINUTE` (default 60/min). When exceeded: 429
  `DEMASIADAS_SOLICITUDES`. A 429 on refresh does not invalidate the session.

### Authentication endpoints

| Method | Route | Auth | Body | Response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | No | `{ username?, email?, password }` (requires at least one of username/email) | 200 `LoginResponse` |
| POST | `/api/auth/refresh` | No (uses refresh token) | `{ refreshToken }` | 200 `TokenPair` |
| POST | `/api/auth/logout` | No (uses refresh token) | `{ refreshToken }` | 204 no body |
| POST | `/api/auth/cambiar-password` | Bearer | `{ passwordActual, passwordNuevo }` | 200 `{ mensaje }` |
| GET | `/api/auth/me` | Bearer | - | 200 `UsuarioRead` |

**LoginResponse**:
`token`, `refreshToken`, `tokenType` (`"bearer"`), `expiresIn` (int seconds),
`id`, `username`, `email`, `nombre`, `role`.

**TokenPair** (refresh): `token`, `refreshToken`, `tokenType`, `expiresIn`.

Errors: login `401 NO_AUTORIZADO` / `429`; refresh `401 REFRESH_TOKEN_INVALIDO` /
`429`; cambiar-password `401 TOKEN_INVALIDO`, `409 CONFLICTO` if the current
password is wrong and `422 VALIDACION`. Logout responds 204 even if the token does
not exist.

Password rules (create user, change and reset): minimum 12 and maximum 128
characters, at least one letter and at least one number.

---

## 5. Roles and permissions

The only existing roles (`RolUsuario`): `ADMIN` and `RECEPCION`.

- `ADMIN`: everything.
- `RECEPCION`: daily operation. Cannot manage users or schedules, create, edit or
  delete rooms, delete guests, void payments or charges, or view reports or the
  audit log.

| Resource | ADMIN | RECEPCION |
| --- | --- | --- |
| Rooms: view | Yes | Yes |
| Rooms: create/edit/delete and photos | Yes | No (`403 SIN_PERMISOS`) |
| Rooms: change status/housekeeping | Yes | Yes |
| Guests: list/create/edit | Yes | Yes |
| Guests: delete | Yes | No |
| Reservations (all operations) | Yes | Yes |
| Charges: list/create | Yes | Yes |
| Charges: void | Yes | No |
| Payments: list/create | Yes | Yes |
| Payments: void | Yes | No |
| Accounts: view | Yes | Yes |
| Dashboard | Yes | Yes |
| Schedules: view | Yes | Yes |
| Schedules: create/edit/delete | Yes | No |
| Reports | Yes | No |
| Users (all) | Yes | No |
| Audit log | Yes | No |
| Catalogs | Yes | Yes (any authenticated user) |

---

## 6. Endpoint catalog

### 6.1 Health

| Method | Route | Auth | Response / errors |
| --- | --- | --- | --- |
| GET | `/` | No | 200 `{ nombre, version, estado, salud, documentacion }` |
| GET | `/api/health` | No | 200 `{ "status": "ok" }`; 503 `NO_DISPONIBLE` if the DB fails |

### 6.2 Rooms (`/api/habitaciones`)

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/habitaciones` | Bearer (ADMIN/RECEPCION) | Complete array. Filters: `estado`, `tipo`, `limpieza` |
| GET | `/api/habitaciones/room-rack` | Bearer (ADMIN/RECEPCION) | Rooms grouped by `piso` (array of `{ piso, habitaciones[] }`), sorted by number |
| GET | `/api/habitaciones/{habitacionId}` | Bearer | 404 if it does not exist |
| POST | `/api/habitaciones` | ADMIN | 201. 409 if the `numero` already exists |
| PUT | `/api/habitaciones/{habitacionId}` | ADMIN | Replacement with `HabitacionUpdate` (= Create) |
| PATCH | `/api/habitaciones/{habitacionId}/estado` | Bearer | Body `{ estado }`. 409 `HABITACION_CON_HUESPED` when freeing a room with an active check-in |
| PATCH | `/api/habitaciones/{habitacionId}/limpieza` | Bearer | Body `{ limpieza }` (allowed even if `OCUPADA`) |
| POST | `/api/habitaciones/{habitacionId}/imagenes` | ADMIN | `multipart/form-data`, field `archivo` (JPEG/PNG/WEBP, max 5 MB). 201. The first image becomes the main one |
| DELETE | `/api/habitaciones/{habitacionId}/imagenes/{imagenId}` | ADMIN | 204. If it was the main one, another is promoted |
| PATCH | `/api/habitaciones/{habitacionId}/imagenes/{imagenId}/principal` | ADMIN | Marks the image as the main one |
| DELETE | `/api/habitaciones/{habitacionId}` | ADMIN | 204. 409 `HABITACION_CON_RESERVAS` if it ever had reservations |

**HabitacionCreate/Update**: `numero` (> 0), `piso` (> 0), `tipo`,
`capacidad` (>= 1), `precioPorNoche` (> 0, 2 decimals), `estado`
(default `DISPONIBLE`), `descripcion` (optional).

**HabitacionRead**: the above + `id`, `limpieza`, `createdAt`, `updatedAt`,
`imagenes` (array of `HabitacionImagenRead`) and `imagenPrincipalUrl`
(`null` if there is no main image). `precioPorNoche` in JSON is a number.

**HabitacionImagenRead**: `id`, `orden`, `esPrincipal`, `url` (relative to the API,
`/media/{ruta}`).

### 6.3 Guests (`/api/huespedes`) - paginated

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/huespedes` | Bearer | Paginated. Query: `q`, `tipoDocumento`, `numeroDocumento`, `pagina`, `tamano` |
| GET | `/api/huespedes/{huespedId}` | Bearer | 404 if it does not exist |
| POST | `/api/huespedes` | Bearer | 201. 409 duplicate document (unique per type) |
| PUT | `/api/huespedes/{huespedId}` | Bearer | 409 duplicate document |
| DELETE | `/api/huespedes/{huespedId}` | ADMIN | 204. 409 if they have reservations |
| GET | `/api/huespedes/{huespedId}/reservas` | Bearer | Paginated; sorted by arrival, descending |

**HuespedCreate/Update**: `tipoDocumento`, `numeroDocumento` (4-20 alphanumeric),
`nombres` (1-120), `apellidos` (1-120), `email` (optional), `telefono`
(optional, `^\+?\d{7,15}$`), `nacionalidad` (optional, <=80), `fechaNacimiento`
(optional, not in the future), `direccion` (optional), `observaciones` (optional).

**HuespedRead**: the above + `id`, `createdAt`, `updatedAt`.

**HuespedResumen** (used inside reservations): `id`, `nombres`, `apellidos`,
`tipoDocumento`, `numeroDocumento`.

**ReservaDeHuespedRead**: `id`, `codigo`, `habitacionId`, `fechaEntrada`,
`fechaSalida`, `estado`.

### 6.4 Reservations (`/api/reservas`)

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/reservas/disponibilidad` | Bearer | Fixed route declared before `/{id}`. Query: `entrada`, `salida`, `huespedes` (default 1), `tipo`, `excluirReservaId` (when editing a reservation) |
| GET | `/api/reservas/calendario` | Bearer | Query: `desde`, `hasta` (maximum 62 days). Array of `ReservaRead` occupying any night in the range; without `CANCELADA` or `NO_SHOW` |
| GET | `/api/reservas/movimientos` | Bearer | `{ fecha, llegadas[], salidas[] }` pending today in Bogota, including overdue ones. Each item is `ReservaRead` + `saldoPendiente` |
| POST | `/api/reservas` | Bearer | 201, initial status `PENDIENTE` |
| GET | `/api/reservas` | Bearer | Paginated. Query: `estado`, `habitacionId`, `huespedId`, `desde`, `hasta`, `q` (code, name or document), `pagina`, `tamano` |
| GET | `/api/reservas/{reservaId}` | Bearer | 404 |
| PUT | `/api/reservas/{reservaId}` | Bearer | Editable only in `PENDIENTE`/`CONFIRMADA` |
| POST | `/api/reservas/{reservaId}/confirmar` | Bearer | `PENDIENTE` -> `CONFIRMADA` |
| POST | `/api/reservas/{reservaId}/cancelar` | Bearer | Body `{ motivo }` (3-500) |
| POST | `/api/reservas/{reservaId}/no-show` | Bearer | `CONFIRMADA` -> `NO_SHOW` |
| POST | `/api/reservas/{reservaId}/check-in` | Bearer | `CONFIRMADA` -> `CHECK_IN`, room `OCUPADA` |
| POST | `/api/reservas/{reservaId}/check-out` | Bearer | `CHECK_IN` -> `CHECK_OUT`; the room becomes `SUCIA` and changes to `DISPONIBLE` if it was `OCUPADA`. Does not require a zero balance. Response `CheckOutRead` |
| POST | `/api/reservas/{reservaId}/extender` | Bearer | Only in `CHECK_IN`. Body `{ nuevaFechaSalida }` |

**ReservaCreate**: `huespedId` (>=1), `habitacionId` (>=1), `fechaEntrada`,
`fechaSalida`, `numeroHuespedes` (>=1), `observaciones` (optional, <=1000).

**ReservaUpdate**: all the fields above, optional (partial update behavior even
though the method is PUT).

**ReservaRead**: `id`, `codigo`, `huesped` (`HuespedResumen`), `habitacion`
(`HabitacionResumen`), `fechaEntrada`, `fechaSalida`, `numeroHuespedes`, `estado`,
`precioNocheAplicado`, `totalEstimado`, `observaciones`, `motivoCancelacion`,
`checkInReal`, `checkOutReal`, `creadaPor`, `createdAt`, `updatedAt`.

**HabitacionResumen** (availability and reservation): `id`, `numero`, `tipo`,
`capacidad`, `precioPorNoche`.

**CheckOutRead** = `ReservaRead` + `totalCuenta`, `totalPagado`, `saldoPendiente`.

Relevant rules:
- A departure on the same day as another arrival is **not** considered an overlap.
- `CHECK_OUT`, `CANCELADA` and `NO_SHOW` do not block availability.
- Check-in requires a `DISPONIBLE` and `LIMPIA` room.
- Arrival cannot be before "today" in Bogota.
- The departure date must be after the arrival date.
- The price per night is **frozen** on creation; changing dates/room recalculates it.
- Extending does not recheck the room's status or that the current departure is still in the future.

Errors: `403 SIN_PERMISOS`, `422 VALIDACION` and the reservation-specific codes in
section 2.

### 6.5 Charges (`/api/reservas/{reservaId}/consumos`) - paginated

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/reservas/{reservaId}/consumos` | Bearer | Paginated. Query `soloVigentes` (bool, default false) |
| POST | `/api/reservas/{reservaId}/consumos` | Bearer | 201. Only if the reservation is in `CHECK_IN` |
| POST | `/api/reservas/{reservaId}/consumos/{consumoId}/anular` | ADMIN | Body `{ motivoAnulacion }` |

**ConsumoCreate**: `descripcion` (1-200), `cantidad` (> 0), `precioUnitario` (> 0, 2 dec).
**ConsumoAnular**: `motivoAnulacion` (1-500).
**ConsumoRead**: `id`, `reservaId`, `descripcion`, `cantidad`, `precioUnitario`,
`total` (calculated = `precioUnitario * cantidad`), `anulado`, `registradoPor`,
`anuladoPor`, `anuladoEn`, `motivoAnulacion`, `createdAt`, `updatedAt`.

### 6.6 Payments (`/api/reservas/{reservaId}/pagos`) - paginated

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/reservas/{reservaId}/pagos` | Bearer | Paginated. Query `soloVigentes` (bool, default false) |
| POST | `/api/reservas/{reservaId}/pagos` | Bearer | 201. Allowed except in `CANCELADA` and `NO_SHOW` |
| POST | `/api/reservas/{reservaId}/pagos/{pagoId}/anular` | ADMIN | Body `{ motivoAnulacion }` |

**PagoCreate**: `monto` (> 0, 2 dec), `metodo` (`MetodoPago`), `tipo` (`TipoPago`),
`referencia` (optional, <=100), `fechaPago` (optional datetime).
**PagoAnular**: `motivoAnulacion` (1-500).
**PagoRead**: `id`, `reservaId`, `monto`, `metodo`, `tipo`, `referencia`, `anulado`,
`motivoAnulacion`, `fechaPago`, `registradoPor`, `anuladoPor`, `anuladoEn`,
`createdAt`, `updatedAt`.

### 6.7 Accounts

| Method | Route | Auth | Response |
| --- | --- | --- | --- |
| GET | `/api/cuentas/{reservaId}` | Bearer (ADMIN/RECEPCION) | 200 `CuentaRead`; 404 if the reservation does not exist |

**CuentaRead**: `totalAlojamiento` (nights x applied price),
`totalConsumosVigentes` (charges not voided), `totalPagosVigentes` (payments not
voided; `REEMBOLSO` payments are subtracted), `saldoPendiente`
(`alojamiento + consumos - pagos`), `detalleConsumos[]`, `detallePagos[]`.

### 6.8 Dashboard

| Method | Route | Auth | Response |
| --- | --- | --- | --- |
| GET | `/api/dashboard` | Bearer (ADMIN/RECEPCION) | 200 `DashboardRead` |

**DashboardRead**: `reservasActivas` (PENDIENTE+CONFIRMADA+CHECK_IN),
`reservasPendientesCheckIn` (PENDIENTE+CONFIRMADA), `huespedesAlojados`
(sum of guests in CHECK_IN), `checkOutsDelDia` (by the day's `checkOutReal` in
Bogota), `habitacionesDisponibles`, `habitacionesOcupadas`,
`habitacionesEnMantenimiento`, `cuentasConSaldoPendiente`, `tasaOcupacion`
(percentage of occupied over operational rooms), `ingresosDelDia` (today's valid
payments, minus refunds), `revpar` (the day's revenue per operational room) and
`balanceCaja` (accumulated net cash balance). Amounts are sent as numbers.

### 6.9 Users (`/api/usuarios`) - ADMIN only

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/api/usuarios` | Paginated. Query: `rol`, `activo`, `q`, `soloActivos`, `pagina`, `tamano` |
| GET | `/api/usuarios/{usuarioId}` | 404 |
| POST | `/api/usuarios` | 201; 409 existing username/email |
| PUT | `/api/usuarios/{usuarioId}` | 409 rules (last admin, duplicates) |
| POST | `/api/usuarios/{usuarioId}/desactivar` | 409 rules |
| POST | `/api/usuarios/{usuarioId}/reactivar` | - |
| DELETE | `/api/usuarios/{usuarioId}` | 204; 409 if it is your own account or `USUARIO_CON_ACTIVIDAD` if they already recorded reservations, payments or charges |
| POST | `/api/usuarios/{usuarioId}/restablecer-password` | 204. Body `{ passwordNuevo }`. Closes the user's sessions; 409 if it is your own account |

**UsuarioRead**: `id`, `username`, `email`, `nombre`, `role`, `activo`,
`createdAt`, `updatedAt`.

**UsuarioCrear**: `username` (3-64, `^[A-Za-z0-9._-]+$`), `email`, `nombre`
(1-120), `password` (strength rule), `role` (default `RECEPCION`).

**UsuarioActualizar**: all optional (`username`, `email`, `nombre`, `role`, `activo`).

Rules: the last active ADMIN cannot be deactivated or demoted; you cannot modify
your own account from that screen; a deactivated user cannot sign in.

### 6.10 Audit log (`/api/auditoria`) - ADMIN only, paginated

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/api/auditoria` | Query: `entidad`, `entidadId`, `accion`, `usuarioId`, `desde`, `hasta`, `pagina`, `tamano` |

Descending order by `createdAt`/`id`. `desde` > `hasta` returns
422 `VALIDACION`. Sensitive fields in the detail are stored as `[REDACTADO]`.

**AuditoriaRead**: `id`, `usuarioId` (nullable), `accion`, `entidad`,
`entidadId` (nullable), `ip` (nullable), `detalle` (JSON object or null), `createdAt`.

### 6.11 Catalogs (`/api/catalogos`) - any authenticated user

| Method | Route | Response |
| --- | --- | --- |
| GET | `/api/catalogos` | Array of `CatalogoRead` |
| GET | `/api/catalogos/{nombre}` | `CatalogoRead`; 404 if it does not exist |

**CatalogoRead**: `nombre`, `etiqueta`, `valores[]` (list of strings).

Actual catalog names (use these to populate dropdowns):

| nombre | etiqueta |
| --- | --- |
| `roles` | Roles de usuario (user roles) |
| `tipos_habitacion` | Tipos de habitacion (room types) |
| `estados_habitacion` | Estados de habitacion (room statuses) |
| `estados_limpieza` | Estados de limpieza (housekeeping statuses) |
| `estados_reserva` | Estados de reserva (reservation statuses) |
| `metodos_pago` | Metodos de pago (payment methods) |
| `tipos_pago` | Tipos de pago (payment types) |
| `tipos_turno` | Tipos de turno (shift types) |
| `tipos_documento` | Tipos de documento (document types) |

> There is no catalog of charge types: charges use a free-text description.

### 6.12 Staff schedules (`/api/horarios`) - paginated

| Method | Route | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/horarios` | Bearer (ADMIN/RECEPCION) | Query: `usuarioId`, `fecha`, `desde`, `hasta`, `pagina`, `tamano`. Descending order by date and time |
| GET | `/api/horarios/{horarioId}` | Bearer (ADMIN/RECEPCION) | 404 if it does not exist |
| POST | `/api/horarios` | ADMIN | 201. 404 if the employee does not exist; 409 `CONFLICTO` if the shift overlaps another of theirs |
| PUT | `/api/horarios/{horarioId}` | ADMIN | Full replacement, with the same validations |
| DELETE | `/api/horarios/{horarioId}` | ADMIN | 204 |

**HorarioCreate/Update**: `usuarioId` (> 0), `fecha`, `horaInicio`, `horaFin`
(`HH:MM` or `HH:MM:SS`, after `horaInicio`), `tipoTurno` (`TipoTurno`),
`notas` (optional).

**HorarioRead**: the above + `id`, `createdAt`, `updatedAt`.

> A shift cannot cross midnight, because `horaFin` must be after `horaInicio`.
> A night shift is recorded in two parts, one per date.

### 6.13 Reports (`/api/reportes`) - ADMIN only

All three require `desde` and `hasta`, inclusive dates in `America/Bogota`.
`desde` > `hasta` returns 422 `VALIDACION`.

| Method | Route | Response |
| --- | --- | --- |
| GET | `/api/reportes/ingresos` | `ReporteIngresosRead` |
| GET | `/api/reportes/ocupacion` | `ReporteOcupacionRead` |
| GET | `/api/reportes/consumos` | `ReporteConsumosRead` |

**ReporteIngresosRead**: `desde`, `hasta`, `totalNeto` (valid payments minus
refunds), `totalReembolsos`, `porMetodo[]` (`{ metodo, total }`) and `porDia[]`
(`{ fecha, total }`, only days with activity).

**ReporteOcupacionRead**: `desde`, `hasta`, `checkIns`, `checkOuts` (completed in
the range), `nochesEstancia` and `porTipo[]` (`{ tipo, reservas, noches }`). Nights
include `PENDIENTE`, `CONFIRMADA`, `CHECK_IN` and `CHECK_OUT` reservations.

**ReporteConsumosRead**: `desde`, `hasta`, `total` and `porDescripcion[]`
(`{ descripcion, cantidad, total }`), without voided charges.

---

## 7. Enums (confirmed statuses and values)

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

## 8. CORS for the web clients

Configured in `app/main.py` with `CORSMiddleware`:

- `allow_origins = settings.cors_origins` (`CORS_ORIGINS` variable, JSON list).
  Default value, also in `.env.example`: `["http://localhost:5173"]`.
- `allow_origin_regex = settings.resolved_cors_origin_regex`: optional variable
  `CORS_ORIGIN_REGEX`. In **development**, if not defined,
  `^https?://(localhost|127\.0\.0\.1)(:\d+)?$` is used, which allows any port for
  local clients. In **production** it is `None` unless configured explicitly, so
  `CORS_ORIGINS` remains the source of truth.
- `allow_credentials`: `True`, unless `CORS_ORIGINS` contains `"*"`.
- `allow_methods`: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
- `allow_headers`: `Accept`, `Authorization`, `Content-Type`.
- `expose_headers`: `Retry-After`, `WWW-Authenticate`.

Implications for the frontend:

- In development, a web client can run on any port without changing the
  configuration (localhost and 127.0.0.1 accepted).
- In production the real origin (scheme + host + port) must be declared in
  `CORS_ORIGINS`. Avoid `"*"`: it accepts any origin.
- Authentication uses the `Authorization` header (not cookies), so in theory CORS
  credentials are not needed; the backend allows them anyway.

---

## 9. Points to keep in mind

1. **`datetime` time zone**: with SQLite they arrive without an offset. Treat them as
   UTC. The exact format in production (PostgreSQL) has yet to be confirmed.
2. **`REFRESH_TOKEN_EXPIRE_DAYS`**: the code uses 30 by default and `.env.example`
   sets 7. The value configured in each environment prevails.
3. **CORS in production**: every published client must be listed in `CORS_ORIGINS`.
4. **Forgotten password**: there is no recovery by email or public sign-up. An
   `ADMIN` resets it with `POST /api/usuarios/{usuarioId}/restablecer-password`.
5. **Schedules**: the API is complete, but no client has a screen yet.
