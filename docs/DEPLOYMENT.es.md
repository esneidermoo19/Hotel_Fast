# Despliegue de Hotel Fast

[English](DEPLOYMENT.md) | **Español**

Cómo configurar y publicar la API y los clientes. Para trabajar en local, sigue
el [README](../README.es.md#-puesta-en-marcha-local).

## Piezas

| Pieza | Imagen | Puerto interno |
| --- | --- | --- |
| API | `Dockerfile` | 8000 |
| PostgreSQL 16 | servicio `db` de `docker-compose.yml` | 5432 |
| Cliente web (React) | `hotel_web/Dockerfile` | 80 |
| Cliente web (Flutter) | `hotel_front/Dockerfile` | 80 |

`docker-compose.yml` solo incluye la API y PostgreSQL. No publica puertos en el
servidor: espera un proxy delante (en Coolify, Traefik) que termine HTTPS.

## Variables de entorno

Nunca subas `.env` al repositorio. La plantilla es [`.env.example`](../.env.example).

### Obligatorias en producción

| Variable | Valor |
| --- | --- |
| `ENVIRONMENT` | `production`. Cualquier valor distinto de `development`, `dev`, `test` o `testing` activa las reglas de producción |
| `SECRET_KEY` | Clave propia de al menos 32 caracteres. La API no arranca con la clave por defecto ni con un marcador sin reemplazar |
| `DATABASE_URL` | URL de PostgreSQL con el prefijo `postgresql+psycopg://` |
| `CORS_ORIGINS` | Lista JSON con los orígenes exactos de los clientes, por ejemplo `["https://hotel.ejemplo.com"]` |
| `SEED_ADMIN_EMAIL`, `_USERNAME`, `_NOMBRE`, `_PASSWORD` | Cuenta `ADMIN` inicial |
| `SEED_RECEPCION_EMAIL`, `_USERNAME`, `_NOMBRE`, `_PASSWORD` | Cuenta `RECEPCION` inicial |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Solo con `docker-compose.yml`, para el servicio `db` |

Genera la clave con:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

> Las variables `SEED_*` figuran como opcionales en `docker-compose.yml`, pero el
> arranque ejecuta el seed antes que la API. Si los correos quedan vacíos, el
> seed falla y el contenedor no inicia. Si más adelante cambias el correo, el
> usuario o el rol de una de esas cuentas en la aplicación, actualiza también su
> variable: el seed se detiene cuando no coinciden.

### Opcionales

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `JWT_ALGORITHM` | `HS256` | Firma de los tokens de acceso |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | 30 | Duración del token de acceso |
| `REFRESH_TOKEN_EXPIRE_DAYS` | 30 (`.env.example` trae 7) | Duración del token de renovación |
| `CORS_ORIGIN_REGEX` | vacío | Orígenes adicionales por expresión regular. En desarrollo admite cualquier puerto local |
| `RATE_LIMIT_ENABLED` | `true` | Activa los límites por IP |
| `LOGIN_RATE_LIMIT_PER_MINUTE` | 5 | Inicios de sesión por minuto e IP |
| `REFRESH_RATE_LIMIT_PER_MINUTE` | 60 | Renovaciones por minuto e IP |
| `GLOBAL_RATE_LIMIT_PER_MINUTE` | 300 | Resto de rutas, por minuto e IP |
| `LOGIN_LOCKOUT_ENABLED` | `true` | Activa el bloqueo temporal de cuentas |
| `LOGIN_MAX_ATTEMPTS` | 10 | Intentos fallidos antes del bloqueo |
| `LOGIN_LOCKOUT_MINUTES` | 15 | Ventana en la que se cuentan los intentos |
| `MAX_REQUEST_BODY_BYTES` | 6291456 (6 MB) | Tamaño máximo de una petición |
| `DOCS_ENABLED` | `false` | Publica `/docs`, `/redoc` y `/openapi.json` en producción |
| `MEDIA_DIR` | `./media` (`/app/media` en Compose) | Carpeta de las fotos de habitaciones |
| `MEDIA_URL_PREFIX` | `/media` | Ruta pública de esas fotos |

El bloqueo de cuentas se guarda en la memoria del proceso: se reinicia con la
API y no se comparte entre varios procesos.

## Base de datos

- **PostgreSQL de Compose**: usa `db` como servidor en `DATABASE_URL`:
  `postgresql+psycopg://USUARIO:CLAVE@db:5432/BASE`.
- **Supabase u otro servicio**: usa la URL que entregue el proveedor, con el
  prefijo `postgresql+psycopg://`. `.env.example` trae el formato de la conexión
  directa y del *session pooler*. La API depende del servicio `db` en
  `docker-compose.yml`, así que ese contenedor se inicia aunque no se use y sus
  variables `POSTGRES_*` siguen siendo necesarias.

Las migraciones se aplican solas al arrancar la API, en este orden:

1. `alembic upgrade head`
2. `python -m app.seed`
3. `uvicorn app.main:app`

Si falla un paso, no se ejecuta el siguiente. Haz una copia de seguridad antes
de publicar una versión que traiga migraciones.

## Clientes web

La URL de la API queda fija al compilar. Cambiarla exige reconstruir la imagen.

**React (`hotel_web`)** la recibe como argumento:

```bash
docker build --build-arg VITE_API_URL=https://api.ejemplo.com -t hotel-web hotel_web
```

**Flutter (`hotel_front`)** la tiene escrita en `hotel_front/Dockerfile`
(`API_BASE_URL`). Si cambias el dominio, actualiza también `connect-src` en
`hotel_front/security-headers.conf`; de lo contrario el navegador bloqueará las
peticiones.

En ambos casos, agrega el dominio del cliente a `CORS_ORIGINS` en la API.

## Datos que hay que conservar

- El volumen `postgres_data`, si usas el PostgreSQL de Compose.
- El volumen `media_data`, con las fotos de las habitaciones. La base solo
  guarda el nombre de cada archivo, así que ambos deben respaldarse juntos.

## Comprobar un despliegue

1. `GET /api/health` responde `200` con `{"status": "ok"}`. Un `503` indica que
   la API no llega a la base de datos.
2. El cliente web abre y permite iniciar sesión. Un error de CORS en la consola
   del navegador indica que falta su dominio en `CORS_ORIGINS`.
3. Las fotos de las habitaciones cargan.

## Publicar sin ejecutar CI

GitHub Actions omite sus flujos si el mensaje del commit incluye `[skip ci]`.
Úsalo solo en cambios de documentación. Esa marca pertenece a GitHub; si tu
plataforma publica por su cuenta con cada push, revisa su configuración.
