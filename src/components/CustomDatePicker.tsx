"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTH_SHORT = [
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
];

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function getTodayWIBISO(): string {
  const now = new Date();
  const wibStr = now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" });
  const d = new Date(wibStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseISO(iso?: string): { year: number; month: number; day: number } | null {
  const m = String(iso || "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatDDMMYYYY(iso?: string): string {
  const p = parseISO(iso);
  if (!p) return "";
  return `${String(p.day).padStart(2, "0")}-${String(p.month + 1).padStart(
    2,
    "0"
  )}-${p.year}`;
}

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD atau ""
  onChange: (isoDate: string) => void;
  displayText?: string;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  size?: "xs" | "sm" | "md";
  className?: string;
  buttonClassName?: string;
}

export default function CustomDatePicker({
  value,
  onChange,
  displayText,
  placeholder = "DD-MM-YYYY",
  disabled = false,
  allowClear = false,
  size = "md",
  className = "",
  buttonClassName = "",
}: CustomDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pickerMode, setPickerMode] = useState<"days" | "months">("days");
  const [todayISO, setTodayISO] = useState("");

  const parsedInitial = parseISO(value);
  const [viewYear, setViewYear] = useState(parsedInitial ? parsedInitial.year : 2026);
  const [viewMonth, setViewMonth] = useState(parsedInitial ? parsedInitial.month : 0);

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setMounted(true);
      const today = getTodayWIBISO();
      setTodayISO(today);
      if (!parseISO(value)) {
        const p = parseISO(today);
        if (p) {
          setViewYear(p.year);
          setViewMonth(p.month);
        }
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      const currentToday = getTodayWIBISO();
      setTodayISO(currentToday);
      const parsed = parseISO(value) || parseISO(currentToday);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      }
      setPickerMode("days");
    }
    setOpen((prev) => !prev);
  };

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popWidth = 264;
    const popHeight = 308;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < popHeight + 12 && spaceAbove > spaceBelow;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - popWidth - 8);
    }
    if (left < 8) left = 8;

    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, openUp });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onResizeOrScroll = () => updatePosition();
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    return () => {
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    if (!open) return [];
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Senin = 0 .. Minggu = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({
        iso: `${py}-${String(pm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(
          d
        ).padStart(2, "0")}`,
        day: d,
        inCurrentMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({
        iso: `${ny}-${String(nm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [open, viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formattedVal = displayText !== undefined ? displayText : formatDDMMYYYY(value);
  const hasValue = Boolean(formattedVal);

  const sizeCls =
    size === "xs"
      ? "h-6 px-2 rounded text-[11px] font-medium"
      : size === "sm"
        ? "h-8 px-2.5 rounded-md text-xs font-semibold"
        : "h-9 px-3 rounded-md text-xs font-semibold";

  const iconCls = size === "xs" ? "w-3 h-3" : "w-3.5 h-3.5";

  return (
    <div className={`relative min-w-0 ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`flex items-center justify-between gap-1.5 w-full ${sizeCls} border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          buttonClassName || "bg-slate-50 dark:bg-slate-800/90"
        } ${
          open
            ? "border-blue-500 ring-1 ring-blue-500/30"
            : "border-slate-200 dark:border-slate-700 hover:border-blue-500"
        }`}
      >
        <span
          className={
            hasValue
              ? "text-slate-800 dark:text-slate-100 whitespace-nowrap truncate"
              : "text-slate-400 dark:text-slate-500 italic font-normal whitespace-nowrap truncate"
          }
        >
          {hasValue ? formattedVal : placeholder}
        </span>
        <Calendar
          className={`${iconCls} shrink-0 transition-colors ${
            open ? "text-blue-600 dark:text-blue-400" : "text-slate-400"
          }`}
        />
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 264,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden select-none"
          >
            <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-700/80 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() =>
                  pickerMode === "days"
                    ? goPrevMonth()
                    : setViewYear((y) => y - 1)
                }
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title={pickerMode === "days" ? "Bulan sebelumnya" : "Tahun sebelumnya"}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setPickerMode((m) => (m === "days" ? "months" : "days"))
                }
                className="px-2 py-1 rounded-md text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Klik untuk pilih bulan cepat"
              >
                {pickerMode === "days"
                  ? `${MONTH_NAMES[viewMonth]} ${viewYear}`
                  : `${viewYear}`}
              </button>

              <button
                type="button"
                onClick={() =>
                  pickerMode === "days"
                    ? goNextMonth()
                    : setViewYear((y) => y + 1)
                }
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title={pickerMode === "days" ? "Bulan berikutnya" : "Tahun berikutnya"}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {pickerMode === "months" ? (
              <div className="p-2.5 grid grid-cols-3 gap-1.5">
                {MONTH_SHORT.map((label, idx) => {
                  const isActive = idx === viewMonth;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setViewMonth(idx);
                        setPickerMode("days");
                      }}
                      className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-2">
                <div className="grid grid-cols-7 mb-1">
                  {DAY_HEADERS.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 py-1"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5">
                  {calendarCells.map((cell) => {
                    const isSelected = cell.iso === value;
                    const isToday = cell.iso === todayISO;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => {
                          onChange(cell.iso);
                          setOpen(false);
                        }}
                        className={`h-7 w-full rounded-md text-[11px] transition-colors cursor-pointer flex items-center justify-center ${
                          isSelected
                            ? "bg-blue-600 text-white font-bold shadow-2xs"
                            : isToday
                              ? "border border-blue-500 text-blue-600 dark:text-blue-400 font-bold hover:bg-blue-50 dark:hover:bg-blue-950/50"
                              : cell.inCurrentMonth
                                ? "text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                                : "text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="px-2.5 py-2 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const freshToday = getTodayWIBISO();
                  setTodayISO(freshToday);
                  onChange(freshToday);
                  setOpen(false);
                }}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Hari Ini
              </button>
              {allowClear && value ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Kosongkan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
