import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "../types";
import { getToken, setToken as persistToken, clearToken } from "../api/client";
import { fetchMe, login as loginRequest, logout as logoutRequest, register as registerRequest, type RegisterPayload } from "../api/auth";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (data: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasPermission: (...codes: string[]) => boolean;
  hasRole: (...names: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      clearToken();
      setUser(null);
    }
  };

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username: string, password: string) => {
    const res = await loginRequest(username, password);
    persistToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (data: RegisterPayload) => {
    const res = await registerRequest(data);
    persistToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    logoutRequest().catch(() => {});
    clearToken();
    setUser(null);
  };

  const hasPermission = (...codes: string[]) =>
    !!user && codes.some((c) => user.permissions.includes(c));

  const hasRole = (...names: string[]) =>
    !!user && codes_intersect(user.roles.map((r) => r.name), names);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, hasPermission, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

function codes_intersect(a: string[], b: string[]) {
  return a.some((x) => b.includes(x));
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
