import { afterEach, describe, expect, it, vi } from "vitest";

import {
  contarNoches,
  formatearRango,
  hoyEnHotel,
  saludoDelMomento,
  sumarDias,
} from "./fechas";

afterEach(() => {
  vi.useRealTimers();
});

describe("fechas del hotel", () => {
  it("usa el dia de Bogota aunque en UTC ya sea manana", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-11T03:30:00Z"));
    expect(hoyEnHotel()).toBe("2026-03-10");
  });

  it.each([
    ["2026-03-10T05:30:00Z", "Buenas noches"],
    ["2026-03-10T10:00:00Z", "Buenos días"],
    ["2026-03-10T17:00:00Z", "Buenas tardes"],
    ["2026-03-11T00:00:00Z", "Buenas noches"],
  ])("saluda segun la hora de Bogota: %s", (instante, saludo) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(instante));
    expect(saludoDelMomento()).toBe(saludo);
  });

  it("suma dias y cuenta noches cruzando de ano", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(contarNoches("2026-12-30", "2027-01-02")).toBe(3);
    expect(contarNoches("2026-12-30", "")).toBe(0);
  });

  it("no repite el mes cuando el rango cae en uno solo", () => {
    expect(formatearRango("2026-12-24", "2026-12-27")).toBe("24 – 27 dic");
    expect(formatearRango("2026-12-30", "2027-01-02")).toBe("30 dic – 2 ene");
  });
});
