"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

interface AddToCartButtonProps {
  productId: string;
  inStock: boolean;
  isAuthenticated: boolean;
}

export function AddToCartButton({ productId, inStock, isAuthenticated }: AddToCartButtonProps) {
  const router = useRouter();
  const { incrementCount } = useCart();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  if (!inStock) {
    return (
      <button
        disabled
        className="w-full rounded-md bg-neutral-300 px-6 py-3 text-neutral-500 font-medium cursor-not-allowed"
      >
        Out of Stock
      </button>
    );
  }

  if (!isAuthenticated) {
    return (
      <div>
        <button
          onClick={() => router.push("/auth/login?redirect=" + encodeURIComponent(window.location.pathname))}
          className="w-full rounded-md bg-brand-600 px-6 py-3 text-white font-medium hover:bg-brand-700 transition"
        >
          Sign in to Add to Cart
        </button>
        <p className="mt-2 text-xs text-center text-neutral-400">Login required to add to cart</p>
      </div>
    );
  }

  async function handleAddToCart() {
    setIsLoading(true);

    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        showToast({ message: data.error ?? "Failed to add to cart.", variant: "error" });
        return;
      }

      incrementCount(1);
      showToast({ message: "Added to cart!", variant: "success" });
    } catch {
      showToast({ message: "Network error. Please try again.", variant: "error" });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      onClick={handleAddToCart}
      disabled={isLoading}
      className="w-full rounded-md bg-brand-600 px-6 py-3 text-white font-medium hover:bg-brand-700 transition disabled:opacity-60"
    >
      {isLoading ? "Adding…" : "Add to Cart"}
    </button>
  );
}
