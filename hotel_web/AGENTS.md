# Hotel Web - convenciones

Cliente web de Hotel Fast: Vite + React + TypeScript estricto, conectado al API
FastAPI del repositorio. Cubre la operacion diaria de recepcion (hoy, calendario,
reservas, cuentas, habitaciones, huespedes) y la administracion (reportes,
usuarios, auditoria). Los horarios de empleados tienen API pero no pantalla.

## Stack y versiones

- React 19.3.1, TypeScript 5.9.3, Vite 7.3.7, Node 24 (`.nvmrc`; `engines` >= 22.12).
- Tailwind CSS 3.4.19 con componentes propios en `src/components/ui`.
- Fuente Archivo variable alojada en `src/assets/fonts` (licencia OFL incluida).
- react-router 7.18.4, @tanstack/react-query 5.104.5, react-hook-form 7.90.0,
  zod 4.6.7, @hookform/resolvers 5.9.2, lucide-react, date-fns (locale es).
- Dependencias fijadas con version exacta y `package-lock.json` versionado.
  No agregues dependencias nuevas sin confirmacion.

## Estructura

```
src/
  api/            cliente HTTP, errores, sesion, tipos generados y un archivo por recurso
  components/
    ui/           controles: Boton, Campo, Input, Dialogo, Tabla, Estado, Paginacion
    estados/      carga, vacio y error
    avisos/       notificaciones breves (useAvisar)
    llavero/      llave del tablero y marca
    layout/       shell, navegacion, encabezado y guardas de ruta
  features/       una carpeta por modulo (hoy/, tablero/, calendario/, reservas/...)
  lib/            utilidades sin JSX (fechas, formato, etiquetas, useOperacion)
  test/           setup de Vitest
scripts/          generacion de tipos OpenAPI
```

- Nombres de componentes y funciones en espanol; infraestructura en ingles solo
  cuando lo exige una libreria. Identificadores en ASCII, sin tildes.
- Un componente por archivo. Solo logica de presentacion en `components/`.
- No dupliques reglas de negocio del backend: el frontend solo refleja el contrato.
- No modifiques `app/` (backend) ni `hotel_front/` (Flutter). Fuera de `hotel_web/`
  solo se tocan `.dockerignore`, `.gitignore` y `.github/workflows/`.

## Variables de entorno

- `VITE_API_URL` (default `http://localhost:8000`). Copia `.env.example` a `.env`.
- El token de acceso vive en memoria; el refresh token en `localStorage`
  (`hotel_web.refreshToken`). No guardes tokens en otros lugares.

## Tipos de la API

`python -m app.export_openapi` escribe `openapi.json` en la raiz. El script lo
restaura (o lo elimina si no existia) despues de leerlo, para no ensuciar el
arbol de trabajo.

```bash
npm run api:types           # exporta openapi.json y genera src/api/schema.d.ts
npm run api:types -- --remoto   # usa http://localhost:8000/openapi.json
```

El script usa `.venv` del backend si existe; si no, `python` del PATH. Requiere
las dependencias de Python del backend. Regenera y revisa `src/api/schema.d.ts`
cuando cambie el contrato; no lo edites a mano.

## Comandos

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Los cuatro ultimos deben pasar antes de cerrar una tarea. Tests con Vitest +
Testing Library (jsdom); mockea `fetch`, no llames al backend real.

## Diseno

La interfaz parte del casillero de llaves de una recepcion: si la llave cuelga,
la habitacion se puede entregar; si no, el casillero muestra quien la tiene.

- Blanco y negro: en claro domina el blanco con texto, botones y seleccion en
  negro. En oscuro el fondo es negro, las tarjetas y habitaciones ocupadas van
  en gris y el blanco se suaviza para no cansar la vista. No agregues colores
  decorativos.
- Tokens HSL en `src/index.css` (`:root` y `.dark`). No uses colores sueltos en
  componentes. El color se reserva para los estados, uno por estado en toda la
  app: `disponible` (verde), `pendiente` (ambar), `confirmada` (azul) y
  `destructive` (rojo). `ocupada` usa el color del texto e `inactiva` es gris,
  con rayado en mantenimiento. Siempre van con texto.
- Titulos con `.ancho-rotulo`, cifras y numeros de habitacion con
  `.ancho-estrecho`.
- En el login, la unica llave de color es la del turno; se descuelga al entrar.
- Contraste calculado (WCAG AA >= 4.5:1 en texto, >= 3:1 en bordes de campos):
  - Claro: texto/fondo 18.8, secundario/fondo 6.2, boton 18.8, etiquetas de
    estado >= 4.7.
  - Oscuro: texto/fondo 14.3, secundario/fondo 8.5, boton 11.1, etiquetas de
    estado >= 5.6. Texto del tablero >= 4.6 en ambos.
- Todo control conserva foco visible, etiqueta asociada y texto alternativo.
- `Dialogo` usa `<dialog>` nativo en un portal. No uses `window.confirm` ni
  `window.prompt`.
- Textos de interfaz en espanol con tildes, verbos concretos y la misma palabra
  para la misma accion en todo el recorrido.

## Reglas

- Fechas del hotel siempre con `hoyEnHotel()` (Bogota), nunca `new Date()` directo.
- Escrituras con `useOperacion`: invalida las consultas y muestra el aviso.
- Rutas protegidas: sin sesion redirige a `/login`; Reportes, Usuarios y
  Auditoria exigen rol `ADMIN`.
- Un unico refresh compartido ante 401 concurrentes (tambien entre pestanas) y un
  solo reintento. Solo se cierra la sesion si el servidor rechaza el refresh; sin
  red o con 429 se conserva.
