import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

/**
 * Komponen NotificationBell
 * Tombol lonceng notifikasi dengan lencana jumlah pesan belum dibaca
 * serta dropdown daftar notifikasi terbaru pengguna/admin.
 */
export default function NotificationBell({ className = "" }) {
  const {
    isAuthenticated,
    notifications,
    unreadCount,
    fetchNotifications,
    markRead,
    markAllRead,
  } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  // Tutup dropdown notifikasi ketika pengguna mengklik di luar area komponen
  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  if (!isAuthenticated) return null;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label="Lihat notifikasi"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchNotifications();
        }}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70"
      >
        <Icon className="text-[22px]">notifications</Icon>
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-800">
              Notifikasi ({unreadCount})
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead()}
                className="text-xs font-semibold text-[#00685f] hover:underline"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                Belum ada notifikasi baru.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.is_read) markRead(item.id);
                  }}
                  className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    item.is_read ? "opacity-70" : "bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {item.title}
                    </span>
                    {!item.is_read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#00685f]" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{item.message}</p>
                  {item.createdAt && (
                    <span className="text-[10px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
