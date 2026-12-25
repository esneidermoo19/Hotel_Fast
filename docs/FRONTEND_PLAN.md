# Frontend development plan - Hotel Fast (Flutter)

**English** | [Español](FRONTEND_PLAN.es.md)

> **History of the Flutter client** (reviewed on 2026-12-25). Test counts are those
> of each delivery. Since then the API has added a calendar, the day's movements,
> reports, schedules and password reset. The [`hotel_web`](../hotel_web/README.md)
> client already uses all of that except schedules; Flutter does not.
> Current state of each client: [README](../README.md).

Project: `hotel_front` (Flutter and Dart; Web is the first platform, then Android and
Windows). This plan relies only on the endpoints confirmed in
`docs/API_CONTRACT.md`. No functionality is planned that the backend does not expose.

State at closing: **Phases 0 to 7 completed**, plus the security hardening. Login,
session with role guards, shell, dashboard, cached catalogs and the modules for
Rooms, Guests, Reservations (complete life cycle), Reservation account (charges,
payments and balance), Users and Audit log (ADMIN only), all in Material 3 without
UI libraries. Web build verified (`flutter build web`). See the closing summary at
the end of this document.

---

## Principles (rules from `hotel_front/Agents.md`)

- Separate presentation / state / models / HTTP services; do not concentrate
  everything in `main.dart`.
- Centralize API configuration and HTTP error handling.
- Do not duplicate backend business rules (status transitions, permissions,
  business validations). The backend is the authority.
- Interface in Spanish; responsive design (side navigation on desktop).
- No secrets in the code; base URL configurable per environment/build.
- Web, Android and Windows compatibility; do not touch native platforms unless necessary.

---

## Phase 0 - Technical foundations (COMPLETED)

**Goal**: project base without business screens.

Delivered:

- **Structure** in `lib/`: `config/`, `core/network/`, `shared/models/`,
  `shared/utils/` (the folders `screens/`, `widgets/`, `providers/`, `routes/`,
  `services/` are reserved for later phases).
- **Configuration** (`lib/config/app_config.dart`): base URL through `--dart-define`
  (`API_BASE_URL`), default value `http://localhost:8000` for development,
  configurable timeout and safe resolution of paths and query params.
- **HTTP client** (`lib/core/network/api_client.dart`): wraps `package:http`,
  `get/post/put/patch/delete` methods, timeout, UTF-8 decoding, and conversion of
  every failure to `ApiException`. No token handling (Phase 1).
- **Errors** (`lib/core/network/`): `ApiException`, `ErrorCampo`,
  `CodigosError` and `ErrorMapper`, which interprets the envelope
  `{ detail, code, errors[] }` using `code` as the stable reference. Covers
  409 `CONFLICTO`/`REGLA_NEGOCIO` and 422 `VALIDACION` with per-field detail,
  as well as network errors and timeouts.
- **Shared** (`lib/shared/`): `Pagina<T>` (`{items,total,pagina,tamano}`) and the
  utilities `lectura_json.dart` (defensive camelCase), `fecha_hora.dart`
  (`YYYY-MM-DD` and ISO-8601, treating a missing offset as UTC) and `moneda.dart`
  (reading and formatting COP amounts).
- **Tests** (`test/`): 54 unit tests of configuration, serialization, error
  mapping and HTTP client with `MockClient` (no active server).
  `test/widget_test.dart` was removed: it was the counter template and referenced a
  nonexistent `MyApp`.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (54/54) passing.

Pending for later phases: state widgets (loading/empty/error/success), theme,
dependency injection and token storage/refresh (Phase 1).

---

## Phase 1 - Authentication and session (data layer COMPLETED)

**Endpoints**: `POST /api/auth/login`, `POST /api/auth/refresh`,
`POST /api/auth/logout`, `POST /api/auth/me`.

Delivered (without screens):

- **Models** (`lib/auth/models/`): `LoginRequest`, `AuthTokenResponse`
  (`token`/`refreshToken`/`tokenType`/`expiresIn`) and `Usuario`.
- **Persistence** (`lib/auth/auth_storage.dart`): saves/reads/deletes the tokens with
  `shared_preferences` (Web, Android, Windows). On Web the backing store is
  `localStorage`; risk accepted in this phase (short-lived access token + rotating
  refresh token). Evaluate per-platform secure storage before production.
- **Service** (`lib/auth/auth_service.dart`): `iniciarSesion`, `usuarioActual`,
  `cerrarSesion` (best-effort: clears the local session even if the server fails),
  `refrescar` and `restaurarSesion`. Always persists the **last** `refreshToken`
  received (backend rotation).
- **Interceptor** (`lib/core/network/`): `ApiClient` attaches
  `Authorization: Bearer`, and on a 401 refreshes once and retries; if the refresh
  fails, it clears the session and rethrows the 401. The refresh is
  *single-flight* so the same refresh token is not presented twice (which would
  revoke the whole family).
- **Tests** (`test/auth/`, `test/core/network/api_client_auth_test.dart`): 14
  tests of the login flow, persistence, rotation, logout and interceptor with
  `MockClient` and in-memory `SharedPreferences`.

**Pending from Phase 1** (UI): login screen, route guards by role
(`ADMIN`/`RECEPCION`), visible 429 handling and password change screen.
Postponed to the UI phase (together with the Phase 2 shell).

**Closing criterion**: data layer and refresh covered by tests (68/68);
verification against the real API and the screens are left for the UI phase.

---

## Phase 2 - Login, session state and shell (COMPLETED)

**Endpoints used**: `POST /api/auth/login`, `GET /api/auth/me`,
`POST /api/auth/logout`, `POST /api/auth/refresh` (through the interceptor).

Delivered:

- **Global state** (`lib/auth/auth_controller.dart`, `lib/auth/auth_scope.dart`):
  `AuthController` (native [ChangeNotifier], no state packages) with
  `EstadoAuth` (`cargando` / `sinSesion` / `autenticado`), exposed by
  `AuthScope` ([InheritedNotifier]). `restaurar()` validates the persisted session
  with `/me`; a failed refresh returns the app to login (`alExpirar` hook).
- **Login** (`lib/screens/login_screen.dart`): responsive form (username or
  email + password with show/hide), loading states, credentials error
  (401), validation (422) and rate limit (429). Detects `@` to send
  `email` or `username`.
- **Shell** (`lib/screens/shell_screen.dart`, `lib/screens/modulos.dart`):
  `NavigationRail` on desktop (>= 900 px, extended >= 1200) and `Drawer` on
  narrow screens; menu filtered by role (ADMIN sees Users and Audit log;
  RECEPCION does not), placeholder view per module and logout with confirmation.
- **Startup** (`lib/main.dart`, `lib/app.dart`): composes `ApiClient` +
  `AuthService` + `AuthController` and decides between loading, login and shell.

Visual decisions: native Material 3 only (no UI libraries), a blue accent
(`ColorScheme.fromSeed`), centered layout with a maximum width of 420 on login, and
adaptive side navigation. "Hiding a button does not authorize": the backend remains
the authority; the UI only filters what is visible.

**Pending from this phase** (deferred): dashboard with the indicators
(`GET /api/dashboard`) and loading of catalogs (`GET /api/catalogos`) to populate
dropdowns. Endpoints confirmed in `docs/API_CONTRACT.md`; left for the next
UI delivery.

**Closing criterion**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (79/79) passing, with session controller and login/shell widget
tests.

---

## Phase 2b - Dashboard and catalogs (COMPLETED)

**Endpoints**: `GET /api/dashboard`, `GET /api/catalogos`.

Delivered:

- **Catalogs** (`lib/catalogos/`): `Catalogo` model (`nombre`, `etiqueta`,
  `valores[]`) and `CatalogosService` with in-memory cache and a single load
  (single-flight). Preloaded on entering the shell (`ShellScreen`) and available
  to future screens through `AppScope` with `obtener(nombre)` and
  `valores(nombre)`, without repeated requests.
- **Dashboard** (`lib/dashboard/`): `DashboardResumen` model (the contract's 8
  indicators) and `DashboardService` for `GET /api/dashboard`.
  `DashboardView` renders Material 3 cards (icon + value + label)
  in a responsive `Wrap`, with loading, error (with retry) and data states.
- **Integration**: the shell's `Panel` module shows the dashboard; services are
  created once in `HotelApp` and exposed with `AppScope`
  (native [InheritedWidget]). The other modules keep the placeholder.
- **Tests** (`test/catalogos/`, `test/dashboard/`): 7 tests of dashboard
  parsing, catalog cache, concurrency and view states with mocks.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (86/86) passing. No chart libraries: numeric Material
cards.

Pending: configurable date/currency formats in future presentations.

---

## Phase 3 - Rooms (COMPLETED)

**Endpoints**: `GET/POST/PUT/DELETE /api/habitaciones`,
`PATCH .../estado`, `PATCH .../limpieza`.

Delivered:

- **Models and service** (`lib/habitaciones/`): `Habitacion` (parsing
  `precioPorNoche` as a COP number) and `HabitacionPayload`; `HabitacionesService`
  with `listar` (filters `estado`/`tipo`/`limpieza`), `crear`, `actualizar`,
  `cambiarEstado`, `cambiarLimpieza` and `eliminar`.
- **View** (`habitaciones_view.dart`): responsive cards (Wrap of M3 `Card`),
  status and type filters with `ChoiceChip` (values from the preloaded
  catalogs), quick status/housekeeping action through `PopupMenuButton`,
  dialog form to create/edit (reuses catalogs) and deletion
  with confirmation. Only `ADMIN` sees create/edit/delete.
- **Errors in the UI**: SnackBar with the backend's `detail` for 409
  (`CONFLICTO`/`REGLA_NEGOCIO`) and 403; the form shows the per-field 422
  errors (`VALIDACION`).
- **Tests** (`test/habitaciones/`): 9 tests of the service (parsing, filters,
  HTTP methods, 409 propagation) and the view (list, error+retry,
  admin dialog, RECEPCION restriction).

Scope decisions: the backend **does not paginate** rooms (complete array) and
**does not offer text search** in `GET /api/habitaciones`, so no pagination or
search box was invented; only the confirmed filters.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (95/95) passing.

---

## Phase 4 - Guests (COMPLETED)

**Endpoints**: `GET/POST/PUT/DELETE /api/huespedes`,
`GET /api/huespedes/{id}`, `GET /api/huespedes/{id}/reservas`.

Delivered:

- **Models and service** (`lib/huespedes/`): `Huesped` (with `nombreCompleto` and
  `documento`) and `HuespedPayload`; `HuespedesService` with paginated `listar`
  (`pagina`/`tamano`, `q`, `tipoDocumento`, `numeroDocumento`) using the
  generic `Pagina<T>` utility from Phase 0, plus `crear`, `actualizar` and `eliminar`.
- **View** (`huespedes_view.dart`): responsive paginated list (cards with
  initials, name and document), search bar by name or document
  (`q`), previous/next pagination controls, quick detail in a dialog,
  and dialog form to register/edit (contract validations:
  document 4-20 alphanumeric, phone `\+?\d{7,15}`, email and date of
  birth not in the future; integrates the `tipos_documento` catalog). Only
  `ADMIN` can delete, with confirmation.
- **Errors in the UI**: the form shows those of 409 (`CONFLICTO`,
  duplicate document) and 422 (`VALIDACION` per field); the rest through SnackBar.
- **Tests** (`test/huespedes/`): 9 tests of the service (page parsing,
  search query, creation body, 409) and the view (list, search
  that re-queries, error state, admin dialog, RECEPCION restriction).

Pending (deferred to Phase 5): guest detail with reservation history
(`GET /api/huespedes/{id}/reservas`), to be integrated with the reservations
module.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (104/104) passing.

---

## Phase 5 - Reservations, main life cycle (COMPLETED)

**Endpoints**: `GET/POST/PUT /api/reservas`, `GET /api/reservas/{id}`,
`GET /api/reservas/disponibilidad`, and the actions
`confirmar`, `cancelar`, `no-show`, `check-in`, `check-out`, `extender`.

Delivered:

- **Models** (`lib/reservas/models/`): `Reserva` (with `huesped` and
  `habitacion` summaries, COP amounts and dates), `ReservaCheckOut` (financial
  result), `CrearReservaRequest` and `DisponibilidadConsulta`.
- **Service** (`lib/reservas/reservas_service.dart`): `listar` (paginated with
  filters `estado`, `desde`, `hasta`), `disponibilidad`, `crear`, `obtener` and
  all status transitions (`confirmar`, `cancelar` with `motivo`,
  `no-show`, `check-in`, `check-out`, `extender`).
- **View** (`lib/reservas/reservas_view.dart`): paginated list with status
  filter (`ChoiceChip` from catalogs) and date range (pickers); **new
  reservation wizard** with a 3-step `Stepper` (1: dates + number of guests +
  availability by range and room selection; 2: guest
  search/autocomplete; 3: receipt-style financial summary with subtotal, deposit
  and remaining balance, with navigation in the dialog actions); record/detail with
  contextual actions by status (`PENDIENTE`: Confirm/Cancel;
  `CONFIRMADA`: Check-in/No-show/Cancel; `CHECK_IN`: Check-out/Extend; those for
  `CHECK_OUT`/`CANCELADA`/`NO_SHOW` are hidden). Check-out shows
  `totalCuenta`/`totalPagado`/`saldoPendiente`.
- **Errors in the UI**: the backend's `detail` in a SnackBar for 409
  (`REGLA_NEGOCIO`/`CONFLICTO`) and 422 from the actions; the creation dialog
  shows the per-field 422 errors and the local validation of
  `salida > entrada`.
- **Reuse**: shared `BarraPaginacion` and `AvisoError`; `humanizar` utility
  centralized in `shared/utils/formato.dart` (also applied in
  Rooms).
- **Tests** (`test/reservas/`): 11 tests of the service (page+filters,
  availability, creation, check-out, cancel/extend, 409) and the view
  (list, status filter that re-queries, error+retry, detail
  actions, new reservation wizard with its three steps and access to the summary).

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (115/115) passing.

Pending (Phase 6): charges, payments and account inside the reservation detail.

---

## Phase 6 - Charges, payments and account (COMPLETED)

**Endpoints**:
`POST /api/reservas/{id}/consumos`, `POST /api/reservas/{id}/pagos`,
`GET /api/cuentas/{reservaId}`.

Delivered:

- **Models** (`lib/cuentas/models/`): `Consumo` (with `total` = unit price x
  quantity), `ConsumoRequest`, `Pago` (method/type/void status),
  `PagoRequest` and `CuentaReserva` (totals and detail of charges/payments).
- **Services** (`lib/cuentas/`, `lib/consumos/`, `lib/pagos/`):
  `CuentasService.obtener`, `ConsumosService.registrar` and
  `PagosService.registrar`.
- **Integration**: the reservation record gained the `Cuenta y pagos` button,
  which opens a dialog with the summary (Lodging + Charges = Total, Total
  paid and Outstanding balance), the history of charges and payments (with void
  status), and the forms `Registrar consumo` (description, quantity,
  unit price) and `Registrar pago` (amount, preloaded `metodos_pago`/`tipos_pago`
  catalog, reference). Status restrictions are validated by the backend.
- **Errors in the UI**: 409s (`REGLA_NEGOCIO`, e.g. payments on a
  cancelled/closed reservation) and 422s (amounts/formats) are shown inside the
  dialog or in a SnackBar with the backend's `detail`.
- **Tests** (`test/cuentas/`, `test/consumos/`, `test/pagos/`, and in
  `reservas_view_test`): 7 tests of account parsing, charge and payment
  recording, 409 propagation and opening the account section from the detail.

Pending (future): voiding charges/payments (`.../anular`, `ADMIN` only) and
paginated lists with `soloVigentes`; the account already shows the complete
movements returned by `/api/cuentas`.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (122/122) passing.

---

## Phase 7 - Users and audit log (COMPLETED, ADMIN only)

**Endpoints**: CRUD `/api/usuarios`, `desactivar`, `reactivar`,
`GET /api/auditoria`.

Delivered:

- **Services**: `UsuariosService` (paginated `listar` with `q` and `soloActivos`,
  `crear`, `actualizar`, `desactivar`, `reactivar`, `eliminar`) and
  `AuditoriaService.listar` (paginated with filters `entidad`, `accion`,
  `usuarioId`, `desde`, `hasta`). Models `UsuarioCrear`/`UsuarioActualizar`
  (reuses the auth `Usuario` for reads) and `AuditoriaRegistro`.
- **Users view** (`lib/usuarios/usuarios_view.dart`): paginated list
  with `q` search, `Solo activos` filter (query `soloActivos`, camelCase as
  the backend requires), creation (username, email, name, password with strength
  rules: minimum 8, letter and number (the API has since required 12 and the
  form still needs adjusting); role from the catalog), editing of role
  and status, activate/deactivate and deletion with confirmation.
- **Audit log view** (`lib/auditoria/auditoria_view.dart`): read-only
  paginated list (UTC date, user, action, entity and detail, which
  arrives already redacted) with detail in a dialog.
- **Role protection**: the `Usuarios` and `Auditoria` modules only appear in
  the shell menu for `ADMIN` (`modulosPara` filters by role); the backend
  remains the authority (403 `SIN_PERMISOS` is shown through SnackBar).
- **Errors in the UI**: 409 (`CONFLICTO`, duplicate username/email), 422
  (`VALIDACION`, passwords/formats) and 403 mapped to the backend envelope.
- **Tests** (`test/usuarios/`, `test/auditoria/`): 13 tests of services and
  views (parsing, `soloActivos`, deactivate/reactivate, 409, lists, error and
  detail).

> **Not implemented at the time**: the backend did not expose a "reset
> password" endpoint for administrators (it exists today:
> `POST /api/usuarios/{id}/restablecer-password`); only `crear/actualizar`,
> `desactivar/reactivar/eliminar` and changing one's own password
> (`POST /api/auth/cambiar-password`, Phase 1). The endpoint was not invented.

**Closing criterion met**: `dart format`, `flutter analyze` (no issues) and
`flutter test` (135/135) passing; screens exclusive to ADMIN.

---

## Phase 8 - Reports and schedules (NOT IMPLEMENTED in Flutter)

- The API already publishes `/api/reportes` and `/api/horarios` (sections 6.13 and
  6.12 of `docs/API_CONTRACT.md`). This client does not have those screens.
- Reports is available in `hotel_web`. Schedules has no screen in either client.

---

## Phase 9 - Quality, tests and packaging

- `dart format`, `flutter analyze`, `flutter test` in every task.
- Tests of HTTP services (with a simulated client), models, validators and
  key widgets; cover 401, 403, 409, 422, 429 and network errors.
- Web build and CORS verification (add the real origin to `CORS_ORIGINS`).
- Builds for Android and Windows Desktop.
- HTTPS in production; do not disable TLS validation; do not solve CORS by
  disabling browser security.

---

## Risks and open decisions

1. **CORS**: fix the Flutter Web port or register its origin in
   `CORS_ORIGINS`; confirm the deployed value. Do not use `"*"` with credentials.
2. **Token storage on Web**: `localStorage` is readable by scripts;
   evaluate the risk and document the decision.
3. **Time zone**: `datetime` values might have no offset in development;
   do not assume a zone, interpret and display in America/Bogota.
4. **`openapi.json`**: resolved; the repository file matches the code.
5. **No "forgot my password" endpoint**: do not design that flow.
6. **Mixed pagination**: some lists paginate and others do not; respect each case.
7. **Errors**: `REGLA_NEGOCIO` arrives as 409 (unified in docs and code);
   map by `code`, not only by HTTP.

---

## Closing summary (Phases 0 to 7)

Frontend consolidated in `main` after merging the feature branches of phases
1 to 7 (`feat/modulo-*`).

**Test coverage (final)**: **135 unit and widget tests passing**
(`flutter test`), including HTTP client and interceptor (401/refresh), errors
401/403/409/422/429, configuration, serialization, pagination, currency and dates,
login/session/shell, dashboard, catalogs and every business module. No active
server: everything with `MockClient` and in-memory `SharedPreferences`.

**Final validations run**:
- `dart format lib test` -> no pending changes.
- `flutter analyze` -> **No issues found!**
- `flutter test` -> **135/135 passed**.
- `flutter build web` -> **success** (`Built build\web`).

**Final state of the application (Web)**:
- Login by username or email with JWT sessions + rotating refresh and Bearer
  interceptor; role guards (ADMIN / RECEPCION).
- Responsive shell (NavigationRail/Drawer) with modules: Dashboard,
  Rooms, Guests, Reservations (complete cycle: availability, creation,
  confirm/cancel/no-show/check-in/check-out/extend and account with charges and
  payments), Users and Audit log (ADMIN only).
- Cached catalogs and COP/date formats in `shared/utils`.

**Pending / next step**:
- `reportes` and `horarios` screens (Phase 8): the API already exposes the endpoints.
- Android and Windows Desktop builds (requires Developer Mode for
  plugin symlinks on Windows) and registering the real origin in `CORS_ORIGINS`
  for production.
- Evaluate secure token storage on Web before production.

---

## Phase 10 - Security hardening (COMPLETED)

**Goal**: close attack vectors in the frontend without touching business logic
or the API contracts.

Delivered:

- **Nginx headers** (`hotel_front/security-headers.conf`):
  Content-Security-Policy compatible with Flutter Web (CanvasKit from
  `https://www.gstatic.com`, `wasm-unsafe-eval`, workers from `blob:`),
  Strict-Transport-Security (HSTS, one year) and the headers already present
  (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- **Meta referrer** in `web/index.html` as defense in depth.
- **HTTPS required in release** (`lib/config/app_config.dart`): the base URL
  must be HTTPS unless compiled with
  `--dart-define=ALLOW_INSECURE_HTTP=true` (local testing only). Local HTTP is
  still allowed in debug and tests.

**Validations run**:
- `dart format lib/config/app_config.dart test/config/app_config_test.dart` -> OK.
- `flutter analyze` -> **No issues found!**
- `flutter test` -> **178/178 passed**.

**Pending**:
- Validate the CSP against the real build in a browser (loading CanvasKit from
  gstatic) before production; if the API changes domain, adjust
  `connect-src` and `img-src`.
- Evaluate `flutter_secure_storage` on mobile/desktop for the tokens (on Web
  the backing store is still `localStorage`, a risk already documented).
