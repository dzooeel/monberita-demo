"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Trash2,
  Calendar,
  Search,
  Activity,
  Bot,
  UserCheck,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

type UserRole = "super_admin" | "admin";

type ScheduleConfig = {
  frekuensi: string;
  waktuEksekusi: string;
  modeRentang?: "H-1" | "MANUAL";
  dariTanggal: string;
  sampaiTanggal: string;
  maxBerita: string;
  schedulerAktif: boolean;
  lastRunSlot?: string;
  lastRunStatus?: string;
};

type CrawlLogItem = {
  id: number;
  db_key: string;
  sektor: string;
  trigger_type: string;
  started_at_wib: string;
  finished_at_wib: string;
  duration_sec: number;
  dari_tanggal: string;
  sampai_tanggal: string;
  max_berita: string;
  status: "Running" | "Berhasil" | "Gagal";
  berita_didapat: number;
  message: string;
};

type ConfirmDeleteModalState =
  | {
      open: true;
      mode: "single";
      log: CrawlLogItem;
    }
  | {
      open: true;
      mode: "selected";
      ids: number[];
    }
  | {
      open: true;
      mode: "all";
      totalCount: number;
    }
  | { open: false };

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const DB_CARDS: {
  key: string;
  title: string;
  subtitle: string;
  accentBorder: string;
}[] = [
  {
    key: "ALL",
    title: "Semua DB",
    subtitle: "Berdasarkan Semua Sektor",
    accentBorder: "border-t-slate-700 dark:border-t-slate-400",
  },
  {
    key: "Ketenagakerjaan",
    title: "Ketenagakerjaan",
    subtitle: "17 Sektor Lapangan Usaha",
    accentBorder: "border-t-blue-600",
  },
  {
    key: "Kemiskinan",
    title: "Kemiskinan",
    subtitle: "Indikator Kemiskinan",
    accentBorder: "border-t-indigo-600",
  },
  {
    key: "Ketimpangan",
    title: "Ketimpangan",
    subtitle: "Gini Ratio & Kesenjangan",
    accentBorder: "border-t-violet-600",
  },
  {
    key: "IDI",
    title: "IDI",
    subtitle: "Indeks Demokrasi Indonesia",
    accentBorder: "border-t-cyan-600",
  },
];

const DB_BADGE_MAP: Record<string, string> = {
  ALL: "bg-slate-200/90 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600",
  Ketenagakerjaan:
    "bg-blue-100/90 text-blue-800 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/80",
  Kemiskinan:
    "bg-indigo-100/90 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/80",
  Ketimpangan:
    "bg-violet-100/90 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/80",
  IDI: "bg-cyan-100/90 text-cyan-800 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800/80",
};

function CustomCheckbox({
  checked,
  disabled,
  onChange,
  title,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      title={title}
      className={`w-4 h-4 rounded flex items-center justify-center border transition-all cursor-pointer mx-auto ${
        disabled
          ? "opacity-35 pointer-events-none bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
          : checked
          ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
          : "bg-white dark:bg-slate-800/90 border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-blue-400"
      }`}
    >
      {checked && <Check className="w-3 h-3 stroke-[3]" />}
    </button>
  );
}

export default function CrawlHistoryPage() {
  const [role, setRole] = useState<UserRole>("admin");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedRole = localStorage.getItem("monberita_user_role");
        if (savedRole === "admin" || savedRole === "super_admin") {
          setRole(savedRole);
        }
      } catch {}
    });
    const onRoleChange = (e: Event) => {
      const nextRole = (e as CustomEvent).detail;
      if (nextRole === "admin" || nextRole === "super_admin") {
        setRole(nextRole);
      }
    };
    window.addEventListener("monberita_role_changed", onRoleChange);
    return () => {
      active = false;
      window.removeEventListener("monberita_role_changed", onRoleChange);
    };
  }, []);
  const isSuperAdmin = role === "super_admin";

  const [schedules, setSchedules] = useState<Record<string, ScheduleConfig>>({});
  const [activeJobs, setActiveJobs] = useState<string[]>([]);
  const [serverClock, setServerClock] = useState<string>("");
  const [logs, setLogs] = useState<CrawlLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [deleting, setDeleting] = useState<boolean>(false);

  const [selectedDBFilter, setSelectedDBFilter] = useState<string>("SEMUA");
  const [statusFilter, setStatusFilter] = useState<string>("SEMUA");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const [selectedLogIds, setSelectedLogIds] = useState<number[]>([]);
  const [confirmModal, setConfirmModal] = useState<ConfirmDeleteModalState>({
    open: false,
  });

  const [toastMsg, setToastMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (toastMsg && !deleting) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToastMsg(null), 3500);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [toastMsg, deleting]);

  const fetchAllData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [schedRes, logsRes] = await Promise.all([
        fetch("/api/scheduler", { cache: "no-store" }),
        fetch("/api/crawl-logs?limit=200", { cache: "no-store" }),
      ]);

      if (schedRes.ok) {
        const schedJson = await schedRes.json();
        if (schedJson.success) {
          setSchedules(schedJson.schedules || {});
          setActiveJobs(schedJson.activeJobs || []);
          if (schedJson.serverTimeWIB) {
            setServerClock(
              `${schedJson.serverTimeWIB.dateISO} ${schedJson.serverTimeWIB.timeHHMM} WIB`
            );
          }
        }
      }

      if (logsRes.ok) {
        const logsJson = await logsRes.json();
        if (logsJson.success) {
          const incomingLogs: CrawlLogItem[] = logsJson.logs || [];
          setLogs(incomingLogs);
          const validIds = new Set(incomingLogs.map((l) => l.id));
          setSelectedLogIds((prev) => prev.filter((id) => validIds.has(id)));
        }
      }
    } catch (err: unknown) {
      if (!silent) {
        setToastMsg({
          type: "err",
          text:
            err instanceof Error
              ? err.message
              : "Gagal memuat data status & riwayat penarikan.",
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchAllData(false);
      }
    });
    const interval = setInterval(() => {
      fetchAllData(true);
    }, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [fetchAllData]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return logs.filter((item) => {
      const matchDB =
        selectedDBFilter === "SEMUA" || item.db_key === selectedDBFilter;
      const matchStatus =
        statusFilter === "SEMUA" || item.status === statusFilter;
      const matchSearch =
        !q ||
        item.db_key.toLowerCase().includes(q) ||
        item.sektor.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.trigger_type.toLowerCase().includes(q) ||
        item.started_at_wib.toLowerCase().includes(q);
      return matchDB && matchStatus && matchSearch;
    });
  }, [logs, selectedDBFilter, statusFilter, searchQuery]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

  const getPageNumbers = (): (number | string)[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [1];
    if (safeCurrentPage > 3) pages.push("...");
    const start = Math.max(2, safeCurrentPage - 1);
    const end = Math.min(totalPages - 1, safeCurrentPage + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (safeCurrentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  };

  const selectablePageLogs = useMemo(
    () => paginatedLogs.filter((l) => l.status !== "Running"),
    [paginatedLogs]
  );

  const isAllPageSelected =
    selectablePageLogs.length > 0 &&
    selectablePageLogs.every((l) => selectedLogIds.includes(l.id));

  const toggleSelectAllPage = () => {
    if (isAllPageSelected) {
      const pageIdSet = new Set(selectablePageLogs.map((l) => l.id));
      setSelectedLogIds((prev) => prev.filter((id) => !pageIdSet.has(id)));
    } else {
      const nextSet = new Set([
        ...selectedLogIds,
        ...selectablePageLogs.map((l) => l.id),
      ]);
      setSelectedLogIds(Array.from(nextSet));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedLogIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const executeConfirmedDelete = async () => {
    if (!confirmModal.open || !isSuperAdmin) return;
    setDeleting(true);
    setToastMsg(null);

    try {
      let url = "/api/crawl-logs";
      if (confirmModal.mode === "single") {
        url = `/api/crawl-logs?id=${confirmModal.log.id}`;
      } else if (confirmModal.mode === "selected") {
        url = `/api/crawl-logs?ids=${confirmModal.ids.join(",")}`;
      }

      const res = await fetch(url, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menghapus riwayat penarikan.");
      }

      if (confirmModal.mode === "single") {
        setSelectedLogIds((prev) =>
          prev.filter((id) => id !== confirmModal.log.id)
        );
      } else {
        setSelectedLogIds([]);
      }

      setConfirmModal({ open: false });
      setToastMsg({ type: "ok", text: json.message });
      await fetchAllData(true);
    } catch (err: unknown) {
      setToastMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menghapus riwayat penarikan.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const summaryStats = useMemo(() => {
    const totalRun = logs.length;
    const totalSuccess = logs.filter((l) => l.status === "Berhasil").length;
    const totalFailed = logs.filter((l) => l.status === "Gagal").length;
    const totalNewsSaved = logs.reduce(
      (acc, l) => acc + (Number(l.berita_didapat) || 0),
      0
    );
    return { totalRun, totalSuccess, totalFailed, totalNewsSaved };
  }, [logs]);

  const formatToDDMMYYYY = (iso: string) => {
    if (!iso) return "-";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const formatCompactFinishTime = (startStr: string, finishStr: string) => {
    if (!finishStr || finishStr === "-") return "-";
    const startParts = startStr.split(" ");
    const finishParts = finishStr.split(" ");
    if (
      startParts.length === 2 &&
      finishParts.length === 2 &&
      startParts[0] === finishParts[0]
    ) {
      return finishParts[1];
    }
    return finishStr;
  };

  return (
    <div className="space-y-5 w-full min-w-0 relative">
      {/* Notifikasi Status */}
      {(deleting || toastMsg !== null) && (
        <div className="fixed top-13 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center px-4 w-max max-w-[90vw]">
          {deleting ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400 border border-blue-200/90 dark:border-blue-800/80 shadow-md backdrop-blur-md">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Menghapus catatan riwayat...</span>
            </div>
          ) : toastMsg ? (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-md backdrop-blur-md ${
                toastMsg.type === "ok"
                  ? "bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/80"
                  : "bg-rose-50/95 dark:bg-rose-950/90 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/80"
              }`}
            >
              {toastMsg.type === "ok" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              )}
              <span className="truncate max-w-[75vw]">{toastMsg.text}</span>
            </div>
          ) : null}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Status &amp; Riwayat Penarikan Berita</span>
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Activity className="w-3 h-3" />
              Pembaruan Otomatis
            </span>
            {serverClock && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                <Clock className="w-3 h-3 text-blue-600" />
                {serverClock}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Pantau jadwal otomatis &amp; riwayat hasil penarikan berita dari seluruh tema.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Total Berita Diperoleh:
            </span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {summaryStats.totalNewsSaved.toLocaleString("id-ID")}
            </strong>
          </div>

          <button
            type="button"
            onClick={() => fetchAllData(false)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Status Jadwal Penarikan */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
        {DB_CARDS.map((card) => {
          const cfg = schedules[card.key];
          const isManual =
            !cfg || cfg.frekuensi === "Hanya Eksekusi Manual";
          const isSchedulerActive = Boolean(cfg && cfg.schedulerAktif && !isManual);
          const isRunningNow =
            activeJobs.includes(card.key) ||
            Boolean(
              cfg?.lastRunStatus?.toLowerCase().includes("sedang menjalankan")
            );
          const statusText =
            cfg?.lastRunStatus || "Belum ada aktivitas terjadwal";

          return (
            <div
              key={card.key}
              className={`bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 border-t-4 ${card.accentBorder} rounded-lg p-4 shadow-xs flex flex-col justify-between space-y-3`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {card.title}
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                      {card.subtitle}
                    </p>
                  </div>

                  {isRunningNow ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Menarik...
                    </span>
                  ) : isSchedulerActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Aktif
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0">
                      Manual / Nonaktif
                    </span>
                  )}
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/70 rounded-md p-2.5 border border-slate-100 dark:border-slate-700/60 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-400 shrink-0">Frekuensi:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {cfg?.frekuensi || "Hanya Eksekusi Manual"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-400 shrink-0">Jam WIB:</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400 truncate">
                      {isSchedulerActive ? cfg?.waktuEksekusi || "-" : "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-400 shrink-0">Periode:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                      {cfg?.modeRentang === "H-1" ||
                      cfg?.dariTanggal === "H-1"
                        ? "Otomatis H-1 (Kemarin)"
                        : cfg?.dariTanggal
                        ? `${formatToDDMMYYYY(cfg.dariTanggal)}`
                        : "Otomatis H-1"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-400 shrink-0">Maks. Berita:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {cfg?.maxBerita === "-"
                        ? "Tak Terbatas"
                        : `${cfg?.maxBerita || "15"} berita`}
                    </span>
                  </div>
                </div>
              </div>

              <div
                title={statusText}
                className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed min-h-[34px] line-clamp-2"
              >
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Status Terakhir:{" "}
                </span>
                {statusText}
              </div>
            </div>
          );
        })}
      </div>

      {/* Riwayat Penarikan */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-bold tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              Riwayat Penarikan Berita
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
              {summaryStats.totalSuccess.toLocaleString("id-ID")} Berhasil
            </span>
            {summaryStats.totalFailed > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                {summaryStats.totalFailed.toLocaleString("id-ID")} Gagal
              </span>
            )}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <CustomSelect
              size="sm"
              prefix="DB:"
              value={selectedDBFilter}
              onChange={(val) => {
                setSelectedDBFilter(val);
                setCurrentPage(1);
              }}
              className="w-[180px]"
              menuMinWidth={240}
              options={[
                { value: "SEMUA", label: "Semua DB" },
                {
                  value: "Ketenagakerjaan",
                  label: "Ketenagakerjaan dan Pengangguran",
                },
                { value: "Kemiskinan", label: "Kemiskinan" },
                { value: "Ketimpangan", label: "Ketimpangan dan Kesenjangan" },
                { value: "IDI", label: "IDI (Indeks Demokrasi Indonesia)" },
              ]}
            />

            <CustomSelect
              size="sm"
              prefix="Status:"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
              className="w-[148px]"
              options={[
                { value: "SEMUA", label: "Semua" },
                { value: "Berhasil", label: "Berhasil" },
                { value: "Gagal", label: "Gagal" },
                { value: "Running", label: "Sedang Berjalan" },
              ]}
            />

            <div className="relative h-8">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari riwayat / sektor..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 w-36"
              />
            </div>

            {isSuperAdmin && selectedLogIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({
                    open: true,
                    mode: "selected",
                    ids: selectedLogIds,
                  })
                }
                disabled={deleting}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Terpilih ({selectedLogIds.length})
              </button>
            )}

            {isSuperAdmin && logs.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({
                    open: true,
                    mode: "all",
                    totalCount: logs.filter((l) => l.status !== "Running")
                      .length,
                  })
                }
                disabled={deleting}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Bersihkan Semua
              </button>
            )}
          </div>
        </div>

        <div className="w-full">
          <table className="w-full table-fixed text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                {isSuperAdmin && (
                  <th className="py-2.5 px-2 text-center w-[36px]">
                    <CustomCheckbox
                      checked={isAllPageSelected}
                      disabled={selectablePageLogs.length === 0}
                      onChange={toggleSelectAllPage}
                      title="Pilih semua riwayat di halaman ini"
                    />
                  </th>
                )}
                <th className="py-2.5 px-2 text-center w-[38px]">No.</th>
                <th className="py-2.5 px-2.5 w-[135px]">
                  Tema &amp; Cakupan
                </th>
                <th className="py-2.5 px-2.5 w-[115px]">Metode Pemicu</th>
                <th className="py-2.5 px-2.5 w-[150px]">
                  Waktu Eksekusi (WIB)
                </th>
                <th className="py-2.5 px-2.5 w-[170px]">Parameter Tanggal</th>
                <th className="py-2.5 px-2 text-center w-[95px]">Status</th>
                <th className="py-2.5 px-2 text-center w-[105px]">
                  Berita Diperoleh
                </th>
                <th className="py-2.5 px-3">Keterangan / Ringkasan Hasil</th>
                {isSuperAdmin && (
                  <th className="py-2.5 px-2 text-center w-[46px]">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {loading && (
                <tr>
                  <td
                    colSpan={isSuperAdmin ? 10 : 8}
                    className="py-12 text-center text-slate-500"
                  >
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Memuat riwayat penarikan berita...</span>
                    </div>
                  </td>
                </tr>
              )}

              {!loading &&
                paginatedLogs.map((log, idx) => {
                  const isChecked = selectedLogIds.includes(log.id);
                  const isRunning = log.status === "Running";
                  const rowNo = startIndex + idx + 1;

                  return (
                    <tr
                      key={log.id}
                      className={`transition-colors align-top ${
                        isChecked
                          ? "bg-blue-50/60 dark:bg-blue-950/30"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      {isSuperAdmin && (
                        <td className="py-2.5 px-2 text-center">
                          <CustomCheckbox
                            checked={isChecked}
                            disabled={isRunning}
                            onChange={() => toggleSelectOne(log.id)}
                            title={
                              isRunning
                                ? "Riwayat yang sedang berjalan tidak dapat dihapus"
                                : "Pilih baris ini"
                            }
                          />
                        </td>
                      )}

                      <td className="py-2.5 px-2 text-center font-medium text-[11px] text-slate-500">
                        {rowNo}
                      </td>

                      <td className="py-2.5 px-2.5 space-y-0.5 truncate">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            DB_BADGE_MAP[log.db_key] || DB_BADGE_MAP.ALL
                          }`}
                        >
                          {log.db_key === "ALL" ? "Semua DB" : log.db_key}
                        </span>
                        <div
                          className="text-[10px] text-slate-500 dark:text-slate-400 truncate"
                          title={log.sektor || "SEMUA"}
                        >
                          Sektor: <strong>{log.sektor || "SEMUA"}</strong>
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5">
                        {log.trigger_type.includes("Otomatis") ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800 whitespace-nowrap">
                            <Bot className="w-3 h-3 shrink-0" />
                            Otomatis
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800 whitespace-nowrap">
                            <UserCheck className="w-3 h-3 shrink-0" />
                            Manual
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-2.5 font-medium text-[11px] text-slate-700 dark:text-slate-200 space-y-0.5">
                        <div className="truncate">{log.started_at_wib}</div>
                        <div className="text-[10px] font-normal text-slate-400 dark:text-slate-500 truncate">
                          Selesai:{" "}
                          {formatCompactFinishTime(
                            log.started_at_wib,
                            log.finished_at_wib
                          )}{" "}
                          {log.duration_sec > 0 && `(${log.duration_sec}d)`}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-[11px] text-slate-700 dark:text-slate-200 space-y-0.5">
                        <div className="flex items-center gap-1 font-medium whitespace-nowrap">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {formatToDDMMYYYY(log.dari_tanggal)} –{" "}
                            {formatToDDMMYYYY(log.sampai_tanggal)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Maks:{" "}
                          <strong className="text-slate-600 dark:text-slate-300">
                            {log.max_berita === "-"
                              ? "Tak Terbatas"
                              : `${log.max_berita} berita`}
                          </strong>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        {log.status === "Running" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800 whitespace-nowrap">
                            <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
                            Berjalan...
                          </span>
                        ) : log.status === "Berhasil" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800 whitespace-nowrap">
                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                            Berhasil
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800 whitespace-nowrap">
                            <AlertCircle className="w-2.5 h-2.5 shrink-0" />
                            Gagal
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${
                            log.berita_didapat > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
                              : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                          }`}
                        >
                          +{log.berita_didapat.toLocaleString("id-ID")} Berita
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                        {log.message}
                      </td>

                      {isSuperAdmin && (
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() =>
                              setConfirmModal({
                                open: true,
                                mode: "single",
                                log,
                              })
                            }
                            title="Hapus baris riwayat ini"
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                          >
                            <Trash2 className="w-3.5 h-3.5 mx-auto" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}

              {!loading && paginatedLogs.length === 0 && (
                <tr>
                  <td
                    colSpan={isSuperAdmin ? 10 : 8}
                    className="py-12 text-center text-slate-400"
                  >
                    Belum ada riwayat penarikan berita yang tercatat. Silakan
                    jalankan penarikan manual atau tunggu jadwal otomatis.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span>Tampilkan</span>
              <CustomSelect
                size="xs"
                value={String(itemsPerPage)}
                onChange={(val) => {
                  setItemsPerPage(Number(val));
                  setCurrentPage(1);
                }}
                className="w-[64px]"
                menuMinWidth={76}
                buttonClassName="bg-white dark:bg-slate-800"
                options={PAGE_SIZE_OPTIONS.map((size) => ({
                  value: String(size),
                  label: String(size),
                }))}
              />
              <span>data</span>
            </div>
            <span className="text-slate-400 dark:text-slate-500">|</span>
            <span>
              Menampilkan{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {(totalItems === 0 ? 0 : startIndex + 1).toLocaleString("id-ID")}
              </strong>{" "}
              –{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {endIndex.toLocaleString("id-ID")}
              </strong>{" "}
              dari{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {totalItems.toLocaleString("id-ID")}
              </strong>{" "}
              riwayat
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage <= 1 || loading}
              title="Halaman Sebelumnya"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {getPageNumbers().map((page, idx) =>
              page === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 py-1 text-slate-400 select-none"
                >
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(Number(page))}
                  disabled={loading}
                  className={`min-w-[28px] h-7 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    safeCurrentPage === page
                      ? "bg-blue-600 text-white border border-blue-600 shadow-2xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  {page}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              disabled={safeCurrentPage >= totalPages || loading}
              title="Halaman Berikutnya"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Hapus Log */}
      {isSuperAdmin && confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {confirmModal.mode === "single" &&
                    "Hapus Catatan Riwayat?"}
                  {confirmModal.mode === "selected" &&
                    `Hapus ${confirmModal.ids.length} Riwayat Terpilih?`}
                  {confirmModal.mode === "all" &&
                    "Bersihkan Seluruh Riwayat?"}
                </h3>

                {confirmModal.mode === "single" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Apakah Anda yakin ingin menghapus catatan riwayat penarikan{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      {confirmModal.log.db_key === "ALL"
                        ? "Semua DB"
                        : confirmModal.log.db_key}
                    </strong>{" "}
                    pada waktu{" "}
                    <strong className="font-semibold">
                      {confirmModal.log.started_at_wib} WIB
                    </strong>{" "}
                    secara permanen?
                  </p>
                )}

                {confirmModal.mode === "selected" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tindakan ini khusus <strong>Super Admin</strong>. Sebanyak{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      {confirmModal.ids.length} baris riwayat yang Anda centang
                    </strong>{" "}
                    akan dihapus secara permanen. Lanjutkan?
                  </p>
                )}

                {confirmModal.mode === "all" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tindakan ini khusus <strong>Super Admin</strong>. Seluruh{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      {confirmModal.totalCount} catatan riwayat
                    </strong>{" "}
                    yang sudah selesai akan dibersihkan secara permanen. Lanjutkan?
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmModal({ open: false })}
                disabled={deleting}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeConfirmedDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {confirmModal.mode === "all"
                  ? "Ya, Bersihkan Semua"
                  : confirmModal.mode === "selected"
                  ? `Ya, Hapus (${confirmModal.ids.length}) Catatan`
                  : "Ya, Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
