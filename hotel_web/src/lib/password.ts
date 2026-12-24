import { z } from "zod";

/** Misma regla que valida el backend en app/core/passwords.py. */
export const AYUDA_PASSWORD = "Mínimo 12 caracteres, con letras y números.";

export const esquemaPassword = z
  .string()
  .min(12, "Usa al menos 12 caracteres.")
  .max(128, "Usa máximo 128 caracteres.")
  .regex(/[A-Za-z]/, "Incluye al menos una letra.")
  .regex(/\d/, "Incluye al menos un número.");
