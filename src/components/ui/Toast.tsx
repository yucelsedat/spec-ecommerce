"use client";

import { useEffect } from "react";
import type { ToastVariant } from "@/context/ToastContext";

const variantClasses: Record<ToastVariant, string> = {
  success: "bg-success-100 text-success-700 border-success-200",
  error: "bg-error-100 text-error-700 border-error-200",
  warning: "bg-warning-100 text-warning-700 border-warning-200",
  info: "bg-brand-100 text-brand-700 border-brand-200",
};

interface ToastProps {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
  onClose: (id: string) => void;
}

export function Toast({ id, message, variant, duration, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 shadow-md
        text-sm font-medium min-w-[280px] max-w-sm
        motion-reduce:transition-none transition-all duration-300
        ${variantClasses[variant]}`}
    >
      <span>{message}</span>
      <button
        onClick={() => onClose(id)}
        aria-label="Close notification"
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
      >
        ✕
      </button>
    </div>
  );
}
