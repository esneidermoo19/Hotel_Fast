import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Reserva } from "@/api/reservas";
import { AvisosProvider } from "@/components/avisos/AvisosProvider";
import { hoyEnHotel, sumarDias } from "@/lib/fechas";

import { AccionesReserva } from "./AccionesReserva";
import { NuevaReservaPage } from "./EditorReservaPage";

const hoy = hoyEnHotel();
const HABITACION = {
  id: 7,
  numero: 201,
  tipo: "DOBLE",
  capacidad: 2,
  precioPorNoche: 150000,
};
const HUESPED = {
  id: 3,
  tipoDocumento: "CC",
  numeroDocumento: "43000111",
  nombres: "Ana",
  apellidos: "Gomez",
};

interface Peticion {
  metodo: string;
  ruta: string;
  cuerpo: unknown;
}
let peticiones: Peticion[] = [];

/** Responde por "METODO /ruta"; una ruta sin respuesta falla con 404. */
function simularApi(respuestas: Record<string, unknown>) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (entrada, opciones) => {
      const { pathname } = new URL(String(entrada));
      const metodo = opciones?.method ?? "GET";
      peticiones.push({
        metodo,
        ruta: pathname,
        cuerpo: opciones?.body ? JSON.parse(String(opciones.body)) : null,
      });
      const cuerpo = respuestas[`${metodo} ${pathname}`];
      return new Response(JSON.stringify(cuerpo ?? { detail: "Sin simular" }), {
        status: cuerpo ? 200 : 404,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
}

function mostrar(ui: ReactNode, ruta = "/") {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>
        <AvisosProvider>{ui}</AvisosProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const escrituras = () => peticiones.filter(({ metodo }) => metodo !== "GET");

beforeEach(() => {
  peticiones = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("nueva reserva", () => {
  const rutas = (
    <Routes>
      <Route path="/reservas/nueva" element={<NuevaReservaPage />} />
      <Route path="/reservas/:id" element={<h1>Ficha de la reserva</h1>} />
    </Routes>
  );

  it("no envia nada hasta tener habitacion y huesped", async () => {
    simularApi({ "GET /api/reservas/disponibilidad": [HABITACION] });
    const usuario = userEvent.setup();
    mostrar(rutas, "/reservas/nueva");

    await screen.findByRole("radio");
    await usuario.click(screen.getByRole("button", { name: "Crear reserva" }));

    expect(screen.getByRole("alert")).toHaveTextContent("elige una habitación");
    expect(screen.getByRole("alert")).toHaveTextContent("elige el huésped");
    expect(escrituras()).toEqual([]);
  });

  it("registra al huesped sin enviar la reserva y luego la crea", async () => {
    simularApi({
      "GET /api/reservas/disponibilidad": [HABITACION],
      "POST /api/huespedes": HUESPED,
      "POST /api/reservas": { id: 55, codigo: "RES-1" },
    });
    const usuario = userEvent.setup();
    mostrar(rutas, `/reservas/nueva?habitacion=7&entrada=${sumarDias(hoy, 2)}`);

    // La habitacion llega elegida desde el calendario.
    expect(await screen.findByRole("radio")).toBeChecked();

    await usuario.click(screen.getByRole("button", { name: "Registrar huésped" }));
    const dialogo = within(screen.getByRole("dialog"));
    await usuario.type(dialogo.getByLabelText("Número de documento"), "43000111");
    await usuario.type(dialogo.getByLabelText("Nombres"), "Ana");
    await usuario.type(dialogo.getByLabelText("Apellidos"), "Gomez");
    await usuario.type(dialogo.getByLabelText("Teléfono"), "300 555-1234");
    await usuario.click(dialogo.getByRole("button", { name: "Registrar huésped" }));

    expect(await screen.findByRole("button", { name: "Cambiar" })).toBeVisible();
    expect(escrituras().map(({ ruta }) => ruta)).toEqual(["/api/huespedes"]);
    expect(escrituras()[0].cuerpo).toMatchObject({
      telefono: "3005551234",
      email: null,
    });

    await usuario.click(screen.getByRole("button", { name: "Crear reserva" }));
    await screen.findByRole("heading", { name: "Ficha de la reserva" });
    expect(escrituras()[1]).toMatchObject({
      ruta: "/api/reservas",
      cuerpo: {
        habitacionId: 7,
        huespedId: 3,
        fechaEntrada: sumarDias(hoy, 2),
        fechaSalida: sumarDias(hoy, 3),
        numeroHuespedes: 1,
        observaciones: null,
      },
    });
  });
});

describe("check-out", () => {
  it("avisa el saldo pendiente antes de registrarlo", async () => {
    simularApi({
      "GET /api/cuentas/9": { saldoPendiente: 113000 },
      "POST /api/reservas/9/check-out": { id: 9 },
    });
    const usuario = userEvent.setup();
    const reserva = {
      id: 9,
      codigo: "RES-9",
      estado: "CHECK_IN",
      huesped: HUESPED,
      habitacion: HABITACION,
      fechaEntrada: sumarDias(hoy, -1),
      fechaSalida: hoy,
      numeroHuespedes: 2,
    } as Reserva;
    mostrar(<AccionesReserva reserva={reserva} compacto />);

    await usuario.click(screen.getByRole("button", { name: "Hacer check-out" }));
    expect(await screen.findByText(/113\.000 por cobrar/)).toBeVisible();
    expect(escrituras()).toEqual([]);

    await usuario.click(
      screen.getByRole("button", { name: "Registrar check-out" }),
    );
    expect(await screen.findByText(/Check-out registrado/)).toBeVisible();
    expect(escrituras()[0].ruta).toBe("/api/reservas/9/check-out");
  });
});
