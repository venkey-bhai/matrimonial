"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface HeaderProps {
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export function Header({
  mobileMenuOpen = false,
  onToggleMobileMenu,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const syncAuthState = () => {
      const token = sessionStorage.getItem("matrimonial_admin_token");
      setIsLoggedIn(Boolean(token));
    };

    syncAuthState();

    window.addEventListener("matrimonial-auth-changed", syncAuthState);
    window.addEventListener("storage", syncAuthState);

    return () => {
      window.removeEventListener("matrimonial-auth-changed", syncAuthState);
      window.removeEventListener("storage", syncAuthState);
    };
  }, [pathname]);

  function handleLogout() {
    sessionStorage.removeItem("matrimonial_admin_token");
    sessionStorage.removeItem("matrimonial_admin_user_id");
    sessionStorage.removeItem("matrimonial_admin_email");

    setIsLoggedIn(false);
    window.dispatchEvent(new Event("matrimonial-auth-changed"));

    router.push("/admin/login");
  }

  return (
    <header className="border-b border-[#fde68a] bg-[#fffdf2]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle side navigation"
            className="inline-flex shrink-0 items-center rounded-lg border border-[#facc15] bg-[#fef08a] px-3 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047] md:hidden"
          >
            {mobileMenuOpen ? "Close" : "Menu"}
          </button>

          <Link href="/" className="min-w-0 truncate">
            <span className="text-sm font-semibold text-[#1f2937]">
              MatrimonialApp
            </span>

            <span className="ml-2 hidden text-xs text-[#4b5563] sm:inline">
              Public Profile Discovery &amp; Administration
            </span>
          </Link>
        </div>

        {isLoggedIn ? (
          <button
            type="button"
            onClick={handleLogout}
            className="shrink-0 rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Logout
          </button>
        ) : (
          <Link
            href="/admin/login"
            className="shrink-0 rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Login
          </Link>
        )}
      </div>
    </header>
  );
}
