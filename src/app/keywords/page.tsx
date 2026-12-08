"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Play,
  Plus,
  Search,
  Trash2,
  Power,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Info,
  RotateCcw,
  RefreshCw,
  X,
  AlertTriangle,
  Check,
  DatabaseBackup,
  BookmarkCheck,
  History,
  Layers,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";
import CustomDatePicker from "@/components/CustomDatePicker";
import CustomCheckbox from "@/components/CustomCheckbox";
import {
  TemaKey,
  TabSelection,
  KeywordItem,
  WilayahItem,
  WilayahKategori,
  WILAYAH_KATEGORI_LIST,
  SEKTOR_OPTIONS_BY_TEMA,
  CATATAN_METODOLOGI_TEMA,
} from "@/data/keywordsData";

type UserRole = "super_admin" | "admin";

type BaselineInfo = {
  exists: boolean;
  keywordCount: number;
  wilayahCount: number;
  savedBy: string;
  savedAtWib: string;
};

type BaselineActionType =
  | "save_baseline"
  | "restore_baseline"
  | "restore_default_merge"
  | "reset";

const STORAGE_KEY_KW_DB = "monberita_kw_selected_db";
const getKwSektorStorageKey = (db: string) => `monberita_kw_sektor_${db}`;

type ScheduleConfig = {
  frekuensi: string;
  waktuEksekusi: string;
  dariTanggal: string;
  sampaiTanggal: string;
  maxBerita: string;
  schedulerAktif: boolean;
  lastRunSlot?: string;
  lastRunStatus?: string;
};

type ConfirmModalState =
  | {
      open: true;
      mode: "single_term";
      rowId: string;
      sektor: string;
      subKategori: string;
      termToDelete: string;
      currentTerms: string[];
    }
  | {
      open: true;
      mode: "entire_group";
      rowId: string;
      sektor: string;
      subKategori: string;
      totalTerms: number;
    }
  | {
      open: true;
      mode: "delete_wilayah";
      wilayahId: string;
      namaWilayah: string;
      kategori: string;
    }
  | {
      open: true;
      mode: "reset_database";
    }
  | { open: false };

const TEMA_LIST: TemaKey[] = [
  "Ketenagakerjaan",
  "Kemiskinan",
  "Ketimpangan",
  "IDI",
];

const TEMA_BADGE_STYLE: Record<TemaKey, string> = {
  Ketenagakerjaan:
    "bg-blue-100/90 text-blue-800 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/80",
  Kemiskinan:
    "bg-indigo-100/90 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/80",
  Ketimpangan:
    "bg-violet-100/90 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/80",
  IDI: "bg-cyan-100/90 text-cyan-800 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800/80",
};

const FREKUENSI_OPTIONS = [
  "Hanya Eksekusi Manual",
  "Harian (1x Sehari)",
  "Harian (2x Sehari)",
  "Mingguan (Setiap Senin)",
];

export default function KeywordsPage() {
  const [role, setRole] = useState<UserRole>("admin");
  const [adminManualParams, setAdminManualParams] = useState<
    Record<
      string,
      { dariTanggal?: string; sampaiTanggal?: string; maxBerita?: string }
    >
  >({});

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

  const [selectedDB, setSelectedDB] = useState<TabSelection>("Ketenagakerjaan");
  const [selectedSektorFilter, setSelectedSektorFilter] =
    useState<string>("SEMUA");
  const [isHydrated, setIsHydrated] = useState(false);

  const [keywords, setKeywords] = useState<KeywordItem[]>([]);
  const [wilayahList, setWilayahList] = useState<WilayahItem[]>([]);
  const [loadingDB, setLoadingDB] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [savingSchedule, setSavingSchedule] = useState<boolean>(false);
  const [syncBanner, setSyncBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (syncBanner && !submitting && !savingSchedule) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setSyncBanner(null);
      }, 3500);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [syncBanner, submitting, savingSchedule]);

  const [showWilayahPanel, setShowWilayahPanel] = useState(false);
  const [activeWilayahKategori, setActiveWilayahKategori] =
    useState<WilayahKategori>("Kabupaten");
  const [newWilayahInput, setNewWilayahInput] = useState("");
  const [wilayahInputError, setWilayahInputError] = useState(false);

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    open: false,
  });

  const [baselineInfo, setBaselineInfo] = useState<BaselineInfo>({
    exists: false,
    keywordCount: 0,
    wilayahCount: 0,
    savedBy: "",
    savedAtWib: "",
  });
  const [baselineModalOpen, setBaselineModalOpen] = useState<boolean>(false);
  const [pendingBaselineAction, setPendingBaselineAction] =
    useState<BaselineActionType | null>(null);
  const [resetFactoryChecked, setResetFactoryChecked] =
    useState<boolean>(false);
  const [baselineBusy, setBaselineBusy] = useState<boolean>(false);

  const [schedules, setSchedules] = useState<
    Record<TabSelection, ScheduleConfig>
  >({
    ALL: {
      frekuensi: "Hanya Eksekusi Manual",
      waktuEksekusi: "08:00 & 18:00 WIB",
      dariTanggal: "2026-11-01",
      sampaiTanggal: "2026-11-30",
      maxBerita: "15",
      schedulerAktif: true,
    },
    Ketenagakerjaan: {
      frekuensi: "Harian (2x Sehari)",
      waktuEksekusi: "08:00 & 18:00 WIB",
      dariTanggal: "2026-11-01",
      sampaiTanggal: "2026-11-30",
      maxBerita: "15",
      schedulerAktif: true,
    },
    Kemiskinan: {
      frekuensi: "Harian (1x Sehari)",
      waktuEksekusi: "08:00 WIB",
      dariTanggal: "2026-11-01",
      sampaiTanggal: "2026-11-30",
      maxBerita: "15",
      schedulerAktif: true,
    },
    Ketimpangan: {
      frekuensi: "Hanya Eksekusi Manual",
      waktuEksekusi: "08:00 WIB",
      dariTanggal: "2026-11-01",
      sampaiTanggal: "2026-11-30",
      maxBerita: "15",
      schedulerAktif: false,
    },
    IDI: {
      frekuensi: "Hanya Eksekusi Manual",
      waktuEksekusi: "08:00 WIB",
      dariTanggal: "2026-11-01",
      sampaiTanggal: "2026-11-30",
      maxBerita: "15",
      schedulerAktif: false,
    },
  });

  const [newTemaForAll, setNewTemaForAll] = useState<TemaKey>("Ketenagakerjaan");
  const activeTargetTema: TemaKey =
    selectedDB === "ALL" ? newTemaForAll : selectedDB;

  const [newSektor, setNewSektor] = useState<string>(
    SEKTOR_OPTIONS_BY_TEMA["Ketenagakerjaan"][0]
  );
  const [newSubKategori, setNewSubKategori] = useState<string>(
    "Identitas & Kegiatan"
  );
  const [pendingChips, setPendingChips] = useState<string[]>([]);
  const [chipInputText, setChipInputText] = useState<string>("");
  const [chipInputError, setChipInputError] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCrawling, setIsCrawling] = useState<boolean>(false);
  const [crawlNotice, setCrawlNotice] = useState<string | null>(null);
  const [crawlProgress, setCrawlProgress] = useState<number>(0);
  const [crawlStatusText, setCrawlStatusText] = useState<string>("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedDB = localStorage.getItem(STORAGE_KEY_KW_DB) as TabSelection;
        if (
          savedDB &&
          ["ALL", "Ketenagakerjaan", "Kemiskinan", "Ketimpangan", "IDI"].includes(
            savedDB
          )
        ) {
          setSelectedDB(savedDB);
          const savedSek = localStorage.getItem(getKwSektorStorageKey(savedDB));
          if (savedSek) setSelectedSektorFilter(savedSek);
        }
      } catch {}
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const fetchFromServer = useCallback(async () => {
    setLoadingDB(true);
    try {
      const [kwRes, schedRes] = await Promise.all([
        fetch("/api/keywords", { cache: "no-store" }),
        fetch("/api/scheduler", { cache: "no-store" }).catch(() => null),
      ]);

      const kwJson = await kwRes.json();
      if (!kwRes.ok || !kwJson.success) {
        throw new Error(kwJson.error || "Gagal memuat data kata kunci.");
      }
      setKeywords(kwJson.data || []);
      setWilayahList(kwJson.wilayah || []);
      if (kwJson.baseline) {
        setBaselineInfo(kwJson.baseline);
      }

      if (schedRes && schedRes.ok) {
        const schedJson = await schedRes.json();
        if (schedJson.success && schedJson.schedules) {
          setSchedules((prev) => ({
            ...prev,
            ...schedJson.schedules,
          }));
        }
      }
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal memuat data dari server.",
      });
    } finally {
      setLoadingDB(false);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchFromServer();
      }
    });
    return () => {
      active = false;
    };
  }, [isHydrated, fetchFromServer]);

  useEffect(() => {
    if (!isHydrated) return;

    const pollStatusOnly = async () => {
      try {
        const res = await fetch("/api/scheduler", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!json.success || !json.schedules) return;

        setSchedules((prev) => {
          let hasChanged = false;
          const next = { ...prev };

          for (const key of Object.keys(json.schedules) as TabSelection[]) {
            const incoming = json.schedules[key];
            if (!incoming || !next[key]) continue;

            if (
              next[key].lastRunStatus !== incoming.lastRunStatus ||
              next[key].lastRunSlot !== incoming.lastRunSlot
            ) {
              hasChanged = true;
              next[key] = {
                ...next[key],
                lastRunStatus: incoming.lastRunStatus,
                lastRunSlot: incoming.lastRunSlot,
              };
            }
          }

          return hasChanged ? next : prev;
        });
      } catch {}
    };

    const intervalId = setInterval(pollStatusOnly, 3000);
    return () => clearInterval(intervalId);
  }, [isHydrated]);

  const persistScheduleToServer = async (
    dbKey: TabSelection,
    nextCfg: ScheduleConfig
  ) => {
    setSavingSchedule(true);
    try {
      const res = await fetch("/api/scheduler", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dbKey, config: nextCfg }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan pengaturan jadwal.");
      }
      if (json.schedules) {
        setSchedules((prev) => ({ ...prev, ...json.schedules }));
      }
      setSyncBanner({
        type: "ok",
        text: json.message || "Pengaturan jadwal berhasil disimpan.",
      });
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan pengaturan jadwal.",
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const list = SEKTOR_OPTIONS_BY_TEMA[activeTargetTema];
      if (
        selectedSektorFilter !== "SEMUA" &&
        list.includes(selectedSektorFilter)
      ) {
        setNewSektor(selectedSektorFilter);
      } else if (list && list.length > 0) {
        setNewSektor(list[0]);
      }
      setChipInputError(false);
    });
    return () => {
      active = false;
    };
  }, [activeTargetTema, selectedSektorFilter]);

  const handleDBChange = (newDB: TabSelection) => {
    setSelectedDB(newDB);
    let targetSektor = "SEMUA";
    try {
      localStorage.setItem(STORAGE_KEY_KW_DB, newDB);
      targetSektor =
        localStorage.getItem(getKwSektorStorageKey(newDB)) || "SEMUA";
    } catch {}
    setSelectedSektorFilter(targetSektor);
  };

  const handleSektorFilterChange = (newSektorVal: string) => {
    setSelectedSektorFilter(newSektorVal);
    try {
      localStorage.setItem(getKwSektorStorageKey(selectedDB), newSektorVal);
    } catch {}
  };

  const existingTermsInSelectedSector = useMemo(() => {
    const map = new Map<string, { original: string; subKategori: string }>();
    keywords
      .filter((k) => k.tema === activeTargetTema && k.sektor === newSektor)
      .forEach((k) => {
        k.terms.forEach((t) => {
          map.set(t.toLowerCase(), {
            original: t,
            subKategori: k.subKategori,
          });
        });
      });
    return map;
  }, [keywords, activeTargetTema, newSektor]);

  const processAndAddChips = (rawInput: string) => {
    const parts = rawInput
      .split(",")
      .map((s) => s.replace(/^["']+|["']+$/g, "").trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    const nextChips = [...pendingChips];
    let warningMsg: string | null = null;

    for (const candidate of parts) {
      const lower = candidate.toLowerCase();

      const alreadyInPending = nextChips.some(
        (c) => c.toLowerCase() === lower
      );
      if (alreadyInPending) {
        warningMsg = `Kata kunci "${candidate}" sudah ada di kotak input.`;
        continue;
      }

      const foundInDB = existingTermsInSelectedSector.get(lower);
      if (foundInDB) {
        warningMsg = `Kata kunci "${candidate}" sudah terdaftar pada sub-kelompok "${foundInDB.subKategori}".`;
        continue;
      }

      nextChips.push(candidate);
    }

    setPendingChips(nextChips);
    if (warningMsg) {
      setChipInputError(true);
      setSyncBanner({ type: "err", text: warningMsg });
    } else {
      setChipInputError(false);
    }
  };

  const handleChipInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === " ") {
      setChipInputText("");
      return;
    }

    if (val.includes(",")) {
      const segments = val.split(",");
      const remainder = segments.pop() || "";
      const toConvert = segments.join(",");

      processAndAddChips(toConvert);
      setChipInputText(remainder.trimStart());
      return;
    }

    setChipInputText(val);
    if (chipInputError) setChipInputError(false);
  };

  const handleChipInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (chipInputText.trim()) {
        processAndAddChips(chipInputText);
        setChipInputText("");
      }
    } else if (
      e.key === "Backspace" &&
      chipInputText === "" &&
      pendingChips.length > 0
    ) {
      setPendingChips((prev) => prev.slice(0, -1));
      setChipInputError(false);
    }
  };

  const removePendingChip = (idxToRemove: number) => {
    setPendingChips((prev) => prev.filter((_, idx) => idx !== idxToRemove));
    setChipInputError(false);
  };

  const handleSaveNewKeywords = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalChips = [...pendingChips];
    if (chipInputText.trim()) {
      const candidate = chipInputText.replace(/^["']+|["']+$/g, "").trim();
      const lower = candidate.toLowerCase();

      const inPending = finalChips.some((c) => c.toLowerCase() === lower);
      const foundInDB = existingTermsInSelectedSector.get(lower);

      if (inPending) {
        setChipInputError(true);
        setSyncBanner({
          type: "err",
          text: `Kata kunci "${candidate}" sudah ada di kotak input.`,
        });
        return;
      }
      if (foundInDB) {
        setChipInputError(true);
        setSyncBanner({
          type: "err",
          text: `Kata kunci "${candidate}" sudah terdaftar pada sub-kelompok "${foundInDB.subKategori}".`,
        });
        return;
      }
      finalChips.push(candidate);
    }

    if (finalChips.length === 0) {
      setChipInputError(true);
      setSyncBanner({
        type: "err",
        text: "Ketik minimal 1 kata kunci terlebih dahulu.",
      });
      return;
    }

    setSubmitting(true);
    setSyncBanner(null);
    setChipInputError(false);

    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tema: activeTargetTema,
          sektor: newSektor,
          subKategori: newSubKategori.trim() || "Kata Kunci Tambahan",
          terms: finalChips,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan kata kunci.");
      }

      setPendingChips([]);
      setChipInputText("");
      setSyncBanner({ type: "ok", text: json.message });
      await fetchFromServer();
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal menyimpan kata kunci.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleWilayahItem = async (w: WilayahItem) => {
    const nextAktif = !w.aktif;
    setWilayahList((prev) =>
      prev.map((item) =>
        item.id === w.id ? { ...item, aktif: nextAktif } : item
      )
    );

    try {
      const res = await fetch("/api/keywords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "wilayah",
          id: w.id,
          aktif: nextAktif,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSyncBanner({
        type: "ok",
        text: `Wilayah "${w.nama}" berhasil ${
          nextAktif ? "diaktifkan" : "dinonaktifkan"
        }.`,
      });
    } catch (err: unknown) {
      setWilayahList((prev) =>
        prev.map((item) =>
          item.id === w.id ? { ...item, aktif: w.aktif } : item
        )
      );
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal mengubah status wilayah.",
      });
    }
  };

  const toggleBulkWilayahKategori = async (
    kategori: WilayahKategori,
    aktif: boolean
  ) => {
    setWilayahList((prev) =>
      prev.map((item) =>
        item.kategori === kategori ? { ...item, aktif } : item
      )
    );

    try {
      const res = await fetch("/api/keywords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "wilayah",
          bulkKategori: kategori,
          aktif,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSyncBanner({
        type: "ok",
        text: `Seluruh wilayah kategori ${kategori} berhasil ${
          aktif ? "diaktifkan" : "dinonaktifkan"
        }.`,
      });
    } catch {
      await fetchFromServer();
    }
  };

  const handleAddWilayah = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = newWilayahInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length === 0) {
      setWilayahInputError(true);
      setSyncBanner({
        type: "err",
        text: `Ketik nama ${activeWilayahKategori} terlebih dahulu.`,
      });
      return;
    }

    setWilayahInputError(false);
    setSubmitting(true);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "wilayah",
          kategori: activeWilayahKategori,
          names: parts,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setNewWilayahInput("");
      setSyncBanner({ type: "ok", text: json.message });
      await fetchFromServer();
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menambahkan wilayah.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openBaselineModal = () => {
    setPendingBaselineAction(null);
    setResetFactoryChecked(false);
    setBaselineModalOpen(true);
  };

  const closeBaselineModal = () => {
    if (baselineBusy) return;
    setBaselineModalOpen(false);
    setPendingBaselineAction(null);
    setResetFactoryChecked(false);
  };

  const executeBaselineAction = async () => {
    if (!pendingBaselineAction) return;
    if (pendingBaselineAction === "reset" && !resetFactoryChecked) return;

    setBaselineBusy(true);
    setSyncBanner(null);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: pendingBaselineAction }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(
          json.error || "Gagal memproses operasi Baseline & Restore."
        );
      }

      if (json.baseline) {
        setBaselineInfo(json.baseline);
      }

      setSyncBanner({
        type: "ok",
        text: json.message || "Operasi berhasil dijalankan.",
      });
      setBaselineModalOpen(false);
      setPendingBaselineAction(null);
      setResetFactoryChecked(false);
      await fetchFromServer();
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal memproses operasi Baseline & Restore.",
      });
    } finally {
      setBaselineBusy(false);
    }
  };

  const executeConfirmedModalAction = async () => {
    if (!confirmModal.open) return;
    setSubmitting(true);
    setSyncBanner(null);

    try {
      if (confirmModal.mode === "single_term") {
        const updatedTerms = confirmModal.currentTerms.filter(
          (t) =>
            t.toLowerCase() !== confirmModal.termToDelete.toLowerCase()
        );

        const res = await fetch("/api/keywords", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: confirmModal.rowId,
            terms: updatedTerms,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Gagal menghapus kata kunci.");
        }
        setSyncBanner({
          type: "ok",
          text: `Kata kunci "${confirmModal.termToDelete}" berhasil dihapus.`,
        });
      } else if (confirmModal.mode === "entire_group") {
        const res = await fetch(
          `/api/keywords?id=${encodeURIComponent(confirmModal.rowId)}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Gagal menghapus kelompok kata kunci.");
        }
        setSyncBanner({
          type: "ok",
          text: `Kelompok "${confirmModal.subKategori}" berhasil dihapus.`,
        });
      } else if (confirmModal.mode === "delete_wilayah") {
        const res = await fetch(
          `/api/keywords?target=wilayah&id=${encodeURIComponent(
            confirmModal.wilayahId
          )}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Gagal menghapus wilayah.");
        }
        setSyncBanner({
          type: "ok",
          text: `Wilayah "${confirmModal.namaWilayah}" berhasil dihapus.`,
        });
      } else if (confirmModal.mode === "reset_database") {
        const res = await fetch("/api/keywords", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reset" }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Gagal mengembalikan pengaturan awal.");
        }
        setSyncBanner({ type: "ok", text: json.message });
      }

      setConfirmModal({ open: false });
      await fetchFromServer();
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error ? err.message : "Gagal memproses permintaan.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleKeywordStatus = async (item: KeywordItem) => {
    const nextAktif = !item.aktif;
    setKeywords((prev) =>
      prev.map((k) => (k.id === item.id ? { ...k, aktif: nextAktif } : k))
    );

    try {
      const res = await fetch("/api/keywords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, aktif: nextAktif }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSyncBanner({
        type: "ok",
        text: `Kelompok "${item.subKategori}" berhasil ${
          nextAktif ? "diaktifkan" : "dinonaktifkan"
        }.`,
      });
    } catch (err: unknown) {
      setKeywords((prev) =>
        prev.map((k) => (k.id === item.id ? { ...k, aktif: item.aktif } : k))
      );
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengubah status kata kunci.",
      });
    }
  };

  const currentSchedule = schedules[selectedDB];
  const isManualOnly =
    role === "admin" || currentSchedule.frekuensi === "Hanya Eksekusi Manual";
  const isAutoCrawlRunning = Boolean(
    currentSchedule.lastRunStatus?.toLowerCase().includes("sedang menjalankan")
  );

  const getYesterdayISO = () => {
    const now = new Date();
    const wib = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
    );
    wib.setDate(wib.getDate() - 1);
    const yyyy = wib.getFullYear();
    const mm = String(wib.getMonth() + 1).padStart(2, "0");
    const dd = String(wib.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const [yesterdayISO, setYesterdayISO] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setYesterdayISO(getYesterdayISO());
    });
    return () => {
      active = false;
    };
  }, []);

  const isH1DateMode =
    role === "super_admin" &&
    (currentSchedule.dariTanggal === "H-1" ||
      currentSchedule.sampaiTanggal === "H-1");

  const effectiveDariTanggal =
    role === "super_admin"
      ? currentSchedule.dariTanggal
      : adminManualParams[selectedDB]?.dariTanggal ||
        (currentSchedule.dariTanggal === "H-1"
          ? yesterdayISO
          : currentSchedule.dariTanggal || yesterdayISO);

  const effectiveSampaiTanggal =
    role === "super_admin"
      ? currentSchedule.sampaiTanggal
      : adminManualParams[selectedDB]?.sampaiTanggal ||
        (currentSchedule.sampaiTanggal === "H-1"
          ? yesterdayISO
          : currentSchedule.sampaiTanggal || yesterdayISO);

  const effectiveMaxBerita =
    role === "super_admin"
      ? currentSchedule.maxBerita
      : adminManualParams[selectedDB]?.maxBerita ?? currentSchedule.maxBerita;

  const updateAdminManualParam = (
    field: "dariTanggal" | "sampaiTanggal" | "maxBerita",
    value: string
  ) => {
    setAdminManualParams((prev) => ({
      ...prev,
      [selectedDB]: {
        ...prev[selectedDB],
        [field]: value,
      },
    }));
  };

  const formatToDDMMYYYY = (isoDate: string) => {
    if (!isoDate) return "";
    const effective = isoDate === "H-1" ? yesterdayISO : isoDate;
    const parts = effective.split("-");
    if (parts.length !== 3) return effective;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const handleToggleDateRangeMode = (mode: "H-1" | "MANUAL") => {
    const nextCfg: ScheduleConfig =
      mode === "H-1"
        ? {
            ...currentSchedule,
            dariTanggal: "H-1",
            sampaiTanggal: "H-1",
          }
        : {
            ...currentSchedule,
            dariTanggal:
              currentSchedule.dariTanggal === "H-1"
                ? yesterdayISO
                : currentSchedule.dariTanggal || yesterdayISO,
            sampaiTanggal:
              currentSchedule.sampaiTanggal === "H-1"
                ? yesterdayISO
                : currentSchedule.sampaiTanggal || yesterdayISO,
          };

    setSchedules((prev) => ({
      ...prev,
      [selectedDB]: nextCfg,
    }));
    persistScheduleToServer(selectedDB, nextCfg);
  };

  const updateScheduleField = <K extends keyof ScheduleConfig>(
    field: K,
    value: ScheduleConfig[K],
    autoPersist = false
  ) => {
    const nextCfg: ScheduleConfig = {
      ...schedules[selectedDB],
      [field]: value,
    };
    setSchedules((prev) => ({
      ...prev,
      [selectedDB]: nextCfg,
    }));
    if (autoPersist) {
      persistScheduleToServer(selectedDB, nextCfg);
    }
  };

  const activeWilayahCount = useMemo(
    () => wilayahList.filter((w) => w.aktif).length,
    [wilayahList]
  );

  const handleRunCrawl = async () => {
    setIsCrawling(true);
    setCrawlNotice(null);
    setSyncBanner(null);
    setCrawlProgress(2);
    setCrawlStatusText("Menyiapkan layanan penarikan berita...");

    try {
      const res = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tema: selectedDB,
          sektor: selectedSektorFilter,
          modeRentang: isH1DateMode ? "H-1" : "MANUAL",
          dariTanggal: effectiveDariTanggal,
          sampaiTanggal: effectiveSampaiTanggal,
          maxBerita: effectiveMaxBerita.trim() || "-",
        }),
      });

      if (!res.body) {
        throw new Error("Respons layanan penarikan tidak tersedia.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalMessage = "Proses penarikan berita selesai dijalankan.";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line);

          if (evt.error) {
            throw new Error(evt.error);
          }
          if (typeof evt.progress === "number") {
            setCrawlProgress(evt.progress);
          }
          if (evt.status) {
            setCrawlStatusText(evt.status);
            finalMessage = evt.status;
          }
        }
      }

      setCrawlProgress(100);
      setCrawlNotice(finalMessage);
      setSyncBanner({ type: "ok", text: finalMessage });
      await fetchFromServer();
    } catch (err: unknown) {
      setSyncBanner({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kendala saat menjalankan penarikan berita.",
      });
    } finally {
      setTimeout(() => {
        setIsCrawling(false);
      }, 600);
    }
  };

  const availableSectorsForTopBar = useMemo(() => {
    if (selectedDB === "ALL") {
      const set = new Set(keywords.map((k) => k.sektor));
      return Array.from(set);
    }
    return SEKTOR_OPTIONS_BY_TEMA[selectedDB];
  }, [selectedDB, keywords]);

  const filteredKeywords = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return keywords.filter((item) => {
      const matchTema = selectedDB === "ALL" ? true : item.tema === selectedDB;
      const matchSektor =
        selectedSektorFilter === "SEMUA"
          ? true
          : item.sektor === selectedSektorFilter;
      const matchSearch =
        !q ||
        item.terms.some((t) => t.toLowerCase().includes(q)) ||
        item.sektor.toLowerCase().includes(q) ||
        item.subKategori.toLowerCase().includes(q) ||
        item.tema.toLowerCase().includes(q);
      return matchTema && matchSektor && matchSearch;
    });
  }, [keywords, selectedDB, selectedSektorFilter, searchQuery]);

  const filteredWilayahByTab = useMemo(
    () => wilayahList.filter((w) => w.kategori === activeWilayahKategori),
    [wilayahList, activeWilayahKategori]
  );

  return (
    <div className="space-y-5 w-full min-w-0 relative">
      {/* Notifikasi Status */}
      {(submitting || savingSchedule || syncBanner !== null) && (
        <div className="fixed top-13 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center px-4 w-max max-w-[90vw]">
          {submitting || savingSchedule ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400 border border-blue-200/90 dark:border-blue-800/80 shadow-md shadow-blue-950/5 backdrop-blur-md transition-all duration-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>
                {savingSchedule
                  ? "Menyimpan pengaturan jadwal..."
                  : "Menyimpan perubahan data..."}
              </span>
            </div>
          ) : syncBanner ? (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-md backdrop-blur-md transition-all duration-200 ${
                syncBanner.type === "ok"
                  ? "bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/80 shadow-emerald-950/5"
                  : "bg-rose-50/95 dark:bg-rose-950/90 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/80 shadow-rose-950/5"
              }`}
            >
              {syncBanner.type === "ok" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span className="truncate max-w-[75vw]">{syncBanner.text}</span>
            </div>
          ) : null}
        </div>
      )}

      {/* Header & Filter */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Kelola Kata Kunci &amp; Jadwal</span>
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Pilih tema atau sektor untuk mengatur daftar kata kunci dan jadwal pemantauan berita.
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          <CustomSelect
            size="sm"
            prefix="DB:"
            value={selectedDB}
            onChange={(val) => handleDBChange(val as TabSelection)}
            className="w-[190px]"
            menuMinWidth={240}
            options={[
              { value: "ALL", label: "Semua DB" },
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
            prefix="Sektor:"
            value={selectedSektorFilter}
            onChange={(val) => handleSektorFilterChange(val)}
            className="w-[215px]"
            menuMinWidth={260}
            options={[
              {
                value: "SEMUA",
                label: `Semua Sektor (${availableSectorsForTopBar.length})`,
              },
              ...availableSectorsForTopBar.map((sek) => ({
                value: sek,
                label: sek,
              })),
            ]}
          />

          <div className="relative h-8">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kata kunci..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 w-40"
            />
          </div>

          <button
            type="button"
            onClick={fetchFromServer}
            disabled={loadingDB}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingDB ? "animate-spin" : ""}`}
            />
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Jadwal & Tarik Berita */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="min-w-0 flex-1 space-y-1 lg:pr-4">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {role === "super_admin"
                  ? `Jadwal & Parameter Penarikan Berita - ${
                      selectedDB === "ALL" ? "Semua DB" : selectedDB
                    }`
                  : `Penarikan Berita - ${
                      selectedDB === "ALL" ? "Semua DB" : selectedDB
                    }`}
              </h2>
            </div>

            {currentSchedule.lastRunStatus && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isAutoCrawlRunning && (
                  <Loader2 className="w-3 h-3 animate-spin text-blue-600 shrink-0" />
                )}
                <span className="leading-relaxed break-words">
                  Status Penjadwalan:{" "}
                  <strong
                    className={
                      isAutoCrawlRunning
                        ? "text-blue-600 dark:text-blue-400"
                        : currentSchedule.lastRunStatus
                            .toLowerCase()
                            .includes("gagal")
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-700 dark:text-slate-200"
                    }
                  >
                    {currentSchedule.lastRunStatus}
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setShowWilayahPanel((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showWilayahPanel
                  ? "bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
              }`}
            >
              <span>
                Atur Wilayah ({activeWilayahCount}/{wilayahList.length} Aktif)
              </span>
            </button>

            {role === "super_admin" && !isManualOnly && (
              <button
                type="button"
                onClick={() =>
                  updateScheduleField(
                    "schedulerAktif",
                    !currentSchedule.schedulerAktif,
                    true
                  )
                }
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  currentSchedule.schedulerAktif
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                }`}
              >
                <Power className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Jadwal Otomatis:{" "}
                  {currentSchedule.schedulerAktif ? "Aktif" : "Nonaktif"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRunCrawl}
              disabled={isCrawling}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isCrawling ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Menjalankan Penarikan...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>
                    {selectedDB === "ALL"
                      ? "Jalankan Semua DB"
                      : "Jalankan Sekarang"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Penyaring Wilayah */}
        {showWilayahPanel && (
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  Pengaturan Cakupan Wilayah &amp; Variasi Istilah
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Klik pada nama wilayah untuk mengaktifkan atau menonaktifkan wilayah
                  tersebut saat proses penarikan berita berjalan.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    toggleBulkWilayahKategori(activeWilayahKategori, true)
                  }
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-100/80 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 cursor-pointer whitespace-nowrap"
                >
                  Aktifkan Semua {activeWilayahKategori}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleBulkWilayahKategori(activeWilayahKategori, false)
                  }
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                >
                  Nonaktifkan Semua
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {WILAYAH_KATEGORI_LIST.map((kat) => {
                const itemsInKat = wilayahList.filter((w) => w.kategori === kat);
                const activeInKat = itemsInKat.filter((w) => w.aktif).length;
                const isSelected = activeWilayahKategori === kat;
                return (
                  <button
                    key={kat}
                    type="button"
                    onClick={() => {
                      setActiveWilayahKategori(kat);
                      setWilayahInputError(false);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {kat} ({activeInKat}/{itemsInKat.length})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {filteredWilayahByTab.map((w) => (
                <div
                  key={w.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                    w.aktif
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800"
                      : "bg-slate-100 text-slate-400 border-slate-200 line-through dark:bg-slate-800/60 dark:text-slate-500 dark:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleWilayahItem(w)}
                    title={
                      w.aktif
                        ? "Klik untuk menonaktifkan wilayah ini"
                        : "Klik untuk mengaktifkan kembali"
                    }
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    {w.aktif && <Check className="w-3 h-3 text-emerald-600" />}
                    <span>{w.nama}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmModal({
                        open: true,
                        mode: "delete_wilayah",
                        wilayahId: w.id,
                        namaWilayah: w.nama,
                        kategori: w.kategori,
                      })
                    }
                    title={`Hapus "${w.nama}" dari daftar wilayah`}
                    className="ml-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {filteredWilayahByTab.length === 0 && (
                <span className="text-xs text-slate-400 italic">
                  Belum ada item pada kategori {activeWilayahKategori}. Tambahkan
                  di bawah:
                </span>
              )}
            </div>

            <form
              onSubmit={handleAddWilayah}
              noValidate
              className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80"
            >
              <input
                type="text"
                value={newWilayahInput}
                onChange={(e) => {
                  setNewWilayahInput(e.target.value);
                  if (wilayahInputError) setWilayahInputError(false);
                }}
                placeholder={`Tambah ${activeWilayahKategori} baru (pisahkan dengan koma jika lebih dari 1)...`}
                className={`flex-1 w-full h-8 rounded px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none transition-colors border ${
                  wilayahInputError
                    ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 placeholder:text-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-blue-500"
                }`}
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-8 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah ke {activeWilayahKategori}
              </button>
            </form>
          </div>
        )}

        {isCrawling && (
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-md px-3.5 py-2.5 space-y-1.5">
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 dark:bg-blue-400 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${crawlProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="truncate font-medium">{crawlStatusText}</span>
              <span className="font-semibold shrink-0">
                {crawlProgress}%
              </span>
            </div>
          </div>
        )}

        {crawlNotice && (
          <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 rounded-md px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{crawlNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCrawlNotice(null)}
              className="text-emerald-600/70 hover:text-emerald-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div
          className={`grid grid-cols-1 items-end gap-3.5 ${
            role === "super_admin" && !isManualOnly
              ? "md:grid-cols-5"
              : role === "super_admin" && isManualOnly
              ? "md:grid-cols-4"
              : "md:grid-cols-3"
          }`}
        >
          {role === "super_admin" && (
            <div className="space-y-1.5">
              <div className="h-6 flex items-center">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Frekuensi Penarikan
                </label>
              </div>
              <CustomSelect
                size="md"
                value={currentSchedule.frekuensi}
                onChange={(val) => updateScheduleField("frekuensi", val, true)}
                buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                options={FREKUENSI_OPTIONS.map((opt) => ({
                  value: opt,
                  label: opt,
                }))}
              />
            </div>
          )}

          {role === "super_admin" && !isManualOnly && (
            <div className="space-y-1.5">
              <div className="h-6 flex items-center">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Waktu Eksekusi (WIB)
                </label>
              </div>
              <input
                type="text"
                value={currentSchedule.waktuEksekusi}
                onChange={(e) =>
                  updateScheduleField("waktuEksekusi", e.target.value, false)
                }
                onBlur={() =>
                  persistScheduleToServer(selectedDB, currentSchedule)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                placeholder="Contoh: 08:00 & 18:00 WIB"
                className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="h-6 flex items-center justify-between gap-1">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Dari Tanggal
              </label>
              {role === "super_admin" && (
                <div className="inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleDateRangeMode("H-1")}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
                      isH1DateMode
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Otomatis H-1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleDateRangeMode("MANUAL")}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
                      !isH1DateMode
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Manual
                  </button>
                </div>
              )}
            </div>

            {isH1DateMode ? (
              <div
                title="Otomatis bergulir mengikuti H-1 (kemarin) setiap hari"
                className="flex items-center justify-between w-full h-9 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 rounded-md px-3 text-xs font-semibold text-blue-700 dark:text-blue-300 select-none"
              >
                <span>{formatToDDMMYYYY(yesterdayISO)} (H-1)</span>
                <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              </div>
            ) : (
              <CustomDatePicker
                size="md"
                value={effectiveDariTanggal}
                displayText={formatToDDMMYYYY(effectiveDariTanggal)}
                onChange={(iso) => {
                  if (role === "super_admin") {
                    updateScheduleField("dariTanggal", iso, true);
                  } else {
                    updateAdminManualParam("dariTanggal", iso);
                  }
                }}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <div className="h-6 flex items-center">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Sampai Tanggal{" "}
                {isH1DateMode && (
                  <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                    (Mengikuti H-1)
                  </span>
                )}
              </label>
            </div>

            {isH1DateMode ? (
              <div
                title="Otomatis bergulir mengikuti H-1 (kemarin) setiap hari"
                className="flex items-center justify-between w-full h-9 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 rounded-md px-3 text-xs font-semibold text-blue-700 dark:text-blue-300 select-none"
              >
                <span>{formatToDDMMYYYY(yesterdayISO)} (H-1)</span>
                <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              </div>
            ) : (
              <CustomDatePicker
                size="md"
                value={effectiveSampaiTanggal}
                displayText={formatToDDMMYYYY(effectiveSampaiTanggal)}
                onChange={(iso) => {
                  if (role === "super_admin") {
                    updateScheduleField("sampaiTanggal", iso, true);
                  } else {
                    updateAdminManualParam("sampaiTanggal", iso);
                  }
                }}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <div className="h-6 flex items-center">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Batas Maksimal Berita (Kosongkan jika tanpa batas)
              </label>
            </div>
            <input
              type="text"
              value={effectiveMaxBerita}
              onChange={(e) => {
                const val = e.target.value.trim();
                if (val === "" || val === "-" || /^\d+$/.test(val)) {
                  if (role === "super_admin") {
                    updateScheduleField("maxBerita", val, false);
                  } else {
                    updateAdminManualParam("maxBerita", val);
                  }
                }
              }}
              onBlur={() => {
                const finalVal = effectiveMaxBerita.trim() || "-";
                if (role === "super_admin") {
                  updateScheduleField("maxBerita", finalVal, true);
                } else {
                  updateAdminManualParam("maxBerita", finalVal);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              placeholder="Contoh: 25 atau -"
              className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {selectedDB !== "ALL" && (
          <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 rounded-md px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Catatan Penelaahan {selectedDB}:{" "}
              </span>
              {CATATAN_METODOLOGI_TEMA[selectedDB]}
            </div>
          </div>
        )}
      </div>

      {/* Tambah Kata Kunci */}
      <form
        onSubmit={handleSaveNewKeywords}
        noValidate
        className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <span>
              Tambah Kata Kunci untuk{" "}
              <span className="text-blue-600 dark:text-blue-400">
                {activeTargetTema}
              </span>
            </span>
          </h3>

          {role === "super_admin" && (
            <button
              type="button"
              onClick={openBaselineModal}
              disabled={submitting || baselineBusy}
              title="Kelola Baseline & Pemulihan Kata Kunci dan Wilayah"
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-slate-100/90 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200/90 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 transition-all cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap shadow-2xs"
            >
              <DatabaseBackup className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Baseline &amp; Restore</span>
              {baselineInfo.exists && (
                <span
                  title={`Baseline tersimpan: ${baselineInfo.savedAtWib} WIB`}
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                />
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {selectedDB === "ALL" && (
            <div className="lg:col-span-2 space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Pilih Tema Tujuan
              </label>
              <CustomSelect
                size="md"
                value={newTemaForAll}
                onChange={(val) => setNewTemaForAll(val as TemaKey)}
                buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                options={TEMA_LIST.map((t) => ({ value: t, label: t }))}
              />
            </div>
          )}

          <div
            className={`${
              selectedDB === "ALL" ? "lg:col-span-3" : "lg:col-span-4"
            } space-y-1.5`}
          >
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Sektor / Indikator
            </label>
            <CustomSelect
              size="md"
              value={newSektor}
              onChange={(val) => setNewSektor(val)}
              buttonClassName="bg-slate-50 dark:bg-slate-800/90"
              options={SEKTOR_OPTIONS_BY_TEMA[activeTargetTema].map((sek) => ({
                value: sek,
                label: sek,
              }))}
            />
          </div>

          <div className="lg:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Sub-Kelompok
            </label>
            <input
              type="text"
              value={newSubKategori}
              onChange={(e) => setNewSubKategori(e.target.value)}
              placeholder="Misal: Tekanan Kegiatan"
              className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div
            className={`${
              selectedDB === "ALL" ? "lg:col-span-3" : "lg:col-span-4"
            } space-y-1.5`}
          >
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Ketik Kata Kunci{" "}
              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                (Tekan koma (,) untuk menambah)
              </span>
            </label>
            <div
              className={`min-h-[36px] w-full rounded-md px-2 py-1 flex flex-wrap items-center gap-1.5 transition-colors border ${
                chipInputError
                  ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-400 focus-within:ring-1 focus-within:ring-rose-500 focus-within:border-rose-500"
                  : "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500"
              }`}
            >
              {pendingChips.map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800"
                >
                  <span>{chip}</span>
                  <button
                    type="button"
                    onClick={() => removePendingChip(idx)}
                    title="Hapus kata kunci ini"
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              <input
                type="text"
                value={chipInputText}
                onChange={handleChipInputChange}
                onKeyDown={handleChipInputKeyDown}
                placeholder={
                  pendingChips.length === 0
                    ? "Ketik kata lalu tekan koma (contoh: gagal panen, puso)..."
                    : "Tambah lagi..."
                }
                className={`flex-1 min-w-[140px] bg-transparent text-xs text-slate-800 dark:text-slate-100 focus:outline-none py-0.5 ${
                  chipInputError
                    ? "placeholder:text-rose-500"
                    : "placeholder:text-slate-400"
                }`}
              />
            </div>
          </div>

          <div className="lg:col-span-2 pt-0 lg:pt-[22px]">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-9 inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Simpan Kata Kunci
            </button>
          </div>
        </div>
      </form>

      {/* Tabel Kata Kunci */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-100 text-xs">
              Daftar Kata Kunci Aktif:{" "}
              {selectedDB === "ALL" ? "Semua DB" : selectedDB}
            </span>
            {selectedSektorFilter !== "SEMUA" && (
              <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[11px]">
                Sektor: {selectedSektorFilter}
              </span>
            )}
          </div>

          <span className="text-slate-500 dark:text-slate-400">
            Menampilkan{" "}
            <strong className="text-slate-900 dark:text-slate-100">
              {filteredKeywords.length}
            </strong>{" "}
            sub-kelompok (
            <strong className="text-slate-900 dark:text-slate-100">
              {filteredKeywords
                .reduce((acc, k) => acc + k.terms.length, 0)
                .toLocaleString("id-ID")}
            </strong>{" "}
            kata kunci)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                {selectedDB === "ALL" && (
                  <th className="py-3 px-4 w-[135px]">Tema</th>
                )}
                <th className="py-3 px-4 w-[260px]">Sektor / Indikator</th>
                <th className="py-3 px-4 w-[180px]">Sub-Kelompok</th>
                <th className="py-3 px-4">
                  Kata Kunci (Klik &ldquo;&times;&rdquo; pada kata untuk menghapus)
                </th>
                <th className="py-3 px-4 text-center w-[110px]">Status</th>
                <th className="py-3 px-4 text-center w-[65px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {loadingDB && (
                <tr>
                  <td
                    colSpan={selectedDB === "ALL" ? 6 : 5}
                    className="py-12 text-center text-slate-500"
                  >
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Memuat daftar kata kunci...</span>
                    </div>
                  </td>
                </tr>
              )}

              {!loadingDB &&
                filteredKeywords.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                  >
                    {selectedDB === "ALL" && (
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            TEMA_BADGE_STYLE[item.tema]
                          }`}
                        >
                          {item.tema}
                        </span>
                      </td>
                    )}

                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                      {item.sektor}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-medium">
                      <div>{item.subKategori}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {item.terms.length} kata kunci
                      </div>
                    </td>

                    <td className="py-3.5 px-4 space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {item.terms.map((term) => (
                          <span
                            key={term}
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 transition-colors"
                          >
                            <span>{term}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmModal({
                                  open: true,
                                  mode: "single_term",
                                  rowId: item.id,
                                  sektor: item.sektor,
                                  subKategori: item.subKategori,
                                  termToDelete: term,
                                  currentTerms: item.terms,
                                })
                              }
                              title={`Hapus kata kunci "${term}"`}
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>

                      {item.catatanPenyaring && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1 rounded border border-slate-200/70 dark:border-slate-700/70">
                          <strong>Penyaring:</strong> {item.catatanPenyaring}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleKeywordStatus(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                          item.aktif
                            ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {item.aktif ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmModal({
                            open: true,
                            mode: "entire_group",
                            rowId: item.id,
                            sektor: item.sektor,
                            subKategori: item.subKategori,
                            totalTerms: item.terms.length,
                          })
                        }
                        title="Hapus seluruh kelompok ini"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

              {!loadingDB && filteredKeywords.length === 0 && (
                <tr>
                  <td
                    colSpan={selectedDB === "ALL" ? 6 : 5}
                    className="py-10 text-center text-slate-400"
                  >
                    Belum ada kata kunci untuk filter sektor ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Baseline & Restore */}
      {baselineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                  <DatabaseBackup className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {pendingBaselineAction
                      ? "Verifikasi Tindakan Database"
                      : "Baseline & Restore Kata Kunci"}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {pendingBaselineAction
                      ? "Pastikan Anda telah meninjau dampak perubahan sebelum melanjutkan."
                      : "Kelola titik cadangan (Baseline) dan pemulihan kata kunci serta wilayah."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBaselineModal}
                disabled={baselineBusy}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!pendingBaselineAction ? (
              <div className="p-5 space-y-3.5">
                <div
                  className={`rounded-lg px-3.5 py-2.5 border text-xs flex items-start gap-2.5 ${
                    baselineInfo.exists
                      ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/90 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300"
                      : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <BookmarkCheck
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      baselineInfo.exists
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-400"
                    }`}
                  />
                  <div className="min-w-0 leading-relaxed">
                    {baselineInfo.exists ? (
                      <>
                        <div className="font-semibold">
                          Baseline Aktif Tersimpan
                        </div>
                        <div className="text-[11px] opacity-90">
                          Disimpan{" "}
                          <strong>{baselineInfo.savedAtWib} WIB</strong>
                          {baselineInfo.savedBy
                            ? ` oleh ${baselineInfo.savedBy}`
                            : ""}{" "}
                          · {baselineInfo.keywordCount.toLocaleString("id-ID")}{" "}
                          kata kunci &amp; {baselineInfo.wilayahCount} wilayah.
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-semibold">
                          Belum Ada Baseline Tersimpan
                        </div>
                        <div className="text-[11px] opacity-85">
                          Simpan susunan kata kunci &amp; wilayah saat ini
                          sebagai titik cadangan resmi Super Admin.
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetFactoryChecked(false);
                      setPendingBaselineAction("save_baseline");
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-blue-400 dark:hover:border-blue-600 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-all cursor-pointer group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-md bg-blue-100/80 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                      <BookmarkCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                        1. Simpan Kondisi Saat Ini sebagai Baseline Baru
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        Menjadikan seluruh kata kunci &amp; wilayah yang ada
                        sekarang (termasuk tambahan baru) sebagai standar
                        pemulihan resmi.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!baselineInfo.exists}
                    onClick={() => {
                      setResetFactoryChecked(false);
                      setPendingBaselineAction("restore_baseline");
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-md bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                      <History className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                        2. Pulihkan ke Baseline Tersimpan
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {baselineInfo.exists
                          ? `Mengembalikan seluruh kata kunci & wilayah persis seperti Baseline (${baselineInfo.savedAtWib} WIB).`
                          : "Belum tersedia. Simpan Baseline terlebih dahulu pada opsi 1."}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setResetFactoryChecked(false);
                      setPendingBaselineAction("restore_default_merge");
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-amber-50/40 dark:hover:bg-amber-950/30 transition-all cursor-pointer group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-md bg-amber-100/80 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-300">
                        3. Pulihkan Default Bawaan (+ Pertahankan Tambahan)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        Memulihkan kata kunci &amp; wilayah bawaan yang terhapus
                        atau nonaktif tanpa menghapus kata kunci tambahan saat
                        ini.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700/80">
                  <button
                    type="button"
                    onClick={() => {
                      setResetFactoryChecked(false);
                      setPendingBaselineAction("reset");
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/25 hover:bg-rose-50 dark:hover:bg-rose-950/45 hover:border-rose-300 dark:hover:border-rose-700 transition-all cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                          4. Reset Total ke Bawaan Pabrik
                        </div>
                        <div className="text-[11px] text-rose-600/85 dark:text-rose-400/85">
                          Menghapus semua perubahan kustom dan kembali ke daftar
                          awal sistem.
                        </div>
                      </div>
                    </div>
                    <RotateCcw className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div
                  className={`rounded-lg p-4 border space-y-2 ${
                    pendingBaselineAction === "reset"
                      ? "bg-rose-50/70 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/80"
                      : pendingBaselineAction === "save_baseline"
                      ? "bg-blue-50/70 dark:bg-blue-950/35 border-blue-200 dark:border-blue-800/80"
                      : pendingBaselineAction === "restore_baseline"
                      ? "bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/80"
                      : "bg-amber-50/70 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/80"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        pendingBaselineAction === "reset"
                          ? "text-rose-600 dark:text-rose-400"
                          : pendingBaselineAction === "save_baseline"
                          ? "text-blue-600 dark:text-blue-400"
                          : pendingBaselineAction === "restore_baseline"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    />
                    <div className="space-y-1.5 min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {pendingBaselineAction === "save_baseline" &&
                          "Konfirmasi: Simpan sebagai Baseline Baru?"}
                        {pendingBaselineAction === "restore_baseline" &&
                          "Konfirmasi: Pulihkan ke Baseline Tersimpan?"}
                        {pendingBaselineAction === "restore_default_merge" &&
                          "Konfirmasi: Pulihkan Default (+ Pertahankan Tambahan)?"}
                        {pendingBaselineAction === "reset" &&
                          "Konfirmasi: Reset Total ke Bawaan Pabrik?"}
                      </h4>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pendingBaselineAction === "save_baseline" && (
                          <>
                            Seluruh susunan kata kunci (
                            <strong>{keywords.length} kelompok</strong>) dan
                            cakupan wilayah (
                            <strong>{wilayahList.length} wilayah</strong>) saat
                            ini akan disimpan ke database sebagai{" "}
                            <strong>Baseline resmi</strong>
                            {baselineInfo.exists
                              ? " dan menggantikan Baseline sebelumnya."
                              : "."}
                          </>
                        )}
                        {pendingBaselineAction === "restore_baseline" && (
                          <>
                            Isi tabel kata kunci &amp; wilayah saat ini akan{" "}
                            <strong>diganti seluruhnya</strong> dengan snapshot
                            Baseline yang disimpan pada{" "}
                            <strong>{baselineInfo.savedAtWib} WIB</strong> (
                            {baselineInfo.keywordCount.toLocaleString("id-ID")}{" "}
                            kata kunci, {baselineInfo.wilayahCount} wilayah).
                            Perubahan terbaru yang belum disimpan ke Baseline
                            akan tertimpa.
                          </>
                        )}
                        {pendingBaselineAction === "restore_default_merge" && (
                          <>
                            Seluruh kata kunci &amp; wilayah bawaan yang sempat
                            dihapus atau dinonaktifkan akan{" "}
                            <strong>dikembalikan &amp; diaktifkan ulang</strong>
                            . Seluruh kata kunci dan wilayah tambahan yang saat
                            ini ada di database akan{" "}
                            <strong>tetap dipertahankan</strong>.
                          </>
                        )}
                        {pendingBaselineAction === "reset" && (
                          <>
                            Tindakan ini akan{" "}
                            <strong className="text-rose-700 dark:text-rose-300">
                              menghapus seluruh kata kunci &amp; wilayah kustom
                            </strong>{" "}
                            yang ada di tabel aktif dan menggantinya dengan
                            daftar standar awal kode.{" "}
                            {baselineInfo.exists
                              ? "(Snapshot Baseline yang sudah pernah Anda simpan tetap aman dan tidak ikut terhapus.)"
                              : ""}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {pendingBaselineAction === "reset" && (
                  <div
                    onClick={() => setResetFactoryChecked((prev) => !prev)}
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer select-none"
                  >
                    <CustomCheckbox
                      checked={resetFactoryChecked}
                      onChange={setResetFactoryChecked}
                      accent="rose"
                      className="mt-0.5"
                    />
                    <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Saya memahami bahwa seluruh kata kunci &amp; wilayah
                      tambahan di tabel aktif saat ini akan dihapus dan
                      dikembalikan ke bawaan pabrik.
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBaselineAction(null);
                      setResetFactoryChecked(false);
                    }}
                    disabled={baselineBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>

                  <button
                    type="button"
                    onClick={executeBaselineAction}
                    disabled={
                      baselineBusy ||
                      (pendingBaselineAction === "reset" &&
                        !resetFactoryChecked)
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      pendingBaselineAction === "reset"
                        ? "bg-rose-600 hover:bg-rose-700"
                        : pendingBaselineAction === "save_baseline"
                        ? "bg-blue-600 hover:bg-blue-700"
                        : pendingBaselineAction === "restore_baseline"
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-amber-600 hover:bg-amber-700"
                    }`}
                  >
                    {baselineBusy && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    {pendingBaselineAction === "save_baseline" &&
                      "Ya, Simpan Baseline"}
                    {pendingBaselineAction === "restore_baseline" &&
                      "Ya, Pulihkan ke Baseline"}
                    {pendingBaselineAction === "restore_default_merge" &&
                      "Ya, Pulihkan Default"}
                    {pendingBaselineAction === "reset" &&
                      "Ya, Reset Total Pabrik"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Konfirmasi */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {confirmModal.mode === "single_term" && "Hapus Kata Kunci?"}
                  {confirmModal.mode === "entire_group" &&
                    "Hapus Kelompok Kata Kunci?"}
                  {confirmModal.mode === "delete_wilayah" &&
                    "Hapus Cakupan Wilayah?"}
                  {confirmModal.mode === "reset_database" &&
                    "Kembalikan ke Pengaturan Awal?"}
                </h3>

                {confirmModal.mode === "single_term" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Apakah Anda yakin ingin menghapus kata kunci{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      &ldquo;{confirmModal.termToDelete}&rdquo;
                    </strong>{" "}
                    dari sektor <strong>{confirmModal.sektor}</strong> (
                    {confirmModal.subKategori})?
                  </p>
                )}

                {confirmModal.mode === "entire_group" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Apakah Anda yakin ingin menghapus seluruh sub-kelompok{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      &ldquo;{confirmModal.subKategori}&rdquo;
                    </strong>{" "}
                    beserta{" "}
                    <strong>{confirmModal.totalTerms} kata kunci</strong> di
                    dalamnya pada sektor <strong>{confirmModal.sektor}</strong>?
                  </p>
                )}

                {confirmModal.mode === "delete_wilayah" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Apakah Anda yakin ingin menghapus wilayah{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-semibold">
                      &ldquo;{confirmModal.namaWilayah}&rdquo;
                    </strong>{" "}
                    dari kategori <strong>{confirmModal.kategori}</strong>?
                  </p>
                )}

                {confirmModal.mode === "reset_database" && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tindakan ini khusus <strong>Super Admin</strong>. Seluruh
                    perubahan kata kunci kustom dan cakupan wilayah akan dihapus
                    dan dikembalikan ke pengaturan standar awal. Lanjutkan?
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmModal({ open: false })}
                disabled={submitting}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeConfirmedModalAction}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {confirmModal.mode === "reset_database"
                  ? "Ya, Kembalikan"
                  : "Ya, Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
