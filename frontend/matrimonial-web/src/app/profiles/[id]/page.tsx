"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DocumentViewerModal,
  type PreviewDocument,
} from "@/components/DocumentViewerModal";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { Loading } from "@/components/Loading";
import { PageContainer } from "@/components/PageContainer";
import {
  fetchPublicProfileById,
  getPublicDocumentUrl,
  type PublicProfileDetail,
} from "@/lib/api";

function FieldRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex flex-col gap-0.5 border-b border-[#fde68a]/60 py-2 sm:flex-row sm:justify-between">
      <dt className="text-xs font-semibold uppercase tracking-wide text-[#4b5563]">
        {label}
      </dt>
      <dd className="text-sm font-medium text-[#1f2937]">{value}</dd>
    </div>
  );
}

export default function ProfileDetailsPage() {
  const params = useParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicProfileDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocument | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    fetchPublicProfileById(params.id)
      .then(setProfile)
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Unable to load profile details."
        )
      )
      .finally(() => setLoading(false));
  }, [params?.id]);

  return (
    <PageContainer>
      <DocumentViewerModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/profiles"
          className="inline-block rounded-lg border border-[#facc15] bg-[#fef9c3] px-3.5 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
        >
          &larr; Back to Profiles
        </Link>

        {profile && (
          <div className="flex flex-wrap gap-2">
            {profile.photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    title: `${profile.profileCode} — Image ${index + 1}`,
                    url: getPublicDocumentUrl(profile.id, photo.id),
                    contentType: photo.contentType,
                    fileName: photo.fileName,
                  })
                }
                className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
              >
                View Image{profile.photos.length > 1 ? ` ${index + 1}` : ""}
              </button>
            ))}

            {profile.jathagam && (
              <button
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    title: `${profile.profileCode} — Jathagam`,
                    url: getPublicDocumentUrl(profile.id, profile.jathagam!.id),
                    contentType: profile.jathagam!.contentType,
                    fileName: profile.jathagam!.fileName,
                  })
                }
                className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
              >
                View Jathagam
              </button>
            )}
          </div>
        )}
      </div>

      {loading && <Loading message="Loading profile details..." />}
      {!loading && error && <ErrorDisplay message={error} />}

      {!loading && !error && profile && (
        <div className="space-y-6">
          {/* Photos & Jathagam Single-Click Gallery */}
          {(profile.photos.length > 0 || profile.jathagam) && (
            <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
              <h2 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-sm font-bold text-[#1f2937]">
                Photos &amp; Jathagam (Click to View)
              </h2>

              <div className="mt-4 flex flex-wrap gap-4">
                {profile.photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `${profile.profileCode} — Image ${idx + 1}`,
                        url: getPublicDocumentUrl(profile.id, photo.id),
                        contentType: photo.contentType,
                        fileName: photo.fileName,
                      })
                    }
                    className="group overflow-hidden rounded-xl border border-[#fde68a] bg-[#fffdf2] p-1.5 text-center transition hover:border-[#facc15]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getPublicDocumentUrl(profile.id, photo.id)}
                      alt={`Profile photo ${idx + 1}`}
                      className="h-32 w-32 rounded-lg object-cover"
                    />
                    <span className="mt-1.5 block text-xs font-semibold text-[#1f2937]">
                      View Image {profile.photos.length > 1 ? idx + 1 : ""}
                    </span>
                  </button>
                ))}

                {profile.jathagam && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `${profile.profileCode} — Jathagam`,
                        url: getPublicDocumentUrl(
                          profile.id,
                          profile.jathagam!.id
                        ),
                        contentType: profile.jathagam!.contentType,
                        fileName: profile.jathagam!.fileName,
                      })
                    }
                    className="flex h-40 w-44 flex-col items-center justify-center rounded-xl border border-[#facc15] bg-[#fef9c3] p-4 text-center transition hover:bg-[#fef08a]"
                  >
                    <span className="text-sm font-bold text-[#1f2937]">
                      View Jathagam
                    </span>
                    <span className="mt-1 line-clamp-2 text-xs text-[#4b5563]">
                      {profile.jathagam.fileName}
                    </span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Personal Information */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-sm font-bold text-[#1f2937]">
              Personal Information
            </h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <FieldRow label="Marital Status" value={profile.maritalStatus} />
              <FieldRow
                label="Height"
                value={profile.heightCm ? `${profile.heightCm} cm` : null}
              />
              <FieldRow label="Complexion" value={profile.complexion} />
              <FieldRow label="Religion" value={profile.religion} />
              <FieldRow label="Caste" value={profile.caste} />
              <FieldRow label="Sub-Caste" value={profile.subCaste} />
              <FieldRow label="Gothram" value={profile.gothram} />
              <FieldRow label="Star / Nakshatra" value={profile.starNakshatra} />
              <FieldRow label="Mother Tongue" value={profile.motherTongue} />
              <FieldRow label="Education" value={profile.education} />
              <FieldRow label="Occupation" value={profile.occupation} />
              <FieldRow
                label="Location"
                value={`${profile.city}, ${profile.state}, ${profile.country}`}
              />
            </dl>
            {profile.aboutMe && (
              <div className="mt-4 rounded-xl bg-[#fffdf2] p-4 text-sm text-[#1f2937]">
                <p className="text-xs font-semibold uppercase text-[#4b5563]">
                  About Candidate
                </p>
                <p className="mt-1 whitespace-pre-line">{profile.aboutMe}</p>
              </div>
            )}
          </section>

          {/* Parents Details */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-sm font-bold text-[#1f2937]">
              Parents &amp; Family Details
            </h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <FieldRow label="Father's Name" value={profile.fatherName} />
              <FieldRow
                label="Father's Occupation"
                value={profile.fatherOccupation}
              />
              <FieldRow label="Mother's Name" value={profile.motherName} />
              <FieldRow
                label="Mother's Occupation"
                value={profile.motherOccupation}
              />
              <FieldRow label="Family Type" value={profile.familyType} />
              <FieldRow label="Family Values" value={profile.familyValues} />
              <FieldRow label="Native Place" value={profile.nativePlace} />
            </dl>
            {profile.familyDetails && (
              <div className="mt-4 rounded-xl bg-[#fffdf2] p-4 text-sm text-[#1f2937]">
                <p className="text-xs font-semibold uppercase text-[#4b5563]">
                  Family Background Notes
                </p>
                <p className="mt-1 whitespace-pre-line">
                  {profile.familyDetails}
                </p>
              </div>
            )}
          </section>

          {/* Siblings Details */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-sm font-bold text-[#1f2937]">
              Siblings Details
            </h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <FieldRow label="Brothers" value={profile.brothersCount} />
              <FieldRow
                label="Married Brothers"
                value={profile.marriedBrothersCount}
              />
              <FieldRow label="Sisters" value={profile.sistersCount} />
              <FieldRow
                label="Married Sisters"
                value={profile.marriedSistersCount}
              />
            </dl>
            {profile.siblingsDetails && (
              <div className="mt-4 rounded-xl bg-[#fffdf2] p-4 text-sm text-[#1f2937]">
                <p className="text-xs font-semibold uppercase text-[#4b5563]">
                  Siblings Notes
                </p>
                <p className="mt-1 whitespace-pre-line">
                  {profile.siblingsDetails}
                </p>
              </div>
            )}
          </section>

          {/* Partner Requirements */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
            <h2 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-sm font-bold text-[#1f2937]">
              Partner Requirements &amp; Expectations
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#1f2937]">
              {profile.partnerPreferences ||
                "No specific partner requirements mentioned."}
            </p>
          </section>
        </div>
      )}
    </PageContainer>
  );
}
