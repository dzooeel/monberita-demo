"use client";
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  Search,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Trash2,
  AlertTriangle,
  Pencil,
  X,
  RotateCcw,
  Plus,
  ArrowRightLeft,
  Download,
  FileCheck2,
} from "lucide-react";
import { computeExportArticleKey } from "@/lib/exportKey";
import CustomSelect from "@/components/CustomSelect";
import CustomDatePicker from "@/components/CustomDatePicker";
import CustomCheckbox from "@/components/CustomCheckbox";

const STORAGE_KEY_TEMA = "monberita_selected_tema";
const STORAGE_KEY_PAGE_SIZE = "monberita_verif_page_size";
const getTabStorageKey = (tema: string) => `monberita_selected_tab_${tema}`;

const MONTH_FILTER_OPTIONS = [
  { value: "01", label: "Januari", short: "Jan" },
  { value: "02", label: "Februari", short: "Feb" },
  { value: "03", label: "Maret", short: "Mar" },
  { value: "04", label: "April", short: "Apr" },
  { value: "05", label: "Mei", short: "Mei" },
  { value: "06", label: "Juni", short: "Jun" },
  { value: "07", label: "Juli", short: "Jul" },
  { value: "08", label: "Agustus", short: "Agu" },
  { value: "09", label: "September", short: "Sep" },
  { value: "10", label: "Oktober", short: "Okt" },
  { value: "11", label: "November", short: "Nov" },
  { value: "12", label: "Desember", short: "Des" },
];

type VerificationRow = {
  rowNumber: number;
  tabName: string;
  no: number;
  tema: string;
  judulBerita: string;
  sumberBerita: string;
  tanggalBerita: string;
  ringkasanBerita: string;
  sumberMedia: string;
  relevansi: string;
  catatan: string;
  indikatorTerdampak: string;
  dampakBekerja: string;
  dampakPengangguran: string;
  dampakBAK: string;
  dampakUpah: string;
  dampakKemiskinan: string;
  dampakKetimpangan: string;
  dampakIDI: string;
  verifikator: string;
  tanggalVerifikasi: string;
};

const ALL_MONTH_CODES = MONTH_FILTER_OPTIONS.map((m) => m.value);

type VerifFilterType = "SEMUA" | "BELUM" | "SUDAH";
type RelevansiFilterType = "SEMUA" | "RELEVAN" | "TIDAK_RELEVAN" | "BELUM";
type ExportHistoryFilterType = "SEMUA" | "BELUM" | "SUDAH";

type TrashNewsItem = {
  id: number;
  tema: string;
  tabName: string;
  judulBerita: string;
  sumberBerita: string;
  tanggalBerita: string;
  ringkasanBerita: string;
  sumberMedia: string;
  relevansi: string;
  catatan?: string;
  indikatorTerdampak: string;
  dampakBekerja: string;
  dampakPengangguran: string;
  dampakBAK: string;
  dampakUpah: string;
  dampakKemiskinan: string;
  dampakKetimpangan: string;
  dampakIDI: string;
  verifikator: string;
  tanggalVerifikasi: string;
  deletedBy: string;
  deletedAtWib: string;
};

const SUMBER_MEDIA_OPTIONS = [
  "Berita Online",
  "Media Sosial",
  "Surat Kabar",
  "TV",
  "Radio",
];
const RELEVANSI_OPTIONS = ["Relevan", "Tidak Relevan"];
const INDIKATOR_TERDAMPAK_OPTIONS = [
  "Ketenagakerjaan",
  "Kemiskinan",
  "Ketimpangan",
  "IDI",
];
const DAMPAK_3_OPTIONS = ["1. Peningkatan", "2. Penurunan", "3. Tetap"];
const DAMPAK_2_OPTIONS = ["1. Peningkatan", "2. Penurunan"];
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const SUMBER_CHIP_STYLE: Record<string, string> = {
  "Berita Online":
    "bg-orange-100/90 text-orange-800 border-orange-200 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800/80",
  "Media Sosial":
    "bg-amber-100/90 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/80",
  "Surat Kabar":
    "bg-slate-200/80 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600",
  TV: "bg-sky-100/90 text-sky-800 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/80",
  Radio:
    "bg-purple-100/90 text-purple-800 border-purple-200 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800/80",
};

const RELEVANSI_CHIP_STYLE: Record<string, string> = {
  Relevan:
    "bg-emerald-100/90 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/80",
  "Tidak Relevan":
    "bg-rose-100/90 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800/80",
};

const INDIKATOR_CHIP_STYLE: Record<string, string> = {
  Ketenagakerjaan:
    "bg-blue-100/90 text-blue-800 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/80",
  Kemiskinan:
    "bg-indigo-100/90 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/80",
  Ketimpangan:
    "bg-violet-100/90 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/80",
  IDI: "bg-cyan-100/90 text-cyan-800 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800/80",
};

const DAMPAK_CHIP_STYLE: Record<string, string> = {
  "1. Peningkatan":
    "bg-emerald-100/90 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/80",
  "2. Penurunan":
    "bg-rose-100/90 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800/80",
  "3. Tetap":
    "bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-700/80 dark:text-slate-200 dark:border-slate-600",
};

function checkIsRowVerified(row: VerificationRow): boolean {
  const relevansiClean = (row.relevansi || "").trim().toLowerCase();
  const verifikatorClean = (row.verifikator || "").trim();

  const hasRelevansi =
    relevansiClean === "relevan" || relevansiClean === "tidak relevan";
  const hasVerifikator = verifikatorClean !== "" && verifikatorClean !== "-";

  return hasRelevansi && hasVerifikator;
}

function ChipSingleSelect({
  value,
  options,
  styleMap,
  onChange,
}: {
  value: string;
  options: string[];
  styleMap: Record<string, string>;
  onChange: (newVal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanVal = value === "-" ? "" : (value || "").trim();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === "Tab") {
        setOpen(false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < options.length) {
          e.preventDefault();
          onChange(options[idx]);
          setOpen(false);
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, options, onChange]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] leading-4 font-semibold border transition-all cursor-pointer whitespace-nowrap ${
          !cleanVal
            ? "bg-slate-50 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 italic font-normal"
            : styleMap[cleanVal] ||
              "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-200"
        } ${open ? "ring-2 ring-blue-500/40" : ""}`}
      >
        <span>{cleanVal || "Pilih"}</span>
        <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-40 py-1">
          {options.map((opt) => {
            const isSelected = cleanVal === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
              >
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] leading-4 font-semibold border ${
                    styleMap[opt] ||
                    "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {opt}
                </span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200 stroke-[2.5]" />
                )}
              </button>
            );
          })}
          {cleanVal && (
            <div className="border-t border-slate-100 dark:border-slate-700 mt-1 pt-1 px-2.5">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
              >
                Kosongkan pilihan
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ChipMultiSelect({
  value,
  options,
  styleMap,
  onChange,
}: {
  value: string;
  options: string[];
  styleMap: Record<string, string>;
  onChange: (newVal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedItems = useMemo(() => {
    if (!value || value === "-") return [];
    return value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleOption = useCallback(
    (opt: string) => {
      const exists = selectedItems.includes(opt);
      const next = exists
        ? selectedItems.filter((item) => item !== opt)
        : [...selectedItems, opt];
      const ordered = options.filter((o) => next.includes(o));
      onChange(ordered.join(", "));
    },
    [selectedItems, options, onChange]
  );

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === "Tab") {
        setOpen(false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < options.length) {
          e.preventDefault();
          toggleOption(options[idx]);
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, options, toggleOption]);

  return (
    <div ref={containerRef} className="relative w-[210px]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex flex-wrap items-center gap-1 cursor-pointer group text-left rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
      >
        {selectedItems.length === 0 ? (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] leading-4 bg-slate-50 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 group-hover:border-slate-300 italic ${
              open ? "ring-2 ring-blue-500/40" : ""
            }`}
          >
            <span>Pilih</span>
            <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
          </span>
        ) : (
          <>
            {selectedItems.map((item, idx) => {
              const isLast = idx === selectedItems.length - 1;
              return (
                <span
                  key={item}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] leading-4 font-semibold border transition-all ${
                    styleMap[item] ||
                    "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200"
                  } ${open && isLast ? "ring-2 ring-blue-500/40" : ""}`}
                >
                  <span>{item}</span>
                  {isLast && (
                    <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
                  )}
                </span>
              );
            })}
          </>
        )}
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 w-44 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-40 py-1">
          {options.map((opt) => {
            const isChecked = selectedItems.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleOption(opt)}
                className="w-full px-2.5 py-1 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
              >
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] leading-4 font-semibold border ${styleMap[opt]}`}
                >
                  {opt}
                </span>
                {isChecked && (
                  <Check className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200 stroke-[2.5]" />
                )}
              </button>
            );
          })}
          {selectedItems.length > 0 && (
            <div className="border-t border-slate-100 dark:border-slate-700 mt-1 pt-1 px-2.5">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
              >
                Kosongkan pilihan
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TEMA_FILTER_OPTIONS = [
  { value: "Ketenagakerjaan", label: "Ketenagakerjaan dan Pengangguran" },
  { value: "Kemiskinan", label: "Kemiskinan" },
  { value: "Ketimpangan", label: "Ketimpangan dan Kesenjangan" },
  { value: "IDI", label: "IDI (Indeks Demokrasi Indonesia)" },
];

type FilterSingleOption = {
  value: string;
  label: string;
  count?: number;
};

function FilterSingleSelect({
  prefixLabel,
  value,
  options,
  placeholder = "Pilih...",
  disabled = false,
  menuWidthClass = "w-64",
  onChange,
}: {
  prefixLabel: string;
  value: string;
  options: FilterSingleOption[];
  placeholder?: string;
  disabled?: boolean;
  menuWidthClass?: string;
  onChange: (nextVal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const activeOpt = options.find((o) => o.value === value);
  const displayText = activeOpt
    ? activeOpt.count !== undefined
      ? `${activeOpt.label} (${activeOpt.count.toLocaleString("id-ID")})`
      : activeOpt.label
    : placeholder;

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        title={`${prefixLabel} ${displayText}`}
        className={`flex items-center justify-between gap-1.5 w-full h-8 bg-slate-50 dark:bg-slate-800 border rounded-md px-2.5 min-w-0 transition-colors ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        } ${
          open
            ? "border-blue-500 ring-1 ring-blue-500/30"
            : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
            {prefixLabel}
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
            {displayText}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? "rotate-180 text-blue-600 dark:text-blue-400" : ""
          }`}
        />
      </button>

      {open && !disabled && (
        <div
          className={`absolute left-0 top-full mt-1.5 ${menuWidthClass} max-w-[85vw] bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden`}
        >
          <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
                      )}
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {opt.count !== undefined && (
                    <span className="text-[11px] tabular-nums opacity-80 shrink-0">
                      ({opt.count.toLocaleString("id-ID")})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function MonthMultiFilter({
  selectedMonths,
  monthCounts,
  totalCount,
  onChange,
}: {
  selectedMonths: string[];
  monthCounts: Record<string, number>;
  totalCount: number;
  onChange: (nextMonths: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const toggleMonth = (code: string) => {
    const exists = selectedMonths.includes(code);
    const next = exists
      ? selectedMonths.filter((m) => m !== code)
      : [...selectedMonths, code];
    const ordered = MONTH_FILTER_OPTIONS.map((m) => m.value).filter((v) =>
      next.includes(v)
    );
    onChange(ordered);
  };

  const selectedTotal = useMemo(() => {
    if (selectedMonths.length === 0) return totalCount;
    return selectedMonths.reduce((sum, m) => sum + (monthCounts[m] || 0), 0);
  }, [selectedMonths, monthCounts, totalCount]);

  const selectedMeta = useMemo(
    () => MONTH_FILTER_OPTIONS.filter((m) => selectedMonths.includes(m.value)),
    [selectedMonths]
  );

  const displayLabel = useMemo(() => {
    if (selectedMeta.length === 0) {
      return `Semua (${totalCount.toLocaleString("id-ID")})`;
    }
    if (selectedMeta.length === 1) {
      return `${selectedMeta[0].label} (${selectedTotal.toLocaleString("id-ID")})`;
    }
    if (selectedMeta.length === 2) {
      return `${selectedMeta[0].short}, ${selectedMeta[1].short} (${selectedTotal.toLocaleString("id-ID")})`;
    }
    return `${selectedMeta.length} Bulan (${selectedTotal.toLocaleString("id-ID")})`;
  }, [selectedMeta, totalCount, selectedTotal]);

  const tooltipText =
    selectedMeta.length > 0
      ? `Bulan dipilih: ${selectedMeta.map((m) => m.label).join(", ")}`
      : "Semua Bulan";

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={tooltipText}
        className={`flex items-center justify-between gap-1.5 w-full h-8 bg-slate-50 dark:bg-slate-800 border rounded-md px-2.5 min-w-0 cursor-pointer transition-colors ${
          open
            ? "border-blue-500 ring-1 ring-blue-500/30"
            : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
            Bulan:
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? "rotate-180 text-blue-600 dark:text-blue-400" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-60 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
          <div className="p-1.5 border-b border-slate-100 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                onChange([]);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                selectedMonths.length === 0
                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold"
                  : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                    selectedMonths.length === 0
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-slate-300 dark:border-slate-600"
                  }`}
                >
                  {selectedMonths.length === 0 && (
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  )}
                </span>
                <span>Semua Bulan</span>
              </span>
              <span className="text-[11px] tabular-nums opacity-80">
                {totalCount.toLocaleString("id-ID")}
              </span>
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            {MONTH_FILTER_OPTIONS.map((m) => {
              const checked = selectedMonths.includes(m.value);
              const count = monthCounts[m.value] || 0;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => toggleMonth(m.value)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                    checked
                      ? "bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold"
                      : count === 0
                        ? "text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                        checked
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                    >
                      {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span>{m.label}</span>
                  </span>
                  <span className="text-[11px] tabular-nums">
                    ({count.toLocaleString("id-ID")})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="px-2.5 py-2 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={selectedMonths.length === 0}
              className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer transition-colors"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerificationsPage() {
  const [role, setRole] = useState<"super_admin" | "admin">("admin");
  const [currentUserName, setCurrentUserName] = useState<string>("");
  const isSuperAdmin = role === "super_admin";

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

    // Ambil identitas akun aktif untuk auto-isi kolom verifikator.
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        if (json?.authenticated && json.user) {
          const fullName = (
            json.user.namaLengkap ||
            json.user.username ||
            ""
          ).trim();
          if (fullName) setCurrentUserName(fullName);
          if (json.user.role === "admin" || json.user.role === "super_admin") {
            setRole(json.user.role);
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      window.removeEventListener("monberita_role_changed", onRoleChange);
    };
  }, []);

  const [selectedTema, setSelectedTema] = useState("Ketenagakerjaan");
  const [isHydrated, setIsHydrated] = useState(false);
  const [availableTabs, setAvailableTabs] = useState<string[]>([]);
  const [selectedTab, setSelectedTab] = useState<string>("");
  const [dataList, setDataList] = useState<VerificationRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [verifFilter, setVerifFilter] = useState<VerifFilterType>("SEMUA");
  const [relevansiFilter, setRelevansiFilter] =
    useState<RelevansiFilterType>("SEMUA");
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [exportingExcel, setExportingExcel] = useState<boolean>(false);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportTema, setExportTema] = useState<string>("Ketenagakerjaan");
  const [exportAvailableTabs, setExportAvailableTabs] = useState<string[]>([]);
  const [exportLoadingTabs, setExportLoadingTabs] = useState<boolean>(false);
  const [exportSelectedTabs, setExportSelectedTabs] = useState<string[]>([]);
  const [exportSelectedMonths, setExportSelectedMonths] = useState<string[]>(
    []
  );
  const [exportVerif, setExportVerif] = useState<VerifFilterType>("SEMUA");
  const [exportRelevansi, setExportRelevansi] =
    useState<RelevansiFilterType>("SEMUA");
  const [exportSearch, setExportSearch] = useState<string>("");
  const [exportIncludeRekap, setExportIncludeRekap] = useState<boolean>(true);
  const [exportHistoryFilter, setExportHistoryFilter] =
    useState<ExportHistoryFilterType>("SEMUA");
  const [exportMarkAsExported, setExportMarkAsExported] =
    useState<boolean>(true);
  const [exportedMap, setExportedMap] = useState<Record<string, string>>({});
  const [exportHistoryTemaCount, setExportHistoryTemaCount] =
    useState<number>(0);
  const [exportModalHistoryCount, setExportModalHistoryCount] =
    useState<number>(0);
  const [confirmResetExportHistory, setConfirmResetExportHistory] =
    useState<boolean>(false);
  const [resettingExportHistory, setResettingExportHistory] =
    useState<boolean>(false);
  const [exportError, setExportError] = useState<string>("");
  const [pinnedRowKeys, setPinnedRowKeys] = useState<Set<string>>(new Set());
  const rowSaveQueuesRef = useRef<Map<string, Promise<void>>>(new Map());
  const rowResolvedNumbersRef = useRef<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [savingRow, setSavingRow] = useState<number | null>(null);
  const [deletingRow, setDeletingRow] = useState<boolean>(false);
  const [rowToDelete, setRowToDelete] = useState<VerificationRow | null>(null);

  const [editingCell, setEditingCell] = useState<{
    rowNumber: number;
    field: "judulBerita" | "sumberBerita" | "ringkasanBerita" | "catatan";
  } | null>(null);
  const [inlineDraft, setInlineDraft] = useState<string>("");

  const [trashOpen, setTrashOpen] = useState<boolean>(false);
  const [trashItems, setTrashItems] = useState<TrashNewsItem[]>([]);
  const [trashTotalCount, setTrashTotalCount] = useState<number>(0);
  const [trashLoading, setTrashLoading] = useState<boolean>(false);
  const [trashTemaFilter, setTrashTemaFilter] = useState<string>("ALL");
  const [trashSearch, setTrashSearch] = useState<string>("");
  const [trashBusyId, setTrashBusyId] = useState<number | null>(null);
  const [confirmPermanentId, setConfirmPermanentId] = useState<number | null>(
    null
  );
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState<boolean>(false);
  const [emptyingTrash, setEmptyingTrash] = useState<boolean>(false);

  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [addSubmitting, setAddSubmitting] = useState<boolean>(false);
  const [addFormError, setAddFormError] = useState<string>("");
  const [addForm, setAddForm] = useState({
    judulBerita: "",
    sumberBerita: "",
    tanggalBerita: "",
    ringkasanBerita: "",
    sumberMedia: "Surat Kabar",
    relevansi: "",
  });

  const [rowToEdit, setRowToEdit] = useState<VerificationRow | null>(null);
  const [editSubmitting, setEditSubmitting] = useState<boolean>(false);
  const [editFormError, setEditFormError] = useState<string>("");
  const [editForm, setEditForm] = useState({
    judulBerita: "",
    sumberBerita: "",
    tanggalBeritaISO: "",
    ringkasanBerita: "",
    sumberMedia: "Berita Online",
  });

  const [rowToMove, setRowToMove] = useState<VerificationRow | null>(null);
  const [moveTargetTab, setMoveTargetTab] = useState<string>("");
  const [movingRow, setMovingRow] = useState<boolean>(false);
  const [moveError, setMoveError] = useState<string>("");

  const [syncMessage, setSyncMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (syncMessage && savingRow === null && !deletingRow && !movingRow) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setSyncMessage(null);
      }, 3500);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [syncMessage, savingRow, deletingRow, movingRow]);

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
        const savedPageSize = Number(
          localStorage.getItem(STORAGE_KEY_PAGE_SIZE)
        );
        if (PAGE_SIZE_OPTIONS.includes(savedPageSize)) {
          setItemsPerPage(savedPageSize);
        }
      } catch {}
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const getTodayISO = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatToDDMMYYYY = (isoDate: string) => {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const parseToISODate = (rawDate: string) => {
    if (!rawDate || rawDate === "-") return "";
    const clean = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
    const parts = clean.split(/[-/]/);
    if (parts.length === 3 && parts[0].length <= 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    }
    return "";
  };

  const fetchSheetData = useCallback(
    async (tema: string, tabName: string, forceRefresh = false) => {
      setLoading(true);
      setSyncMessage(null);
      try {
        let targetTab = tabName;
        if (!targetTab) {
          try {
            targetTab = localStorage.getItem(getTabStorageKey(tema)) || "";
          } catch {}
        }

        const params = new URLSearchParams({ tema });
        if (targetTab) params.set("tab", targetTab);
        if (forceRefresh) params.set("refresh", "1");

        const res = await fetch(`/api/sheets?${params.toString()}`, {
          cache: "no-store",
        });

        const rawText = await res.text();
        let json: {
          success?: boolean;
          error?: string;
          availableTabs?: string[];
          activeTab?: string;
          data?: VerificationRow[];
        };
        try {
          json = JSON.parse(rawText);
        } catch {
          throw new Error(
            `Layanan data mengembalikan respons tidak valid (Kode: ${res.status}).`
          );
        }

        if (!res.ok || !json.success) {
          throw new Error(json.error || "Gagal memuat data verifikasi berita.");
        }

        setAvailableTabs(json.availableTabs || []);
        setSelectedTab(json.activeTab || "");
        setDataList(json.data || []);
        setPinnedRowKeys(new Set());
        rowResolvedNumbersRef.current.clear();
        setCurrentPage(1);

        if (json.activeTab) {
          try {
            localStorage.setItem(getTabStorageKey(tema), json.activeTab);
          } catch {}
        }
      } catch (err: unknown) {
        setSyncMessage({
          type: "err",
          text:
            err instanceof Error ? err.message : "Gagal memuat data berita.",
        });
        setDataList([]);
      } finally {
        setLoading(false);
      }
    },
    [setCurrentPage]
  );

  const fetchTrashData = useCallback(async (temaFilter = "ALL") => {
    setTrashLoading(true);
    try {
      const params = new URLSearchParams({ mode: "trash", tema: temaFilter });
      const res = await fetch(`/api/sheets?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setTrashItems(json.items || []);
        setTrashTotalCount(Number(json.totalCount || 0));
      }
    } catch {
    } finally {
      setTrashLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchSheetData(selectedTema, "");
      }
    });
    return () => {
      active = false;
    };
  }, [selectedTema, isHydrated, fetchSheetData]);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchTrashData("ALL");
      }
    });
    return () => {
      active = false;
    };
  }, [isHydrated, fetchTrashData]);

  useEffect(() => {
    if (!trashOpen) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchTrashData(trashTemaFilter);
      }
    });
    return () => {
      active = false;
    };
  }, [trashOpen, trashTemaFilter, fetchTrashData]);

  const handleTemaChange = (newTema: string) => {
    if (newTema === selectedTema) return;
    let savedTabForNewTema = "";
    try {
      savedTabForNewTema = localStorage.getItem(getTabStorageKey(newTema)) || "";
      localStorage.setItem(STORAGE_KEY_TEMA, newTema);
    } catch {}

    setEditingCell(null);
    setPinnedRowKeys(new Set());
    rowResolvedNumbersRef.current.clear();
    setSelectedTab(savedTabForNewTema);
    setAvailableTabs([]);
    setDataList([]);
    setSelectedTema(newTema);
    setCurrentPage(1);
  };

  const handleTabChange = (newTab: string) => {
    if (newTab === selectedTab) return;
    setEditingCell(null);
    setPinnedRowKeys(new Set());
    rowResolvedNumbersRef.current.clear();
    setSelectedTab(newTab);
    setCurrentPage(1);
    try {
      localStorage.setItem(getTabStorageKey(selectedTema), newTab);
    } catch {}
    fetchSheetData(selectedTema, newTab);
  };

  const saveRowToSheet = (
    updatedRow: VerificationRow,
    originalMeta?: {
      originalJudulBerita: string;
      originalSumberBerita: string;
      originalTanggalBerita?: string;
      originalRingkasanBerita?: string;
    }
  ): Promise<void> => {
    const queueKey = `${updatedRow.tema}:${updatedRow.tabName}:${updatedRow.no}`;
    const prevTask = rowSaveQueuesRef.current.get(queueKey) || Promise.resolve();

    const nextTask = prevTask
      .catch(() => {})
      .then(async () => {
        const currentRowNum =
          rowResolvedNumbersRef.current.get(updatedRow.no) ||
          updatedRow.rowNumber;
        const payload = {
          ...updatedRow,
          rowNumber: currentRowNum,
          originalJudulBerita:
            originalMeta?.originalJudulBerita ?? updatedRow.judulBerita,
          originalSumberBerita:
            originalMeta?.originalSumberBerita ?? updatedRow.sumberBerita,
          originalTanggalBerita:
            originalMeta?.originalTanggalBerita ?? updatedRow.tanggalBerita,
          originalRingkasanBerita:
            originalMeta?.originalRingkasanBerita ?? updatedRow.ringkasanBerita,
        };

        setSavingRow(currentRowNum);
        setSyncMessage(null);
        try {
          const res = await fetch("/api/sheets", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json();
          if (!res.ok || !json.success) {
            throw new Error(json.error || "Gagal menyimpan perubahan.");
          }

          const resolvedRowNum =
            Number(json.resolvedRowNumber) || currentRowNum;

          if (resolvedRowNum !== currentRowNum) {
            // Simpan nomor baris terbaru per item.no agar tidak bentrok dengan baris tetangga.
            rowResolvedNumbersRef.current.set(updatedRow.no, resolvedRowNum);
          }

          if (json.removedFromCurrentTema) {
            setDataList((prev) =>
              prev
                .filter((r) => r.no !== updatedRow.no)
                .map((r, idx) => ({ ...r, no: idx + 1 }))
            );
            rowResolvedNumbersRef.current.clear();
          }

          const syncInfo =
            Array.isArray(json.syncedTo) && json.syncedTo.length > 0
              ? ` • Sinkron ke: ${json.syncedTo.join(", ")}`
              : "";
          const shiftNote = json.rowShifted ? " (posisi baris disesuaikan)" : "";

          setSyncMessage({
            type: "ok",
            text: json.removedFromCurrentTema
              ? `Dipindahkan dari "${updatedRow.tabName}"${syncInfo}`
              : `Tersimpan otomatis ke "${updatedRow.tabName}" (Baris #${resolvedRowNum})${shiftNote}${syncInfo}`,
          });
        } catch (err: unknown) {
          setSyncMessage({
            type: "err",
            text:
              err instanceof Error
                ? err.message
                : "Gagal menyimpan perubahan.",
          });
        } finally {
          setSavingRow((cur) => (cur === currentRowNum ? null : cur));
        }
      });

    rowSaveQueuesRef.current.set(queueKey, nextTask);
    return nextTask;
  };

  const executeDeleteSingleRow = async () => {
    if (!rowToDelete) return;
    setDeletingRow(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tema: selectedTema,
          tabName: rowToDelete.tabName,
          rowNumber:
            rowResolvedNumbersRef.current.get(rowToDelete.no) ||
            rowToDelete.rowNumber,
          judulBerita: rowToDelete.judulBerita,
          sumberBerita: rowToDelete.sumberBerita,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menghapus baris berita.");
      }

      setRowToDelete(null);
      setEditingCell(null);
      setSyncMessage({
        type: "ok",
        text:
          json.message || "Berita dipindahkan sementara ke Tempat Sampah.",
      });
      await Promise.all([
        fetchSheetData(selectedTema, selectedTab, true),
        fetchTrashData(trashOpen ? trashTemaFilter : "ALL"),
      ]);
    } catch (err: unknown) {
      setSyncMessage({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menghapus baris berita.",
      });
    } finally {
      setDeletingRow(false);
    }
  };

  const startEditInlineCell = (
    row: VerificationRow,
    field: "judulBerita" | "sumberBerita" | "ringkasanBerita" | "catatan"
  ) => {
    setEditingCell({ rowNumber: row.rowNumber, field });
    setInlineDraft(row[field] || "");
  };

  const cancelEditInlineCell = () => {
    setEditingCell(null);
    setInlineDraft("");
  };

  const commitEditInlineCell = async (
    rowNumber: number,
    field: "judulBerita" | "sumberBerita" | "ringkasanBerita" | "catatan"
  ) => {
    const targetRow = dataList.find((r) => r.rowNumber === rowNumber);
    if (!targetRow) {
      cancelEditInlineCell();
      return;
    }
    const cleanedDraft = inlineDraft.trim();
    if (field === "judulBerita" && !cleanedDraft) {
      setSyncMessage({
        type: "err",
        text: "Judul berita tidak boleh kosong.",
      });
      return;
    }
    setEditingCell(null);
    if (cleanedDraft === (targetRow[field] || "").trim()) {
      return;
    }
    const updated: VerificationRow = {
      ...targetRow,
      [field]: cleanedDraft,
    };
    setDataList((prev) =>
      prev.map((r) => (r.rowNumber === rowNumber ? updated : r))
    );
    await saveRowToSheet(updated, {
      originalJudulBerita: targetRow.judulBerita,
      originalSumberBerita: targetRow.sumberBerita,
      originalTanggalBerita: targetRow.tanggalBerita,
      originalRingkasanBerita: targetRow.ringkasanBerita,
    });
  };

  const handleTanggalBeritaChange = (rowNumber: number, isoDate: string) => {
    const targetRow = dataList.find((r) => r.rowNumber === rowNumber);
    if (!targetRow) return;
    const formatted = isoDate ? formatToDDMMYYYY(isoDate) : "";
    const updated: VerificationRow = {
      ...targetRow,
      tanggalBerita: formatted,
    };
    setDataList((prev) =>
      prev.map((row) => (row.rowNumber === rowNumber ? updated : row))
    );
    saveRowToSheet(updated, {
      originalJudulBerita: targetRow.judulBerita,
      originalSumberBerita: targetRow.sumberBerita,
      originalTanggalBerita: targetRow.tanggalBerita,
      originalRingkasanBerita: targetRow.ringkasanBerita,
    });
  };

  const handleRestoreTrashItem = async (item: TrashNewsItem) => {
    setTrashBusyId(item.id);
    setConfirmPermanentId(null);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", trashId: item.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memulihkan berita.");
      }

      setSyncMessage({
        type: "ok",
        text:
          json.message ||
          `Berita berhasil dipulihkan ke ${item.tema} (${item.tabName}).`,
      });
      await fetchTrashData(trashTemaFilter);
      const restoredTemas: string[] = Array.isArray(json.restoredTemas)
        ? json.restoredTemas
        : [item.tema];
      if (restoredTemas.includes(selectedTema)) {
        await fetchSheetData(selectedTema, selectedTab, true);
      }
    } catch (err: unknown) {
      setSyncMessage({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal memulihkan berita dari tempat sampah.",
      });
    } finally {
      setTrashBusyId(null);
    }
  };

  const handlePermanentDeleteTrashItem = async (trashId: number) => {
    setTrashBusyId(trashId);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "permanent_delete", trashId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menghapus berita permanen.");
      }
      setConfirmPermanentId(null);
      setSyncMessage({
        type: "ok",
        text: json.message || "Berita dihapus permanen dari tempat sampah.",
      });
      await fetchTrashData(trashTemaFilter);
    } catch (err: unknown) {
      setSyncMessage({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menghapus berita secara permanen.",
      });
    } finally {
      setTrashBusyId(null);
    }
  };

  const openMoveModal = (row: VerificationRow) => {
    setMoveError("");
    setMoveTargetTab("");
    setRowToMove(row);
  };

  const handleMoveSector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rowToMove) return;
    if (!moveTargetTab || moveTargetTab === selectedTab) {
      setMoveError("Pilih sektor tujuan yang berbeda dari sektor saat ini.");
      return;
    }

    setMovingRow(true);
    setMoveError("");
    setSyncMessage(null);

    try {
      // Tunggu antrean simpan selesai sebelum pindah sektor agar edit terakhir ikut terbawa.
      const pendingSaves = Array.from(rowSaveQueuesRef.current.values());
      if (pendingSaves.length > 0) {
        await Promise.allSettled(pendingSaves);
      }

      const currentRowNum =
        rowResolvedNumbersRef.current.get(rowToMove.no) || rowToMove.rowNumber;
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "move_sector",
          tema: selectedTema,
          sourceTab: selectedTab,
          targetTab: moveTargetTab,
          rowNumber: currentRowNum,
          judulBerita: rowToMove.judulBerita,
          sumberBerita: rowToMove.sumberBerita,
          tanggalBerita: rowToMove.tanggalBerita,
          ringkasanBerita: rowToMove.ringkasanBerita,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memindahkan berita ke sektor lain.");
      }

      const movedNo = rowToMove.no;
      setRowToMove(null);
      setMoveTargetTab("");
      setDataList((prev) => prev.filter((r) => r.no !== movedNo));
      setSyncMessage({
        type: "ok",
        text:
          json.message ||
          `Berita No. ${movedNo} berhasil dipindahkan ke "${moveTargetTab}".`,
      });
      await fetchSheetData(selectedTema, selectedTab, true);
    } catch (err: unknown) {
      setMoveError(
        err instanceof Error
          ? err.message
          : "Gagal memindahkan berita ke sektor lain."
      );
    } finally {
      setMovingRow(false);
    }
  };

  const openEditModal = (row: VerificationRow) => {
    setEditFormError("");
    setRowToEdit(row);
    setEditForm({
      judulBerita: row.judulBerita || "",
      sumberBerita: row.sumberBerita || "",
      tanggalBeritaISO: parseToISODate(row.tanggalBerita || ""),
      ringkasanBerita: row.ringkasanBerita || "",
      sumberMedia: row.sumberMedia || "Berita Online",
    });
  };

  const handleSaveEditedNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rowToEdit) return;
    if (!editForm.judulBerita.trim()) {
      setEditFormError("Judul berita tidak boleh kosong.");
      return;
    }

    setEditSubmitting(true);
    setEditFormError("");
    setSyncMessage(null);

    try {
      const nextTanggalDisplay = editForm.tanggalBeritaISO
        ? formatToDDMMYYYY(editForm.tanggalBeritaISO)
        : rowToEdit.tanggalBerita;

      const updatedRow: VerificationRow = {
        ...rowToEdit,
        judulBerita: editForm.judulBerita.trim(),
        sumberBerita: editForm.sumberBerita.trim(),
        tanggalBerita: nextTanggalDisplay,
        ringkasanBerita: editForm.ringkasanBerita.trim(),
        sumberMedia: editForm.sumberMedia,
      };

      const currentRowNum =
        rowResolvedNumbersRef.current.get(rowToEdit.no) || rowToEdit.rowNumber;
      const res = await fetch("/api/sheets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...updatedRow,
          rowNumber: currentRowNum,
          originalJudulBerita: rowToEdit.judulBerita,
          originalSumberBerita: rowToEdit.sumberBerita,
          originalTanggalBerita: rowToEdit.tanggalBerita,
          originalRingkasanBerita: rowToEdit.ringkasanBerita,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan perubahan berita.");
      }

      const resolvedNum = Number(json.resolvedRowNumber) || currentRowNum;
      if (resolvedNum !== currentRowNum) {
        rowResolvedNumbersRef.current.set(rowToEdit.no, resolvedNum);
      }

      setDataList((prev) =>
        prev.map((r) => (r.no === updatedRow.no ? updatedRow : r))
      );

      const syncInfo =
        Array.isArray(json.syncedTo) && json.syncedTo.length > 0
          ? ` • Sinkron ke: ${json.syncedTo.join(", ")}`
          : "";

      setRowToEdit(null);
      setSyncMessage({
        type: "ok",
        text: `Perubahan berita No. ${updatedRow.no} berhasil disimpan${syncInfo}`,
      });
    } catch (err: unknown) {
      setEditFormError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan perubahan berita."
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const openAddModal = () => {
    setAddFormError("");
    setAddForm({
      judulBerita: "",
      sumberBerita: "",
      tanggalBerita: getTodayISO(),
      ringkasanBerita: "",
      sumberMedia: "Surat Kabar",
      relevansi: "",
    });
    setAddModalOpen(true);
  };

  const handleCreateManualNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTab) {
      setAddFormError("Pilih sektor tujuan terlebih dahulu.");
      return;
    }
    if (!addForm.judulBerita.trim()) {
      setAddFormError("Judul berita wajib diisi.");
      return;
    }

    setAddSubmitting(true);
    setAddFormError("");
    setSyncMessage(null);

    try {
      const hasRel =
        addForm.relevansi === "Relevan" ||
        addForm.relevansi === "Tidak Relevan";
      const autoVerif = hasRel ? currentUserName : "";
      const autoTglVerif = hasRel && autoVerif ? getTodayISO() : "";

      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          tema: selectedTema,
          tabName: selectedTab,
          judulBerita: addForm.judulBerita.trim(),
          sumberBerita: addForm.sumberBerita.trim(),
          tanggalBerita: addForm.tanggalBerita,
          ringkasanBerita: addForm.ringkasanBerita.trim(),
          sumberMedia: addForm.sumberMedia,
          relevansi: addForm.relevansi,
          verifikator: autoVerif,
          tanggalVerifikasi: autoTglVerif,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menambahkan berita manual.");
      }

      setAddModalOpen(false);
      setSyncMessage({
        type: "ok",
        text: json.message || "Berita baru berhasil ditambahkan.",
      });
      await fetchSheetData(selectedTema, selectedTab, true);
    } catch (err: unknown) {
      setAddFormError(
        err instanceof Error
          ? err.message
          : "Gagal menambahkan berita manual."
      );
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleEmptyTrash = async () => {
    setEmptyingTrash(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "empty_trash", tema: trashTemaFilter }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal mengosongkan tempat sampah.");
      }
      setConfirmEmptyTrash(false);
      setSyncMessage({
        type: "ok",
        text: json.message || "Tempat sampah berhasil dikosongkan.",
      });
      await fetchTrashData(trashTemaFilter);
    } catch (err: unknown) {
      setSyncMessage({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengosongkan tempat sampah.",
      });
    } finally {
      setEmptyingTrash(false);
    }
  };

  const filteredTrashItems = useMemo(() => {
    const q = trashSearch.trim().toLowerCase();
    if (!q) return trashItems;
    return trashItems.filter(
      (item) =>
        item.judulBerita.toLowerCase().includes(q) ||
        item.tabName.toLowerCase().includes(q) ||
        item.tema.toLowerCase().includes(q) ||
        item.ringkasanBerita.toLowerCase().includes(q) ||
        item.deletedBy.toLowerCase().includes(q)
    );
  }, [trashItems, trashSearch]);

  const pinRowIfNeededOnVerify = (
    prevRow: VerificationRow,
    nextRow: VerificationRow
  ) => {
    if (
      verifFilter === "BELUM" &&
      !checkIsRowVerified(prevRow) &&
      checkIsRowVerified(nextRow)
    ) {
      const key = `${nextRow.tabName}::${nextRow.rowNumber}`;
      setPinnedRowKeys((prev) => {
        if (prev.has(key)) return prev;
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    }
  };

  const handleSelectChange = (
    rowNumber: number,
    field: keyof VerificationRow,
    value: string
  ) => {
    const targetRow = dataList.find((r) => r.rowNumber === rowNumber);
    if (!targetRow) return;
    const today = getTodayISO();
    const currentVerifClean = (targetRow.verifikator || "").trim();
    const shouldAutoFillVerifikator =
      field === "relevansi" &&
      (value === "Relevan" || value === "Tidak Relevan") &&
      (!currentVerifClean || currentVerifClean === "-") &&
      Boolean(currentUserName);

    const nextRow: VerificationRow = {
      ...targetRow,
      [field]: value,
      ...(shouldAutoFillVerifikator
        ? { verifikator: currentUserName }
        : {}),
    };
    const updated: VerificationRow = {
      ...nextRow,
      tanggalVerifikasi:
        checkIsRowVerified(nextRow) && !nextRow.tanggalVerifikasi
          ? today
          : nextRow.tanggalVerifikasi,
    };
    pinRowIfNeededOnVerify(targetRow, updated);
    setDataList((prev) =>
      prev.map((row) => (row.rowNumber === rowNumber ? updated : row))
    );
    saveRowToSheet(updated, {
      originalJudulBerita: targetRow.judulBerita,
      originalSumberBerita: targetRow.sumberBerita,
      originalTanggalBerita: targetRow.tanggalBerita,
      originalRingkasanBerita: targetRow.ringkasanBerita,
    });
  };

  const handleVerifikatorInput = (rowNumber: number, text: string) => {
    setDataList((prev) =>
      prev.map((row) =>
        row.rowNumber === rowNumber ? { ...row, verifikator: text } : row
      )
    );
  };

  const handleVerifikatorCommit = (rowNumber: number) => {
    const targetRow = dataList.find((r) => r.rowNumber === rowNumber);
    if (!targetRow) return;
    const today = getTodayISO();
    const updated: VerificationRow = {
      ...targetRow,
      tanggalVerifikasi:
        checkIsRowVerified(targetRow) && !targetRow.tanggalVerifikasi
          ? today
          : targetRow.tanggalVerifikasi,
    };
    if (verifFilter === "BELUM" && checkIsRowVerified(updated)) {
      const key = `${updated.tabName}::${updated.rowNumber}`;
      setPinnedRowKeys((prev) => {
        if (prev.has(key)) return prev;
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    }
    setDataList((prev) =>
      prev.map((r) => (r.rowNumber === rowNumber ? updated : r))
    );
    saveRowToSheet(updated, {
      originalJudulBerita: targetRow.judulBerita,
      originalSumberBerita: targetRow.sumberBerita,
      originalTanggalBerita: targetRow.tanggalBerita,
      originalRingkasanBerita: targetRow.ringkasanBerita,
    });
  };

  const handleDateChange = (rowNumber: number, isoDate: string) => {
    const targetRow = dataList.find((r) => r.rowNumber === rowNumber);
    if (!targetRow) return;
    const updated: VerificationRow = {
      ...targetRow,
      tanggalVerifikasi: isoDate,
    };
    pinRowIfNeededOnVerify(targetRow, updated);
    setDataList((prev) =>
      prev.map((row) => (row.rowNumber === rowNumber ? updated : row))
    );
    saveRowToSheet(updated, {
      originalJudulBerita: targetRow.judulBerita,
      originalSumberBerita: targetRow.sumberBerita,
      originalTanggalBerita: targetRow.tanggalBerita,
      originalRingkasanBerita: targetRow.ringkasanBerita,
    });
  };

  const getRowMonthCode = useCallback((rawDate: string): string => {
    const iso = parseToISODate(rawDate);
    if (iso.length >= 7) return iso.slice(5, 7);
    return "";
  }, []);

  const monthCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of MONTH_FILTER_OPTIONS) counts[m.value] = 0;
    for (const item of dataList) {
      const mc = getRowMonthCode(item.tanggalBerita);
      if (mc && counts[mc] !== undefined) {
        counts[mc]++;
      }
    }
    return counts;
  }, [dataList, getRowMonthCode]);

  const monthFilteredData = useMemo(() => {
    if (selectedMonths.length === 0) return dataList;
    const monthSet = new Set(selectedMonths);
    return dataList.filter((item) =>
      monthSet.has(getRowMonthCode(item.tanggalBerita))
    );
  }, [dataList, selectedMonths, getRowMonthCode]);

  const verifCounts = useMemo(() => {
    let sudah = 0;
    let belum = 0;
    for (const item of monthFilteredData) {
      if (checkIsRowVerified(item)) sudah++;
      else belum++;
    }
    return { total: monthFilteredData.length, sudah, belum };
  }, [monthFilteredData]);

  const relevansiCounts = useMemo(() => {
    let relevan = 0;
    let tidakRelevan = 0;
    let belumDinilai = 0;
    for (const item of monthFilteredData) {
      const rel = (item.relevansi || "").trim().toLowerCase();
      if (rel === "relevan") relevan++;
      else if (rel === "tidak relevan") tidakRelevan++;
      else belumDinilai++;
    }
    return {
      total: monthFilteredData.length,
      relevan,
      tidakRelevan,
      belumDinilai,
    };
  }, [monthFilteredData]);

  const filteredData = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return monthFilteredData.filter((item) => {
      const isVerified = checkIsRowVerified(item);
      const rowKey = `${item.tabName}::${item.rowNumber}`;
      if (verifFilter === "SUDAH" && !isVerified) return false;
      if (verifFilter === "BELUM" && isVerified && !pinnedRowKeys.has(rowKey)) {
        return false;
      }

      const relLower = (item.relevansi || "").trim().toLowerCase();
      if (relevansiFilter === "RELEVAN" && relLower !== "relevan") return false;
      if (relevansiFilter === "TIDAK_RELEVAN" && relLower !== "tidak relevan") {
        return false;
      }
      if (
        relevansiFilter === "BELUM" &&
        (relLower === "relevan" || relLower === "tidak relevan")
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.judulBerita.toLowerCase().includes(q) ||
        item.sumberBerita.toLowerCase().includes(q) ||
        item.ringkasanBerita.toLowerCase().includes(q) ||
        (item.catatan || "").toLowerCase().includes(q) ||
        item.verifikator.toLowerCase().includes(q)
      );
    });
  }, [
    monthFilteredData,
    verifFilter,
    relevansiFilter,
    pinnedRowKeys,
    searchTerm,
  ]);

  const fetchExportHistory = useCallback(
    async (tema: string, tabName?: string, updateTableMap = true) => {
      try {
        const params = new URLSearchParams({ tema });
        if (tabName) params.set("tabName", tabName);
        const res = await fetch(`/api/sheets/export?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (res.ok && json.success) {
          const cnt = Number(json.totalCountForTema || 0);
          if (updateTableMap) {
            setExportedMap(json.exportedMap || {});
            setExportHistoryTemaCount(cnt);
          }
          setExportModalHistoryCount(cnt);
        }
      } catch {
      }
    },
    []
  );

  useEffect(() => {
    if (!isHydrated || !selectedTema || !selectedTab) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        void fetchExportHistory(selectedTema, selectedTab, true);
      }
    });
    return () => {
      active = false;
    };
  }, [isHydrated, selectedTema, selectedTab, fetchExportHistory]);

  const loadTabsForExportTema = useCallback(
    async (tema: string, preferTab?: string) => {
      if (tema === selectedTema && availableTabs.length > 0) {
        setExportAvailableTabs(availableTabs);
        setExportSelectedTabs(
          preferTab && availableTabs.includes(preferTab)
            ? [preferTab]
            : availableTabs
        );
        return;
      }
      setExportLoadingTabs(true);
      setExportAvailableTabs([]);
      setExportSelectedTabs([]);
      try {
        const res = await fetch(
          `/api/sheets?tema=${encodeURIComponent(tema)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        const tabs: string[] = Array.isArray(json.availableTabs)
          ? json.availableTabs
          : [];
        setExportAvailableTabs(tabs);
        setExportSelectedTabs(tabs);
      } catch {
        setExportError("Gagal memuat daftar sektor untuk tema ini.");
      } finally {
        setExportLoadingTabs(false);
      }
    },
    [selectedTema, availableTabs]
  );

  const openExportModal = () => {
    setExportError("");
    setExportTema(selectedTema);
    setExportSelectedMonths(
      selectedMonths.length > 0 ? [...selectedMonths] : [...ALL_MONTH_CODES]
    );
    setExportVerif(verifFilter);
    setExportRelevansi(relevansiFilter);
    setExportSearch(searchTerm);
    setExportIncludeRekap(true);
    setExportHistoryFilter("SEMUA");
    setExportMarkAsExported(true);
    setConfirmResetExportHistory(false);
    setExportModalHistoryCount(exportHistoryTemaCount);
    setExportModalOpen(true);
    loadTabsForExportTema(
      selectedTema,
      selectedTema === "Ketenagakerjaan" ? selectedTab : undefined
    );
    fetchExportHistory(selectedTema, selectedTab, true);
  };

  const handleExportTemaChange = (nextTema: string) => {
    setExportTema(nextTema);
    setExportError("");
    setConfirmResetExportHistory(false);
    loadTabsForExportTema(nextTema);
    fetchExportHistory(
      nextTema,
      nextTema === selectedTema ? selectedTab : undefined,
      nextTema === selectedTema
    );
  };

  const handleResetExportHistory = async () => {
    if (resettingExportHistory) return;
    setResettingExportHistory(true);
    setExportError("");
    try {
      const res = await fetch("/api/sheets/export", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tema: exportTema }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal mereset riwayat export.");
      }
      setConfirmResetExportHistory(false);
      setExportModalHistoryCount(0);
      if (exportTema === selectedTema) {
        setExportedMap({});
        setExportHistoryTemaCount(0);
      }
      setSyncMessage({
        type: "ok",
        text:
          json.message ||
          `Riwayat export Anda untuk tema ${exportTema} berhasil direset.`,
      });
    } catch (err: unknown) {
      setExportError(
        err instanceof Error ? err.message : "Gagal mereset riwayat export."
      );
    } finally {
      setResettingExportHistory(false);
    }
  };

  const toggleExportTab = (tab: string) => {
    setExportSelectedTabs((prev) => {
      const exists = prev.includes(tab);
      const next = exists ? prev.filter((t) => t !== tab) : [...prev, tab];
      return exportAvailableTabs.filter((t) => next.includes(t));
    });
  };

  const toggleExportMonth = (code: string) => {
    setExportSelectedMonths((prev) => {
      const exists = prev.includes(code);
      const next = exists ? prev.filter((m) => m !== code) : [...prev, code];
      return MONTH_FILTER_OPTIONS.map((m) => m.value).filter((v) =>
        next.includes(v)
      );
    });
  };

  const handleConfirmExportExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exportingExcel) return;
    if (exportAvailableTabs.length > 0 && exportSelectedTabs.length === 0) {
      setExportError("Pilih minimal 1 sektor untuk diekspor.");
      return;
    }
    if (exportSelectedMonths.length === 0) {
      setExportError("Pilih minimal 1 bulan berita untuk diekspor.");
      return;
    }

    setExportingExcel(true);
    setExportError("");
    setSyncMessage(null);

    try {
      const payloadMonths =
        exportSelectedMonths.length >= ALL_MONTH_CODES.length
          ? []
          : exportSelectedMonths;
      const res = await fetch("/api/sheets/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tema: exportTema,
          selectedTabs: exportSelectedTabs,
          selectedMonths: payloadMonths,
          verifFilter: exportVerif,
          relevansiFilter: exportRelevansi,
          exportHistoryFilter,
          markAsExported: exportMarkAsExported,
          searchTerm: exportSearch,
          includeRekap: exportIncludeRekap,
        }),
      });

      if (!res.ok) {
        let errMsg = "Gagal mengekspor data ke Excel.";
        try {
          const j = await res.json();
          if (j?.error) errMsg = j.error;
        } catch {}
        throw new Error(errMsg);
      }

      const blob = await res.blob();
      const disp = res.headers.get("Content-Disposition") || "";
      const fnMatch = disp.match(/filename="([^"]+)"/i);
      const filename = fnMatch?.[1] || `${exportTema}.xlsx`;
      const totalRowsHdr = Number(res.headers.get("X-Export-Total-Rows") || 0);
      const totalTabsHdr = Number(
        res.headers.get("X-Export-Total-Tabs") || exportSelectedTabs.length || 1
      );

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      if (exportMarkAsExported && totalRowsHdr > 0) {
        fetchExportHistory(
          selectedTema,
          selectedTab,
          exportTema === selectedTema
        );
      }

      setExportModalOpen(false);
      setSyncMessage({
        type: "ok",
        text: `Berhasil mengunduh Excel (${totalRowsHdr.toLocaleString("id-ID")} berita • ${totalTabsHdr} tab sektor${exportIncludeRekap ? " + REKAP" : ""}).`,
      });
    } catch (err: unknown) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Gagal mengekspor data ke Excel."
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedData = filteredData.slice(startIndex, endIndex);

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

  return (
    <div className="space-y-5 w-full min-w-0 relative">
      {/* Notifikasi Status */}
      {(savingRow !== null || deletingRow || movingRow || syncMessage !== null) && (
        <div className="fixed top-13 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center px-4 w-max max-w-[90vw]">
          {savingRow !== null || deletingRow || movingRow ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/95 dark:bg-slate-900/95 text-blue-600 dark:text-blue-400 border border-blue-200/90 dark:border-blue-800/80 shadow-md shadow-blue-950/5 backdrop-blur-md transition-all duration-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>
                {deletingRow
                  ? "Menghapus baris berita..."
                  : movingRow
                    ? "Memindahkan berita ke sektor lain..."
                    : `Menyimpan baris #${savingRow}...`}
              </span>
            </div>
          ) : syncMessage ? (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-md backdrop-blur-md transition-all duration-200 ${
                syncMessage.type === "ok"
                  ? "bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/80 shadow-emerald-950/5"
                  : "bg-rose-50/95 dark:bg-rose-950/90 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/80 shadow-rose-950/5"
              }`}
            >
              {syncMessage.type === "ok" ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span className="truncate max-w-[75vw]">{syncMessage.text}</span>
            </div>
          ) : null}
        </div>
      )}

      {/* Header & Filter */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="truncate">Verifikasi Berita</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Pilih sektor untuk memeriksa, menyaring, dan mengekspor status pemberitaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openExportModal}
              disabled={loading}
              title="Buka pengaturan Export Excel (.xlsx) lintas sektor, bulan, status & relevansi"
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              disabled={!selectedTab || loading}
              title="Tambah berita manual (Koran, TV, Radio, Medsos, Online)"
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Tambah Berita</span>
            </button>

            <button
              type="button"
              onClick={() => fetchSheetData(selectedTema, selectedTab, true)}
              disabled={loading}
              title="Muat ulang sektor ini"
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${loading ? "animate-spin" : ""}`}
              />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmPermanentId(null);
                setConfirmEmptyTrash(false);
                setTrashOpen(true);
              }}
              title="Buka Tempat Sampah berita yang dihapus sementara"
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200/90 dark:border-rose-800/70 text-xs font-semibold text-rose-700 dark:text-rose-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Tempat Sampah</span>
              {trashTotalCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold leading-none">
                  {trashTotalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
          <FilterSingleSelect
            prefixLabel="Tema:"
            value={selectedTema}
            options={TEMA_FILTER_OPTIONS}
            menuWidthClass="w-64"
            onChange={(val) => handleTemaChange(val)}
          />

          <FilterSingleSelect
            prefixLabel="Sektor:"
            value={selectedTab}
            options={availableTabs.map((tab) => ({ value: tab, label: tab }))}
            placeholder="Memuat daftar sektor..."
            disabled={availableTabs.length === 0 || loading}
            menuWidthClass="w-72"
            onChange={(val) => handleTabChange(val)}
          />

          <MonthMultiFilter
            selectedMonths={selectedMonths}
            monthCounts={monthCounts}
            totalCount={dataList.length}
            onChange={(nextMonths) => {
              setSelectedMonths(nextMonths);
              setPinnedRowKeys(new Set());
              setCurrentPage(1);
            }}
          />

          <FilterSingleSelect
            prefixLabel="Status:"
            value={verifFilter}
            options={[
              { value: "SEMUA", label: "Semua", count: verifCounts.total },
              {
                value: "BELUM",
                label: "Belum Diverifikasi",
                count: verifCounts.belum,
              },
              {
                value: "SUDAH",
                label: "Sudah Diverifikasi",
                count: verifCounts.sudah,
              },
            ]}
            menuWidthClass="w-60"
            onChange={(val) => {
              setVerifFilter(val as VerifFilterType);
              setPinnedRowKeys(new Set());
              setCurrentPage(1);
            }}
          />

          <FilterSingleSelect
            prefixLabel="Relevansi:"
            value={relevansiFilter}
            options={[
              { value: "SEMUA", label: "Semua", count: relevansiCounts.total },
              {
                value: "RELEVAN",
                label: "Relevan",
                count: relevansiCounts.relevan,
              },
              {
                value: "TIDAK_RELEVAN",
                label: "Tidak Relevan",
                count: relevansiCounts.tidakRelevan,
              },
              {
                value: "BELUM",
                label: "Belum Dinilai",
                count: relevansiCounts.belumDinilai,
              },
            ]}
            menuWidthClass="w-56"
            onChange={(val) => {
              setRelevansiFilter(val as RelevansiFilterType);
              setPinnedRowKeys(new Set());
              setCurrentPage(1);
            }}
          />

          <div className="relative h-8 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari berita / catatan..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Tabel Verifikasi */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-auto max-h-[72vh] w-full min-h-[420px] pb-32">
          <table className="w-max border-collapse text-left">
            <thead className="sticky top-0 z-20">
              <tr className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-800 py-2.5 px-3 text-center w-[46px] min-w-[46px] border-r border-slate-200 dark:border-slate-700"
                >
                  No.
                </th>
                <th
                  rowSpan={2}
                  className="sticky left-[46px] z-30 bg-slate-50 dark:bg-slate-800 py-2.5 px-4 w-[330px] min-w-[330px] max-w-[330px] border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(15,23,42,0.08)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)]"
                >
                  <div>Judul Berita</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Klik teks untuk edit)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[175px] max-w-[175px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Sumber Berita</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Tautan / Cetak)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 text-center w-[125px] border-r border-slate-200 dark:border-slate-700"
                >
                  Tanggal Berita
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-4 w-[400px] max-w-[400px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Ringkasan Berita</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Klik teks untuk edit)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[125px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Sumber</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Kategori Media)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[115px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Relevansi</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Relevan / Tidak)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[215px] max-w-[215px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Catatan</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Klik teks untuk isi)
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[220px] border-r border-slate-200 dark:border-slate-700"
                >
                  <div>Indikator Terdampak</div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    (Multi-Pilihan)
                  </div>
                </th>
                <th
                  colSpan={7}
                  className="py-2 px-3 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-700/50"
                >
                  Dampak Indikator
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 w-[140px] border-r border-slate-200 dark:border-slate-700"
                >
                  Verifikator
                </th>
                <th
                  rowSpan={2}
                  className="py-2.5 px-3 text-center w-[135px] border-r border-slate-200 dark:border-slate-700"
                >
                  Tanggal Verifikasi
                </th>
                <th rowSpan={2} className="py-2.5 px-2.5 text-center w-[76px]">
                  Aksi
                </th>
              </tr>
              <tr className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  Bekerja
                </th>
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  Pengangguran
                </th>
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  BAK
                </th>
                <th className="py-2 px-2.5 text-center w-[125px] border-r border-slate-200 dark:border-slate-700">
                  Upah / Pendapatan
                </th>
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  Kemiskinan
                </th>
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  Ketimpangan
                </th>
                <th className="py-2 px-2.5 text-center w-[118px] border-r border-slate-200 dark:border-slate-700">
                  IDI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70 text-xs">
              {loading && (
                <tr>
                  <td colSpan={19} className="py-12 px-6 text-slate-500">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>
                        Mengambil data berita dari{" "}
                        <strong>
                          {selectedTab ? selectedTab : selectedTema}
                        </strong>
                        ...
                      </span>
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                paginatedData.map((item) => (
                  <tr
                    key={`${item.tabName}-${item.rowNumber}`}
                    className="group/row hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                  >
                    {(() => {
                      const exportedAtWib =
                        exportedMap[
                          computeExportArticleKey(
                            item.sumberBerita,
                            item.judulBerita
                          )
                        ];
                      return (
                        <td
                          title={
                            exportedAtWib
                              ? `Sudah Anda export pada ${exportedAtWib} WIB`
                              : undefined
                          }
                          className={`sticky left-0 z-10 bg-white dark:bg-[#1E293B] group-hover/row:bg-slate-50 dark:group-hover/row:bg-slate-800/90 py-2.5 px-2 text-center w-[46px] min-w-[46px] border-r border-slate-100 dark:border-slate-800 transition-colors ${
                            exportedAtWib
                              ? "font-semibold text-slate-800 dark:text-slate-100 shadow-[inset_3px_0_0_0_#10b981] dark:shadow-[inset_3px_0_0_0_#34d399]"
                              : "font-medium text-slate-500"
                          }`}
                        >
                          <div>{item.no}</div>
                          {exportedAtWib && (
                            <div
                              className="mt-0.5 flex justify-center text-emerald-600 dark:text-emerald-400"
                              aria-label="Sudah Anda export"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </td>
                      );
                    })()}
                    <td className="sticky left-[46px] z-10 bg-white dark:bg-[#1E293B] group-hover/row:bg-slate-50 dark:group-hover/row:bg-slate-800/90 py-2.5 px-4 w-[330px] min-w-[330px] max-w-[330px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed whitespace-normal break-words border-r border-slate-100 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(15,23,42,0.08)] dark:shadow-[2px_0_6px_-2px_rgba(0,0,0,0.45)] transition-colors">
                      {editingCell?.rowNumber === item.rowNumber &&
                      editingCell.field === "judulBerita" ? (
                        <div className="space-y-1.5 font-normal">
                          <textarea
                            value={inlineDraft}
                            onChange={(e) => setInlineDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                e.preventDefault();
                                cancelEditInlineCell();
                              } else if (
                                e.key === "Enter" &&
                                (e.ctrlKey || e.metaKey || !e.shiftKey)
                              ) {
                                e.preventDefault();
                                commitEditInlineCell(
                                  item.rowNumber,
                                  "judulBerita"
                                );
                              }
                            }}
                            rows={3}
                            autoFocus
                            placeholder="Tulis judul berita..."
                            className="w-full bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-500 rounded-md p-2 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              Enter simpan · Esc batal
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditInlineCell}
                                className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitEditInlineCell(
                                    item.rowNumber,
                                    "judulBerita"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Simpan
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() =>
                            startEditInlineCell(item, "judulBerita")
                          }
                          title="Klik untuk mengedit judul berita"
                          className="group relative rounded-md p-1.5 -m-1.5 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors cursor-pointer"
                        >
                          <div className="pr-5">{item.judulBerita}</div>
                          <Pencil className="w-3 h-3 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 absolute top-2 right-2 opacity-35 group-hover:opacity-100 transition-opacity" />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 w-[175px] max-w-[175px] border-r border-slate-100 dark:border-slate-800">
                      {editingCell?.rowNumber === item.rowNumber &&
                      editingCell.field === "sumberBerita" ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={inlineDraft}
                            onChange={(e) => setInlineDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                e.preventDefault();
                                cancelEditInlineCell();
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                commitEditInlineCell(
                                  item.rowNumber,
                                  "sumberBerita"
                                );
                              }
                            }}
                            autoFocus
                            placeholder="URL atau nama media..."
                            className="w-full h-7 bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-500 rounded px-2 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={cancelEditInlineCell}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                commitEditInlineCell(
                                  item.rowNumber,
                                  "sumberBerita"
                                )
                              }
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            >
                              <Check className="w-2.5 h-2.5" />
                              Simpan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="group flex items-center justify-between gap-1 w-full">
                          {/^https?:\/\//i.test(item.sumberBerita) ? (
                            <a
                              href={item.sumberBerita}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={item.sumberBerita}
                              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium min-w-0 flex-1"
                            >
                              <span className="truncate">
                                {item.sumberBerita.replace(
                                  /^https?:\/\/(www\.)?/,
                                  ""
                                )}
                              </span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span
                              onClick={() =>
                                startEditInlineCell(item, "sumberBerita")
                              }
                              title={
                                item.sumberBerita || "Klik untuk isi sumber"
                              }
                              className="block truncate text-slate-600 dark:text-slate-300 font-medium min-w-0 flex-1 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400"
                            >
                              {item.sumberBerita || (
                                <span className="italic text-slate-400 dark:text-slate-500 font-normal">
                                  Isi sumber...
                                </span>
                              )}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              startEditInlineCell(item, "sumberBerita")
                            }
                            title="Edit sumber berita"
                            className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 opacity-40 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <CustomDatePicker
                        size="xs"
                        allowClear
                        value={parseToISODate(item.tanggalBerita)}
                        displayText={item.tanggalBerita || ""}
                        placeholder="DD-MM-YYYY"
                        onChange={(iso) =>
                          handleTanggalBeritaChange(item.rowNumber, iso)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-4 w-[400px] max-w-[400px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-normal break-words border-r border-slate-100 dark:border-slate-800">
                      {editingCell?.rowNumber === item.rowNumber &&
                      editingCell.field === "ringkasanBerita" ? (
                        <div className="space-y-1.5">
                          <textarea
                            value={inlineDraft}
                            onChange={(e) => setInlineDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                e.preventDefault();
                                cancelEditInlineCell();
                              } else if (
                                e.key === "Enter" &&
                                (e.ctrlKey || e.metaKey)
                              ) {
                                e.preventDefault();
                                commitEditInlineCell(
                                  item.rowNumber,
                                  "ringkasanBerita"
                                );
                              }
                            }}
                            rows={4}
                            autoFocus
                            placeholder="Tulis ringkasan berita..."
                            className="w-full bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-500 rounded-md p-2 text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              Ctrl+Enter simpan · Esc batal
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditInlineCell}
                                className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitEditInlineCell(
                                    item.rowNumber,
                                    "ringkasanBerita"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Simpan
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() =>
                            startEditInlineCell(item, "ringkasanBerita")
                          }
                          title="Klik untuk mengedit ringkasan berita"
                          className="group relative rounded-md p-1.5 -m-1.5 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors cursor-pointer"
                        >
                          <div className="pr-5">
                            {item.ringkasanBerita ? (
                              <span>{item.ringkasanBerita}</span>
                            ) : (
                              <span className="italic text-slate-400 dark:text-slate-500">
                                Klik untuk menambahkan ringkasan...
                              </span>
                            )}
                          </div>
                          <Pencil className="w-3 h-3 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 absolute top-2 right-2 opacity-40 group-hover:opacity-100 transition-opacity" />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.sumberMedia}
                        options={SUMBER_MEDIA_OPTIONS}
                        styleMap={SUMBER_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(item.rowNumber, "sumberMedia", val)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.relevansi}
                        options={RELEVANSI_OPTIONS}
                        styleMap={RELEVANSI_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(item.rowNumber, "relevansi", val)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-3 w-[215px] max-w-[215px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-normal break-words border-r border-slate-100 dark:border-slate-800">
                      {editingCell?.rowNumber === item.rowNumber &&
                      editingCell.field === "catatan" ? (
                        <div className="space-y-1.5">
                          <textarea
                            value={inlineDraft}
                            onChange={(e) => setInlineDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                e.preventDefault();
                                cancelEditInlineCell();
                              } else if (
                                e.key === "Enter" &&
                                (e.ctrlKey || e.metaKey || !e.shiftKey)
                              ) {
                                e.preventDefault();
                                commitEditInlineCell(item.rowNumber, "catatan");
                              }
                            }}
                            rows={2}
                            autoFocus
                            placeholder="Tulis catatan verifikasi..."
                            className="w-full bg-white dark:bg-slate-900 border border-blue-400 dark:border-blue-500 rounded-md p-2 text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={cancelEditInlineCell}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                commitEditInlineCell(item.rowNumber, "catatan")
                              }
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            >
                              <Check className="w-2.5 h-2.5" />
                              Simpan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => startEditInlineCell(item, "catatan")}
                          title="Klik untuk mengisi atau mengedit catatan"
                          className="group relative rounded-md p-1.5 -m-1.5 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors cursor-pointer min-h-[28px]"
                        >
                          <div className="pr-4 text-[11px]">
                            {item.catatan ? (
                              <span className="text-slate-700 dark:text-slate-200">
                                {item.catatan}
                              </span>
                            ) : (
                              <span className="italic text-slate-400 dark:text-slate-500">
                                Tambah catatan...
                              </span>
                            )}
                          </div>
                          <Pencil className="w-3 h-3 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 absolute top-1.5 right-1.5 opacity-35 group-hover:opacity-100 transition-opacity" />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipMultiSelect
                        value={item.indikatorTerdampak}
                        options={INDIKATOR_TERDAMPAK_OPTIONS}
                        styleMap={INDIKATOR_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(
                            item.rowNumber,
                            "indikatorTerdampak",
                            val
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakBekerja}
                        options={DAMPAK_3_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(
                            item.rowNumber,
                            "dampakBekerja",
                            val
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakPengangguran}
                        options={DAMPAK_3_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(
                            item.rowNumber,
                            "dampakPengangguran",
                            val
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakBAK}
                        options={DAMPAK_3_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(item.rowNumber, "dampakBAK", val)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakUpah}
                        options={DAMPAK_3_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(item.rowNumber, "dampakUpah", val)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakKemiskinan}
                        options={DAMPAK_2_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(
                            item.rowNumber,
                            "dampakKemiskinan",
                            val
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakKetimpangan}
                        options={DAMPAK_2_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(
                            item.rowNumber,
                            "dampakKetimpangan",
                            val
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <ChipSingleSelect
                        value={item.dampakIDI}
                        options={DAMPAK_2_OPTIONS}
                        styleMap={DAMPAK_CHIP_STYLE}
                        onChange={(val) =>
                          handleSelectChange(item.rowNumber, "dampakIDI", val)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <input
                        type="text"
                        value={item.verifikator === "-" ? "" : item.verifikator}
                        onChange={(e) =>
                          handleVerifikatorInput(item.rowNumber, e.target.value)
                        }
                        onBlur={() => handleVerifikatorCommit(item.rowNumber)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                        placeholder="Ketik nama..."
                        className="w-full h-6 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded px-2 text-[11px] font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:italic focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-slate-100 dark:border-slate-800">
                      <CustomDatePicker
                        size="xs"
                        allowClear
                        value={item.tanggalVerifikasi}
                        displayText={
                          item.tanggalVerifikasi
                            ? formatToDDMMYYYY(item.tanggalVerifikasi)
                            : ""
                        }
                        placeholder="DD-MM-YYYY"
                        onChange={(iso) =>
                          handleDateChange(item.rowNumber, iso)
                        }
                      />
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          disabled={deletingRow || editSubmitting || movingRow}
                          title={`Edit detail berita No. ${item.no}`}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {selectedTema === "Ketenagakerjaan" &&
                          availableTabs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => openMoveModal(item)}
                              disabled={
                                deletingRow || editSubmitting || movingRow
                              }
                              title={`Pindahkan berita No. ${item.no} ke sektor lain`}
                              className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer disabled:opacity-40"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setRowToDelete(item)}
                          disabled={deletingRow || movingRow}
                          title={`Hapus berita No. ${item.no}`}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {!loading && paginatedData.length === 0 && (
                <tr>
                  <td colSpan={19} className="py-12 px-6 text-slate-400">
                    Belum ada berita yang cocok dengan filter status atau pencarian pada sektor &ldquo;{selectedTab}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span>Tampilkan</span>
              <CustomSelect
                size="xs"
                value={String(itemsPerPage)}
                onChange={(val) => {
                  const nextSize = Number(val);
                  setItemsPerPage(nextSize);
                  setPinnedRowKeys(new Set());
                  setCurrentPage(1);
                  try {
                    localStorage.setItem(
                      STORAGE_KEY_PAGE_SIZE,
                      String(nextSize)
                    );
                  } catch {}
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
              berita
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPinnedRowKeys(new Set());
                setCurrentPage((p) => Math.max(1, p - 1));
              }}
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
                  onClick={() => {
                    setPinnedRowKeys(new Set());
                    setCurrentPage(Number(page));
                  }}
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
              onClick={() => {
                setPinnedRowKeys(new Set());
                setCurrentPage((p) => Math.min(totalPages, p + 1));
              }}
              disabled={safeCurrentPage >= totalPages || loading}
              title="Halaman Berikutnya"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Edit Berita */}
      {rowToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                  <Pencil className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Edit Detail Berita (No. {rowToEdit.no})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {rowToEdit.tema} →{" "}
                    <strong className="text-blue-600 dark:text-blue-400">
                      {rowToEdit.tabName}
                    </strong>{" "}
                    (Baris #{rowToEdit.rowNumber})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !editSubmitting && setRowToEdit(null)}
                disabled={editSubmitting}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedNews} className="p-5 space-y-3.5">
              {editFormError && (
                <div className="rounded-md px-3 py-2 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{editFormError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Judul Berita <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editForm.judulBerita}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      judulBerita: e.target.value,
                    }))
                  }
                  placeholder="Masukkan judul berita..."
                  className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Kategori Media
                  </label>
                  <CustomSelect
                    size="md"
                    value={editForm.sumberMedia}
                    onChange={(val) =>
                      setEditForm((prev) => ({
                        ...prev,
                        sumberMedia: val,
                      }))
                    }
                    buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                    options={SUMBER_MEDIA_OPTIONS.map((opt) => ({
                      value: opt,
                      label: opt,
                    }))}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Tanggal Berita
                  </label>
                  <CustomDatePicker
                    size="md"
                    value={editForm.tanggalBeritaISO}
                    displayText={
                      editForm.tanggalBeritaISO
                        ? formatToDDMMYYYY(editForm.tanggalBeritaISO)
                        : rowToEdit.tanggalBerita || ""
                    }
                    placeholder="DD-MM-YYYY"
                    onChange={(iso) =>
                      setEditForm((prev) => ({
                        ...prev,
                        tanggalBeritaISO: iso,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Sumber Berita (Tautan URL / Nama Media Cetak, TV, Radio)
                </label>
                <input
                  type="text"
                  value={editForm.sumberBerita}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      sumberBerita: e.target.value,
                    }))
                  }
                  placeholder="https://... atau Pikiran Rakyat Hal. 4"
                  className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Ringkasan Berita
                </label>
                <textarea
                  rows={4}
                  value={editForm.ringkasanBerita}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      ringkasanBerita: e.target.value,
                    }))
                  }
                  placeholder="Ringkasan singkat isi berita..."
                  className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md p-2.5 text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRowToEdit(null)}
                  disabled={editSubmitting}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {editSubmitting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Berita */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                  <Plus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Tambah Berita Manual
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    Tujuan:{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {selectedTema}
                    </strong>{" "}
                    →{" "}
                    <strong className="text-blue-600 dark:text-blue-400">
                      {selectedTab}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !addSubmitting && setAddModalOpen(false)}
                disabled={addSubmitting}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualNews} className="p-5 space-y-3.5">
              {addFormError && (
                <div className="rounded-md px-3 py-2 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{addFormError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Judul Berita <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addForm.judulBerita}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      judulBerita: e.target.value,
                    }))
                  }
                  placeholder="Masukkan judul berita atau fenomena..."
                  className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Kategori Media
                  </label>
                  <CustomSelect
                    size="md"
                    value={addForm.sumberMedia}
                    onChange={(val) =>
                      setAddForm((prev) => ({
                        ...prev,
                        sumberMedia: val,
                      }))
                    }
                    buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                    options={SUMBER_MEDIA_OPTIONS.map((opt) => ({
                      value: opt,
                      label: opt,
                    }))}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Tanggal Berita
                  </label>
                  <CustomDatePicker
                    size="md"
                    value={addForm.tanggalBerita}
                    displayText={
                      addForm.tanggalBerita
                        ? formatToDDMMYYYY(addForm.tanggalBerita)
                        : ""
                    }
                    placeholder="DD-MM-YYYY"
                    onChange={(iso) =>
                      setAddForm((prev) => ({
                        ...prev,
                        tanggalBerita: iso,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Sumber Berita (Tautan URL / Nama Media Cetak, TV, Radio)
                </label>
                <input
                  type="text"
                  value={addForm.sumberBerita}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      sumberBerita: e.target.value,
                    }))
                  }
                  placeholder="Contoh: https://... atau Koran Lokal Hal. 4 / TV Nasional"
                  className="w-full h-9 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Ringkasan Berita
                </label>
                <textarea
                  rows={3}
                  value={addForm.ringkasanBerita}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      ringkasanBerita: e.target.value,
                    }))
                  }
                  placeholder="Ringkasan singkat isi berita atau fenomena sosial ekonomi terkait..."
                  className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md p-2.5 text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Status Relevansi Awal (Opsional)
                </label>
                <CustomSelect
                  size="md"
                  value={addForm.relevansi}
                  onChange={(val) =>
                    setAddForm((prev) => ({
                      ...prev,
                      relevansi: val,
                    }))
                  }
                  buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                  options={[
                    { value: "", label: "Belum Dinilai" },
                    ...RELEVANSI_OPTIONS.map((opt) => ({
                      value: opt,
                      label: opt,
                    })),
                  ]}
                />
                {addForm.relevansi && currentUserName && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Nama verifikator akan otomatis diisi:{" "}
                    <strong>{currentUserName}</strong> (tanggal hari ini).
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  disabled={addSubmitting}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {addSubmitting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Simpan Berita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus Berita */}
      {rowToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pindahkan ke Tempat Sampah?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Berita{" "}
                  <strong className="text-slate-900 dark:text-slate-100">
                    &ldquo;{rowToDelete.judulBerita}&rdquo;
                  </strong>{" "}
                  (No. {rowToDelete.no}) pada sektor{" "}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {rowToDelete.tabName}
                  </strong>{" "}
                  akan dihapus dari tabel utama (beserta salinannya pada tema
                  terkait jika ada) dan disimpan sementara di{" "}
                  <strong className="text-slate-900 dark:text-slate-100">
                    Tempat Sampah
                  </strong>
                  . Anda masih dapat memulihkannya kembali ke seluruh tema
                  asalnya sewaktu-waktu.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRowToDelete(null)}
                disabled={deletingRow}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeDeleteSingleRow}
                disabled={deletingRow}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {deletingRow && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Pindahkan ke Sampah
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tempat Sampah */}
      {trashOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-4xl w-full max-h-[86vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>Tempat Sampah Berita</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {filteredTrashItems.length} item
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Berita yang dihapus tersimpan sementara di sini dan dapat
                    dipulihkan kembali ke sektor asalnya.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTrashOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <CustomSelect
                  size="sm"
                  prefix="Tema:"
                  value={trashTemaFilter}
                  onChange={(val) => {
                    setTrashTemaFilter(val);
                    setConfirmEmptyTrash(false);
                  }}
                  className="w-[175px]"
                  buttonClassName="bg-white dark:bg-slate-800"
                  options={[
                    { value: "ALL", label: "Semua Tema" },
                    { value: "Ketenagakerjaan", label: "Ketenagakerjaan" },
                    { value: "Kemiskinan", label: "Kemiskinan" },
                    { value: "Ketimpangan", label: "Ketimpangan" },
                    { value: "IDI", label: "IDI" },
                  ]}
                />

                <div className="relative h-8 w-[220px]">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari di tempat sampah..."
                    value={trashSearch}
                    onChange={(e) => setTrashSearch(e.target.value)}
                    className="w-full h-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchTrashData(trashTemaFilter)}
                  disabled={trashLoading}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${trashLoading ? "animate-spin" : ""}`}
                  />
                  <span>Segarkan</span>
                </button>
              </div>

              {isSuperAdmin && trashItems.length > 0 && (
                <div>
                  {confirmEmptyTrash ? (
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-md px-2.5 py-1">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        Hapus permanen semua?
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmEmptyTrash(false)}
                        disabled={emptyingTrash}
                        className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleEmptyTrash}
                        disabled={emptyingTrash}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
                      >
                        {emptyingTrash && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        Ya, Kosongkan
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmEmptyTrash(true)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/80 text-xs font-semibold text-rose-700 dark:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Kosongkan Sampah</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {trashLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Memuat isi tempat sampah...</span>
                </div>
              ) : filteredTrashItems.length === 0 ? (
                <div className="py-14 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tempat sampah kosong
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Berita yang Anda hapus dari tabel verifikasi akan muncul di
                    sini.
                  </p>
                </div>
              ) : (
                filteredTrashItems.map((item) => {
                  const isBusy = trashBusyId === item.id;
                  const isConfirmingPerm = confirmPermanentId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 space-y-2 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                INDIKATOR_CHIP_STYLE[item.tema] ||
                                "bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {item.tema}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {item.tabName}
                            </span>
                            {item.relevansi && (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  RELEVANSI_CHIP_STYLE[item.relevansi] ||
                                  "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {item.relevansi}
                              </span>
                            )}
                          </div>

                          <div className="flex items-start gap-2">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                              {item.judulBerita}
                            </h4>
                            {item.sumberBerita && (
                              <a
                                href={item.sumberBerita}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={item.sumberBerita}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 shrink-0 mt-0.5"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>

                          {item.ringkasanBerita && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                              {item.ringkasanBerita}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                            {item.tanggalBerita && (
                              <span>Tgl Berita: {item.tanggalBerita}</span>
                            )}
                            {item.verifikator && (
                              <span>Verifikator: {item.verifikator}</span>
                            )}
                            <span>
                              Dihapus: <strong>{item.deletedAtWib} WIB</strong>
                              {item.deletedBy ? ` oleh ${item.deletedBy}` : ""}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRestoreTrashItem(item)}
                            disabled={isBusy || emptyingTrash}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isBusy && !isConfirmingPerm ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <RotateCcw className="w-3 h-3" />
                            )}
                            <span>Pulihkan</span>
                          </button>

                          {isSuperAdmin &&
                            (isConfirmingPerm ? (
                              <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-md px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => setConfirmPermanentId(null)}
                                  disabled={isBusy}
                                  className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePermanentDeleteTrashItem(item.id)
                                  }
                                  disabled={isBusy}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
                                >
                                  {isBusy && (
                                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                  )}
                                  Hapus Permanen
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmPermanentId(item.id)}
                                disabled={isBusy || emptyingTrash}
                                title="Hapus permanen dari tempat sampah"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Hapus</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pindah Sektor */}
      {rowToMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Pindahkan Berita ke Sektor Lain
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    Berita No. {rowToMove.no} • Ketenagakerjaan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !movingRow && setRowToMove(null)}
                disabled={movingRow}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMoveSector} className="p-5 space-y-4">
              {moveError && (
                <div className="rounded-md px-3 py-2 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{moveError}</span>
                </div>
              )}

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 p-3 space-y-1.5">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug">
                  {rowToMove.judulBerita}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sektor saat ini:{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {selectedTab}
                  </strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Pilih Sektor Tujuan <span className="text-rose-500">*</span>
                </label>
                <CustomSelect
                  size="md"
                  accent="amber"
                  value={moveTargetTab}
                  placeholder="-- Pilih sektor tujuan --"
                  disabled={movingRow}
                  onChange={(val) => {
                    setMoveTargetTab(val);
                    if (moveError) setMoveError("");
                  }}
                  buttonClassName="bg-slate-50 dark:bg-slate-800/90"
                  options={availableTabs
                    .filter((tab) => tab !== selectedTab)
                    .map((tab) => ({ value: tab, label: tab }))}
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Berita beserta seluruh isian verifikasinya akan disalin ke baris
                  paling bawah sektor tujuan, lalu dihapus rapi dari sektor ini.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRowToMove(null)}
                  disabled={movingRow}
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={movingRow || !moveTargetTab}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {movingRow ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  )}
                  Pindahkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Export Excel */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                  <Download className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Pengaturan Export Excel (.xlsx)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Pilih sektor, bulan, status verifikasi, dan relevansi. Setiap sektor menjadi tab sheet tersendiri dalam 1 file Excel.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !exportingExcel && setExportModalOpen(false)}
                disabled={exportingExcel}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmExportExcel}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              {exportError && (
                <div className="rounded-md px-3 py-2 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{exportError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  1. Tema / Database
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TEMA_FILTER_OPTIONS.map((t) => {
                    const active = exportTema === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        disabled={exportingExcel}
                        onClick={() => handleExportTemaChange(t.value)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer text-center truncate ${
                          active
                            ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300"
                            : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                      >
                        {t.value}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    2. Sektor / Tab Sheet ({exportSelectedTabs.length}/
                    {exportAvailableTabs.length} dipilih)
                  </label>
                  {exportAvailableTabs.length > 1 && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        disabled={exportingExcel || exportLoadingTabs}
                        onClick={() =>
                          setExportSelectedTabs([...exportAvailableTabs])
                        }
                        className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                      >
                        Pilih Semua ({exportAvailableTabs.length})
                      </button>
                      {exportTema === selectedTema && selectedTab && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <button
                            type="button"
                            disabled={exportingExcel || exportLoadingTabs}
                            onClick={() => setExportSelectedTabs([selectedTab])}
                            className="text-slate-600 dark:text-slate-300 font-semibold hover:underline cursor-pointer"
                          >
                            Sektor Aktif Saja
                          </button>
                        </>
                      )}
                      <span className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <button
                        type="button"
                        disabled={exportingExcel || exportLoadingTabs}
                        onClick={() => setExportSelectedTabs([])}
                        className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    </div>
                  )}
                </div>

                {exportLoadingTabs ? (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    <span>Memuat daftar sektor {exportTema}...</span>
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-2 max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {exportAvailableTabs.map((tab) => {
                      const checked = exportSelectedTabs.includes(tab);
                      return (
                        <button
                          key={tab}
                          type="button"
                          disabled={exportingExcel}
                          onClick={() => toggleExportTab(tab)}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer ${
                            checked
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                              checked
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                            }`}
                          >
                            {checked && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                          <span className="truncate">{tab}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    3. Bulan Berita{" "}
                    <span className="font-normal text-slate-400">
                      (
                      {exportSelectedMonths.length === ALL_MONTH_CODES.length
                        ? "Semua 12 bulan dipilih"
                        : exportSelectedMonths.length === 0
                          ? "0/12 bulan dipilih"
                          : `${exportSelectedMonths.length}/12 bulan dipilih`}
                      )
                    </span>
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      disabled={exportingExcel}
                      onClick={() =>
                        setExportSelectedMonths([...ALL_MONTH_CODES])
                      }
                      className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                    >
                      Pilih Semua ({ALL_MONTH_CODES.length})
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <button
                      type="button"
                      disabled={exportingExcel}
                      onClick={() => setExportSelectedMonths([])}
                      className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {MONTH_FILTER_OPTIONS.map((m) => {
                    const active = exportSelectedMonths.includes(m.value);
                    return (
                      <button
                        key={m.value}
                        type="button"
                        disabled={exportingExcel}
                        onClick={() => toggleExportMonth(m.value)}
                        className={`px-2 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400"
                        }`}
                      >
                        {m.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  4. Status Verifikasi
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { value: "SEMUA", label: "Semua Status" },
                    { value: "SUDAH", label: "Sudah Diverifikasi" },
                    { value: "BELUM", label: "Belum Diverifikasi" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={exportingExcel}
                      onClick={() =>
                        setExportVerif(opt.value as VerifFilterType)
                      }
                      className={`px-2 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                        exportVerif === opt.value
                          ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300"
                          : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  5. Relevansi
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {[
                    { value: "SEMUA", label: "Semua" },
                    { value: "RELEVAN", label: "Relevan" },
                    { value: "TIDAK_RELEVAN", label: "Tidak Relevan" },
                    { value: "BELUM", label: "Belum Dinilai" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={exportingExcel}
                      onClick={() =>
                        setExportRelevansi(opt.value as RelevansiFilterType)
                      }
                      className={`px-2 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                        exportRelevansi === opt.value
                          ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300"
                          : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    6. Riwayat Export Saya{" "}
                    <span className="font-normal text-slate-400">
                      (khusus akun Anda ·{" "}
                      {exportModalHistoryCount.toLocaleString("id-ID")} ditandai)
                    </span>
                  </label>
                  {exportModalHistoryCount > 0 &&
                    (confirmResetExportHistory ? (
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          disabled={exportingExcel || resettingExportHistory}
                          onClick={handleResetExportHistory}
                          className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {resettingExportHistory
                            ? "Mereset..."
                            : "Yakin Reset?"}
                        </button>
                        <span className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <button
                          type="button"
                          disabled={resettingExportHistory}
                          onClick={() => setConfirmResetExportHistory(false)}
                          className="text-slate-500 dark:text-slate-400 font-semibold hover:underline cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={exportingExcel || resettingExportHistory}
                        onClick={() => setConfirmResetExportHistory(true)}
                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Reset Riwayat ({exportModalHistoryCount.toLocaleString("id-ID")})
                      </button>
                    ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { value: "SEMUA", label: "Semua Berita" },
                    { value: "BELUM", label: "Belum Diexport" },
                    { value: "SUDAH", label: "Sudah Diexport" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={exportingExcel}
                      onClick={() =>
                        setExportHistoryFilter(
                          opt.value as ExportHistoryFilterType
                        )
                      }
                      className={`px-2 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                        exportHistoryFilter === opt.value
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div
                  onClick={() =>
                    !exportingExcel &&
                    setExportMarkAsExported((prev) => !prev)
                  }
                  className="flex items-center gap-2 pt-0.5 cursor-pointer select-none"
                >
                  <CustomCheckbox
                    checked={exportMarkAsExported}
                    onChange={setExportMarkAsExported}
                    disabled={exportingExcel}
                    accent="emerald"
                  />
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Tandai berita hasil unduhan ini sebagai{" "}
                    <strong className="text-slate-800 dark:text-slate-100">
                      sudah saya export
                    </strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    7. Filter Kata Kunci{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={exportSearch}
                    onChange={(e) => setExportSearch(e.target.value)}
                    disabled={exportingExcel}
                    placeholder="Kosongkan untuk semua berita..."
                    className="w-full h-8 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div
                  onClick={() =>
                    !exportingExcel &&
                    setExportIncludeRekap((prev) => !prev)
                  }
                  className="flex items-center gap-2 h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer select-none"
                >
                  <CustomCheckbox
                    checked={exportIncludeRekap}
                    onChange={setExportIncludeRekap}
                    disabled={exportingExcel}
                    accent="emerald"
                  />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Sertakan tab <strong>REKAP</strong> di paling depan
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sektor tanpa data pada filter ini tetap dibuatkan tab kosong ber-header.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExportModalOpen(false)}
                    disabled={exportingExcel}
                    className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={
                      exportingExcel ||
                      exportLoadingTabs ||
                      exportSelectedTabs.length === 0 ||
                      exportSelectedMonths.length === 0
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {exportingExcel ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {exportingExcel
                        ? "Menyiapkan Excel..."
                        : `Unduh Excel (${exportSelectedTabs.length} Tab)`}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
