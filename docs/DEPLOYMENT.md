# Deploying Hotel Fast

**English** | [Español](DEPLOYMENT.es.md)

How to configure and publish the API and the clients. To work locally, follow
the [README](../README.md#-local-setup).

## Parts

| Part | Image | Internal port |
| --- | --- | --- |
| API | `Dockerfile` | 8000 |
| PostgreSQL 16 | `db` service in `docker-compose.yml` | 5432 |
| Web client (React) | `hotel_web/Dockerfile` | 80 |
| Web client (Flutter) | `hotel_front/Dockerfile` | 80 |

`docker-compose.yml` only includes the API and PostgreSQL. It does not publish
ports on the server: it expects a proxy in front (Traefik, in Coolify) that
terminates HTTPS.

## Environment variables

Never commit `.env` to the repository. The template is [`.env.example`](../.env.example).

### Required in production

| Variable | Value |
| --- | --- |
| `ENVIRONMENT` | `production`. Any value other than `development`, `dev`, `test` or `testing` turns on the production rules |
| `SECRET_KEY` | Your own key of at least 32 characters. The API does not start with the default key or with an unreplaced placeholder |
| `DATABASE_URL` | PostgreSQL URL with the `postgresql+psycopg://` prefix |
| `CORS_ORIGINS` | JSON list with the exact origins of the clients, for example `["https://hotel.ejemplo.com"]` |
| `SEED_ADMIN_EMAIL`, `_USERNAME`, `_NOMBRE`, `_PASSWORD` | Initial `ADMIN` account |
| `SEED_RECEPCION_EMAIL`, `_USERNAME`, `_NOMBRE`, `_PASSWORD` | Initial `RECEPCION` account |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Only with `docker-compose.yml`, for the `db` service |

Generate the key with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

> The `SEED_*` variables appear as optional in `docker-compose.yml`, but startup
> runs the seed before the API. If the emails are empty, the seed fails and the
> container does not start. If you later change the email, username or role of
> one of those accounts in the application, update its variable too: the seed
> stops when they do not match.

### Optional

| Variable | Default | Use |
| --- | --- | --- |
| `JWT_ALGORITHM` | `HS256` | Access token signature |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | 30 | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | 30 (`.env.example` sets 7) | Refresh token lifetime |
| `CORS_ORIGIN_REGEX` | empty | Additional origins as a regular expression. In development it allows any local port |
| `RATE_LIMIT_ENABLED` | `true` | Turns on the per-IP limits |
| `LOGIN_RATE_LIMIT_PER_MINUTE` | 5 | Sign-ins per minute per IP |
| `REFRESH_RATE_LIMIT_PER_MINUTE` | 60 | Token refreshes per minute per IP |
| `GLOBAL_RATE_LIMIT_PER_MINUTE` | 300 | All other routes, per minute per IP |
| `LOGIN_LOCKOUT_ENABLED` | `true` | Turns on temporary account lockout |
| `LOGIN_MAX_ATTEMPTS` | 10 | Failed attempts before lockout |
| `LOGIN_LOCKOUT_MINUTES` | 15 | Window in which attempts are counted |
| `MAX_REQUEST_BODY_BYTES` | 6291456 (6 MB) | Maximum request size |
| `DOCS_ENABLED` | `false` | Publishes `/docs`, `/redoc` and `/openapi.json` in production |
| `MEDIA_DIR` | `./media` (`/app/media` in Compose) | Folder for room photos |
| `MEDIA_URL_PREFIX` | `/media` | Public path of those photos |

Account lockout is kept in process memory: it resets with the API and is not
shared between processes.

## Database

- **Compose PostgreSQL**: use `db` as the host in `DATABASE_URL`:
  `postgresql+psycopg://USER:PASSWORD@db:5432/DATABASE`.
- **Supabase or another service**: use the URL given by the provider, with the
  `postgresql+psycopg://` prefix. `.env.example` shows the format of the direct
  connection and of the *session pooler*. The API depends on the `db` service in
  `docker-compose.yml`, so that container starts even if it is not used and its
  `POSTGRES_*` variables are still required.

Migrations are applied automatically when the API starts, in this order:

1. `alembic upgrade head`
2. `python -m app.seed`
3. `uvicorn app.main:app`

If a step fails, the next one does not run. Make a backup before publishing a
version that includes migrations.

## Web clients

The API URL is fixed at build time. Changing it requires rebuilding the image.

**React (`hotel_web`)** receives it as an argument:

```bash
docker build --build-arg VITE_API_URL=https://api.ejemplo.com -t hotel-web hotel_web
```

**Flutter (`hotel_front`)** has it written in `hotel_front/Dockerfile`
(`API_BASE_URL`). If you change the domain, also update `connect-src` in
`hotel_front/security-headers.conf`; otherwise the browser will block the
requests.

In both cases, add the client's domain to `CORS_ORIGINS` in the API.

## Data to preserve

- The `postgres_data` volume, if you use the Compose PostgreSQL.
- The `media_data` volume, with the room photos. The database only stores each
  file name, so both must be backed up together.

## Checking a deployment

1. `GET /api/health` responds `200` with `{"status": "ok"}`. A `503` means the
   API cannot reach the database.
2. The web client opens and lets you sign in. A CORS error in the browser
   console means its domain is missing from `CORS_ORIGINS`.
3. The room photos load.

## Publishing without running CI

GitHub Actions skips its workflows if the commit message includes `[skip ci]`.
Use it only for documentation changes. That marker belongs to GitHub; if your
platform publishes on its own with every push, check its settings.
