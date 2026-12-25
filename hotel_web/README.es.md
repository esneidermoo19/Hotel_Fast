# Hotel Web

[English](README.md) | **Español**

Cliente web de Hotel Fast para recepción y administración, hecho con React,
TypeScript y Vite. Consume la API de este repositorio.

## Puesta en marcha

Necesitas Node.js 24 (mínimo 22.12) y la API en `http://localhost:8000`. Para
iniciarla, sigue el [README principal](../README.es.md).

```bash
npm ci
npm run dev
```

Abre `http://localhost:5173`.

## Configuración

`VITE_API_URL` define la dirección de la API. Si no existe, se usa
`http://localhost:8000`, así que en local no necesitas un `.env`.

`.env.example` apunta a la API publicada: si lo copias a `.env`, cambia el valor
para no trabajar contra datos reales. La variable se lee al compilar, por lo que
cambiarla exige reiniciar `npm run dev` o volver a construir.

## Pantallas

| Ruta | Pantalla | Acceso |
| --- | --- | --- |
| `/login` | Inicio de sesión | Público |
| `/` | Hoy: tablero de llaves, llegadas y salidas | Todos |
| `/calendario` | Ocupación por habitación y día | Todos |
| `/reservas` | Listado y búsqueda de reservas | Todos |
| `/reservas/nueva` | Nueva reserva | Todos |
| `/reservas/:id` | Ficha, acciones y cuenta de la reserva | Todos |
| `/reservas/:id/editar` | Edición de la reserva | Todos |
| `/habitaciones` | Habitaciones, limpieza y fotos | Todos; crear, editar y eliminar solo `ADMIN` |
| `/huespedes` | Huéspedes y su historial | Todos; eliminar solo `ADMIN` |
| `/reportes` | Ingresos, ocupación y consumos | `ADMIN` |
| `/usuarios` | Cuentas y contraseñas | `ADMIN` |
| `/auditoria` | Registro de actividad | `ADMIN` |

Los horarios del personal existen en la API, pero aún no tienen pantalla.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | Revisa el estilo del código |
| `npm run typecheck` | Comprueba los tipos |
| `npm test` | Ejecuta las pruebas |
| `npm run build` | Compila en `dist/` |
| `npm run preview` | Sirve la versión compilada |
| `npm run api:types` | Regenera `src/api/schema.d.ts` desde la API |

`api:types` necesita las dependencias de Python del backend.

## Más información

- [AGENTS.md](AGENTS.md): estructura, convenciones y sistema de diseño.
- [Contrato de la API](../docs/API_CONTRACT.es.md)
- [Despliegue](../docs/DEPLOYMENT.es.md#clientes-web)
