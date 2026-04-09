"use client";

import { useState, useEffect, useCallback } from "react";
import { CartSummary } from "@/components/cart/CartSummary";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useCart } from "@/context/CartContext";
import type { CartDTO } from "@/services/cart.service";

export default function CartPage() {
  const { setCount } = useCart();
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart");
      if (!res.ok) throw new Error("Failed to load cart");
      const data = (await res.json()) as CartDTO;
      setCart(data);
      const total = data.items.reduce((sum, item) => sum + item.quantity, 0);
      setCount(total);
    } catch {
      setError("Failed to load your cart. Please refresh the page.");
    } finally {
      setIsLoading(false);
    }
  }, [setCount]);

  useEffect(() => {
    void fetchCart();
  }, [fetchCart]);

  async function handleRemove(itemId: string) {
    const res = await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to remove item");
    const updated = (await res.json()) as CartDTO;
    setCart(updated);
    const total = updated.items.reduce((sum, item) => sum + item.quantity, 0);
    setCount(total);
  }

  function handleQuantityChange(itemId: string, newQuantity: number) {
    setCart((prev) => {
      if (!prev) return prev;
      const items = prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantity: newQuantity,
              subtotal: (parseFloat(item.productPrice) * newQuantity).toFixed(2),
            }
          : item
      );
      const total = items
        .filter((i) => !i.unavailable)
        .reduce((sum, i) => sum + parseFloat(i.subtotal), 0)
        .toFixed(2);
      const newCart = { ...prev, items, total };
      const countTotal = items.reduce((sum, item) => sum + item.quantity, 0);
      setCount(countTotal);
      return newCart;
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Your Cart</h1>

      {isLoading && (
        <div className="flex justify-center py-20">
          <LoadingSpinner className="h-8 w-8" />
        </div>
      )}

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {!isLoading && !error && cart && (
        <CartSummary
          cart={cart}
          onRemove={handleRemove}
          onQuantityChange={handleQuantityChange}
        />
      )}
    </div>
  );
}
