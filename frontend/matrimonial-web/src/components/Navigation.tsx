"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/profiles", label: "Profiles" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/admin/login", label: "Admin" },
];

export function Navigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav aria-label="Main navigation" className="relative">
      {/* Desktop links */}
      <ul className="hidden md:flex items-center gap-1">
        {navLinks.map((link) => {
          const isActive =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937]"
                    : "text-[#1f2937] hover:bg-[#fef9c3]"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Mobile menu toggle */}
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#fde68a] bg-[#fef9c3] px-3 py-2 text-sm font-medium text-[#1f2937] hover:bg-[#fef08a]"
        aria-expanded={mobileOpen}
        aria-label="Toggle navigation menu"
      >
        {mobileOpen ? "Close" : "Menu"}
      </button>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <ul className="md:hidden absolute right-0 top-12 z-50 w-52 rounded-xl border border-[#fde68a] bg-white p-2 shadow-lg space-y-1">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "border border-[#facc15] bg-[#fef08a] text-[#1f2937]"
                      : "text-[#1f2937] hover:bg-[#fef9c3]"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
