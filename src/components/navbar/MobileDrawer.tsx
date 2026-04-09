"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchBar } from "./SearchBar";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: { email: string; role: string } | null;
}

export function MobileDrawer({ isOpen, onClose, user }: MobileDrawerProps) {
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  async function handleSignOut() {
    onClose();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in panel */}
      <div className="fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-xl transition-transform">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <span className="text-lg font-bold text-blue-600">ShopKit</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md p-1 text-gray-500 hover:text-gray-900"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-4 px-4 py-4">
          <SearchBar />

          <nav className="flex flex-col gap-1">
            <Link href="/" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Products
            </Link>
            <Link href="/categories" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Categories
            </Link>
            {user && (
              <>
                <Link href="/cart" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cart
                </Link>
                <Link href="/orders" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  My Orders
                </Link>
                <Link href="/profile" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  My Profile
                </Link>
                <Link href="/settings" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Settings
                </Link>
                {user.role === "ADMIN" && (
                  <Link href="/admin" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-purple-600 hover:bg-gray-50">
                    Admin Panel
                  </Link>
                )}
                <hr className="my-1 border-gray-200" />
                <button
                  onClick={handleSignOut}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-gray-50"
                >
                  Sign Out
                </button>
              </>
            )}
            {!user && (
              <>
                <Link href="/auth/login" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Sign In
                </Link>
                <Link href="/auth/register" onClick={onClose} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </>
  );
}
