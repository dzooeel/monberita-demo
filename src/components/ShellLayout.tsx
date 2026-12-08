"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  KeyRound,
  Sun,
  Moon,
  Database,
  ExternalLink,
  History,
  Users,
  LogOut,
  ChevronDown,
  Lock,
  ShieldCheck,
  User as UserIcon,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Wrench,
  RefreshCw,
  RotateCcw,
  Info,
} from "lucide-react";
import { resetDemoSessionState } from "@/lib/demoStore";

type UserRole = "super_admin" | "admin";

interface ActiveUser {
  id: number;
  username: string;
  namaLengkap: string;
  role: UserRole;
}

type MenuItem = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  temaShortcut?: "Ketenagakerjaan" | "Kemiskinan" | "Ketimpangan" | "IDI";
  activeTheme?: boolean;
  disabled?: boolean;
  superAdminOnly?: boolean;
};

const MENU_GROUPS: { group: string; hidden?: boolean; items: MenuItem[] }[] = [
  {
    group: "MENU UTAMA",
    items: [{ name: "Beranda", href: "/", icon: LayoutDashboard }],
  },
  {
    group: "OPERASIONAL & DATA",
    items: [
      { name: "Verifikasi Berita", href: "/verifications", icon: CheckSquare },
      { name: "Kelola Kata Kunci", href: "/keywords", icon: KeyRound },
      { name: "Status & Riwayat Penarikan", href: "/crawl-logs", icon: History },
      {
        name: "Kelola Admin",
        href: "/users",
        icon: Users,
        superAdminOnly: true,
      },
    ],
  },
  {
    group: "DATABASE BERITA (DEMO)",
    hidden: true,
    items: [
      {
        name: "Ketenagakerjaan dan Pengangguran",
        href: "/verifications",
        icon: Database,
        temaShortcut: "Ketenagakerjaan",
        activeTheme: true,
      },
      {
        name: "Kemiskinan",
        href: "/verifications",
        icon: Database,
        temaShortcut: "Kemiskinan",
        activeTheme: true,
      },
      {
        name: "Ketimpangan dan Kesenjangan",
        href: "/verifications",
        icon: Database,
        temaShortcut: "Ketimpangan",
        activeTheme: true,
      },
      {
        name: "IDI (Indeks Demokrasi Indonesia)",
        href: "/verifications",
        icon: Database,
        temaShortcut: "IDI",
        activeTheme: true,
      },
    ],
  },
];

function getSmartInitials(namaLengkap: string, username: string): string {
  const cleanName = (namaLengkap || "").trim();
  const alphaWords: string[] = cleanName.match(/[a-zA-Z]+/g) ?? [];

  const firstWord = alphaWords[0];
  const secondWord = alphaWords[1];

  if (firstWord && secondWord) {
    return `${firstWord.charAt(0)}${secondWord.charAt(0)}`.toUpperCase();
  }
  if (firstWord) {
    return firstWord.slice(0, 2).toUpperCase();
  }

  const fallback = (username || cleanName || "US").replace(/[^a-zA-Z0-9]/g, "");
  return (fallback.slice(0, 2) || "US").toUpperCase();
}

export default function ShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [dark, setDark] = useState(false);
  const [tanggal, setTanggal] = useState("");
  const [authLoaded, setAuthLoaded] = useState(false);
  const [user, setUser] = useState<ActiveUser>({
    id: 0,
    username: "",
    namaLengkap: "Memuat...",
    role: "admin",
  });

  const [maintenance, setMaintenance] = useState<{
    enabled: boolean;
    message: string;
    updatedBy: string;
    updatedAtWib: string;
  }>({
    enabled: false,
    message: "",
    updatedBy: "",
    updatedAtWib: "",
  });
  const [checkingMaintenance, setCheckingMaintenance] = useState(false);
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [maintDraftEnabled, setMaintDraftEnabled] = useState(false);
  const [maintDraftMessage, setMaintDraftMessage] = useState("");
  const [savingMaint, setSavingMaint] = useState(false);
  const [maintFeedback, setMaintFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showOwnPwd, setShowOwnPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [pwdFieldErrors, setPwdFieldErrors] = useState<{
    old?: boolean;
    new?: boolean;
    confirm?: boolean;
  }>({});

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const now = new Date();
      const hari = [
        "Minggu",
        "Senin",
        "Selasa",
        "Rabu",
        "Kamis",
        "Jumat",
        "Sabtu",
      ][now.getDay()];
      const bln = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "Mei",
        "Jun",
        "Jul",
        "Agu",
        "Sep",
        "Okt",
        "Nov",
        "Des",
      ][now.getMonth()];
      const tgl = String(now.getDate()).padStart(2, "0");
      setTanggal(`${hari}, ${tgl} ${bln} ${now.getFullYear()}`);

      const saved = localStorage.getItem("theme");
      if (saved === "dark") {
        setDark(true);
        document.documentElement.classList.add("dark");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (isLoginPage) return;

    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (!active || !json) return;
        if (json.authenticated && json.user) {
          setUser(json.user);
          setAuthLoaded(true);
          try {
            localStorage.setItem("monberita_user_role", json.user.role);
            localStorage.setItem("monberita_user_name", json.user.namaLengkap);
            localStorage.setItem("monberita_username", json.user.username);
            window.dispatchEvent(
              new CustomEvent("monberita_role_changed", {
                detail: json.user.role,
              })
            );
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [isLoginPage, router]);

  const fetchMaintenanceStatus = useCallback(async (showSpinner = false) => {
    if (showSpinner) setCheckingMaintenance(true);
    try {
      const url = showSpinner
        ? "/api/maintenance?refresh=1"
        : "/api/maintenance";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json && typeof json.enabled === "boolean") {
        setMaintenance({
          enabled: Boolean(json.enabled),
          message: String(json.message || "").trim(),
          updatedBy: String(json.updatedBy || "").trim(),
          updatedAtWib: String(json.updatedAtWib || "").trim(),
        });
      }
    } catch {
    } finally {
      if (showSpinner) setCheckingMaintenance(false);
    }
  }, []);

  useEffect(() => {
    if (isLoginPage) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchMaintenanceStatus(false);
      }
    });

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMaintenanceStatus(false);
      }
    }, 45000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchMaintenanceStatus(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isLoginPage, fetchMaintenanceStatus]);

  const openMaintenanceModal = () => {
    setMaintDraftEnabled(maintenance.enabled);
    setMaintDraftMessage(maintenance.message);
    setMaintFeedback(null);
    setMaintModalOpen(true);
  };

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMaint(true);
    setMaintFeedback(null);
    try {
      const res = await fetch("/api/maintenance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: maintDraftEnabled,
          message: maintDraftMessage.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan pengaturan Maintenance.");
      }

      setMaintenance({
        enabled: Boolean(json.enabled),
        message: String(json.message || "").trim(),
        updatedBy: String(json.updatedBy || "").trim(),
        updatedAtWib: String(json.updatedAtWib || "").trim(),
      });
      setMaintFeedback({
        type: "ok",
        text:
          json.notice ||
          (json.enabled
            ? "Mode Maintenance berhasil diaktifkan."
            : "Mode Maintenance berhasil dinonaktifkan."),
      });
      setTimeout(() => {
        setMaintModalOpen(false);
        setMaintFeedback(null);
      }, 1100);
    } catch (err: unknown) {
      setMaintFeedback({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status Maintenance.",
      });
    } finally {
      setSavingMaint(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const handleResetDemoData = () => {
    resetDemoSessionState(true);
    window.location.reload();
  };

  const handleTemaShortcutClick = (
    tema: "Ketenagakerjaan" | "Kemiskinan" | "Ketimpangan" | "IDI"
  ) => {
    try {
      localStorage.setItem("monberita_selected_tema", tema);
    } catch {}
    if (pathname === "/verifications") {
      window.location.reload();
    } else {
      router.push("/verifications");
    }
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    try {
      await fetch("/api/auth", { method: "DELETE" });
      localStorage.removeItem("monberita_user_role");
      localStorage.removeItem("monberita_user_name");
      localStorage.removeItem("monberita_username");
    } catch {}
    router.replace("/login");
    router.refresh();
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);

    const isOldEmpty = !oldPassword;
    const isNewEmpty = !newPassword.trim();
    const isConfirmEmpty = !confirmNewPassword.trim();

    if (isOldEmpty || isNewEmpty || isConfirmEmpty) {
      setPwdFieldErrors({
        old: isOldEmpty,
        new: isNewEmpty,
        confirm: isConfirmEmpty,
      });
      setPwdFeedback({
        type: "err",
        text: "Seluruh kolom kata sandi wajib diisi.",
      });
      return;
    }

    if (newPassword.trim().length < 6) {
      setPwdFieldErrors({ new: true, confirm: true });
      setPwdFeedback({
        type: "err",
        text: "Kata sandi baru minimal terdiri dari 6 karakter.",
      });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPwdFieldErrors({ confirm: true });
      setPwdFeedback({
        type: "err",
        text: "Kata sandi baru dan konfirmasi tidak sesuai.",
      });
      return;
    }

    setPwdFieldErrors({});
    setSavingPwd(true);

    try {
      const res = await fetch("/api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.error?.toLowerCase().includes("lama")) {
          setPwdFieldErrors({ old: true });
        }
        throw new Error(json.error || "Gagal memperbarui kata sandi.");
      }

      setPwdFeedback({ type: "ok", text: json.message });
      setOldPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPwdFieldErrors({});
      setTimeout(() => {
        setPwdModalOpen(false);
        setPwdFeedback(null);
      }, 1500);
    } catch (err: unknown) {
      setPwdFeedback({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal memperbarui kata sandi.",
      });
    } finally {
      setSavingPwd(false);
    }
  };

  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Tunggu status autentikasi sebelum render dashboard saat maintenance aktif.
  if (maintenance.enabled && !authLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2.5 text-xs font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Memeriksa status layanan...</span>
        </div>
      </div>
    );
  }

  // Kunci akses untuk non-Super Admin saat mode maintenance aktif.
  if (maintenance.enabled && authLoaded && user.role !== "super_admin") {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 px-4 py-8">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-lg bg-white dark:bg-[#1E293B] border border-amber-200/90 dark:border-amber-800/60 rounded-2xl shadow-xl p-7 sm:p-9 text-center space-y-5">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/70">
              <Wrench className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Mode Pemeliharaan Aktif
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Sistem Sedang Dalam Pemeliharaan
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {maintenance.message ||
                  "Saat ini Super Admin sedang melakukan pemeliharaan, penarikan data, atau perapian database. Mohon tunggu hingga pemeliharaan selesai."}
              </p>
            </div>

            {(maintenance.updatedAtWib || maintenance.updatedBy) && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 px-4 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                Diaktifkan
                {maintenance.updatedBy ? ` oleh ${maintenance.updatedBy}` : ""}
                {maintenance.updatedAtWib
                  ? ` • ${maintenance.updatedAtWib} WIB`
                  : ""}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => fetchMaintenanceStatus(true)}
                disabled={checkingMaintenance}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    checkingMaintenance ? "animate-spin" : ""
                  }`}
                />
                <span>
                  {checkingMaintenance
                    ? "Memeriksa status..."
                    : "Periksa Status Lagi"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Sesi</span>
              </button>
            </div>
          </div>
        </div>

        <footer className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-6">
          &copy; 2026{" "}
          <strong className="text-slate-600 dark:text-slate-300">
            Muhammad Faris Dzulfiqar
          </strong>{" "}
          - Sistem Monitoring Berita &amp; Fenomena Sosial Ekonomi.
        </footer>
      </div>
    );
  }

  const userInitials = getSmartInitials(user.namaLengkap, user.username);
  const isOwnPwdMismatch =
    Boolean(confirmNewPassword) && newPassword !== confirmNewPassword;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-white dark:bg-[#1E293B] border-r border-slate-200 dark:border-slate-700/80 flex flex-col">
        <div
          ref={profileRef}
          className="relative h-14 px-3.5 flex items-center border-b border-slate-200 dark:border-slate-700/80"
        >
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            title="Klik untuk membuka pengaturan profil, tema & keluar sesi"
            className="w-full py-1.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-2xs">
                {userInitials}
              </div>
              <div className="leading-tight min-w-0">
                <span className="font-bold text-sm tracking-tight text-slate-800 dark:text-slate-100 block truncate">
                  {user.namaLengkap}
                </span>
                <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  @{user.username}
                </span>
              </div>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                profileMenuOpen ? "rotate-180 text-blue-600" : ""
              }`}
            />
          </button>

          {/* Menu Profil */}
          {profileMenuOpen && (
            <div className="absolute left-3 right-3 top-13 z-50 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 space-y-2.5">
              <div className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {user.namaLengkap}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                      user.role === "super_admin"
                        ? "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800"
                        : "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800"
                    }`}
                  >
                    {user.role === "super_admin" ? "Super Admin" : "Admin"}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <UserIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">@{user.username}</span>
                </div>
              </div>

              <div className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  {dark ? (
                    <Moon className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>{dark ? "Mode Gelap" : "Mode Terang"}</span>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Ubah Tema Tampilan"
                  className="w-11 h-6 rounded-full bg-blue-600 dark:bg-slate-700 p-0.5 flex items-center transition-colors cursor-pointer"
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-amber-400 dark:bg-slate-900 flex items-center justify-center transform transition-transform ${
                      dark
                        ? "translate-x-5 text-amber-300"
                        : "translate-x-0 text-white"
                    }`}
                  >
                    {dark ? (
                      <Moon className="w-3 h-3" />
                    ) : (
                      <Sun className="w-3 h-3" />
                    )}
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setPwdFeedback(null);
                  setPwdFieldErrors({});
                  setOldPassword("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setPwdModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Ubah Kata Sandi</span>
              </button>

              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar Sesi</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
          {MENU_GROUPS.map((g) => {
            if (g.hidden) return null;
            const visibleItems = g.items.filter(
              (item) => !item.superAdminOnly || user.role === "super_admin"
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={g.group}>
                <div className="px-2 mb-2 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                  {g.group}
                </div>
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href &&
                      !item.disabled &&
                      !item.temaShortcut;

                    if (item.temaShortcut) {
                      const targetTema = item.temaShortcut;
                      return (
                        <li key={item.name}>
                          <button
                            type="button"
                            onClick={() => handleTemaShortcutClick(targetTema)}
                            title={`Buka dataset simulasi: ${item.name}`}
                            className="w-full text-left group flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5 leading-snug">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{item.name}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0 ml-1">
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 text-blue-500 transition-opacity" />
                              {item.activeTheme && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    }

                    return (
                      <li key={item.name}>
                        <Link
                          href={item.href}
                          className={`flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors ${
                            isActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-r-2 border-blue-600 font-semibold"
                              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 shrink-0" />
                            {item.name}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 justify-between">
        <header className="h-14 bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-slate-700/80 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
              MonBerita
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800 shrink-0">
              <Info className="w-3 h-3" />
              Mode Demo
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetDemoData}
              title="Kembalikan seluruh data simulasi sesi ini ke kondisi awal"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 dark:hover:border-indigo-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden md:inline">Reset Demo</span>
            </button>
            {user.role === "super_admin" && (
              <button
                type="button"
                onClick={openMaintenanceModal}
                title={
                  maintenance.enabled
                    ? "Mode Maintenance sedang AKTIF - klik untuk mengatur atau mematikan"
                    : "Atur Mode Maintenance sistem (khusus Super Admin)"
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                  maintenance.enabled
                    ? "bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200/80 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700 dark:hover:bg-amber-900/70"
                    : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-amber-950/50 dark:hover:text-amber-300 dark:hover:border-amber-800"
                }`}
              >
                {maintenance.enabled ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-pulse" />
                ) : (
                  <Wrench className="w-3 h-3" />
                )}
                <span>
                  {maintenance.enabled ? "Maintenance AKTIF" : "Maintenance"}
                </span>
              </button>
            )}
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                user.role === "super_admin"
                  ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              {user.role === "super_admin" ? "Super Admin" : "Admin"}
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {tanggal}
            </span>
          </div>
        </header>

        {user.role === "super_admin" && maintenance.enabled && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800/70 px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">
                <strong>Mode Maintenance sedang AKTIF</strong> - Akses akun
                Admin dikunci sementara
                {maintenance.message ? `: "${maintenance.message}"` : "."}
              </span>
            </div>
            <button
              type="button"
              onClick={openMaintenanceModal}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer shrink-0"
            >
              Atur / Matikan
            </button>
          </div>
        )}

        <main className="flex-1 p-6 overflow-y-auto min-w-0">{children}</main>

        <footer className="bg-white dark:bg-[#1E293B] border-t border-slate-200 dark:border-slate-700/80 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            &copy; 2026{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              Muhammad Faris Dzulfiqar
            </strong>{" "}
            - Sistem Monitoring Berita &amp; Fenomena Sosial Ekonomi.
          </span>
          <span className="text-slate-400 dark:text-slate-500">
            Hak Cipta Dilindungi
          </span>
        </footer>
      </div>

      {/* Modal Ubah Kata Sandi */}
      {pwdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Ubah Kata Sandi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPwdModalOpen(false);
                  setOldPassword("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setPwdFeedback(null);
                  setPwdFieldErrors({});
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleChangeOwnPassword}
              noValidate
              className="space-y-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Kata Sandi Lama
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowOwnPwd((p) => !p)}
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {showOwnPwd ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Sembunyikan</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>Lihat Sandi</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type={showOwnPwd ? "text" : "password"}
                  value={oldPassword}
                  onChange={(e) => {
                    setOldPassword(e.target.value);
                    if (pwdFieldErrors.old) {
                      setPwdFieldErrors((prev) => ({ ...prev, old: false }));
                    }
                    if (pwdFeedback) setPwdFeedback(null);
                  }}
                  placeholder="Masukkan kata sandi saat ini"
                  className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal placeholder:text-slate-400 focus:outline-none transition-colors border ${
                    pwdFieldErrors.old
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Kata Sandi Baru (Min. 6 Karakter)
                </label>
                <input
                  type={showOwnPwd ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (pwdFieldErrors.new) {
                      setPwdFieldErrors((prev) => ({ ...prev, new: false }));
                    }
                    if (pwdFeedback) setPwdFeedback(null);
                  }}
                  placeholder="Ketik kata sandi baru"
                  className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal placeholder:text-slate-400 focus:outline-none transition-colors border ${
                    pwdFieldErrors.new
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Ulangi Kata Sandi Baru
                </label>
                <input
                  type={showOwnPwd ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    if (pwdFieldErrors.confirm) {
                      setPwdFieldErrors((prev) => ({
                        ...prev,
                        confirm: false,
                      }));
                    }
                    if (pwdFeedback) setPwdFeedback(null);
                  }}
                  placeholder="Ketik ulang kata sandi baru"
                  className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal placeholder:text-slate-400 focus:outline-none transition-colors border ${
                    pwdFieldErrors.confirm || isOwnPwdMismatch
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div className="min-h-[18px] flex items-center pt-0.5">
                {pwdFeedback ? (
                  <div
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      pwdFeedback.type === "ok"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {pwdFeedback.type === "ok" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{pwdFeedback.text}</span>
                  </div>
                ) : isOwnPwdMismatch ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Kata sandi baru dan konfirmasi belum cocok.</span>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPwdModalOpen(false);
                    setOldPassword("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                    setPwdFeedback(null);
                    setPwdFieldErrors({});
                  }}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingPwd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Kata Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Maintenance */}
      {maintModalOpen && user.role === "super_admin" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    maintDraftEnabled
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Pengaturan Mode Maintenance
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Kontrol khusus Super Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !savingMaint && setMaintModalOpen(false)}
                disabled={savingMaint}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMaintenance} className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3.5">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Status Mode Maintenance
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {maintDraftEnabled
                      ? "Akses Admin biasa dikunci; Super Admin & jadwal crawl tetap berjalan normal."
                      : "Sistem beroperasi normal untuk seluruh Admin dan Super Admin."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={maintDraftEnabled}
                  disabled={savingMaint}
                  onClick={() => setMaintDraftEnabled((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                    maintDraftEnabled
                      ? "bg-amber-500"
                      : "bg-slate-300 dark:bg-slate-600"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      maintDraftEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Pesan Pemberitahuan{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={maintDraftMessage}
                  onChange={(e) => setMaintDraftMessage(e.target.value)}
                  disabled={savingMaint}
                  placeholder="Contoh: Sedang dilakukan penarikan berita & perapian database Ketenagakerjaan. Perkiraan selesai pukul 11.30 WIB."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 p-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-y disabled:opacity-50"
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Pesan ini akan tampil otomatis di halaman Login dan di layar
                  kunci Admin saat Maintenance aktif.
                </p>
              </div>

              {(maintenance.updatedAtWib || maintenance.updatedBy) && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Terakhir diubah
                  {maintenance.updatedBy ? ` oleh ${maintenance.updatedBy}` : ""}
                  {maintenance.updatedAtWib
                    ? ` (${maintenance.updatedAtWib} WIB)`
                    : ""}
                  .
                </p>
              )}

              {maintFeedback && (
                <div
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium border ${
                    maintFeedback.type === "ok"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                      : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                  }`}
                >
                  {maintFeedback.type === "ok" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{maintFeedback.text}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMaintModalOpen(false)}
                  disabled={savingMaint}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingMaint}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
                    maintDraftEnabled
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {savingMaint && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {maintDraftEnabled
                    ? maintenance.enabled
                      ? "Simpan Pesan"
                      : "Aktifkan Maintenance"
                    : maintenance.enabled
                      ? "Matikan Maintenance"
                      : "Simpan Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
