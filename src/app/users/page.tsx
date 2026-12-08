"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  UserPlus,
  ShieldCheck,
  UserCheck,
  Search,
  RefreshCw,
  Trash2,
  Edit3,
  Power,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

type UserRole = "super_admin" | "admin";

interface UserRecord {
  id: number;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  aktif: boolean;
  last_login_wib: string;
}

export default function ManageUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

  const [newUsername, setNewUsername] = useState("");
  const [newNamaLengkap, setNewNamaLengkap] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newConfirmPassword, setNewConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>("admin");
  const [createErrors, setCreateErrors] = useState<{
    username?: boolean;
    namaLengkap?: boolean;
    password?: boolean;
    confirmPassword?: boolean;
  }>({});

  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editNamaLengkap, setEditNamaLengkap] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("admin");
  const [editNewPassword, setEditNewPassword] = useState("");
  const [editConfirmPassword, setEditConfirmPassword] = useState("");
  const [showEditPass, setShowEditPass] = useState(false);
  const [editErrors, setEditErrors] = useState<{
    username?: boolean;
    namaLengkap?: boolean;
    newPassword?: boolean;
    confirmPassword?: boolean;
  }>({});

  const [deletingUser, setDeletingUser] = useState<UserRecord | null>(null);

  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat daftar akun pengguna.");
      }
      setUsers(json.users || []);
      setCurrentUserId(json.currentUserId || null);
    } catch (err: unknown) {
      setToast({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar akun pengguna.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchUsers();
      }
    });
    return () => {
      active = false;
    };
  }, [fetchUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast(null);

    const isUserEmpty = !newUsername.trim();
    const isNamaEmpty = !newNamaLengkap.trim();
    const isPassEmpty = !newPassword;
    const isConfirmEmpty = !newConfirmPassword;

    if (isUserEmpty || isNamaEmpty || isPassEmpty || isConfirmEmpty) {
      setCreateErrors({
        username: isUserEmpty,
        namaLengkap: isNamaEmpty,
        password: isPassEmpty,
        confirmPassword: isConfirmEmpty,
      });
      setToast({
        type: "err",
        text: "Seluruh kolom pendaftaran akun baru wajib diisi.",
      });
      return;
    }

    if (newPassword.length < 6) {
      setCreateErrors({ password: true, confirmPassword: true });
      setToast({
        type: "err",
        text: "Kata sandi awal minimal terdiri dari 6 karakter.",
      });
      return;
    }

    if (newPassword !== newConfirmPassword) {
      setCreateErrors({ confirmPassword: true });
      setToast({
        type: "err",
        text: "Kata sandi dan konfirmasi kata sandi tidak sesuai.",
      });
      return;
    }

    setCreateErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim(),
          namaLengkap: newNamaLengkap.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.error?.toLowerCase().includes("nama pengguna")) {
          setCreateErrors({ username: true });
        }
        throw new Error(json.error || "Gagal menambahkan akun baru.");
      }

      setNewUsername("");
      setNewNamaLengkap("");
      setNewPassword("");
      setNewConfirmPassword("");
      setNewRole("admin");
      setCreateErrors({});
      setToast({ type: "ok", text: json.message });
      await fetchUsers();
    } catch (err: unknown) {
      setToast({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal menambahkan akun baru.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAktif = async (u: UserRecord) => {
    if (u.id === currentUserId) {
      setToast({
        type: "err",
        text: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id, aktif: !u.aktif }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal mengubah status akun.");
      }
      setToast({ type: "ok", text: json.message });
      await fetchUsers();
    } catch (err: unknown) {
      setToast({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal mengubah status akun.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (u: UserRecord) => {
    setEditingUser(u);
    setEditUsername(u.username);
    setEditNamaLengkap(u.nama_lengkap);
    setEditRole(u.role);
    setEditNewPassword("");
    setEditConfirmPassword("");
    setShowEditPass(false);
    setEditErrors({});
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setToast(null);

    const isUserEmpty = !editUsername.trim();
    const isNamaEmpty = !editNamaLengkap.trim();

    if (isUserEmpty || isNamaEmpty) {
      setEditErrors({
        username: isUserEmpty,
        namaLengkap: isNamaEmpty,
      });
      setToast({
        type: "err",
        text: "Nama pengguna dan nama lengkap wajib diisi.",
      });
      return;
    }

    const hasNewPass =
      editNewPassword.trim() !== "" || editConfirmPassword.trim() !== "";

    if (hasNewPass) {
      if (editNewPassword.trim().length < 6) {
        setEditErrors({ newPassword: true, confirmPassword: true });
        setToast({
          type: "err",
          text: "Kata sandi baru minimal terdiri dari 6 karakter.",
        });
        return;
      }

      if (editNewPassword !== editConfirmPassword) {
        setEditErrors({ confirmPassword: true });
        setToast({
          type: "err",
          text: "Kata sandi baru dan konfirmasi kata sandi tidak sesuai.",
        });
        return;
      }
    }

    setEditErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUser.id,
          username: editUsername.trim(),
          namaLengkap: editNamaLengkap.trim(),
          role: editRole,
          newPassword: editNewPassword.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan perubahan data akun.");
      }

      setEditingUser(null);
      setToast({ type: "ok", text: json.message });
      await fetchUsers();
    } catch (err: unknown) {
      setToast({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan perubahan data akun.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/users?id=${deletingUser.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menghapus akun pengguna.");
      }

      setDeletingUser(null);
      setToast({ type: "ok", text: json.message });
      await fetchUsers();
    } catch (err: unknown) {
      setToast({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menghapus akun pengguna.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.username.toLowerCase().includes(q) ||
        u.nama_lengkap.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const isCreatePassMismatch =
    Boolean(newConfirmPassword) && newPassword !== newConfirmPassword;

  const isEditPassMismatch =
    (editNewPassword.trim() !== "" || editConfirmPassword.trim() !== "") &&
    editNewPassword !== editConfirmPassword;

  return (
    <div className="space-y-5 w-full min-w-0 relative">
      {/* Notifikasi Status */}
      {(submitting || toast !== null) && (
        <div className="fixed top-13 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center px-4 w-max max-w-[90vw]">
          {submitting ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 shadow-md backdrop-blur-md">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Memproses perubahan data akun...</span>
            </div>
          ) : toast ? (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-md backdrop-blur-md ${
                toast.type === "ok"
                  ? "bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  : "bg-rose-50/95 dark:bg-rose-950/90 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
              }`}
            >
              {toast.type === "ok" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
          ) : null}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Manajemen Pengguna &amp; Hak Akses
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola akun pengelola sistem, perizinan akses, dan pengaturan kata sandi.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      </div>

      {/* Tambah Akun */}
      <form
        onSubmit={handleCreateUser}
        noValidate
        className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Tambah Akun Pengguna Baru
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowNewPass((p) => !p)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {showNewPass ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Sembunyikan Sandi</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Ketikan Sandi</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Nama Pengguna
            </label>
            <input
              type="text"
              value={newUsername}
              onChange={(e) => {
                setNewUsername(e.target.value);
                if (createErrors.username) {
                  setCreateErrors((prev) => ({ ...prev, username: false }));
                }
              }}
              placeholder="Contoh: verifikator_andi"
              className={`w-full h-9 rounded-md px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:font-normal focus:outline-none transition-colors border ${
                createErrors.username
                  ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 placeholder:text-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  : "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
              }`}
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Nama Lengkap / Unit
            </label>
            <input
              type="text"
              value={newNamaLengkap}
              onChange={(e) => {
                setNewNamaLengkap(e.target.value);
                if (createErrors.namaLengkap) {
                  setCreateErrors((prev) => ({ ...prev, namaLengkap: false }));
                }
              }}
              placeholder="Contoh: Tim Verifikasi Berita"
              className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal focus:outline-none transition-colors border ${
                createErrors.namaLengkap
                  ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 placeholder:text-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  : "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
              }`}
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Hak Akses
            </label>
            <CustomSelect
              size="md"
              value={newRole}
              onChange={(val) => setNewRole(val as UserRole)}
              buttonClassName="bg-slate-50 dark:bg-slate-800/90"
              options={[
                { value: "admin", label: "Admin" },
                { value: "super_admin", label: "Super Admin" },
              ]}
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Kata Sandi Awal (Min. 6 Karakter)
            </label>
            <input
              type={showNewPass ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (createErrors.password) {
                  setCreateErrors((prev) => ({ ...prev, password: false }));
                }
              }}
              placeholder="Ketik kata sandi"
              className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal focus:outline-none transition-colors border ${
                createErrors.password
                  ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 placeholder:text-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  : "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
              }`}
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Ulangi Kata Sandi
            </label>
            <input
              type={showNewPass ? "text" : "password"}
              value={newConfirmPassword}
              onChange={(e) => {
                setNewConfirmPassword(e.target.value);
                if (createErrors.confirmPassword) {
                  setCreateErrors((prev) => ({
                    ...prev,
                    confirmPassword: false,
                  }));
                }
              }}
              placeholder="Ulangi kata sandi"
              className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:font-normal focus:outline-none transition-colors border ${
                createErrors.confirmPassword || isCreatePassMismatch
                  ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 placeholder:text-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  : "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
              }`}
            />
          </div>

          <div className="md:col-span-1 pt-0 md:pt-[22px]">
            <button
              type="submit"
              disabled={submitting}
              title="Simpan akun baru"
              className="w-full h-9 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Buat</span>
            </button>
          </div>
        </div>
      </form>

      {/* Daftar Akun */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Daftar Akun Terdaftar ({filteredUsers.length} Akun)
            </span>
          </div>

          <div className="relative h-8">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pengguna / satker..."
              className="h-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 w-52"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-4 w-[50px] text-center">No.</th>
                <th className="py-3 px-4">Nama Pengguna</th>
                <th className="py-3 px-4">Nama Lengkap / Satker</th>
                <th className="py-3 px-4">Hak Akses</th>
                <th className="py-3 px-4">Masuk Terakhir (WIB)</th>
                <th className="py-3 px-4 text-center">Status Akun</th>
                <th className="py-3 px-4 text-center w-[130px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {loading && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Memuat daftar akun pengguna...</span>
                    </div>
                  </td>
                </tr>
              )}

              {!loading &&
                filteredUsers.map((u, idx) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr
                      key={u.id}
                      className={`transition-colors ${
                        isSelf
                          ? "bg-blue-50/40 dark:bg-blue-950/20"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="py-3 px-4 text-center font-medium text-slate-500">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          <span>@{u.username}</span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                              Akun Anda
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {u.nama_lengkap}
                      </td>

                      <td className="py-3 px-4">
                        {u.role === "super_admin" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100/90 text-blue-800 border border-blue-200 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800">
                            <ShieldCheck className="w-3 h-3" />
                            Super Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100/90 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800">
                            <UserCheck className="w-3 h-3" />
                            Admin
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-medium text-[11px] text-slate-500 dark:text-slate-400">
                        {u.last_login_wib}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleAktif(u)}
                          title={
                            isSelf
                              ? "Akun yang sedang aktif digunakan tidak dapat dinonaktifkan"
                              : "Klik untuk mengubah status aktif akun"
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                            isSelf
                              ? "opacity-60 cursor-not-allowed"
                              : "cursor-pointer"
                          } ${
                            u.aktif
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
                              : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {u.aktif ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Ubah profil, hak akses, atau kata sandi akun ini"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 border border-slate-200/80 dark:border-slate-700 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Edit3 className="w-3 h-3 shrink-0" />
                            <span>Ubah</span>
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeletingUser(u)}
                            title={
                              isSelf
                                ? "Akun yang sedang digunakan tidak dapat dihapus"
                                : "Hapus akun ini secara permanen"
                            }
                            className={`p-1.5 rounded transition-colors ${
                              isSelf
                                ? "text-slate-300 dark:text-slate-700 opacity-40 cursor-not-allowed"
                                : "text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Akun */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Ubah Akun @{editingUser.username}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Nama Pengguna
                </label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => {
                    setEditUsername(e.target.value);
                    if (editErrors.username) {
                      setEditErrors((prev) => ({ ...prev, username: false }));
                    }
                  }}
                  className={`w-full h-9 rounded-md px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none transition-colors border ${
                    editErrors.username
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Nama Lengkap / Satker
                </label>
                <input
                  type="text"
                  value={editNamaLengkap}
                  onChange={(e) => {
                    setEditNamaLengkap(e.target.value);
                    if (editErrors.namaLengkap) {
                      setEditErrors((prev) => ({ ...prev, namaLengkap: false }));
                    }
                  }}
                  className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none transition-colors border ${
                    editErrors.namaLengkap
                      ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Hak Akses
                </label>
                <CustomSelect
                  size="md"
                  value={editRole}
                  disabled={editingUser.id === currentUserId}
                  onChange={(val) => setEditRole(val as UserRole)}
                  options={[
                    { value: "admin", label: "Admin" },
                    { value: "super_admin", label: "Super Admin" },
                  ]}
                />
                {editingUser.id === currentUserId && (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">
                    Hak akses akun Anda sendiri dikunci sebagai Super Admin agar
                    tidak kehilangan akses pengelola.
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ganti Kata Sandi (Opsional)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowEditPass((p) => !p)}
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {showEditPass ? (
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

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Kata Sandi Baru (Kosongkan jika tidak diubah)
                  </label>
                  <input
                    type={showEditPass ? "text" : "password"}
                    value={editNewPassword}
                    onChange={(e) => {
                      setEditNewPassword(e.target.value);
                      if (editErrors.newPassword) {
                        setEditErrors((prev) => ({
                          ...prev,
                          newPassword: false,
                        }));
                      }
                    }}
                    placeholder="Ketik kata sandi baru min. 6 karakter"
                    className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none transition-colors border ${
                      editErrors.newPassword
                        ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Ulangi Kata Sandi Baru
                  </label>
                  <input
                    type={showEditPass ? "text" : "password"}
                    value={editConfirmPassword}
                    onChange={(e) => {
                      setEditConfirmPassword(e.target.value);
                      if (editErrors.confirmPassword) {
                        setEditErrors((prev) => ({
                          ...prev,
                          confirmPassword: false,
                        }));
                      }
                    }}
                    placeholder="Ketik ulang kata sandi baru"
                    className={`w-full h-9 rounded-md px-3 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none transition-colors border ${
                      editErrors.confirmPassword || isEditPassMismatch
                        ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                    }`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus Akun */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Hapus Akun Pengguna?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Apakah Anda yakin ingin menghapus akun{" "}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {deletingUser.nama_lengkap} (@{deletingUser.username})
                  </strong>{" "}
                  secara permanen? Pengguna ini tidak akan bisa masuk ke sistem lagi.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
