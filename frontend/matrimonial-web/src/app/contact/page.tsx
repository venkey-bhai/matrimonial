"use client";

import { PageContainer } from "@/components/PageContainer";
import { useAppSettings } from "@/lib/useAppSettings";

export default function ContactPage() {
  const { settings } = useAppSettings();

  const addressParts = [
    settings.addressLine1,
    settings.addressLine2,
    [settings.city, settings.state, settings.postalCode]
      .filter((part) => part && part.trim().length > 0)
      .join(", "),
    settings.country,
  ].filter((part) => part && part.trim().length > 0);

  return (
    <PageContainer>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[#1f2937]">
            {settings.matrimonialName || "Platform Administration"}
          </h2>
          <dl className="mt-4 space-y-3 text-sm text-[#4b5563]">
            {settings.supportEmail && (
              <div>
                <dt className="font-medium text-[#1f2937]">Support Email</dt>
                <dd>{settings.supportEmail}</dd>
              </div>
            )}
            {settings.contactPhone && (
              <div>
                <dt className="font-medium text-[#1f2937]">Contact Phone</dt>
                <dd>{settings.contactPhone}</dd>
              </div>
            )}
            {settings.officeHours && (
              <div>
                <dt className="font-medium text-[#1f2937]">Office Hours</dt>
                <dd>{settings.officeHours}</dd>
              </div>
            )}
            <div>
              <dt className="font-medium text-[#1f2937]">Address</dt>
              <dd className="space-y-0.5">
                {addressParts.length > 0 ? (
                  addressParts.map((line, index) => <p key={index}>{line}</p>)
                ) : (
                  <p>Not configured yet.</p>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-[#fde68a] bg-[#fef9c3] p-6">
          <h2 className="text-lg font-semibold text-[#1f2937]">
            Support Notice
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4b5563]">
            {settings.supportNotice ||
              "Direct inquiry submission forms will be enabled in a future stage once backend communication endpoints are implemented."}
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
