"use client";

import { createContext, useCallback, useContext, useReducer, ReactNode } from "react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
}

export interface ShowToastOptions {
  message: string;
  variant: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (options: ShowToastOptions) => void;
  removeToast: (id: string) => void;
}

type ToastAction =
  | { type: "ADD_TOAST"; payload: ToastItem }
  | { type: "REMOVE_TOAST"; payload: { id: string } };

function toastReducer(state: ToastItem[], action: ToastAction): ToastItem[] {
  switch (action.type) {
    case "ADD_TOAST": {
      const next = [...state, action.payload];
      return next.length > 5 ? next.slice(1) : next;
    }
    case "REMOVE_TOAST":
      return state.filter((t) => t.id !== action.payload.id);
    default:
      return state;
  }
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);

  const showToast = useCallback(
    ({ message, variant, duration = 3000 }: ShowToastOptions) => {
      const id = crypto.randomUUID();
      dispatch({ type: "ADD_TOAST", payload: { id, message, variant, duration } });
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    dispatch({ type: "REMOVE_TOAST", payload: { id } });
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
