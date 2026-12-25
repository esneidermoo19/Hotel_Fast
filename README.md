# Hotel Fast

**English** | [Español](README.es.md)

Hotel management system (PMS) for daily front desk work and hotel
administration: reservations, check-in and check-out, rooms, guests, accounts,
reports, users and audit log.

| Sign-in (light theme) | Today screen (dark theme) |
| --- | --- |
| ![Sign-in screen with the key board](docs/imagenes/login-claro.png) | ![Room board with the day's arrivals and departures](docs/imagenes/hoy-oscuro.png) |

The data in the screenshots is sample data. The application interface is in
Spanish.

## <img src="docs/iconos/layers.svg" alt="" width="20"> Components

| Folder | What it is | Technology |
| --- | --- | --- |
| `app/` | REST API and business rules | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2 |
| `alembic/` | Database migrations | Alembic |
| `hotel_web/` | Web client for front desk and administration | React 19, TypeScript, Vite, Tailwind CSS |
| `hotel_front/` | Cross-platform client (Web, Android, Windows) | Flutter |
| `tests/` | API tests | pytest |
| `docs/` | Technical documentation | Markdown |

```mermaid
flowchart LR
    web["hotel_web (React)"] -->|HTTP + JWT| api["API (FastAPI)"]
    flutter["hotel_front (Flutter)"] -->|HTTP + JWT| api
    api --> bd[("PostgreSQL in production<br>SQLite in development")]
    api --> media["Room images"]
```

Inside the API, each request goes through `routers` (HTTP and permissions),
`services` (business rules and queries) and `models` (tables). The `schemas`
define the input and output data.

## <img src="docs/iconos/list-checks.svg" alt="" width="20"> What each client covers

| Module | API | `hotel_web` | `hotel_front` |
| --- | :---: | :---: | :---: |
| Daily summary | Yes | Yes | Yes |
| Calendar, arrivals and departures | Yes | Yes | No |
| Reservations, check-in and check-out | Yes | Yes | Yes |
| Account: charges and payments | Yes | Yes | Yes |
| Void charges and payments (`ADMIN`) | Yes | Yes | No |
| Rooms, housekeeping and photos | Yes | Yes | Yes |
| Guests | Yes | Yes | Yes |
| Reports (`ADMIN`) | Yes | Yes | No |
| Users and audit log (`ADMIN`) | Yes | Yes | Yes |
| Staff schedules | Yes | No | No |

There are two roles: `RECEPCION`, for daily front desk work, and `ADMIN`, which
also manages users, rooms, reports, the audit log and voids. See the
[permissions table](docs/API_CONTRACT.md#5-roles-and-permissions) for details.

## <img src="docs/iconos/terminal.svg" alt="" width="20"> Local setup

You need Python 3.12 and Node.js 24 (22.12 at minimum). Local development uses
SQLite; neither Docker nor PostgreSQL is needed.

### 1. Install the API

In PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

On Linux or macOS:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
cp .env.example .env
```

If you already have a `.env`, do not replace it: add only the missing variables.

### 2. Configure `.env`

`.env.example` already sets `ENVIRONMENT=development` and the SQLite database.
Fill in the eight `SEED_ADMIN_*` and `SEED_RECEPCION_*` variables (email,
username, name and password for each account): they are used to create the
initial users. The other variables are explained in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#environment-variables).

### 3. Create the database and users

```bash
python -m app.dev_db
python -m app.seed
```

The seed can be run again without duplicating data. It does not create rooms:
add them from the application with an `ADMIN` account. If rooms with the sample
numbers (101, 102, 201, 202, 301, 302, 401 and 402) exist and have no photos
yet, it assigns them demo images.

### 4. Start the API

```bash
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000` and its interactive documentation at
`http://localhost:8000/docs`.

### 5. Start the web client

In another terminal:

```bash
cd hotel_web
npm ci
npm run dev
```

Open `http://localhost:5173`. Without a `.env` file, the client uses the local
API. Instructions for the Flutter client are in
[hotel_front/README.md](hotel_front/README.md).

## <img src="docs/iconos/key-round.svg" alt="" width="20"> Sessions and passwords

- The access token lasts 30 minutes by default. The refresh token is replaced on
  every use; reusing an old one ends the whole session.
- A password must have between 12 and 128 characters, with at least one letter
  and one number. The API enforces this when creating users and when changing or
  resetting a password.
- After 10 failed attempts within 15 minutes, the account is temporarily locked.
  Sign-in is also limited to 5 attempts per minute per IP.
- There is no recovery by email. An `ADMIN` can reset another account's password
  from the Users screen in `hotel_web`.

If nobody can sign in, reset the password from the repository root. The command
asks for it interactively and does not display it:

```bash
python -m app.reset_password --usuario user.name
```

`--usuario` accepts the username or the email. When it finishes, all sessions of
that account are closed; add `--activar` if the account was inactive.

## <img src="docs/iconos/monitor.svg" alt="" width="20"> API usage example

In PowerShell, with the API running and an `ADMIN` account:

```powershell
$api = "http://localhost:8000"

$login = Invoke-RestMethod -Method Post -Uri "$api/api/auth/login" `
  -ContentType "application/json" `
  -Body (@{ username = "YOUR_USERNAME"; password = "YOUR_PASSWORD" } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }

$room = Invoke-RestMethod -Method Post -Uri "$api/api/habitaciones" `
  -Headers $headers -ContentType "application/json" `
  -Body (@{ numero = 101; piso = 1; tipo = "DOBLE"; capacidad = 2; precioPorNoche = 120000 } | ConvertTo-Json)

Invoke-RestMethod -Method Patch -Uri "$api/api/habitaciones/$($room.id)/limpieza" `
  -Headers $headers -ContentType "application/json" `
  -Body (@{ limpieza = "SUCIA" } | ConvertTo-Json)
```

Routes, fields, permissions and error codes:
[docs/API_CONTRACT.md](docs/API_CONTRACT.md).

## <img src="docs/iconos/flask-conical.svg" alt="" width="20"> Tests and quality

| Part | Folder | Commands |
| --- | --- | --- |
| API | root | `ruff check .` · `python -m mypy app` · `python -m pytest` |
| Web client | `hotel_web/` | `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` |
| Flutter client | `hotel_front/` | `dart format lib test` · `flutter analyze` · `flutter test` |

GitHub Actions repeats these checks on every push and pull request, tests the
migrations against PostgreSQL 16 and looks for vulnerable dependencies and
secrets. For a change that only touches documentation, add `[skip ci]` to the
commit message.

## <img src="docs/iconos/cloud-upload.svg" alt="" width="20"> Deployment

The API and both clients each have their own `Dockerfile`; `docker-compose.yml`
starts the API together with PostgreSQL. Variables, migrations and verification
steps are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## <img src="docs/iconos/book-open.svg" alt="" width="20"> Documentation

Each document is available in English (`.md`) and Spanish (`.es.md`), with the
same content. The `AGENTS.md` files are working rules and exist only in Spanish.

| Document | What it is for |
| --- | --- |
| [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | API contract: routes, fields, permissions and errors |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Environment variables and going to production |
| [hotel_web/README.md](hotel_web/README.md) | Web client: screens and commands |
| [hotel_web/AGENTS.md](hotel_web/AGENTS.md) | Web client: conventions and design system |
| [hotel_front/README.md](hotel_front/README.md) | Flutter client: running and building |
| [docs/FRONTEND_PLAN.md](docs/FRONTEND_PLAN.md) | Phase history of the Flutter client |
| [AGENTS.md](AGENTS.md) | Backend working rules |
