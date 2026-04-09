import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { NavbarClient } from "./NavbarClient";

export async function Navbar() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  const user = session.user ?? null;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-3 sm:px-6 lg:px-8">
        <NavbarClient user={user} />
      </div>
    </header>
  );
}
