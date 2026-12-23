// ============================================================================
// KONFIGURASI & CLIENT API TERPUSAT NGEKOST-IN
// Menghubungkan React Frontend ke Backend REST API Laravel + MongoDB + Midtrans
// ============================================================================

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export const MIDTRANS_CLIENT_KEY =
  import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "Mid-client-mzoXr95YNGH_U5ed";

export const MIDTRANS_SNAP_URL =
  import.meta.env.VITE_MIDTRANS_SNAP_URL ||
  "https://app.sandbox.midtrans.com/snap/snap.js";

// Key penyimpanan sesi di localStorage
const TOKEN_KEY = "ngekostin_jwt_token";
const USER_KEY = "ngekostin_user_data";

// Helper pengelolaan token JWT dan data pengguna di localStorage
export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Helper HTTP fetch ke REST API Laravel dengan Bearer JWT otomatis.
 */
export async function apiRequest(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

  const response = await fetch(url, {
    ...options,
    headers,
    body:
      options.body && !isFormData && typeof options.body !== "string"
        ? JSON.stringify(options.body)
        : options.body,
  });

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    const error = new Error(
      payload?.message || `Permintaan gagal (HTTP ${response.status}).`
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

/**
 * Mengunduh file (PDF / XLSX) dari endpoint terproteksi JWT.
 */
export async function downloadFile(path, fallbackFilename) {
  const token = getToken();
  const url = `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  const response = await fetch(url, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Gagal mengunduh file (HTTP ${response.status}).`);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Memuat script Midtrans Snap.js secara dinamis sesuai client key di .env.
 */
let snapLoadPromise = null;
export function loadMidtransSnap(clientKeyOverride) {
  if (typeof window !== "undefined" && window.snap) {
    return Promise.resolve(window.snap);
  }
  if (snapLoadPromise) return snapLoadPromise;

  snapLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-midtrans-snap]");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.snap));
      existing.addEventListener("error", () =>
        reject(new Error("Gagal memuat Midtrans Snap.js."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = MIDTRANS_SNAP_URL;
    script.setAttribute("data-client-key", clientKeyOverride || MIDTRANS_CLIENT_KEY);
    script.setAttribute("data-midtrans-snap", "true");
    script.async = true;
    script.onload = () => {
      if (window.snap) {
        resolve(window.snap);
      } else {
        reject(new Error("Midtrans Snap gagal diinisialisasi."));
      }
    };
    script.onerror = () => {
      snapLoadPromise = null;
      reject(new Error("Gagal memuat Midtrans Snap.js dari server Midtrans."));
    };
    document.head.appendChild(script);
  });

  return snapLoadPromise;
}

/**
 * Membuka popup pembayaran Midtrans Snap dan meneruskan callback hasil transaksi.
 */
export async function openMidtransSnap(snapToken, callbacks = {}, clientKeyOverride) {
  const snap = await loadMidtransSnap(clientKeyOverride);
  snap.pay(snapToken, {
    onSuccess: (result) => callbacks.onSuccess?.(result),
    onPending: (result) => callbacks.onPending?.(result),
    onError: (result) => callbacks.onError?.(result),
    onClose: () => callbacks.onClose?.(),
  });
}

// Kumpulan helper endpoint API v1
export const api = {
  // Auth
  register: (formOrPayload) =>
    apiRequest("/auth/register", { method: "POST", body: formOrPayload }),
  login: (payload) =>
    apiRequest("/auth/login", { method: "POST", body: payload }),
  me: () => apiRequest("/auth/me"),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),

  // Rooms
  getRooms: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "all")
    ).toString();
    return apiRequest(`/rooms${qs ? `?${qs}` : ""}`);
  },
  getRoom: (id) => apiRequest(`/rooms/${id}`),
  createRoom: (payload) =>
    apiRequest("/admin/rooms", { method: "POST", body: payload }),
  updateRoom: (id, payload) =>
    apiRequest(`/admin/rooms/${id}`, { method: "PUT", body: payload }),
  deleteRoom: (id) =>
    apiRequest(`/admin/rooms/${id}`, { method: "DELETE" }),

  // Surveys / Waiting list
  createSurvey: (payload) =>
    apiRequest("/surveys", { method: "POST", body: payload }),

  // Profile
  getProfile: () => apiRequest("/users/profile"),
  updateProfile: (formOrPayload) =>
    apiRequest("/users/profile", {
      method: formOrPayload instanceof FormData ? "POST" : "PUT",
      body: formOrPayload,
    }),

  // Transactions & Midtrans
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "ALL" && v !== "all")
    ).toString();
    return apiRequest(`/transactions${qs ? `?${qs}` : ""}`);
  },
  createTransaction: (payload) =>
    apiRequest("/transactions", { method: "POST", body: payload }),
  uploadPaymentProof: (id, formData) =>
    apiRequest(`/transactions/${id}/proof`, { method: "POST", body: formData }),
  cancelTransaction: (id) =>
    apiRequest(`/transactions/${encodeURIComponent(id)}/cancel`, {
      method: "DELETE",
    }),
  createMidtransSnap: (payload) =>
    apiRequest("/payments/midtrans/snap", { method: "POST", body: payload }),
  checkMidtransStatus: (orderId) =>
    apiRequest(`/payments/midtrans/status/${encodeURIComponent(orderId)}`),
  verifyTransaction: (id, payload) =>
    apiRequest(`/admin/transactions/${id}`, { method: "PUT", body: payload }),

  // Maintenance & Technicians
  getMaintenance: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "all")
    ).toString();
    return apiRequest(`/maintenance${qs ? `?${qs}` : ""}`);
  },
  createMaintenance: (formData) =>
    apiRequest("/maintenance", { method: "POST", body: formData }),
  updateMaintenance: (id, payload) =>
    apiRequest(`/admin/maintenance/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    }),
  getTechnicians: () => apiRequest("/admin/technicians"),
  createTechnician: (payload) =>
    apiRequest("/admin/technicians", { method: "POST", body: payload }),

  // Admin Dashboard, Tenants & Finance
  getAdminDashboard: () => apiRequest("/admin/dashboard"),
  getAdminUsers: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "all")
    ).toString();
    return apiRequest(`/admin/users${qs ? `?${qs}` : ""}`);
  },
  verifyUserKtp: (id, status = "Verified") =>
    apiRequest(`/admin/users/${id}/verify-ktp`, {
      method: "PUT",
      body: { status },
    }),
  getFinanceRecap: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return apiRequest(`/admin/finance/recap${qs ? `?${qs}` : ""}`);
  },
  exportFinance: (format = "xlsx") =>
    downloadFile(
      `/admin/finance/export?format=${format}`,
      `rekap-keuangan-ngekostin.${format}`
    ),

  // Notifications
  getNotifications: () => apiRequest("/notifications"),
  markNotificationRead: (id) =>
    apiRequest(`/notifications/${id}/read`, { method: "PUT" }),
  markAllNotificationsRead: () =>
    apiRequest("/notifications/read-all", { method: "PUT" }),
};
