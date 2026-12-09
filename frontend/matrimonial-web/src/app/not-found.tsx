import Link from "next/link";
import { PageContainer } from "@/components/PageContainer";

export default function NotFound() {
  return (
    <PageContainer>
      <div className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold text-[#1f2937]">
          Page Not Found
        </p>
        <p className="mt-1 text-sm text-[#4b5563]">
          Return to the home page or browse published matrimonial profiles.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Go Home
          </Link>
          <Link
            href="/profiles"
            className="rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#fef08a]"
          >
            Browse Profiles
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}
