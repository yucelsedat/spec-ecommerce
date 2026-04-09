"use client";

import { useState } from "react";
import Image from "next/image";
import type { CartItemDTO } from "@/services/cart.service";

interface CartItemProps {
  item: CartItemDTO;
  onRemove: (itemId: string) => Promise<void>;
  onQuantityChange?: (itemId: string, newQuantity: number) => void;
}

export function CartItem({ item, onRemove, onQuantityChange }: CartItemProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);

  async function handleRemove() {
    setIsRemoving(true);
    try {
      await onRemove(item.id);
    } finally {
      setIsRemoving(false);
    }
  }

  async function handleQuantityChange(newQuantity: number) {
    if (newQuantity < 1 || newQuantity > item.stock) return;
    setIsUpdating(true);
    setStockError(null);
    try {
      const res = await fetch(`/api/cart/items/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: newQuantity }),
      });

      if (!res.ok) {
        if (res.status === 409) {
          setStockError("Insufficient stock.");
        }
        return;
      }

      onQuantityChange?.(item.id, newQuantity);
    } catch {
      setStockError("Network error. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className={`flex gap-4 py-4 ${item.unavailable ? "opacity-50" : ""}`}>
      <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
        <Image
          src={item.imageUrl}
          alt={item.productName}
          fill
          sizes="80px"
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-gray-900">{item.productName}</p>
            {item.unavailable && (
              <p className="mt-0.5 text-xs text-red-600">No longer available</p>
            )}
            {!item.unavailable && !item.inStock && (
              <p className="mt-0.5 text-xs text-orange-600">Out of stock</p>
            )}
            {stockError && (
              <p className="mt-0.5 text-xs text-red-600">{stockError}</p>
            )}
          </div>
          <button
            onClick={handleRemove}
            disabled={isRemoving || isUpdating}
            className="text-xs text-gray-400 hover:text-red-600 disabled:opacity-50"
            aria-label={`Remove ${item.productName}`}
          >
            {isRemoving ? "Removing…" : "Remove"}
          </button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleQuantityChange(item.quantity - 1)}
              disabled={item.quantity <= 1 || isUpdating || isRemoving || item.unavailable}
              className="flex h-6 w-6 items-center justify-center rounded border border-gray-300 text-gray-600 hover:border-gray-400 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-6 text-center text-sm font-medium text-gray-900">
              {isUpdating ? "…" : item.quantity}
            </span>
            <button
              onClick={() => handleQuantityChange(item.quantity + 1)}
              disabled={item.quantity >= item.stock || isUpdating || isRemoving || item.unavailable}
              className="flex h-6 w-6 items-center justify-center rounded border border-gray-300 text-gray-600 hover:border-gray-400 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Increase quantity"
            >
              +
            </button>
            <span className="ml-1 text-gray-500">${item.productPrice}</span>
          </div>
          <span className="font-medium text-gray-900">${item.subtotal}</span>
        </div>
      </div>
    </div>
  );
}
