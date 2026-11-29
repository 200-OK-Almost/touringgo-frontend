import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { UsuarioDTO } from "../profile/types";
import { AuthContext } from "./auth-context";
import { http, SESSION_EXPIRED_EVENT } from "../../api/client";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UsuarioDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = useCallback(async (): Promise<UsuarioDTO | null> => {
    try {
      const data = await http.get<UsuarioDTO>("/usuarios/auth/me");

      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de la sesión
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
    };

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired
      );
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await http.post<void>("/usuarios/auth/logout");
    } catch {
      // Ignorar errores de red al cerrar sesión.
    } finally {
      setUser(null);
      window.location.assign("/");
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
