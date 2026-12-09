"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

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
      { href: "/admin/dashboard", label: "Admin Dashboard" }
    ],
  },

];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="block border-b border-[#fde68a] pb-4"
        >
          <span className="block text-lg font-bold tracking-tight text-[#1f2937]">
            MatrimonialApp
          </span>
          <span className="mt-0.5 block text-xs font-medium text-[#4b5563]">
            Indian Matchmaking Platform
          </span>
        </Link>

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
                        onClick={() => setMobileOpen(false)}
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
      {/* Mobile top toggle bar (text only, no icons) */}
      <div className="flex items-center justify-between border-b border-[#fde68a] bg-[#fef9c3] px-4 py-3 md:hidden">
        <Link
          href="/"
          className="text-base font-bold tracking-tight text-[#1f2937]"
        >
          MatrimonialApp
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle side navigation"
          className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3 py-1.5 text-sm font-medium text-[#1f2937] hover:bg-[#fde047]"
        >
          {mobileOpen ? "Close Menu" : "Menu"}
        </button>
      </div>

      {/* Mobile slide-down side nav */}
      {mobileOpen && (
        <aside className="border-b border-[#fde68a] bg-[#fef9c3] md:hidden">
          {navContent}
        </aside>
      )}

      {/* Desktop persistent side nav bar (text names only, no icons) */}
      <aside className="hidden w-64 shrink-0 border-r border-[#fde68a] bg-[#fef9c3] md:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {navContent}
        </div>
      </aside>
    </>
  );
}
