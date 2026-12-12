import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

function parseJwtSafe(jwt) {
  if (!jwt) return null;
  try {
    return jwtDecode(jwt);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);
  const [userMeta, setUserMeta] = useState(() => {
    try {
      const raw = localStorage.getItem("mcqforge_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback((jwt, meta = null) => {
    setToken(jwt);
    localStorage.setItem("token", jwt);
    if (meta) {
      setUserMeta(meta);
      localStorage.setItem("mcqforge_user", JSON.stringify(meta));
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setToken(null);
    setUserMeta(null);
    localStorage.removeItem("token");
    localStorage.removeItem("mcqforge_user");
  }, []);

  const refreshToken = useCallback(async () => {
    try {
      const data = await authService.refreshToken();
      const newToken = data?.access || data?.accessToken;
      if (!newToken) throw new Error("No access token returned");
      setToken(newToken);
      localStorage.setItem("token", newToken);
      return newToken;
    } catch (err) {
      console.error("Refresh token failed", err);
      await logout();
      return null;
    }
  }, [logout]);

  useEffect(() => {
    const checkStorage = () => {
      const storedToken = localStorage.getItem("token");
      if (storedToken !== token) {
        setToken(storedToken);
      }
    };

    window.addEventListener("storage", checkStorage);
    return () => window.removeEventListener("storage", checkStorage);
  }, [token]);

  const decoded = useMemo(() => parseJwtSafe(token), [token]);

  const user = useMemo(() => {
    if (!token) return null;
    return {
      user_id: userMeta?.user_id || decoded?.user_id || "Admin",
      name: userMeta?.name || decoded?.name || "Administrator",
      user_type: userMeta?.user_type || decoded?.user_type || "A",
    };
  }, [token, userMeta, decoded]);

  const isLoggedIn = !!token;

  return (
    <AuthContext.Provider value={{ token, isLoggedIn, user, login, logout, refreshToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
