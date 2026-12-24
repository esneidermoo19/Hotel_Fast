import type { Config } from "tailwindcss";

const token = (nombre: string) => `hsl(var(--${nombre}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Archivo", "system-ui", "sans-serif"],
      },
      colors: {
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: token("foreground"),
        primary: {
          DEFAULT: token("primary"),
          foreground: token("primary-foreground"),
        },
        secondary: {
          DEFAULT: token("secondary"),
          foreground: token("secondary-foreground"),
        },
        destructive: {
          DEFAULT: token("destructive"),
          foreground: token("destructive-foreground"),
        },
        muted: {
          DEFAULT: token("muted"),
          foreground: token("muted-foreground"),
        },
        accent: {
          DEFAULT: token("accent"),
          foreground: token("accent-foreground"),
        },
        card: {
          DEFAULT: token("card"),
          foreground: token("card-foreground"),
        },
        tablero: {
          DEFAULT: token("tablero"),
          foreground: token("tablero-foreground"),
          muted: token("tablero-muted"),
          hueco: token("tablero-hueco"),
          ocupado: token("tablero-ocupado"),
        },
        disponible: token("disponible"),
        ocupada: token("ocupada"),
        pendiente: token("pendiente"),
        confirmada: token("confirmada"),
        inactiva: token("inactiva"),
      },
      borderRadius: {
        lg: "0.625rem",
        md: "0.4375rem",
        sm: "0.25rem",
      },
      keyframes: {
        aparecer: {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "none" },
        },
        "entrar-lado": {
          from: { transform: "translateX(24px)", opacity: "0" },
          to: { transform: "none", opacity: "1" },
        },
        colgar: {
          "0%": { transform: "rotate(9deg)" },
          "35%": { transform: "rotate(-6deg)" },
          "65%": { transform: "rotate(3deg)" },
          "100%": { transform: "rotate(0)" },
        },
      },
      animation: {
        aparecer: "aparecer 160ms ease-out",
        "entrar-lado": "entrar-lado 180ms ease-out",
        colgar: "colgar 900ms ease-out both",
      },
    },
  },
  plugins: [
    // Anchos de Archivo: titulares anchos como rotulo de hotel, cifras estrechas.
    ({
      addUtilities,
    }: {
      addUtilities: (u: Record<string, Record<string, string>>) => void;
    }) =>
      addUtilities({
        ".ancho-rotulo": { "font-stretch": "115%" },
        ".ancho-estrecho": { "font-stretch": "80%" },
      }),
  ],
} satisfies Config;
