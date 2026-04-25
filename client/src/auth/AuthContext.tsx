import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearSession,
  fetchMe,
  getStoredToken,
  getStoredUser,
  login,
  persistSession,
  register,
  type User,
} from "../api";

type AuthState = {
  user: User | null;
  token: string | null;
  ready: boolean;
  loginUser: (u: string, p: string) => Promise<void>;
  registerUser: (u: string, p: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const t = getStoredToken();
      if (!t) {
        if (!cancelled) setReady(true);
        return;
      }
      try {
        const { user: u } = await fetchMe(t);
        if (!cancelled) {
          setUser(u);
          setToken(t);
        }
      } catch {
        if (!cancelled) {
          clearSession();
          setUser(null);
          setToken(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loginUser = useCallback(async (username: string, password: string) => {
    const data = await login(username, password);
    persistSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const registerUser = useCallback(async (username: string, password: string) => {
    const data = await register(username, password);
    persistSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      loginUser,
      registerUser,
      logout,
    }),
    [user, token, ready, loginUser, registerUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
