"use client";

import { useState } from "react";
import Link from "next/link";
import { SearchBar } from "./SearchBar";
import { CategoriesMenu } from "./CategoriesMenu";
import { CartIcon } from "./CartIcon";
import { ProfileMenu } from "./ProfileMenu";
import { MobileDrawer } from "./MobileDrawer";

interface NavbarClientProps {
  user: { email: string; role: string } | null;
}

export function NavbarClient({ user }: NavbarClientProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      {/* Desktop nav */}
      <div className="hidden md:flex w-full items-center gap-4">
        <Link href="/" className="text-xl font-bold text-blue-600 flex-shrink-0">
          ShopKit
        </Link>
        <CategoriesMenu />
        <div className="flex-1">
          <SearchBar />
        </div>
        <CartIcon user={user} />
        <ProfileMenu user={user} />
      </div>

      {/* Mobile nav */}
      <div className="flex w-full items-center justify-between md:hidden">
        <Link href="/" className="text-xl font-bold text-blue-600">
          ShopKit
        </Link>
        <div className="flex items-center gap-3">
          <CartIcon user={user} />
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="rounded-md p-1 text-gray-700 hover:text-gray-900"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} />
    </>
  );
}
