# Hotel Front

**English** | [Español](README.es.md)

Hotel Fast client built with Flutter. Web is the main platform; the same code is
prepared for Android and Windows. It uses the API in this repository.

## Getting started

You need Flutter 3.47.6 (the version used by CI) and the API at
`http://localhost:8000`. To start it, follow the [main README](../README.md).

```bash
flutter pub get
flutter run -d chrome
```

## Configuration

Values are fixed at build time with `--dart-define`:

| Variable | Default | Use |
| --- | --- | --- |
| `API_BASE_URL` | `http://localhost:8000` | API address |
| `ALLOW_INSECURE_HTTP` | `false` | Allows HTTP in release mode. For local testing only |

In release mode the address must be HTTPS:

```bash
flutter build web --release --dart-define=API_BASE_URL=https://api.ejemplo.com
```

In the Android emulator, `localhost` is the emulator itself; use
`http://10.0.2.2:8000`.

## Modules

Dashboard, Rooms, Guests and Reservations (with each one's account) for all
users. Users and Audit log, only for `ADMIN`.

The calendar, reports, voiding charges and payments, changing your password and
resetting another user's password are available in
[hotel_web](../hotel_web/README.md), but not in this client.

## Structure

```
lib/
  config/     API address and build options
  core/       HTTP client, errors and session refresh
  auth/       sign-in and session state
  screens/    sign-in and main layout
  shared/     common models and utilities
  theme/      visual theme
  widgets/    reusable components
  <module>/   models, service and view of each module
test/         tests, organized the same way
```

## Checks

```bash
dart format lib test
flutter analyze
flutter test
```

## Known limitation

The Users form accepts passwords from 8 characters, but the API requires 12.
With one of 8 to 11, the server responds with a validation error.

## More information

- [Agents.md/agentes.md](Agents.md/agentes.md): working rules (in Spanish).
- [Phase history](../docs/FRONTEND_PLAN.md)
- [API contract](../docs/API_CONTRACT.md)
- [Deployment](../docs/DEPLOYMENT.md#web-clients)
