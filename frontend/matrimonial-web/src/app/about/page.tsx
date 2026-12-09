import { PageContainer } from "@/components/PageContainer";

export default function AboutPage() {
  return (
    <PageContainer>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[#1f2937]">Our Mission</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
            MatrimonialApp is built to make verified matrimonial profile
            discovery accessible to families at zero cost. The initial release
            offers open public discovery managed by a single trusted
            administrator, removing registration friction and commercial
            paywalls.
          </p>
        </div>

        <div className="rounded-2xl border border-[#fde68a] bg-[#fef9c3] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[#1f2937]">
            Technology &amp; Security
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
            Powered by ASP.NET Core 8, PostgreSQL, Next.js, Expo React Native,
            and Python FastAPI, the platform is architected with strict data
            privacy so uploaded documents remain protected while public profile
            discovery stays fast and reliable.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
