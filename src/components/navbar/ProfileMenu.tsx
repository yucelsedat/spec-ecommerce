"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ProfileMenuProps {
  user: { email: string; role: string } | null;
}

export function ProfileMenu({ user }: ProfileMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, close]);

  async function handleSignOut() {
    close();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (!user) {
    return (
      <div className="flex items-center gap-3">
        <Link href="/auth/login" className="text-sm font-medium text-gray-700 hover:text-gray-900">
          Sign In
        </Link>
        <Link
          href="/auth/register"
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Register
        </Link>
      </div>
    );
  }

  const initials = user.email.charAt(0).toUpperCase();

  const menuItems = [
    { label: "My Profile", href: "/profile" },
    { label: "My Orders", href: "/orders" },
    { label: "Settings", href: "/settings" },
    ...(user.role === "ADMIN" ? [{ label: "Admin Panel", href: "/admin" }] : []),
  ];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        aria-label="Profile menu"
      >
        {initials}
      </button>

      {isOpen && (
        <>
          {/* Transparent overlay — clicking outside closes the menu */}
          <div
            className="fixed inset-0 z-40"
            onClick={close}
            aria-hidden="true"
          />

          <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border border-gray-200 bg-white shadow-lg">
            <div className="border-b border-gray-100 px-4 py-2">
              <p className="truncate text-xs text-gray-500">{user.email}</p>
            </div>
            <ul role="menu">
              {menuItems.map((item) => (
                <li key={item.href} role="menuitem">
                  <Link
                    href={item.href}
                    onClick={close}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li role="none">
                <hr className="my-1 border-gray-100" />
              </li>
              <li role="menuitem">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50"
                >
                  Sign Out
                </button>
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
