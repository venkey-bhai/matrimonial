import Link from "next/link";
import { PageContainer } from "@/components/PageContainer";

const highlights = [
  {
    title: "Curated Public Discovery",
    description:
      "Browse verified matrimonial profiles openly without registration barriers or subscription fees.",
  },
  {
    title: "Privacy-First Architecture",
    description:
      "Sensitive documents remain strictly private while essential biodata is thoughtfully presented.",
  },
  {
    title: "Smart Matchmaking Ahead",
    description:
      "Upcoming releases will bring OCR biodata extraction and AI-assisted compatibility matching.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#fde68a] bg-gradient-to-br from-[#fef9c3] via-[#fef08a] to-[#fde68a] text-[#1f2937]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full border border-[#facc15] bg-white/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1f2937]">
              100% Free &bull; Community Matchmaking
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Thoughtful Indian Matchmaking Built on Trust
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#374151] sm:text-lg">
              Discover curated matrimonial profiles seamlessly across web and
              mobile. No paywalls, no hidden fees — just meaningful family
              connections.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/profiles"
                className="rounded-xl border border-[#eab308] bg-[#fde047] px-6 py-3 text-sm font-semibold text-[#1f2937] shadow-sm transition hover:bg-[#facc15]"
              >
                Explore Profiles
              </Link>
              <Link
                href="/about"
                className="rounded-xl border border-[#facc15] bg-white px-6 py-3 text-sm font-semibold text-[#1f2937] transition hover:bg-[#fef9c3]"
              >
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <PageContainer>
        <div className="grid gap-6 md:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm"
            >
              <div className="mb-3 h-2 w-10 rounded-full bg-[#fde047]" />
              <h2 className="text-lg font-semibold text-[#1f2937]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </PageContainer>
    </div>
  );
}
