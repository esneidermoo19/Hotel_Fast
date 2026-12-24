import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import { ApiError } from "./api/errors";
import App from "./App";
import { AvisosProvider } from "./components/avisos/AvisosProvider";
import { TemaProvider } from "./components/layout/TemaProvider";
import { AuthProvider } from "./features/auth/AuthProvider";
import "./index.css";

const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      // Un 4xx no se arregla repitiendo; solo se reintenta red o servidor.
      retry: (intentos, error) =>
        intentos < 1 &&
        !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      // Varias personas operan a la vez: al volver a la pestana se actualiza.
      staleTime: 15_000,
      refetchOnWindowFocus: true,
    },
  },
});

const raiz = document.getElementById("root");

if (!raiz) {
  throw new Error("No se encontro el elemento raiz");
}

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <BrowserRouter>
        <TemaProvider>
          <AvisosProvider>
            <AuthProvider alCerrarSesion={() => clienteConsultas.clear()}>
              <App />
            </AuthProvider>
          </AvisosProvider>
        </TemaProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
