import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  api,
  clearSession,
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setTokenState] = useState(() => getToken());
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!getToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.getNotifications();
      setNotifications(res.data || []);
      setUnreadCount(res.meta?.unread_count || 0);
    } catch {
      // Ignore silent polling errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.me();
      setUser(res.data);
      setStoredUser(res.data);
      fetchNotifications();
      return res.data;
    } catch (err) {
      if (err.status === 401) {
        clearSession();
        setTokenState("");
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const saveSession = useCallback(
    (newToken, newUser) => {
      setToken(newToken);
      setStoredUser(newUser);
      setTokenState(newToken);
      setUser(newUser);
      setTimeout(() => fetchNotifications(), 100);
    },
    [fetchNotifications]
  );

  const login = useCallback(
    async ({ email, password, role }) => {
      const res = await api.login({ email, password, role });
      saveSession(res.data.token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (formDataOrPayload) => {
      const res = await api.register(formDataOrPayload);
      saveSession(res.data.token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const logout = useCallback(async () => {
    try {
      if (getToken()) await api.logout();
    } catch {
      // Ignore logout network error
    } finally {
      clearSession();
      setTokenState("");
      setUser(null);
      setNotifications([]);
      setUnreadCount(0);
    }
  }, []);

  const markRead = useCallback(
    async (id) => {
      try {
        await api.markNotificationRead(id);
        fetchNotifications();
      } catch {
        // Ignore
      }
    },
    [fetchNotifications]
  );

  const markAllRead = useCallback(async () => {
    try {
      await api.markAllNotificationsRead();
      fetchNotifications();
    } catch {
      // Ignore
    }
  }, [fetchNotifications]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === "admin",
        notifications,
        unreadCount,
        login,
        register,
        logout,
        refreshUser,
        fetchNotifications,
        markRead,
        markAllRead,
        updateUserLocally: (next) => {
          setUser(next);
          setStoredUser(next);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
