import { Suspense, useState, type ReactNode } from "react";
import { Lock, LogOut, Menu, Moon, Plus, Sun } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";

import { PantallaCarga } from "@/components/estados/PantallaCarga";
import { Marca } from "@/components/llavero/Marca";
import { estilosBoton } from "@/components/ui/boton-estilos";
import { Dialogo } from "@/components/ui/dialogo";
import { Buscador } from "@/components/ui/filtros";
import { CambiarPassword } from "@/features/auth/CambiarPassword";
import { useAuth } from "@/features/auth/auth-context";
import { ROL } from "@/lib/etiquetas";
import { cn } from "@/lib/utils";

import {
  CANTIDAD_BARRA_MOVIL,
  NAVEGACION,
  type ItemNavegacion,
} from "./navegacion";
import { useTema } from "./tema-context";

function EnlaceLateral({ item }: { item: ItemNavegacion }) {
  const Icono = item.icono;
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={({ isActive }) =>
        cn(
          "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors focus-visible:outline-tablero-foreground",
          isActive
            ? "bg-tablero-foreground text-tablero"
            : "text-tablero-muted hover:bg-tablero-foreground/10 hover:text-tablero-foreground",
        )
      }
    >
      <Icono className="h-[1.125rem] w-[1.125rem]" aria-hidden />
      {item.etiqueta}
    </NavLink>
  );
}

function BotonLateral({
  icono,
  children,
  onClick,
}: {
  icono: ReactNode;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition-colors hover:bg-foreground/5 lg:h-9 lg:font-medium lg:text-tablero-muted lg:hover:bg-tablero-foreground/10 lg:hover:text-tablero-foreground lg:focus-visible:outline-tablero-foreground [&_svg]:h-4 [&_svg]:w-4"
    >
      {icono}
      {children}
    </button>
  );
}

export function AppShell() {
  const { usuario, logout } = useAuth();
  const { oscuro, alternarTema } = useTema();
  const navigate = useNavigate();
  // La lista de reservas ya trae su propio buscador.
  const conBuscador = useLocation().pathname !== "/reservas";
  const [masAbierto, setMasAbierto] = useState(false);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  const items = NAVEGACION.filter(
    (item) => !item.soloAdmin || usuario?.role === "ADMIN",
  );
  const operacion = items.filter((item) => !item.soloAdmin);
  const administracion = items.filter((item) => item.soloAdmin);
  const enBarra = items.slice(0, CANTIDAD_BARRA_MOVIL);
  const enMas = items.slice(CANTIDAD_BARRA_MOVIL);

  const accionesCuenta = (
    <>
      <BotonLateral
        icono={oscuro ? <Sun aria-hidden /> : <Moon aria-hidden />}
        onClick={alternarTema}
      >
        {oscuro ? "Usar tema claro" : "Usar tema oscuro"}
      </BotonLateral>
      <BotonLateral
        icono={<Lock aria-hidden />}
        onClick={() => {
          setMasAbierto(false);
          setCambiandoPassword(true);
        }}
      >
        Cambiar contraseña
      </BotonLateral>
      <BotonLateral icono={<LogOut aria-hidden />} onClick={() => void logout()}>
        Cerrar sesión
      </BotonLateral>
    </>
  );

  const identidad = (
    <>
      <span className="block truncate text-sm font-semibold">{usuario?.nombre}</span>
      <span className="block text-xs opacity-75">
        {usuario ? ROL[usuario.role] : null}
      </span>
    </>
  );

  return (
    <div className="min-h-dvh">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-md bg-card px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-tablero text-tablero-foreground lg:flex">
        <Link
          to="/"
          aria-label="Hotel Fast, ir a Hoy"
          className="mx-3 mt-4 rounded-md px-2 py-1 focus-visible:outline-tablero-foreground"
        >
          <Marca />
        </Link>
        <nav
          aria-label="Principal"
          className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-1"
        >
          {operacion.map((item) => (
            <EnlaceLateral key={item.to} item={item} />
          ))}
          {administracion.length > 0 ? (
            <>
              <p className="px-3 pb-1 pt-5 text-xs text-tablero-muted">
                Administración
              </p>
              {administracion.map((item) => (
                <EnlaceLateral key={item.to} item={item} />
              ))}
            </>
          ) : null}
        </nav>
        <div className="border-t border-tablero-foreground/15 p-3">
          <div className="px-3 pb-2 pt-1">{identidad}</div>
          {accionesCuenta}
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 bg-tablero px-4 text-tablero-foreground lg:h-16 lg:border-b lg:bg-background lg:px-8 lg:text-foreground">
          <Link
            to="/"
            aria-label="Hotel Fast, ir a Hoy"
            className="focus-visible:outline-tablero-foreground lg:hidden"
          >
            <Marca className="[&_svg]:h-8" />
          </Link>
          <form
            role="search"
            className={cn("hidden w-full max-w-md", conBuscador && "lg:block")}
            onSubmit={(evento) => {
              evento.preventDefault();
              const texto = String(
                new FormData(evento.currentTarget).get("q") ?? "",
              ).trim();
              navigate(
                texto ? `/reservas?q=${encodeURIComponent(texto)}` : "/reservas",
              );
              evento.currentTarget.reset();
            }}
          >
            <Buscador
              name="q"
              aria-label="Buscar reservas"
              placeholder="Buscar reserva por huésped, documento o código"
            />
          </form>
          <Link
            to="/reservas/nueva"
            className={cn(
              estilosBoton({ size: "sm" }),
              "ml-auto bg-tablero-foreground text-tablero hover:bg-tablero-foreground/90 lg:h-10 lg:bg-primary lg:px-4 lg:text-primary-foreground lg:hover:bg-primary/90",
            )}
          >
            <Plus aria-hidden />
            Nueva reserva
          </Link>
        </header>

        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-[88rem] flex-1 px-4 pb-28 pt-5 focus:outline-none sm:px-6 lg:px-8 lg:pb-12 lg:pt-7"
        >
          <Suspense fallback={<PantallaCarga mensaje="Abriendo…" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {enBarra.map((item) => {
          const Icono = item.icono;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "ancho-estrecho flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold focus-visible:-outline-offset-2",
                  isActive ? "text-primary" : "text-muted-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "flex h-7 w-12 items-center justify-center rounded-md",
                      isActive && "bg-primary text-primary-foreground",
                    )}
                  >
                    <Icono className="h-5 w-5" aria-hidden />
                  </span>
                  {item.etiqueta}
                </>
              )}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMasAbierto(true)}
          className="ancho-estrecho flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted-foreground focus-visible:-outline-offset-2"
        >
          <span className="flex h-7 items-center">
            <Menu className="h-5 w-5" aria-hidden />
          </span>
          Más
        </button>
      </nav>

      {masAbierto ? (
        <Dialogo
          titulo="Más opciones"
          descripcion={identidad}
          onCerrar={() => setMasAbierto(false)}
        >
          <nav aria-label="Más secciones" className="-mx-2 mb-3 border-b pb-3">
            {enMas.map((item) => {
              const Icono = item.icono;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMasAbierto(false)}
                  className="flex h-12 items-center gap-3 rounded-md px-3 font-semibold hover:bg-accent"
                >
                  <Icono className="h-5 w-5" aria-hidden />
                  {item.etiqueta}
                </Link>
              );
            })}
          </nav>
          <div className="-mx-2">{accionesCuenta}</div>
        </Dialogo>
      ) : null}

      {cambiandoPassword ? (
        <CambiarPassword onCerrar={() => setCambiandoPassword(false)} />
      ) : null}
    </div>
  );
}
