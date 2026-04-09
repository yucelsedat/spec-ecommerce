"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import type { CartDTO } from "@/services/cart.service";
import type { OrderConfirmationDTO } from "@/lib/validation/order.schemas";

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitted = useRef(false); // prevent double-submit

  useEffect(() => {
    fetch("/api/cart")
      .then((r) => r.json())
      .then((data: CartDTO) => setCart(data))
      .catch(() => setError("Failed to load cart."))
      .finally(() => setIsLoadingCart(false));
  }, []);

  async function handleConfirm() {
    if (submitted.current || isSubmitting) return;
    submitted.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/orders", { method: "POST" });
      const data: unknown = await res.json();

      if (!res.ok) {
        submitted.current = false;
        setError((data as { error?: string }).error ?? "Failed to place order.");
        return;
      }

      const order = data as OrderConfirmationDTO;
      router.push(`/orders/${order.id}`);
    } catch {
      submitted.current = false;
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const availableItems = cart?.items.filter((i) => !i.unavailable) ?? [];
  const isEmpty = availableItems.length === 0;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Checkout</h1>

      {isLoadingCart && (
        <div className="flex justify-center py-20">
          <LoadingSpinner className="h-8 w-8" />
        </div>
      )}

      {!isLoadingCart && cart && (
        <div className="space-y-6">
          {/* Order Summary (read-only) */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-base font-semibold text-gray-900">Order Summary</h2>
            </div>
            <div className="divide-y divide-gray-100 px-6">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between py-3 text-sm ${item.unavailable ? "opacity-40 line-through" : ""}`}
                >
                  <span className="text-gray-700">
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-medium text-gray-900">${item.subtotal}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-200 px-6 py-4 flex justify-between">
              <span className="font-medium text-gray-900">Total</span>
              <span className="text-xl font-bold text-gray-900">${cart.total}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-red-50 p-4 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <Link
              href="/cart"
              className="flex-1 rounded-md border border-gray-300 bg-white px-6 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Back to Cart
            </Link>
            <button
              onClick={handleConfirm}
              disabled={isSubmitting || isEmpty}
              className="flex-1 rounded-md bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 transition"
            >
              {isSubmitting ? "Placing order…" : "Confirm Order"}
            </button>
          </div>

          {isEmpty && (
            <p className="text-center text-sm text-gray-500">
              Your cart is empty.{" "}
              <Link href="/" className="text-blue-600 hover:underline">
                Continue shopping
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
