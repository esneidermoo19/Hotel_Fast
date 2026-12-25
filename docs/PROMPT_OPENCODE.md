# IMPLEMENTATION AND REFACTORING INSTRUCTIONS - HOTEL FAST

**English** | [Español](PROMPT_OPENCODE.es.md)

> **Historical document.** This is the original brief for this refactoring, kept
> for reference. Some routes and names changed during implementation: the API uses
> `/api` (not `/api/v1`), the role is `ADMIN` and housekeeping is a field separate
> from the status. The current contract is in [API_CONTRACT.md](API_CONTRACT.md).

## 1. AGENT ROLE
You are a Senior Software Engineer, expert in Backend with **Python (FastAPI, SQLAlchemy, Pydantic)** and Frontend with **Dart / Flutter**.
Your goal is to refactor and implement the features of the **Front Desk** modules (Room Rack, Reservations, Check-In/Check-Out, Guests) and **Administration** modules (User Console, Role Control, Metrics) in the `Hotel_Fast` project, migrating the functional structure and raising the visual design to the level of `Hotel-Gema`.

---

## 2. GIT WORKFLOW, PULL REQUESTS AND CI/CD (GITHUB ACTIONS)

For each assigned task or sub-phase, you must strictly follow this workflow:

1. **Branch Creation:**
   - For each specific task, create and switch to a descriptive branch from `main` (e.g. `feat/room-rack-fastapi`, `feat/reserva-wizard-flutter`, `feat/admin-console`).
2. **Development and Commits:**
   - Make small, atomic commits with clear messages in *Conventional Commits* format (e.g. `feat: add check-in endpoint`, `fix: update room rack layout`).
3. **Pull Request (PR) Creation:**
   - Once the task is completed on the branch, open/create the Pull Request to the main branch (`main`) describing the changes made and the components tested.
4. **CI/CD Verification (GitHub Actions):**
   - Make sure the GitHub Actions run and successfully pass the continuous integration flows:
     - Unit/integration tests (`pytest`).
     - Successful application of database migrations (`alembic upgrade head`).
     - Linter and syntax check (`flutter test` / `pytest`).
5. **Merge and Branch Cleanup:**
   - Once the PR is approved and merged into `main` without conflicts or CI/CD failures, delete the local and remote feature branch to keep the repository clean.

---

## 3. BASIC RULES AND CODE RESTRICTIONS

1. **Architecture:**
   - Keep the existing structure: `app/` for the FastAPI backend in Python and `hotel_front/` for the Flutter frontend in Dart.
   - Respect the flow `Routers -> Services -> Schemas -> Models` in FastAPI, and `Services -> Views -> Models -> Widgets` in Flutter.
   - All business logic (status transitions, rate calculations, validations) must live in `app/services/` and not in the routers (`routers`).

2. **Backend (Python / FastAPI):**
   - Use only Pydantic v2 for schema validation (`app/schemas/`).
   - All endpoints must return structured responses and include appropriate HTTP status codes (200, 201, 400, 404, 422).
   - Do not break the existing tests (`tests/`).

3. **Frontend (Dart / Flutter):**
   - Keep and reuse the global theme configuration in `lib/theme/app_theme.dart`.
   - Route all HTTP requests through `ApiClient` (`lib/core/network/api_client.dart`) to preserve JWT token handling.
   - Handle the Loading (`Loading`), Error (`AvisoError`) and Empty Data (`EstadoVacio`) states in all views.

---

## 4. LOGIC AND ENDPOINT IMPLEMENTATION TASKS

### PHASE 1: BACKEND (Python - FastAPI / `app/`)

1. **Front Desk Module (Room Rack & Statuses):**
   - Implement `GET /api/v1/habitaciones/room-rack` in `app/routers/habitaciones.py` to return the rooms classified by floor and status (`DISPONIBLE`, `OCUPADA`, `MANTENIMIENTO`, `LIMPIEZA`).
   - Implement `PATCH /api/v1/habitaciones/{id}/estado` in `app/services/habitacion_service.py` to allow manual or automatic status changes.

2. **Operational Flow of Reservations, Check-In and Check-Out:**
   - In `app/services/reserva_service.py`:
     - `POST /api/v1/reservas`: Create a reservation by calculating `noches * tarifa_diaria`.
     - `POST /api/v1/reservas/{id}/check-in`: Change the reservation to `CHECK_IN`, the room to `OCUPADA` and initialize the lodging `Cuenta` for charges.
     - `POST /api/v1/reservas/{id}/check-out`: Verify settlement of the balance, move the reservation to `CHECK_OUT` and the room automatically to `LIMPIEZA`.

3. **Administration Module and Dashboard:**
   - In `app/routers/usuarios.py`: Restrict endpoints so that only the `ADMINISTRADOR` role can create/edit users and assign roles.
   - In `app/routers/dashboard.py`: Expose `GET /api/v1/dashboard/resumen` with metrics for occupancy (%), RevPAR, the day's revenue and cash balance.

---

## 5. UI/UX REFACTORING IN FLUTTER (Dart / `hotel_front/lib/`)

Transform the simple views of `Hotel_Fast` into a modern, clean and visually rich interface, matching the level of `Hotel-Gema`:

1. **Visual Style and Identity:**
   - Redesign the main screens using elevated cards (`Card`), softened borders (`BorderRadius.circular(16)`) and subtle shadows.
   - Apply glass-style or semi-transparent containers (reuse `lib/widgets/cristal.dart`) and informative status pills (`lib/widgets/pastilla_estado.dart`).

2. **Visual Room Rack (`lib/habitaciones/habitaciones_view.dart`):**
   - Replace the flat list with an interactive **Grid Matrix (`GridView.builder`)** grouped by floors.
   - Each room card must show in large type the number, room type, price per night and prominent color indicators according to its status:
     - **Available:** Soft green / Emerald.
     - **Occupied:** Red / Coral (with the current guest's name or reservation code).
     - **Cleaning:** Yellow / Amber.
     - **Maintenance:** Neutral gray.
   - Include micro-interactions: tapping/clicking the room opens a modal with immediate actions (Direct Check-In, View Charges, Cleaning Finished).

3. **Reservation Wizard (`lib/reservas/reservas_view.dart`):**
   - Structure the process in a **3-step `Stepper`** widget:
     - **Step 1:** Date range selector with real-time availability preview.
     - **Step 2:** Customer data record (with autocomplete querying `/api/v1/huespedes`).
     - **Step 3:** Financial summary (subtotal, deposit, remaining balance) styled as a preliminary receipt.

4. **Administration Console and Dashboard (`lib/dashboard/` and `lib/usuarios/`):**
   - Show Metric cards (KPI Cards) with vector icons, occupancy percentages in progress bars and formatted monetary summaries.
   - In the user console (`lib/usuarios/usuarios_view.dart`), use a modern `DataTable` with activation/deactivation switches and role badges (`ADMINISTRADOR`, `RECEPCIONISTA`).

---

## 6. ACCEPTANCE CRITERIA
1. All Python/FastAPI endpoints must respond correctly and be visible in `/docs` (Swagger UI).
2. The Dart/Flutter screens must refresh their state after each action (check-in/check-out) without visual overflow errors (`overflows`).
3. Alembic migrations and automated tests must run and pass correctly in GitHub Actions before approving any Pull Request.
4. After the successful integration of each PR, the corresponding working branch must be deleted.
