"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  Wrench,
  ShieldCheck,
  UserCheck,
  Info,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [quickLoadingRole, setQuickLoadingRole] = useState<
    "super_admin" | "admin" | null
  >(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: boolean;
    password?: boolean;
  }>({});
  const [maintenanceInfo, setMaintenanceInfo] = useState<{
    enabled: boolean;
    message: string;
    updatedAtWib: string;
  }>({ enabled: false, message: "", updatedAtWib: "" });

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            router.replace("/");
            return;
          }
        }
      } catch {}

      try {
        const mRes = await fetch("/api/maintenance", { cache: "no-store" });
        if (mRes.ok) {
          const mData = await mRes.json();
          if (mData?.enabled) {
            setMaintenanceInfo({
              enabled: true,
              message: String(mData.message || "").trim(),
              updatedAtWib: String(mData.updatedAtWib || "").trim(),
            });
          }
        }
      } catch {}
    })();
  }, [router]);

  const submitCredentials = async (
    targetUsername: string,
    targetPassword: string,
    quickRole?: "super_admin" | "admin"
  ) => {
    setErrorMsg(null);
    setFieldErrors({});
    if (quickRole) {
      setQuickLoadingRole(quickRole);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: targetUsername.trim(),
          password: targetPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(
          data.error || "Nama pengguna atau kata sandi tidak sesuai."
        );
        setFieldErrors({ username: true, password: true });
        setLoading(false);
        setQuickLoadingRole(null);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke layanan demo. Silakan coba lagi.");
      setLoading(false);
      setQuickLoadingRole(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const isUserEmpty = !username.trim();
    const isPassEmpty = !password;

    if (isUserEmpty || isPassEmpty) {
      setFieldErrors({
        username: isUserEmpty,
        password: isPassEmpty,
      });
      if (isUserEmpty && isPassEmpty) {
        setErrorMsg("Nama pengguna dan kata sandi wajib diisi.");
      } else if (isUserEmpty) {
        setErrorMsg("Nama pengguna wajib diisi.");
      } else {
        setErrorMsg("Kata sandi wajib diisi.");
      }
      return;
    }

    await submitCredentials(username, password);
  };

  const isBusy = loading || quickLoadingRole !== null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-[440px] bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-100 p-8 sm:p-10">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-600/20 mb-4">
            <svg
              className="w-7 h-7 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 3v18h18" />
              <path d="M7 16v-5" />
              <path d="M12 16V8" />
              <path d="M17 16v-3" />
            </svg>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/80 mb-2">
            <Info className="w-3 h-3" />
            Mode Demo Interaktif
          </span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            MonBerita
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sistem Monitoring Berita &amp; Fenomena Sosial Ekonomi
          </p>
        </div>

        {/* Banner Maintenance */}
        {maintenanceInfo.enabled && (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-left">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 p-1.5 rounded-lg bg-amber-100 text-amber-700 shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold text-amber-900">
                  Sistem Sedang Dalam Pemeliharaan (Maintenance)
                </p>
                <p className="text-xs text-amber-800/95 leading-relaxed whitespace-pre-line">
                  {maintenanceInfo.message ||
                    "Saat ini sistem sedang dalam pemeliharaan dan pembaruan data oleh Super Admin."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Login Cepat Demo */}
        <div className="mb-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Akses Cepat Demo (1-Klik)
            </span>
            <span className="text-[10px] font-medium text-slate-400">
              Data simulasi per sesi
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                submitCredentials("superadmin", "demo123", "super_admin")
              }
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              {quickLoadingRole === "super_admin" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Demo Super Admin</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                submitCredentials("verifikator_rina", "demo123", "admin")
              }
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              {quickLoadingRole === "admin" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Demo Verifikator</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed text-center">
            Seluruh perubahan tersimpan selama sesi login aktif dan otomatis
            kembali ke data awal saat Anda keluar.
          </p>
        </div>

        <div className="relative flex items-center justify-center mb-4">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
            atau masuk manual
          </span>
          <div className="border-t border-slate-200 w-full" />
        </div>

        {/* Form Login */}
        <form onSubmit={handleLogin} noValidate className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Pengguna
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldErrors.username) {
                  setFieldErrors((prev) => ({ ...prev, username: false }));
                }
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="superadmin atau verifikator_rina"
              autoComplete="username"
              className={`w-full px-4 py-2.5 rounded-xl text-sm transition-all outline-none border ${
                fieldErrors.username
                  ? "bg-red-50/40 border-red-400 text-slate-900 placeholder:text-rose-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                  : "bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: false }));
                  }
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="demo123"
                autoComplete="current-password"
                className={`w-full pl-4 pr-11 py-2.5 rounded-xl text-sm transition-all outline-none border ${
                  fieldErrors.password
                    ? "bg-red-50/40 border-red-400 text-slate-900 placeholder:text-rose-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                    : "bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="min-h-[20px] flex items-center">
            {errorMsg && (
              <div className="flex items-center gap-1.5 text-red-600 text-xs font-medium animate-fadeIn">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <span>Masuk ke Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
