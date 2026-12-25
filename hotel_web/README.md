# Hotel Web

**English** | [Español](README.es.md)

Hotel Fast web client for front desk and administration, built with React,
TypeScript and Vite. It uses the API in this repository.

## Getting started

You need Node.js 24 (22.12 at minimum) and the API at `http://localhost:8000`.
To start it, follow the [main README](../README.md).

```bash
npm ci
npm run dev
```

Open `http://localhost:5173`.

## Configuration

`VITE_API_URL` sets the API address. If it does not exist,
`http://localhost:8000` is used, so you do not need a `.env` locally.

`.env.example` points to the published API: if you copy it to `.env`, change the
value to avoid working against real data. The variable is read at build time, so
changing it requires restarting `npm run dev` or building again.

## Screens

| Route | Screen | Access |
| --- | --- | --- |
| `/login` | Sign-in | Public |
| `/` | Today: key board, arrivals and departures | Everyone |
| `/calendario` | Occupancy by room and day | Everyone |
| `/reservas` | Reservation list and search | Everyone |
| `/reservas/nueva` | New reservation | Everyone |
| `/reservas/:id` | Reservation details, actions and account | Everyone |
| `/reservas/:id/editar` | Edit reservation | Everyone |
| `/habitaciones` | Rooms, housekeeping and photos | Everyone; only `ADMIN` can create, edit and delete |
| `/huespedes` | Guests and their history | Everyone; only `ADMIN` can delete |
| `/reportes` | Revenue, occupancy and charges | `ADMIN` |
| `/usuarios` | Accounts and passwords | `ADMIN` |
| `/auditoria` | Activity log | `ADMIN` |

Staff schedules exist in the API but do not have a screen yet.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the tests |
| `npm run build` | Builds into `dist/` |
| `npm run preview` | Serves the built version |
| `npm run api:types` | Regenerates `src/api/schema.d.ts` from the API |

`api:types` needs the backend's Python dependencies.

## More information

- [AGENTS.md](AGENTS.md): structure, conventions and design system (in Spanish).
- [API contract](../docs/API_CONTRACT.md)
- [Deployment](../docs/DEPLOYMENT.md#web-clients)
