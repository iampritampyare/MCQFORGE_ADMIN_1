import { apiRequest, extractErrorMessage, parseJsonSafe } from "./apiClient";

export const authService = {
  login: async ({ username, password }) => {
    const { ok, data } = await apiRequest("/login", {
      method: "POST",
      body: { username, password },
    });
    if (!ok || !data?.access) {
      return {
        success: false,
        error: extractErrorMessage(data, "Login failed"),
        data,
      };
    }
    return { success: true, data };
  },

  signup: async ({ phone, password }) => {
    const { ok, data } = await apiRequest("/signup-admino", {
      method: "POST",
      body: { phone, password },
    });
    if (!ok) {
      return {
        success: false,
        error: extractErrorMessage(data, "Signup failed."),
        data,
      };
    }
    return { success: true, data };
  },

  logout: async () => {
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Optional backend cookie clearing; ignore network failures on local logout
    }
  },

  refreshToken: async () => {
    const res = await fetch("/api/token/refresh", {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error("Failed to refresh token");
    }
    return parseJsonSafe(res);
  },
};
