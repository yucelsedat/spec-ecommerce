"use client";

import Link from "next/link";
import { CartItem } from "./CartItem";
import type { CartDTO } from "@/services/cart.service";

interface CartSummaryProps {
  cart: CartDTO;
  onRemove: (itemId: string) => Promise<void>;
  onQuantityChange?: (itemId: string, newQuantity: number) => void;
}

export function CartSummary({ cart, onRemove, onQuantityChange }: CartSummaryProps) {
  if (cart.items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 py-16 text-center text-gray-500">
        <p className="text-lg font-medium">Your cart is empty</p>
        <p className="mt-1 text-sm">
          <Link href="/" className="text-blue-600 hover:underline">
            Browse products
          </Link>{" "}
          to get started.
        </p>
      </div>
    );
  }

  const hasUnavailable = cart.items.some((i) => i.unavailable);

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="divide-y divide-gray-100 px-6">
        {cart.items.map((item) => (
          <CartItem key={item.id} item={item} onRemove={onRemove} onQuantityChange={onQuantityChange} />
        ))}
      </div>

      <div className="border-t border-gray-200 px-6 py-4">
        {hasUnavailable && (
          <p className="mb-3 text-xs text-red-600">
            Some items in your cart are no longer available and will not be included in the order.
          </p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-base font-medium text-gray-900">Total</span>
          <span className="text-xl font-bold text-gray-900">${cart.total}</span>
        </div>
        <Link
          href="/checkout"
          className={`mt-4 block w-full rounded-md px-6 py-3 text-center text-sm font-medium text-white transition ${
            cart.items.length === 0
              ? "pointer-events-none bg-gray-300"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
          aria-disabled={cart.items.length === 0}
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
