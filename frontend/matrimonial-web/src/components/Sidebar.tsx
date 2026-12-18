"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

interface NavSection {
  heading: string;
  items: { href: string; label: string }[];
}

const navSections: NavSection[] = [
  {
    heading: "",
    items: [
      { href: "/", label: "Home" },
      { href: "/profiles", label: "Profiles" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/admin/login", label: "Admin Login" },
      { href: "/admin/dashboard", label: "Admin Dashboard" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },

];

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!mobileOpen || !onClose) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onClose]);

  const navContent = (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-[#fde68a] pb-4">
          <Link href="/" onClick={onClose} className="block min-w-0">
            <span className="block text-lg font-bold tracking-tight text-[#1f2937]">
              MatrimonialApp
            </span>
            <span className="mt-0.5 block text-xs font-medium text-[#4b5563]">
              Indian Matchmaking Platform
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close side navigation"
            className="shrink-0 rounded-lg border border-[#facc15] bg-[#fef08a] px-2.5 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047] md:hidden"
          >
            Close
          </button>
        </div>

        <nav aria-label="Side navigation" className="mt-6 space-y-6">
          {navSections.map((section) => (
            <div key={section.heading}>
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-[#4b5563]">
                {section.heading}
              </p>
              <ul className="mt-2 space-y-1">
                {section.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive
                          ? "border border-[#facc15] bg-[#fef08a] font-semibold text-[#1f2937]"
                          : "text-[#1f2937] hover:bg-[#fef08a]/60"
                          }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#fde68a] pt-4 text-xs text-[#4b5563]">
        Free Community Discovery
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile backdrop */}
      <div
        aria-hidden={!mobileOpen}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity duration-300 md:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Mobile left-to-right slide-in drawer */}
      <aside
        aria-hidden={!mobileOpen}
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r border-[#fde68a] bg-[#fef9c3] shadow-xl transition-transform duration-300 ease-out md:hidden ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full pointer-events-none"
        }`}
      >
        {navContent}
      </aside>

      {/* Desktop persistent side nav bar (text names only, no icons) */}
      <aside className="hidden w-64 shrink-0 border-r border-[#fde68a] bg-[#fef9c3] md:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {navContent}
        </div>
      </aside>
    </>
  );
}
