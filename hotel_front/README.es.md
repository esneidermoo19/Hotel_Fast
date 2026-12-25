# Hotel Front

[English](README.md) | **Español**

Cliente de Hotel Fast hecho con Flutter. La plataforma principal es Web; el
mismo código está preparado para Android y Windows. Consume la API de este
repositorio.

## Puesta en marcha

Necesitas Flutter 3.47.6 (la versión que usa CI) y la API en
`http://localhost:8000`. Para iniciarla, sigue el [README principal](../README.es.md).

```bash
flutter pub get
flutter run -d chrome
```

## Configuración

Los valores se fijan al compilar con `--dart-define`:

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `API_BASE_URL` | `http://localhost:8000` | Dirección de la API |
| `ALLOW_INSECURE_HTTP` | `false` | Permite HTTP en modo release. Solo para pruebas locales |

En modo release la dirección debe ser HTTPS:

```bash
flutter build web --release --dart-define=API_BASE_URL=https://api.ejemplo.com
```

En el emulador de Android, `localhost` es el propio emulador; usa
`http://10.0.2.2:8000`.

## Módulos

Panel, Habitaciones, Huéspedes y Reservas (con la cuenta de cada una) para todos
los usuarios. Usuarios y Auditoría, solo para `ADMIN`.

El calendario, los reportes, la anulación de consumos y pagos, el cambio de
contraseña y su restablecimiento están disponibles en
[hotel_web](../hotel_web/README.es.md), pero no en este cliente.

## Estructura

```
lib/
  config/     dirección de la API y opciones de compilación
  core/       cliente HTTP, errores y renovación de sesión
  auth/       inicio y estado de la sesión
  screens/    inicio de sesión y estructura principal
  shared/     modelos y utilidades comunes
  theme/      tema visual
  widgets/    componentes reutilizables
  <módulo>/   modelos, servicio y vista de cada módulo
test/         pruebas, con la misma organización
```

## Comprobaciones

```bash
dart format lib test
flutter analyze
flutter test
```

## Limitación conocida

El formulario de Usuarios acepta contraseñas desde 8 caracteres, pero la API
exige 12. Con una de 8 a 11, el servidor responde con un error de validación.

## Más información

- [Agents.md/agentes.md](Agents.md/agentes.md): reglas de trabajo.
- [Historial de fases](../docs/FRONTEND_PLAN.es.md)
- [Contrato de la API](../docs/API_CONTRACT.es.md)
- [Despliegue](../docs/DEPLOYMENT.es.md#clientes-web)
