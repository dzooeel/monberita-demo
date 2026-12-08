"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  prefix?: string;
  placeholder?: string;
  disabled?: boolean;
  size?: "xs" | "sm" | "md";
  accent?: "blue" | "amber";
  className?: string;
  buttonClassName?: string;
  menuMinWidth?: number;
  menuMaxWidth?: number;
  align?: "left" | "right";
}

export default function CustomSelect({
  value,
  onChange,
  options,
  prefix,
  placeholder = "Pilih...",
  disabled = false,
  size = "md",
  accent = "blue",
  className = "",
  buttonClassName = "",
  menuMinWidth,
  menuMaxWidth = 360,
  align = "left",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    minWidth: number;
    maxWidth: number;
    openUp: boolean;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setMounted(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estHeight = Math.min(options.length * 32 + 12, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < estHeight + 12 && spaceAbove > spaceBelow;

    const minW = Math.max(rect.width, menuMinWidth ?? 0);
    const maxW = Math.min(menuMaxWidth, window.innerWidth - 16);

    let left = align === "right" ? rect.right - minW : rect.left;
    if (left + minW > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - minW - 8);
    }
    if (left < 8) left = 8;

    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, minWidth: minW, maxWidth: maxW, openUp });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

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

  const heightCls =
    size === "xs"
      ? "h-7 px-2 gap-1"
      : size === "sm"
        ? "h-8 px-2.5 gap-1.5"
        : "h-9 px-3 gap-2";

  const openRingCls =
    accent === "amber"
      ? "border-amber-500 ring-1 ring-amber-500/30"
      : "border-blue-500 ring-1 ring-blue-500/30";

  const activeItemCls =
    accent === "amber"
      ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold"
      : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold";

  const activeChevronCls =
    accent === "amber"
      ? "rotate-180 text-amber-600 dark:text-amber-400"
      : "rotate-180 text-blue-600 dark:text-blue-400";

  const displayText = selectedOption ? selectedOption.label : placeholder;
  const isPlaceholder = !selectedOption;

  return (
    <div className={`relative min-w-0 ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        title={displayText}
        className={`flex items-center justify-between w-full ${heightCls} border rounded-md text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          buttonClassName || "bg-slate-50 dark:bg-slate-800"
        } ${
          open
            ? openRingCls
            : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {prefix && (
            <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 font-normal">
              {prefix}
            </span>
          )}
          <span
            className={`truncate ${
              isPlaceholder
                ? "text-slate-400 dark:text-slate-500 font-normal"
                : "text-slate-800 dark:text-slate-100 font-semibold"
            }`}
          >
            {displayText}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? activeChevronCls : ""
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
              minWidth: coords.minWidth,
              maxWidth: coords.maxWidth,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl overflow-hidden"
          >
            <div className="p-1 max-h-60 overflow-y-auto space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? activeItemCls
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
