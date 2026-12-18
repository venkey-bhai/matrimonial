"use client";

import { PageContainer } from "@/components/PageContainer";
import { useAppSettings } from "@/lib/useAppSettings";

export default function AboutPage() {
  const { settings, loading } = useAppSettings();
  const sections = settings.aboutSections ?? [];

  return (
    <PageContainer>
      {loading && sections.length === 0 ? (
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 text-sm text-[#4b5563]">
          Loading About content...
        </div>
      ) : sections.length === 0 ? (
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 text-sm text-[#4b5563]">
          No About page content has been configured yet.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {sections.map((section, index) => {
            const isHighlighted = index % 2 === 1;
            return (
              <div
                key={section.id}
                className={`rounded-2xl border border-[#fde68a] p-6 shadow-sm ${
                  isHighlighted ? "bg-[#fef9c3]" : "bg-white"
                }`}
              >
                <h2 className="text-lg font-semibold text-[#1f2937]">
                  {section.title}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4b5563]">
                  {section.content}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
