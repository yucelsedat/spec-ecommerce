"use client";

import { useToast } from "@/context/ToastContext";
import { ToastContainer } from "./ToastContainer";

export function ToastContainerWrapper() {
  const { toasts, removeToast } = useToast();
  return <ToastContainer toasts={toasts} onClose={removeToast} />;
}
