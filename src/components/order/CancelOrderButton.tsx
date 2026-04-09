"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/ToastContext";

interface CancelOrderButtonProps {
  orderId: string;
}

export function CancelOrderButton({ orderId }: CancelOrderButtonProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleConfirm() {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        showToast({
          message: data.error ?? "Failed to cancel order. Please try again.",
          variant: "error",
        });
        setIsLoading(false);
        return;
      }

      setIsOpen(false);
      showToast({ message: "Order cancelled successfully.", variant: "success" });
      router.refresh();
    } catch {
      showToast({ message: "Failed to cancel order. Please try again.", variant: "error" });
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-md border border-error-300 px-4 py-2 text-sm font-medium text-error-600 hover:bg-error-50"
      >
        Cancel Order
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => !isLoading && setIsOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-neutral-900">Cancel Order</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Are you sure you want to cancel this order? This action cannot be undone.
            </p>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isLoading}
                className="flex-1 rounded-md bg-error-600 px-4 py-2 text-sm font-medium text-white hover:bg-error-700 disabled:opacity-60"
              >
                {isLoading ? "Cancelling…" : "Yes, Cancel Order"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isLoading}
                className="flex-1 rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
              >
                Go Back
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
