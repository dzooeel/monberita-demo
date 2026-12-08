"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Newspaper,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  ExternalLink,
  AlertCircle,
  Loader2,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

const STORAGE_KEY_TEMA = "monberita_selected_tema";

type OverviewSummary = {
  totalBerita: number;
  totalRelevan: number;
  totalTidakRelevan: number;
  sudahDiverifikasi: number;
  belumDiverifikasi: number;
  totalSektor: number;
};

type SectorStat = {
  sektor: string;
  total: number;
  verified: number;
  unverified: number;
  relevan: number;
};

type ImpactStat = {
  label: string;
  peningkatan: number;
  penurunan: number;
  tetap: number;
};

type VerifierStat = {
  username: string;
  namaLengkap: string;
  relevan: number;
  tidakRelevan: number;
  total: number;
};

type RecentNewsItem = {
  tema?: string;
  sektor: string;
  judulBerita: string;
  sumberBerita: string;
  tanggalBerita: string;
  relevansi: string;
  verifikator: string;
  tanggalVerifikasi: string;
  isVerified: boolean;
};

export default function OverviewPage() {
  const [selectedTema, setSelectedTema] = useState("Ketenagakerjaan");
  const [isHydrated, setIsHydrated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [summary, setSummary] = useState<OverviewSummary>({
    totalBerita: 0,
    totalRelevan: 0,
    totalTidakRelevan: 0,
    sudahDiverifikasi: 0,
    belumDiverifikasi: 0,
    totalSektor: 0,
  });
  const [sectorStats, setSectorStats] = useState<SectorStat[]>([]);
  const [impactStats, setImpactStats] = useState<ImpactStat[]>([]);
  const [verifierStatsTema, setVerifierStatsTema] = useState<VerifierStat[]>([]);
  const [verifierStatsAll, setVerifierStatsAll] = useState<VerifierStat[]>([]);
  const [verifierScope, setVerifierScope] = useState<"all" | "tema">("all");
  const [recentNews, setRecentNews] = useState<RecentNewsItem[]>([]);

  // Sinkronkan tema terakhir dari localStorage setelah mount.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedTema = localStorage.getItem(STORAGE_KEY_TEMA);
        if (
          savedTema &&
          ["Ketenagakerjaan", "Kemiskinan", "Ketimpangan", "IDI"].includes(
            savedTema
          )
        ) {
          setSelectedTema(savedTema);
        }
      } catch {}
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleTemaChange = (newTema: string) => {
    setSelectedTema(newTema);
    try {
      localStorage.setItem(STORAGE_KEY_TEMA, newTema);
    } catch { }
  };

  const fetchOverview = useCallback(async (tema: string, forceRefresh = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const refreshParam = forceRefresh ? "&refresh=1" : "";
      const res = await fetch(
        `/api/sheets?mode=overview&tema=${encodeURIComponent(tema)}${refreshParam}`,
        { cache: "no-store" }
      );
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(
          json.error || "Gagal memuat ringkasan data berita"
        );
      }

      setSummary(json.summary);
      setSectorStats(json.sectorStats || []);
      setImpactStats(json.impactStats || []);
      setVerifierStatsTema(json.verifierStatsTema || []);
      setVerifierStatsAll(json.verifierStatsAll || []);
      setRecentNews(json.recentNews || []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat data ringkasan"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchOverview(selectedTema, false);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedTema, isHydrated, fetchOverview]);

  const verifPercentage =
    summary.totalBerita > 0
      ? Math.round((summary.sudahDiverifikasi / summary.totalBerita) * 100)
      : 0;

  const relevanPercentage =
    summary.totalBerita > 0
      ? Math.round((summary.totalRelevan / summary.totalBerita) * 100)
      : 0;

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header & Pilih Tema */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Data Berita {selectedTema}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ringkasan distribusi pemberitaan, capaian verifikasi, dan arah dampak indikator
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <CustomSelect
            size="sm"
            prefix="DB:"
            value={selectedTema}
            onChange={(val) => handleTemaChange(val)}
            className="w-[240px]"
            options={[
              {
                value: "Ketenagakerjaan",
                label: "Ketenagakerjaan dan Pengangguran",
              },
              { value: "Kemiskinan", label: "Kemiskinan" },
              { value: "Ketimpangan", label: "Ketimpangan dan Kesenjangan" },
              { value: "IDI", label: "IDI (Indeks Demokrasi Indonesia)" },
            ]}
          />

          <button
            type="button"
            onClick={() => fetchOverview(selectedTema, true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 rounded-lg p-4 flex items-center gap-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Berita Terkumpul
            </span>
            <div className="p-2 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Newspaper className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {loading ? "..." : summary.totalBerita.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
              dari {summary.totalSektor} sektor
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Berita Relevan
            </span>
            <div className="p-2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Filter className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {loading ? "..." : summary.totalRelevan.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
              ({relevanPercentage}% relevan)
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sudah Diverifikasi
            </span>
            <div className="p-2 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {loading
                ? "..."
                : summary.sudahDiverifikasi.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              ({verifPercentage}% selesai)
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Belum Diverifikasi
            </span>
            <div className="p-2 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {loading
                ? "..."
                : summary.belumDiverifikasi.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
              menunggu verifikator
            </span>
          </div>
        </div>
      </div>

      {/* Distribusi Sektor & Dampak Indikator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Distribusi Berita per Sektor Lapangan Usaha
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan total berita dan status verifikasi tiap lapangan usaha
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Memuat distribusi data per sektor...</span>
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
              {sectorStats.map((sec) => {
                const barWidth =
                  sec.total > 0
                    ? Math.min(100, Math.round((sec.verified / sec.total) * 100))
                    : 0;

                return (
                  <div key={sec.sektor} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[70%]">
                        {sec.sektor}
                      </span>
                      <div className="flex items-center gap-2 text-[11px] shrink-0">
                        <span
                          className={`font-medium ${sec.verified > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-400 dark:text-slate-400"
                            }`}
                        >
                          {sec.verified.toLocaleString("id-ID")} terverifikasi
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                          |
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {sec.total.toLocaleString("id-ID")} berita
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200/80 dark:bg-slate-700/80 ring-1 ring-inset ring-slate-300/60 dark:ring-slate-600/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Rekapitulasi Dampak Indikator
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Analisis arah sentimen dari seluruh berita yang berstatus relevan
            </p>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Menghitung dampak indikator...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {impactStats.map((imp) => (
                <div
                  key={imp.label}
                  className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {imp.label}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                      <TrendingUp className="w-3 h-3" />
                      {imp.peningkatan.toLocaleString("id-ID")}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400">
                      <TrendingDown className="w-3 h-3" />
                      {imp.penurunan.toLocaleString("id-ID")}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      <Minus className="w-3 h-3" />
                      {imp.tetap.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rekap Progres Verifikator */}
      {(() => {
        const activeVerifierList =
          verifierScope === "tema" ? verifierStatsTema : verifierStatsAll;
        const verifierGrandTotal = activeVerifierList.reduce(
          (sum, v) => sum + v.total,
          0
        );
        const verifierMaxTotal = Math.max(
          1,
          ...activeVerifierList.map((v) => v.total)
        );
        const activeAdminCount = activeVerifierList.filter(
          (v) => v.total > 0
        ).length;

        return (
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Rekap Progres Verifikator
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800">
                    {verifierScope === "all" ? "Semua Tema" : selectedTema}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Capaian verifikasi tim •{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {verifierGrandTotal.toLocaleString("id-ID")} berita
                  </strong>{" "}
                  ({activeAdminCount} dari {activeVerifierList.length} Admin aktif)
                </p>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setVerifierScope("all")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${verifierScope === "all"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                >
                  Semua Tema
                </button>
                <button
                  type="button"
                  onClick={() => setVerifierScope("tema")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${verifierScope === "tema"
                      ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                >
                  Ikuti Tema
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-4 w-10 text-center">#</th>
                    <th className="py-2.5 px-4">Nama Admin</th>
                    <th className="py-2.5 px-4 text-right w-28">Relevan</th>
                    <th className="py-2.5 px-4 text-right w-32">Tdk Relevan</th>
                    <th className="py-2.5 px-4 text-right w-24">Total</th>
                    <th className="py-2.5 px-4 w-48">Proporsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
                  {loading && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-4 text-center text-slate-400"
                      >
                        <div className="inline-flex items-center gap-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          <span>Menghitung capaian verifikator...</span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    activeVerifierList.map((v, idx) => {
                      const shareRaw =
                        verifierGrandTotal > 0
                          ? (v.total / verifierGrandTotal) * 100
                          : 0;
                      const shareLabel =
                        v.total > 0 && shareRaw < 1
                          ? "<1%"
                          : `${Math.round(shareRaw)}%`;
                      const barPct =
                        v.total > 0
                          ? Math.max(
                            4,
                            Math.round((v.total / verifierMaxTotal) * 100)
                          )
                          : 0;

                      return (
                        <tr
                          key={v.username || idx}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${v.total === 0 ? "opacity-65" : ""
                            }`}
                        >
                          <td className="py-2.5 px-4 text-center font-medium tabular-nums text-slate-500 dark:text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {v.namaLengkap}
                            </span>{" "}
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              @{v.username}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                            {v.relevan.toLocaleString("id-ID")}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                            {v.tidakRelevan.toLocaleString("id-ID")}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-bold text-slate-900 dark:text-slate-100">
                            {v.total.toLocaleString("id-ID")}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700/80 ring-1 ring-inset ring-slate-300/60 dark:ring-slate-600/70 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-500"
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 w-9 text-right">
                                {shareLabel}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {!loading && activeVerifierList.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-4 text-center text-slate-400"
                      >
                        Belum ada akun Admin terdaftar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Cuplikan Berita Terbaru */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Cuplikan Berita Lintas Sektor
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Sampel berita terbaru dari berbagai kategori sektor
            </p>
          </div>
          <Link
            href="/verifications"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Lihat Semua &amp; Verifikasi &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-4">Sektor / Indikator</th>
                <th className="py-3 px-4">Judul Berita</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Status Verifikasi</th>
                <th className="py-3 px-4 text-right">Tautan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {!loading &&
                recentNews.map((item, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {item.sektor}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 max-w-md truncate">
                      {item.judulBerita}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {item.tanggalBerita}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Terverifikasi ({item.verifikator})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold">
                          <Clock className="w-3 h-3" />
                          Belum Diverifikasi
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {/^https?:\/\//i.test(item.sumberBerita || "") ? (
                        <a
                          href={item.sumberBerita}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                        >
                          Buka <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span
                          title={item.sumberBerita || "-"}
                          className="text-[11px] text-slate-500 dark:text-slate-400 font-medium max-w-[140px] inline-block truncate align-bottom"
                        >
                          {item.sumberBerita || "-"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

              {!loading && recentNews.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Belum ada berita yang terkumpul pada tema ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
