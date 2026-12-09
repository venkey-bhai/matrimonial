import { PageContainer } from "@/components/PageContainer";

export default function ContactPage() {
  return (
    <PageContainer>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[#1f2937]">
            Platform Administration
          </h2>
          <dl className="mt-4 space-y-3 text-sm text-[#4b5563]">
            <div>
              <dt className="font-medium text-[#1f2937]">Support Email</dt>
              <dd>support@matrimonialapp.example</dd>
            </div>
            <div>
              <dt className="font-medium text-[#1f2937]">Office Hours</dt>
              <dd>Monday &ndash; Saturday, 10:00 AM &ndash; 6:00 PM IST</dd>
            </div>
            <div>
              <dt className="font-medium text-[#1f2937]">Location</dt>
              <dd>India (Placeholder Contact Details)</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-[#fde68a] bg-[#fef9c3] p-6">
          <h2 className="text-lg font-semibold text-[#1f2937]">
            Support Notice
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
            Direct inquiry submission forms will be enabled in a future stage
            once backend communication endpoints are implemented.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
