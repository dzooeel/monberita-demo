"use client";

import React from "react";
import { Check } from "lucide-react";

interface CustomCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  accent?: "blue" | "emerald" | "rose";
  className?: string;
}

export default function CustomCheckbox({
  checked,
  onChange,
  disabled = false,
  accent = "emerald",
  className = "",
}: CustomCheckboxProps) {
  const checkedCls =
    accent === "rose"
      ? "bg-rose-600 border-rose-600 text-white"
      : accent === "blue"
        ? "bg-blue-600 border-blue-600 text-white"
        : "bg-emerald-600 border-emerald-600 text-white";

  const focusCls =
    accent === "rose"
      ? "focus-visible:ring-rose-500"
      : accent === "blue"
        ? "focus-visible:ring-blue-500"
        : "focus-visible:ring-emerald-500";

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ${focusCls} disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? checkedCls
          : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500"
      } ${className}`}
    >
      {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
    </button>
  );
}
