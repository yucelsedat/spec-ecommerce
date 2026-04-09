"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

interface CartIconProps {
  user: { email: string; role: string } | null;
}

export function CartIcon({ user }: CartIconProps) {
  const { count } = useCart();

  const href = user ? "/cart" : "/auth/login?redirect=/cart";

  return (
    <Link href={href} className="relative flex items-center text-gray-700 hover:text-gray-900" aria-label="Shopping cart">
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
      {count > 0 && (
        <span
          key={count}
          className="absolute -right-2 -top-2 flex h-5 w-5 animate-bounce items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
