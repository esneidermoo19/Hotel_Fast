import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router";

import {
  cambiarContrasena,
  cerrarSesion,
  iniciarSesion,
  obtenerPerfil,
  type Credenciales,
} from "@/api/auth";
import {
  guardarTokens,
  limpiarSesion,
  obtenerRefreshToken,
  renovarSesion,
  establecerManejadorExpiracion,
} from "@/api/session";
import type { UsuarioSesion } from "@/api/tipos";

import { AuthContext } from "./auth-context";

export function AuthProvider({
  children,
  alCerrarSesion,
}: {
  children: ReactNode;
  /** Para vaciar datos en cache: en un equipo compartido entra otra persona. */
  alCerrarSesion?: () => void;
}) {
  const navigate = useNavigate();
  const alCerrarSesionRef = useRef(alCerrarSesion);
  useEffect(() => {
    alCerrarSesionRef.current = alCerrarSesion;
  });
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinConexion, setSinConexion] = useState(false);
  const [intento, setIntento] = useState(0);

  const reintentarSesion = useCallback(() => {
    setSinConexion(false);
    setCargando(true);
    setIntento((valor) => valor + 1);
  }, []);

  useEffect(() => {
    let activo = true;

    const restaurar = async () => {
      if (!obtenerRefreshToken()) {
        if (activo) {
          setCargando(false);
        }
        return;
      }

      const renovado = await renovarSesion();
      if (!renovado) {
        if (activo) {
          // Si el refresh token sigue ahi, fallo la conexion y no la sesion.
          setSinConexion(obtenerRefreshToken() !== null);
          setCargando(false);
        }
        return;
      }

      try {
        const perfil = await obtenerPerfil();
        if (activo) {
          setUsuario(perfil);
        }
      } catch {
        if (activo) {
          setSinConexion(obtenerRefreshToken() !== null);
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    void restaurar();

    return () => {
      activo = false;
    };
  }, [intento]);

  const salir = useCallback(() => {
    limpiarSesion();
    setUsuario(null);
    alCerrarSesionRef.current?.();
    navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => {
    establecerManejadorExpiracion(salir);

    return () => establecerManejadorExpiracion(null);
  }, [salir]);

  const login = useCallback(async (credenciales: Credenciales) => {
    const respuesta = await iniciarSesion(credenciales);
    guardarTokens(respuesta.token, respuesta.refreshToken);
    setSinConexion(false);
    setUsuario({
      id: respuesta.id,
      username: respuesta.username,
      email: respuesta.email,
      nombre: respuesta.nombre,
      role: respuesta.role,
    });
  }, []);

  const logout = useCallback(async () => {
    const actual = obtenerRefreshToken();
    try {
      if (actual) {
        await cerrarSesion(actual);
      }
    } catch {
      // Salir debe funcionar aunque el servidor no responda.
    } finally {
      salir();
    }
  }, [salir]);

  const cambiarPassword = useCallback(
    async (actual: string, nueva: string) => {
      const respuesta = await cambiarContrasena(actual, nueva);
      salir();
      return respuesta.mensaje;
    },
    [salir],
  );

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      sinConexion,
      reintentarSesion,
      autenticado: usuario !== null,
      login,
      logout,
      cambiarPassword,
    }),
    [
      usuario,
      cargando,
      sinConexion,
      reintentarSesion,
      login,
      logout,
      cambiarPassword,
    ],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
