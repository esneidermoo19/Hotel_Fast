# Plan de desarrollo del frontend - Hotel Fast (Flutter)

[English](FRONTEND_PLAN.md) | **Español**

> **Historial del cliente Flutter** (revisado el 2026-12-25). Las cifras de pruebas
> son las de cada entrega. Desde entonces la API agrego calendario, movimientos del
> dia, reportes, horarios y restablecimiento de contrasenas. El cliente
> [`hotel_web`](../hotel_web/README.es.md) ya usa todo eso, salvo horarios; Flutter no.
> Estado actual de cada cliente: [README](../README.es.md).

Proyecto: `hotel_front` (Flutter y Dart; primera plataforma Web, luego Android y
Windows). Este plan se apoya unicamente en los endpoints confirmados en
`docs/API_CONTRACT.es.md`. No se planifica funcionalidad que el backend no exponga.

Estado al cierre: **Fases 0 a 7 completadas**, mas el endurecimiento de seguridad. Login, sesion
con guardas por rol, shell, dashboard, catalogos cacheados y los modulos de
Habitaciones, Huespedes, Reservas (ciclo de vida completo), Cuenta de reserva
(consumos, pagos y saldo), Usuarios y Auditoria (solo ADMIN), todo en Material 3
sin librerias de UI. Build Web verificado (`flutter build web`). Ver el resumen
de cierre al final de este documento.

---

## Principios (reglas de `hotel_front/Agents.md`)

- Separar presentacion / estado / modelos / servicios HTTP; no concentrar todo en
  `main.dart`.
- Centralizar la configuracion de la API y el manejo de errores HTTP.
- No duplicar reglas de negocio del backend (transiciones de estado, permisos,
  validaciones de negocio). El backend es la autoridad.
- Interfaz en espanol; diseno responsive (navegacion lateral en escritorio).
- Sin secretos en el codigo; URL base configurable por entorno/compilacion.
- Compatibilidad Web, Android y Windows; no tocar plataformas nativas salvo necesidad.

---

## Fase 0 - Fundaciones tecnicas (COMPLETADA)

**Objetivo**: base del proyecto sin pantallas de negocio.

Entregado:

- **Estructura** en `lib/`: `config/`, `core/network/`, `shared/models/`,
  `shared/utils/` (las carpetas `screens/`, `widgets/`, `providers/`, `routes/`,
  `services/` quedan reservadas para fases posteriores).
- **Configuracion** (`lib/config/app_config.dart`): URL base por `--dart-define`
  (`API_BASE_URL`), valor por defecto `http://localhost:8000` para desarrollo,
  timeout configurable y resolucion segura de rutas y query params.
- **Cliente HTTP** (`lib/core/network/api_client.dart`): envuelve `package:http`,
  metodos `get/post/put/patch/delete`, timeout, decodificacion UTF-8, y conversion
  de toda falla a `ApiException`. Sin gestion de tokens (Fase 1).
- **Errores** (`lib/core/network/`): `ApiException`, `ErrorCampo`,
  `CodigosError` y `ErrorMapper`, que interpreta el sobre
  `{ detail, code, errors[] }` usando `code` como referencia estable. Contempla
  409 `CONFLICTO`/`REGLA_NEGOCIO` y 422 `VALIDACION` con detalle por campo,
  ademas de errores de red y tiempo de espera.
- **Compartidos** (`lib/shared/`): `Pagina<T>` (`{items,total,pagina,tamano}`) y
  utilidades `lectura_json.dart` (camelCase defensivo), `fecha_hora.dart`
  (`YYYY-MM-DD` e ISO-8601 tratando la falta de offset como UTC) y `moneda.dart`
  (lectura y formato de importes COP).
- **Pruebas** (`test/`): 54 pruebas unitarias de configuracion, serializacion,
  mapeo de errores y cliente HTTP con `MockClient` (sin servidor activo). Se
  elimino `test/widget_test.dart`, la plantilla del contador que referenciaba un
  `MyApp` inexistente.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (54/54) en verde.

Pendiente para fases siguientes: widgets de estado (carga/vacio/error/exito), tema,
inyeccion de dependencias y almacenamiento/renovacion de tokens (Fase 1).

---

## Fase 1 - Autenticacion y sesion (COMPLETADA la capa de datos)

**Endpoints**: `POST /api/auth/login`, `POST /api/auth/refresh`,
`POST /api/auth/logout`, `POST /api/auth/me`.

Entregado (sin pantallas):

- **Modelos** (`lib/auth/models/`): `LoginRequest`, `AuthTokenResponse`
  (`token`/`refreshToken`/`tokenType`/`expiresIn`) y `Usuario`.
- **Persistencia** (`lib/auth/auth_storage.dart`): guarda/lee/borra los tokens con
  `shared_preferences` (Web, Android, Windows). En Web el respaldo es
  `localStorage`; riesgo aceptado en esta fase (access de vida corta + refresh
  rotativo). Evaluar almacenamiento seguro por plataforma antes de produccion.
- **Servicio** (`lib/auth/auth_service.dart`): `iniciarSesion`, `usuarioActual`,
  `cerrarSesion` (best-effort: limpia la sesion local aunque el servidor falle),
  `refrescar` y `restaurarSesion`. Persiste siempre el **ultimo** `refreshToken`
  recibido (rotacion del backend).
- **Interceptor** (`lib/core/network/`): `ApiClient` adjunta
  `Authorization: Bearer`, y ante un 401 renueva una vez y reintenta; si la
  renovacion falla, limpia la sesion y relanza el 401. El refresco es
  *single-flight* para no presentar el mismo refresh token dos veces (lo que
  revocaria la familia completa).
- **Pruebas** (`test/auth/`, `test/core/network/api_client_auth_test.dart`): 14
  pruebas del flujo de login, persistencia, rotacion, logout e interceptor con
  `MockClient` y `SharedPreferences` en memoria.

**Pendiente de la Fase 1** (UI): pantalla de login, guardas de ruta por rol
(`ADMIN`/`RECEPCION`), manejo visible de 429 y pantalla de cambio de contrasena.
Se posponen a la fase de UI (junto con el shell de la Fase 2).

**Criterio de cierre**: capa de datos y renovacion cubiertas por pruebas (68/68);
la verificacion contra la API real y las pantallas quedan para la fase de UI.

---

## Fase 2 - Login, estado de sesion y shell (COMPLETADA)

**Endpoints usados**: `POST /api/auth/login`, `GET /api/auth/me`,
`POST /api/auth/logout`, `POST /api/auth/refresh` (via interceptor).

Entregado:

- **Estado global** (`lib/auth/auth_controller.dart`, `lib/auth/auth_scope.dart`):
  `AuthController` ([ChangeNotifier] nativo, sin paquetes de estado) con
  `EstadoAuth` (`cargando` / `sinSesion` / `autenticado`), expuesto por
  `AuthScope` ([InheritedNotifier]). `restaurar()` valida la sesion persistida
  con `/me`; un refresco fallido devuelve la app al login (hook `alExpirar`).
- **Login** (`lib/screens/login_screen.dart`): formulario responsivo (usuario o
  correo + contrasena con mostrar/ocultar), estados de carga, error de
  credenciales (401), validacion (422) y rate limit (429). Detecta `@` para
  enviar `email` o `username`.
- **Shell** (`lib/screens/shell_screen.dart`, `lib/screens/modulos.dart`):
  `NavigationRail` en escritorio (>= 900 px, extendido >= 1200) y `Drawer` en
  pantallas angostas; menu filtrado por rol (ADMIN ve Usuarios y Auditoria;
  RECEPCION no), vista placeholder por modulo y logout con confirmacion.
- **Arranque** (`lib/main.dart`, `lib/app.dart`): compone `ApiClient` +
  `AuthService` + `AuthController` y decide entre carga, login y shell.

Decisiones visuales: solo Material 3 nativo (sin librerias de UI), un acento azul
(`ColorScheme.fromSeed`), layout centrado de ancho maximo 420 en login, y
navegacion lateral adaptativa. "Ocultar un boton no autoriza": el backend sigue
siendo la autoridad; la UI solo filtra lo visible.

**Pendiente de esta fase** (se difiere): dashboard con los indicadores
(`GET /api/dashboard`) y carga de catalogos (`GET /api/catalogos`) para poblar
desplegables. Endpoints confirmados en `docs/API_CONTRACT.es.md`; quedan para la
siguiente entrega de UI.

**Criterio de cierre**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (79/79) en verde, con pruebas de controlador de sesion y widgets
de login/shell.

---

## Fase 2b - Dashboard y catalogos (COMPLETADA)

**Endpoints**: `GET /api/dashboard`, `GET /api/catalogos`.

Entregado:

- **Catalogos** (`lib/catalogos/`): modelo `Catalogo` (`nombre`, `etiqueta`,
  `valores[]`) y `CatalogosService` con cache en memoria y carga unica
  (single-flight). Se precarga al entrar al shell (`ShellScreen`) y queda
  disponible para futuras pantallas via `AppScope` con `obtener(nombre)` y
  `valores(nombre)`, sin peticiones repetidas.
- **Dashboard** (`lib/dashboard/`): modelo `DashboardResumen` (los 8
  indicadores del contrato) y `DashboardService` para `GET /api/dashboard`.
  `DashboardView` renderiza tarjetas de Material 3 (icono + valor + etiqueta)
  en un `Wrap` responsivo, con estados de carga, error (con reintentar) y datos.
- **Integracion**: el modulo `Panel` del shell muestra el dashboard; los
  servicios se crean una vez en `HotelApp` y se exponen con `AppScope`
  ([InheritedWidget] nativo). El resto de modulos conserva el placeholder.
- **Pruebas** (`test/catalogos/`, `test/dashboard/`): 7 pruebas de parseo del
  dashboard, cache de catalogos, concurrencia y estados de la vista con mocks.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (86/86) en verde. Sin librerias de graficos: tarjetas numericas
de Material.

Pendiente: formatos configurables de fecha/moneda en presentaciones futuras.

---

## Fase 3 - Habitaciones (COMPLETADA)

**Endpoints**: `GET/POST/PUT/DELETE /api/habitaciones`,
`PATCH .../estado`, `PATCH .../limpieza`.

Entregado:

- **Modelos y servicio** (`lib/habitaciones/`): `Habitacion` (parseo de
  `precioPorNoche` como numero COP) y `HabitacionPayload`; `HabitacionesService`
  con `listar` (filtros `estado`/`tipo`/`limpieza`), `crear`, `actualizar`,
  `cambiarEstado`, `cambiarLimpieza` y `eliminar`.
- **Vista** (`habitaciones_view.dart`): tarjetas responsivas (Wrap de `Card`
  M3), filtros por estado y tipo con `ChoiceChip` (valores desde los catalogos
  precargados), accion rapida de estado/limpieza via `PopupMenuButton`,
  formulario en dialogo para crear/editar (reutiliza catalogos) y eliminacion
  con confirmacion. Solo `ADMIN` ve crear/editar/eliminar.
- **Errores en UI**: SnackBar con `detail` del backend para 409
  (`CONFLICTO`/`REGLA_NEGOCIO`) y 403; en el formulario se muestran los errores
  por campo de 422 (`VALIDACION`).
- **Pruebas** (`test/habitaciones/`): 9 pruebas del servicio (parseo, filtros,
  metodos HTTP, propagacion de 409) y de la vista (listado, error+reintentar,
  dialogo admin, restriccion RECEPCION).

Decisiones de alcance: el backend **no pagina** habitaciones (arreglo completo) y
**no ofrece busqueda por texto** en `GET /api/habitaciones`, por lo que no se
invento paginacion ni buscador; solo los filtros confirmados.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (95/95) en verde.

---

## Fase 4 - Huespedes (COMPLETADA)

**Endpoints**: `GET/POST/PUT/DELETE /api/huespedes`,
`GET /api/huespedes/{id}`, `GET /api/huespedes/{id}/reservas`.

Entregado:

- **Modelos y servicio** (`lib/huespedes/`): `Huesped` (con `nombreCompleto` y
  `documento`) y `HuespedPayload`; `HuespedesService` con `listar` paginado
  (`pagina`/`tamano`, `q`, `tipoDocumento`, `numeroDocumento`) usando la util
  generica `Pagina<T>` de la Fase 0, mas `crear`, `actualizar` y `eliminar`.
- **Vista** (`huespedes_view.dart`): listado paginado responsivo (tarjetas con
  iniciales, nombre y documento), barra de busqueda por nombre o documento
  (`q`), controles de paginacion previo/siguiente, detalle rapido en dialogo,
  y formulario en dialogo para registrar/editar (validaciones por contrato:
  documento 4-20 alfanumerico, telefono `\+?\d{7,15}`, correo y fecha de
  nacimiento no futura; integra el catalogo `tipos_documento`). Eliminar solo
  `ADMIN` y con confirmacion.
- **Errores en UI**: en el formulario se muestran los del 409 (`CONFLICTO`,
  documento duplicado) y 422 (`VALIDACION` por campo); el resto via SnackBar.
- **Pruebas** (`test/huespedes/`): 9 pruebas del servicio (parseo de pagina,
  query de busqueda, cuerpo de creacion, 409) y de la vista (listado, busqueda
  que re-consulta, estado de error, dialogo admin, restriccion RECEPCION).

Pendiente (se difiere a Fase 5): detalle del huesped con historial de reservas
(`GET /api/huespedes/{id}/reservas`), que se integrara junto al modulo de
reservas.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (104/104) en verde.

---

## Fase 5 - Reservas, ciclo de vida principal (COMPLETADA)

**Endpoints**: `GET/POST/PUT /api/reservas`, `GET /api/reservas/{id}`,
`GET /api/reservas/disponibilidad`, y las acciones
`confirmar`, `cancelar`, `no-show`, `check-in`, `check-out`, `extender`.

Entregado:

- **Modelos** (`lib/reservas/models/`): `Reserva` (con resumen de `huesped` y
  `habitacion`, montos COP y fechas), `ReservaCheckOut` (resultado economico),
  `CrearReservaRequest` y `DisponibilidadConsulta`.
- **Servicio** (`lib/reservas/reservas_service.dart`): `listar` (paginado con
  filtros `estado`, `desde`, `hasta`), `disponibilidad`, `crear`, `obtener` y
  todas las transiciones de estado (`confirmar`, `cancelar` con `motivo`,
  `no-show`, `check-in`, `check-out`, `extender`).
- **Vista** (`lib/reservas/reservas_view.dart`): listado paginado con filtro por
  estado (`ChoiceChip` desde catalogos) y rango de fechas (pickers); **wizard de
  nueva reserva** con `Stepper` de 3 pasos (1: fechas + numero de huespedes +
  disponibilidad por rango y seleccion de habitacion; 2: busqueda/autocompletado
  de huesped; 3: resumen financiero tipo recibo con subtotal, anticipo y saldo
  restante, con la navegacion en las acciones del dialogo); ficha/detalle con
  acciones contextuales por estado (`PENDIENTE`: Confirmar/Cancelar;
  `CONFIRMADA`: Check-in/No-show/Cancelar; `CHECK_IN`: Check-out/Extender; las de
  `CHECK_OUT`/`CANCELADA`/`NO_SHOW` se ocultan). El check-out muestra
  `totalCuenta`/`totalPagado`/`saldoPendiente`.
- **Errores en UI**: `detail` del backend en SnackBar para 409
  (`REGLA_NEGOCIO`/`CONFLICTO`) y 422 de las acciones; en el dialogo de creacion
  se muestran los errores por campo de 422 y la validacion local de
  `salida > entrada`.
- **Reutilizacion**: `BarraPaginacion` y `AvisoError` compartidos; utilidad
  `humanizar` centralizada en `shared/utils/formato.dart` (tambien aplicada en
  Habitaciones).
- **Pruebas** (`test/reservas/`): 11 pruebas del servicio (pagina+filtros,
  disponibilidad, creacion, check-out, cancelar/extender, 409) y de la vista
  (listado, filtro de estado que re-consulta, error+reintentar, acciones del
  detalle, wizard de nueva reserva con sus tres pasos y acceso al resumen).

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (115/115) en verde.

Pendiente (Fase 6): consumos, pagos y cuenta dentro del detalle de reserva.

---

## Fase 6 - Consumos, pagos y cuenta (COMPLETADA)

**Endpoints**:
`POST /api/reservas/{id}/consumos`, `POST /api/reservas/{id}/pagos`,
`GET /api/cuentas/{reservaId}`.

Entregado:

- **Modelos** (`lib/cuentas/models/`): `Consumo` (con `total` = unitario x
  cantidad), `ConsumoRequest`, `Pago` (metodo/tipo/estado de anulacion),
  `PagoRequest` y `CuentaReserva` (totales y detalle de consumos/pagos).
- **Servicios** (`lib/cuentas/`, `lib/consumos/`, `lib/pagos/`):
  `CuentasService.obtener`, `ConsumosService.registrar` y
  `PagosService.registrar`.
- **Integracion**: en la ficha de reserva se agrego el boton `Cuenta y pagos`,
  que abre un dialogo con el resumen (Hospedaje + Consumos = Total, Total
  pagado y Saldo pendiente), el historial de consumos y pagos (con estado de
  anulacion), y los formularios `Registrar consumo` (descripcion, cantidad,
  precio unitario) y `Registrar pago` (monto, catalogo `metodos_pago`/`tipos_pago`
  precargado, referencia). Las restricciones de estado las valida el backend.
- **Errores en UI**: los 409 (`REGLA_NEGOCIO`, p. ej. pagos en reserva
  cancelada/cerrada) y 422 (montos/formatos) se muestran dentro del dialogo o
  en SnackBar con el `detail` del backend.
- **Pruebas** (`test/cuentas/`, `test/consumos/`, `test/pagos/`, y en
  `reservas_view_test`): 7 pruebas de parseo de cuenta, registro de consumo y
  pago, propagacion de 409 y apertura de la seccion de cuenta desde el detalle.

Pendiente (futuro): anulacion de consumos/pagos (`.../anular`, solo `ADMIN`) y
listados paginados con `soloVigentes`; la cuenta ya muestra los movimientos
completos devueltos por `/api/cuentas`.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (122/122) en verde.

---

## Fase 7 - Usuarios y auditoria (COMPLETADA, solo ADMIN)

**Endpoints**: CRUD `/api/usuarios`, `desactivar`, `reactivar`,
`GET /api/auditoria`.

Entregado:

- **Servicios**: `UsuariosService` (`listar` paginado con `q` y `soloActivos`,
  `crear`, `actualizar`, `desactivar`, `reactivar`, `eliminar`) y
  `AuditoriaService.listar` (paginado con filtros `entidad`, `accion`,
  `usuarioId`, `desde`, `hasta`). Modelos `UsuarioCrear`/`UsuarioActualizar`
  (reutiliza el `Usuario` de auth para lecturas) y `AuditoriaRegistro`.
- **Vista de Usuarios** (`lib/usuarios/usuarios_view.dart`): listado paginado
  con busqueda `q`, filtro `Solo activos` (query `soloActivos`, camelCase como
  exige el backend), creacion (username, correo, nombre, contrasena con reglas
  de fortaleza: minimo 8, letra y numero (la API exige 12 desde entonces y el
  formulario sigue pendiente de ajustar); rol desde el catalogo), edicion de rol
  y estado, activar/desactivar y eliminacion con confirmacion.
- **Vista de Auditoria** (`lib/auditoria/auditoria_view.dart`): listado
  paginado solo lectura (fecha UTC, usuario, accion, entidad y detalle, que ya
  llega redactado) con detalle en dialogo.
- **Proteccion por rol**: los modulos `Usuarios` y `Auditoria` solo aparecen en
  el menu del shell para `ADMIN` (`modulosPara` filtra por rol); el backend
  sigue siendo la autoridad (403 `SIN_PERMISOS` se muestra via SnackBar).
- **Errores en UI**: 409 (`CONFLICTO`, username/email duplicado), 422
  (`VALIDACION`, contrasenas/formatos) y 403 mapeados al sobre del backend.
- **Pruebas** (`test/usuarios/`, `test/auditoria/`): 13 pruebas de servicios y
  vistas (parseo, `soloActivos`, desactivar/reactivar, 409, listados, error y
  detalle).

> **No implementado en su momento**: el backend no exponia un endpoint de
> "restablecer contrasena" para administradores (hoy existe:
> `POST /api/usuarios/{id}/restablecer-password`); solo `crear/actualizar`,
> `desactivar/reactivar/eliminar` y el cambio de la contrasena propia
> (`POST /api/auth/cambiar-password`, Fase 1). No se invento el endpoint.

**Criterio de cierre cumplido**: `dart format`, `flutter analyze` (sin issues) y
`flutter test` (135/135) en verde; pantallas exclusivas de ADMIN.

---

## Fase 8 - Reportes y horarios (SIN IMPLEMENTAR en Flutter)

- La API ya publica `/api/reportes` y `/api/horarios` (secciones 6.13 y 6.12 de
  `docs/API_CONTRACT.es.md`). Este cliente no tiene esas pantallas.
- Reportes esta disponible en `hotel_web`. Horarios no tiene pantalla en ninguno.

---

## Fase 9 - Calidad, pruebas y empaquetado

- `dart format`, `flutter analyze`, `flutter test` en cada tarea.
- Pruebas de servicios HTTP (con cliente simulado), modelos, validadores y
  widgets clave; cubrir 401, 403, 409, 422, 429 y errores de red.
- Build Web y verificacion de CORS (agregar el origen real a `CORS_ORIGINS`).
- Builds para Android y Windows Desktop.
- HTTPS en produccion; no desactivar validacion TLS; no resolver CORS
  desactivando la seguridad del navegador.

---

## Riesgos y decisiones abiertas

1. **CORS**: fijar el puerto de Flutter Web o registrar su origen en
   `CORS_ORIGINS`; confirmar el valor desplegado. No usar `"*"` con credenciales.
2. **Almacenamiento de tokens en Web**: `localStorage` es legible por scripts;
   evaluar el riesgo y documentar la decision.
3. **Zona horaria**: los `datetime` podrian no traer offset en desarrollo;
   no asumir zona, interpretar y mostrar en America/Bogota.
4. **`openapi.json`**: resuelto; el archivo del repositorio coincide con el codigo.
5. **Sin endpoint de "olvide mi contrasena"**: no disenar ese flujo.
6. **Paginacion heterogenea**: algunas listas paginan y otras no; respetar cada caso.
7. **Errores**: `REGLA_NEGOCIO` llega como 409 (unificado en docs y codigo);
   mapear por `code`, no solo por HTTP.

---

## Resumen de cierre (Fases 0 a 7)

Frontend consolidado en `main` tras fusionar las ramas de caracteristicas de las
fases 1 a 7 (`feat/modulo-*`).

**Cobertura de pruebas (final)**: **135 pruebas unitarias y de widgets en verde**
(`flutter test`), incluyendo cliente HTTP e interceptor (401/refresh), errores
401/403/409/422/429, configuracion, serializacion, paginacion, moneda y fechas,
login/sesion/shell, dashboard, catalogos y cada modulo de negocio. Sin servidor
activo: todo con `MockClient` y `SharedPreferences` en memoria.

**Validaciones finales ejecutadas**:
- `dart format lib test` -> sin cambios pendientes.
- `flutter analyze` -> **No issues found!**
- `flutter test` -> **135/135 passed**.
- `flutter build web` -> **exito** (`Built build\web`).

**Estado final de la aplicacion (Web)**:
- Login por username o correo con sesiones JWT + refresh rotativo e interceptor
  Bearer; guardas por rol (ADMIN / RECEPCION).
- Shell responsivo (NavigationRail/Drawer) con modulos: Panel (dashboard),
  Habitaciones, Huespedes, Reservas (ciclo completo: disponibilidad, creacion,
  confirmar/cancelar/no-show/check-in/check-out/extender y cuenta con consumos y
  pagos), Usuarios y Auditoria (solo ADMIN).
- Catalogos cacheados y formatos de COP/fechas en `shared/utils`.

**Pendiente / siguiente paso**:
- Pantallas de `reportes` y `horarios` (Fase 8): la API ya expone los endpoints.
- Builds de Android y Windows Desktop (requiere Modo desarrollador para
  symlinks de plugins en Windows) y el registro del origen real en `CORS_ORIGINS`
  para produccion.
- Evaluar almacenamiento seguro de tokens en Web antes de produccion.

---

## Fase 10 - Endurecimiento de seguridad (COMPLETADA)

**Objetivo**: cerrar vectores de ataque del frontend sin tocar la logica de
negocio ni los contratos de la API.

Entregado:

- **Cabeceras en Nginx** (`hotel_front/security-headers.conf`):
  Content-Security-Policy compatible con Flutter Web (CanvasKit desde
  `https://www.gstatic.com`, `wasm-unsafe-eval`, workers desde `blob:`),
  Strict-Transport-Security (HSTS, un ano) y las cabeceras ya presentes
  (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- **Meta referrer** en `web/index.html` como defensa en profundidad.
- **HTTPS obligatorio en release** (`lib/config/app_config.dart`): la URL base
  debe ser HTTPS salvo que se compile con
  `--dart-define=ALLOW_INSECURE_HTTP=true` (solo pruebas locales). En debug y
  tests se sigue admitiendo HTTP local.

**Validaciones ejecutadas**:
- `dart format lib/config/app_config.dart test/config/app_config_test.dart` -> OK.
- `flutter analyze` -> **No issues found!**
- `flutter test` -> **178/178 passed**.

**Pendiente**:
- Validar la CSP contra el build real en un navegador (carga de CanvasKit desde
  gstatic) antes de produccion; si el API cambia de dominio, ajustar
  `connect-src` e `img-src`.
- Evaluar `flutter_secure_storage` en movil/escritorio para los tokens (en Web
  el respaldo sigue siendo `localStorage`, riesgo ya documentado).
