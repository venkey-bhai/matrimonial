import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#fde68a] bg-[#fef9c3] text-[#4b5563]">
      <div className="mx-auto max-w-6xl px-1 py-1 sm:px-1 lg:px-1">
        {/*<div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
           <div>
            <h3 className="text-base font-semibold text-[#1f2937]">
              MatrimonialApp
            </h3>
            <p className="mt-2 text-sm leading-relaxed">
              A free, community-focused Indian matrimonial discovery and
              matchmaking platform built with trust, privacy, and simplicity.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#1f2937]">
              Platform
            </h4>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li>
                <Link
                  href="/profiles"
                  className="underline decoration-[#facc15] underline-offset-4 hover:text-[#1f2937]"
                >
                  Browse Profiles
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="underline decoration-[#facc15] underline-offset-4 hover:text-[#1f2937]"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="underline decoration-[#facc15] underline-offset-4 hover:text-[#1f2937]"
                >
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#1f2937]">
              Release Notice
            </h4>
            <p className="mt-2 text-sm leading-relaxed">
              100% free platform — no subscriptions or payment tiers.
            </p>
          </div>
        </div> */}

        <div className="mt-8 border-t border-[#fde68a] pt-6 text-center text-xs">
          &copy; {new Date().getFullYear()} MatrimonialApp. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
