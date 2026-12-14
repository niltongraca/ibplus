"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Info, AlertTriangle, ShoppingCart, Users, Package, TrendingUp, Megaphone, ListChecks, ArrowRight, Sparkles, Wrench } from "lucide-react";
import { NotificationBadge } from "@/components/ui/transitions/NotificationBadge";
import { apiFetch } from "@/lib/api";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  requiresUpdate: boolean;
  read: boolean;
  createdAt: string;
}

const typeIcons: Record<string, React.ReactNode> = {
  info: <Info className="w-4 h-4 text-blue-500" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-500" />,
  sale: <ShoppingCart className="w-4 h-4 text-green-500" />,
  customer: <Users className="w-4 h-4 text-purple-500" />,
  stock: <Package className="w-4 h-4 text-red-500" />,
  insight: <TrendingUp className="w-4 h-4 text-cyan-500" />,
  system: <Megaphone className="w-4 h-4 text-ib-accent" />,
  update: <ListChecks className="w-4 h-4 text-amber-500" />,
  feature: <Sparkles className="w-4 h-4 text-indigo-500" />,
  fix: <Wrench className="w-4 h-4 text-green-500" />,
  improvement: <TrendingUp className="w-4 h-4 text-cyan-500" />,
  notice: <Megaphone className="w-4 h-4 text-amber-500" />,
};

const typeLabels: Record<string, { label: string; className: string }> = {
  feature: { label: "Nova funcionalidade", className: "text-indigo-600" },
  fix: { label: "Correção de erro", className: "text-green-600" },
  improvement: { label: "Melhoria", className: "text-cyan-600" },
  notice: { label: "Aviso", className: "text-amber-600" },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min}min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch<{ notifications?: Notification[]; unreadCount?: number }>("/api/notifications")
      .then((d) => {
        setNotifications(d.notifications || []);
        setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  async function markAllRead() {
    await apiFetch("/api/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readAll: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  async function markRead(id: string) {
    await apiFetch("/api/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Notificações"
      >
        <Bell className="w-5 h-5 text-ib-muted" />
        <NotificationBadge count={unreadCount} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-xl border shadow-lg z-50 max-h-[70vh] flex flex-col" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-color)" }}>
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--border-color)" }}>
            <h3 className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>Notificações</h3>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-xs text-ib-accent hover:text-blue-700">
                <CheckCheck className="w-3.5 h-3.5" /> Marcar todas lidas
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="text-center py-8 text-ib-muted text-sm">Nenhuma notificação</div>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <div
                  key={n.id}
                  className="flex items-start gap-3 px-4 py-3 border-b transition-colors cursor-pointer"
                  style={{ borderColor: "var(--border-color)", backgroundColor: !n.read ? (n.requiresUpdate ? "rgba(245,158,11,0.06)" : "rgba(37,99,235,0.05)") : "transparent" }}
                  onClick={() => { markRead(n.id); if (n.link) window.location.href = n.link; }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-secondary)"}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = !n.read ? (n.requiresUpdate ? "rgba(245,158,11,0.06)" : "rgba(37,99,235,0.05)") : "transparent"}
                >
                  <div className="mt-0.5 shrink-0">{typeIcons[n.type] || typeIcons.info}</div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${!n.read ? "font-semibold" : ""}`} style={{ color: "var(--text-primary)" }}>{n.title}</p>
                    {n.message && <p className="text-xs mt-0.5 line-clamp-2" style={{ color: "var(--text-muted)" }}>{n.message}</p>}
                    {typeLabels[n.type] && !n.requiresUpdate && (
                      <span className={`inline-flex items-center gap-1 mt-1 text-[10px] font-medium ${typeLabels[n.type].className}`}>
                        {typeLabels[n.type].label}
                      </span>
                    )}
                    {n.requiresUpdate && (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-medium text-amber-600">
                        <ListChecks className="w-3 h-3" /> Passos para actualizar a conta
                      </span>
                    )}
                    <p className="text-[10px] mt-1" style={{ color: "var(--text-muted)" }}>{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-ib-accent shrink-0 mt-1.5" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
