import { Navigate, Outlet, useLocation } from "react-router";

import type { Rol } from "@/api/tipos";
import { PantallaCarga } from "@/components/estados/PantallaCarga";
import { Boton } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";

function SinConexion({ onReintentar }: { onReintentar: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="ancho-rotulo text-2xl font-extrabold">
        No hay conexión con el servidor
      </h1>
      <p className="text-muted-foreground">
        Tu sesión sigue abierta. Revisa tu internet y vuelve a intentarlo.
      </p>
      <Boton onClick={onReintentar}>Reintentar</Boton>
    </main>
  );
}

export function RutaProtegida() {
  const { autenticado, cargando, sinConexion, reintentarSesion } = useAuth();
  const ubicacion = useLocation();

  if (cargando) {
    return <PantallaCarga />;
  }

  if (!autenticado && sinConexion) {
    return <SinConexion onReintentar={reintentarSesion} />;
  }

  if (!autenticado) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ desde: `${ubicacion.pathname}${ubicacion.search}` }}
      />
    );
  }

  return <Outlet />;
}

export function RutaPublica() {
  const { autenticado, cargando } = useAuth();

  if (cargando) {
    return <PantallaCarga />;
  }

  if (autenticado) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function RutaConRoles({ roles }: { roles: Rol[] }) {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return <PantallaCarga />;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(usuario.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
