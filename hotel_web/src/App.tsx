import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router";

import { PantallaCarga } from "@/components/estados/PantallaCarga";
import { AppShell } from "@/components/layout/AppShell";
import {
  RutaConRoles,
  RutaProtegida,
  RutaPublica,
} from "@/components/layout/RouteGuards";
import { LoginPage } from "@/features/auth/LoginPage";
import { HoyPage } from "@/features/hoy/HoyPage";

// Login y Hoy cargan de inmediato; el resto se descarga al abrirlo.
const CalendarioPage = lazy(() =>
  import("@/features/calendario/CalendarioPage").then((m) => ({
    default: m.CalendarioPage,
  })),
);
const ReservasPage = lazy(() =>
  import("@/features/reservas/ReservasPage").then((m) => ({
    default: m.ReservasPage,
  })),
);
const ReservaPage = lazy(() =>
  import("@/features/reservas/ReservaPage").then((m) => ({
    default: m.ReservaPage,
  })),
);
const NuevaReservaPage = lazy(() =>
  import("@/features/reservas/EditorReservaPage").then((m) => ({
    default: m.NuevaReservaPage,
  })),
);
const EditarReservaPage = lazy(() =>
  import("@/features/reservas/EditorReservaPage").then((m) => ({
    default: m.EditarReservaPage,
  })),
);
const HabitacionesPage = lazy(() =>
  import("@/features/habitaciones/HabitacionesPage").then((m) => ({
    default: m.HabitacionesPage,
  })),
);
const HuespedesPage = lazy(() =>
  import("@/features/huespedes/HuespedesPage").then((m) => ({
    default: m.HuespedesPage,
  })),
);
const ReportesPage = lazy(() =>
  import("@/features/reportes/ReportesPage").then((m) => ({
    default: m.ReportesPage,
  })),
);
const UsuariosPage = lazy(() =>
  import("@/features/usuarios/UsuariosPage").then((m) => ({
    default: m.UsuariosPage,
  })),
);
const AuditoriaPage = lazy(() =>
  import("@/features/auditoria/AuditoriaPage").then((m) => ({
    default: m.AuditoriaPage,
  })),
);

export default function App() {
  return (
    <Suspense fallback={<PantallaCarga mensaje="Abriendo…" />}>
      <Routes>
        <Route element={<RutaPublica />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>
        <Route element={<RutaProtegida />}>
          <Route element={<AppShell />}>
            <Route index element={<HoyPage />} />
            <Route path="calendario" element={<CalendarioPage />} />
            <Route path="reservas" element={<ReservasPage />} />
            <Route path="reservas/nueva" element={<NuevaReservaPage />} />
            <Route path="reservas/:id" element={<ReservaPage />} />
            <Route path="reservas/:id/editar" element={<EditarReservaPage />} />
            <Route path="habitaciones" element={<HabitacionesPage />} />
            <Route path="huespedes" element={<HuespedesPage />} />
            <Route element={<RutaConRoles roles={["ADMIN"]} />}>
              <Route path="reportes" element={<ReportesPage />} />
              <Route path="usuarios" element={<UsuariosPage />} />
              <Route path="auditoria" element={<AuditoriaPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
