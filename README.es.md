# Hotel Fast

[English](README.md) | **Español**

Sistema de gestión hotelera (PMS) para la operación diaria de recepción y la
administración del hotel: reservas, check-in y check-out, habitaciones,
huéspedes, cuentas, reportes, usuarios y auditoría.

| Inicio de sesión (tema claro) | Pantalla Hoy (tema oscuro) |
| --- | --- |
| ![Inicio de sesión con el tablero de llaves](docs/imagenes/login-claro.png) | ![Tablero de habitaciones, llegadas y salidas del día](docs/imagenes/hoy-oscuro.png) |

Los datos de las capturas son de ejemplo. La interfaz de la aplicación está en
español.

## <img src="docs/iconos/layers.svg" alt="" width="20"> Componentes

| Carpeta | Qué es | Tecnología |
| --- | --- | --- |
| `app/` | API REST y reglas de negocio | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2 |
| `alembic/` | Migraciones de la base de datos | Alembic |
| `hotel_web/` | Cliente web de recepción y administración | React 19, TypeScript, Vite, Tailwind CSS |
| `hotel_front/` | Cliente multiplataforma (Web, Android, Windows) | Flutter |
| `tests/` | Pruebas de la API | pytest |
| `docs/` | Documentación técnica | Markdown |

```mermaid
flowchart LR
    web["hotel_web (React)"] -->|HTTP + JWT| api["API (FastAPI)"]
    flutter["hotel_front (Flutter)"] -->|HTTP + JWT| api
    api --> bd[("PostgreSQL en producción<br>SQLite en desarrollo")]
    api --> media["Imágenes de habitaciones"]
```

Dentro de la API, cada petición recorre `routers` (HTTP y permisos), `services`
(reglas de negocio y consultas) y `models` (tablas). Los `schemas` definen los
datos de entrada y salida.

## <img src="docs/iconos/list-checks.svg" alt="" width="20"> Qué cubre cada cliente

| Módulo | API | `hotel_web` | `hotel_front` |
| --- | :---: | :---: | :---: |
| Resumen del día | Sí | Sí | Sí |
| Calendario, llegadas y salidas | Sí | Sí | No |
| Reservas, check-in y check-out | Sí | Sí | Sí |
| Cuenta: consumos y pagos | Sí | Sí | Sí |
| Anular consumos y pagos (`ADMIN`) | Sí | Sí | No |
| Habitaciones, limpieza y fotos | Sí | Sí | Sí |
| Huéspedes | Sí | Sí | Sí |
| Reportes (`ADMIN`) | Sí | Sí | No |
| Usuarios y auditoría (`ADMIN`) | Sí | Sí | Sí |
| Horarios del personal | Sí | No | No |

Hay dos roles: `RECEPCION`, para la operación diaria, y `ADMIN`, que además
gestiona usuarios, habitaciones, reportes, auditoría y anulaciones. El detalle
está en la [tabla de permisos](docs/API_CONTRACT.es.md#5-roles-y-permisos).

## <img src="docs/iconos/terminal.svg" alt="" width="20"> Puesta en marcha local

Necesitas Python 3.12 y Node.js 24 (mínimo 22.12). En local se usa SQLite; no
hacen falta Docker ni PostgreSQL.

### 1. Instalar la API

En PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

En Linux o macOS:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
cp .env.example .env
```

Si ya tienes un `.env`, no lo reemplaces: agrega solo las variables que falten.

### 2. Configurar `.env`

`.env.example` ya trae `ENVIRONMENT=development` y la base SQLite. Completa las
ocho variables `SEED_ADMIN_*` y `SEED_RECEPCION_*` (correo, usuario, nombre y
contraseña de cada cuenta): con ellas se crean los usuarios iniciales. El resto
de variables se explica en [docs/DEPLOYMENT.es.md](docs/DEPLOYMENT.es.md#variables-de-entorno).

### 3. Crear la base de datos y los usuarios

```bash
python -m app.dev_db
python -m app.seed
```

El seed se puede repetir sin duplicar datos. No crea habitaciones: se registran
desde la aplicación con una cuenta `ADMIN`. Si existen habitaciones con los
números de ejemplo (101, 102, 201, 202, 301, 302, 401 y 402) y aún no tienen
fotos, les asigna imágenes de demostración.

### 4. Iniciar la API

```bash
uvicorn app.main:app --reload
```

La API queda en `http://localhost:8000` y su documentación interactiva en
`http://localhost:8000/docs`.

### 5. Iniciar el cliente web

En otra terminal:

```bash
cd hotel_web
npm ci
npm run dev
```

Abre `http://localhost:5173`. Sin archivo `.env`, el cliente usa la API local.
Las instrucciones del cliente Flutter están en
[hotel_front/README.es.md](hotel_front/README.es.md).

## <img src="docs/iconos/key-round.svg" alt="" width="20"> Sesiones y contraseñas

- El token de acceso dura 30 minutos por defecto. El token de renovación se
  reemplaza en cada uso; reutilizar uno anterior cierra toda la sesión.
- Una contraseña debe tener entre 12 y 128 caracteres, con al menos una letra y
  un número. La API lo exige al crear usuarios, cambiarla o restablecerla.
- Tras 10 intentos fallidos en 15 minutos, la cuenta se bloquea temporalmente.
  Además, el inicio de sesión admite 5 intentos por minuto e IP.
- No hay recuperación por correo. Un `ADMIN` puede restablecer la contraseña de
  otra cuenta desde la pantalla Usuarios de `hotel_web`.

Si nadie puede entrar, restablece la contraseña desde la raíz del repositorio.
Se pide de forma interactiva y no se muestra:

```bash
python -m app.reset_password --usuario nombre.de.usuario
```

`--usuario` acepta el nombre de usuario o el correo. Al terminar se cierran
todas las sesiones de esa cuenta; agrega `--activar` si estaba inactiva.

## <img src="docs/iconos/monitor.svg" alt="" width="20"> Ejemplo de uso de la API

En PowerShell, con la API en marcha y una cuenta `ADMIN`:

```powershell
$api = "http://localhost:8000"

$login = Invoke-RestMethod -Method Post -Uri "$api/api/auth/login" `
  -ContentType "application/json" `
  -Body (@{ username = "TU_USUARIO"; password = "TU_CLAVE" } | ConvertTo-Json)
$cabeceras = @{ Authorization = "Bearer $($login.token)" }

$habitacion = Invoke-RestMethod -Method Post -Uri "$api/api/habitaciones" `
  -Headers $cabeceras -ContentType "application/json" `
  -Body (@{ numero = 101; piso = 1; tipo = "DOBLE"; capacidad = 2; precioPorNoche = 120000 } | ConvertTo-Json)

Invoke-RestMethod -Method Patch -Uri "$api/api/habitaciones/$($habitacion.id)/limpieza" `
  -Headers $cabeceras -ContentType "application/json" `
  -Body (@{ limpieza = "SUCIA" } | ConvertTo-Json)
```

Rutas, campos, permisos y códigos de error:
[docs/API_CONTRACT.es.md](docs/API_CONTRACT.es.md).

## <img src="docs/iconos/flask-conical.svg" alt="" width="20"> Pruebas y calidad

| Parte | Carpeta | Comandos |
| --- | --- | --- |
| API | raíz | `ruff check .` · `python -m mypy app` · `python -m pytest` |
| Cliente web | `hotel_web/` | `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` |
| Cliente Flutter | `hotel_front/` | `dart format lib test` · `flutter analyze` · `flutter test` |

GitHub Actions repite estas comprobaciones en cada push y pull request, prueba
las migraciones contra PostgreSQL 16 y busca dependencias vulnerables y
secretos. Para un cambio que solo toca documentación, agrega `[skip ci]` al
mensaje del commit.

## <img src="docs/iconos/cloud-upload.svg" alt="" width="20"> Despliegue

La API y los dos clientes tienen su propio `Dockerfile`; `docker-compose.yml`
levanta la API junto con PostgreSQL. Las variables, las migraciones y los pasos
de verificación están en [docs/DEPLOYMENT.es.md](docs/DEPLOYMENT.es.md).

## <img src="docs/iconos/book-open.svg" alt="" width="20"> Documentación

Cada documento está en inglés (`.md`) y en español (`.es.md`), con el mismo
contenido. Los `AGENTS.md` son reglas de trabajo y existen solo en español.

| Documento | Para qué sirve |
| --- | --- |
| [docs/API_CONTRACT.es.md](docs/API_CONTRACT.es.md) | Contrato de la API: rutas, campos, permisos y errores |
| [docs/DEPLOYMENT.es.md](docs/DEPLOYMENT.es.md) | Variables de entorno y puesta en producción |
| [hotel_web/README.es.md](hotel_web/README.es.md) | Cliente web: pantallas y comandos |
| [hotel_web/AGENTS.md](hotel_web/AGENTS.md) | Cliente web: convenciones y sistema de diseño |
| [hotel_front/README.es.md](hotel_front/README.es.md) | Cliente Flutter: ejecución y compilación |
| [docs/FRONTEND_PLAN.es.md](docs/FRONTEND_PLAN.es.md) | Historial de fases del cliente Flutter |
| [AGENTS.md](AGENTS.md) | Reglas de trabajo del backend |
