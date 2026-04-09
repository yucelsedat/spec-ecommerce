"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface CartContextValue {
  count: number;
  incrementCount: (by?: number) => void;
  decrementCount: (by?: number) => void;
  setCount: (count: number) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartItem {
  quantity: number;
}

interface CartResponse {
  items: CartItem[];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [count, setCountState] = useState(0);

  useEffect(() => {
    fetch("/api/cart")
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<CartResponse>;
      })
      .then((data) => {
        if (!data) return;
        const total = data.items.reduce((sum, item) => sum + item.quantity, 0);
        setCountState(total);
      })
      .catch(() => {
        // network error — stay at 0
      });
  }, []);

  function incrementCount(by = 1) {
    setCountState((prev) => prev + by);
  }

  function decrementCount(by = 1) {
    setCountState((prev) => Math.max(0, prev - by));
  }

  function setCount(count: number) {
    setCountState(Math.max(0, count));
  }

  return (
    <CartContext.Provider value={{ count, incrementCount, decrementCount, setCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
