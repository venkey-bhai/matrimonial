"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Pagination } from "@/components/Pagination";
import {
  deleteAdminProfile,
  deleteProfileDocument,
  fetchAdminDocumentBlobUrl,
  fetchProfileMatches,
  getPublicDocumentUrl,
  postProfileStatusUpdate,
  updateAdminProfile,
  uploadProfileDocuments,
  type AdminProfile,
  type Gender,
  type MaritalStatus,
  type MatchRecommendation,
  type ProfileDocumentItem,
  type PublicProfileDetail,
  type UpdateProfilePayload,
} from "@/lib/api";
import { useAppSettings } from "@/lib/useAppSettings";

const editInputClass =
  "mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-xs text-[#1f2937] focus:border-[#facc15] focus:outline-none";
const editLabelClass = "block text-xs font-semibold text-[#1f2937]";

interface ProfileViewModalProps {
  profile: AdminProfile | PublicProfileDetail | null;
  adminToken: string | null;
  onClose: () => void;
  onPreviewDocument: (
    profileId: string,
    profileCode: string,
    doc: ProfileDocumentItem,
    label: string
  ) => void;
  onProfileUpdated: (updated: AdminProfile) => void;
  onProfileDeleted?: (deletedId: string) => void;
}

function isAdminProfile(
  profile: AdminProfile | PublicProfileDetail
): profile is AdminProfile {
  return "fullName" in profile;
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex justify-between gap-3 border-b border-[#fde68a]/60 py-1.5 text-xs">
      <dt className="font-semibold text-[#4b5563]">{label}</dt>
      <dd className="text-right font-medium text-[#1f2937]">{value}</dd>
    </div>
  );
}

export function ProfileViewModal({
  profile,
  adminToken,
  onClose,
  onPreviewDocument,
  onProfileUpdated,
  onProfileDeleted,
}: ProfileViewModalProps) {
  const { settings } = useAppSettings();
  const deleteEnabled = settings.enableDeleteButtons;
  const [selectedActive, setSelectedActive] = useState(true);
  const [shareNote, setShareNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [logPage, setLogPage] = useState(1);
  const logPageSize = 5;

  // AI Matchmaking state
  const [matches, setMatches] = useState<MatchRecommendation[] | null>(null);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Delete confirmation popup state
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Remove individual image / Jathagam state
  const [docPendingDelete, setDocPendingDelete] = useState<{
    id: string;
    label: string;
    kind: "photo" | "jathagam";
  } | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [docDeleteError, setDocDeleteError] = useState<string | null>(null);

  // Admin Edit Profile modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateProfilePayload | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingJathagam, setUploadingJathagam] = useState(false);

  // Stamp thumbnail URLs for photos & image Jathagam
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (profile) {
      setSelectedActive(profile.isActive);
      setShareNote("");
      setError(null);
      setSuccess(null);
      setLogPage(1);
      setMatches(null);
      setMatchError(null);
      setConfirmDeleteOpen(false);
      setDeleting(false);
      setDeleteError(null);
      setDocPendingDelete(null);
      setDeletingDoc(false);
      setDocDeleteError(null);
      setEditOpen(false);
      setEditForm(null);
      setSavingEdit(false);
      setEditError(null);
      setEditNotice(null);
      setUploadingImage(false);
      setUploadingJathagam(false);
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) {
      setThumbUrls({});
      return;
    }

    const imageDocs: ProfileDocumentItem[] = [
      ...profile.photos.filter(
        (doc) => !doc.contentType.toLowerCase().includes("pdf")
      ),
      ...(profile.jathagam &&
      !profile.jathagam.contentType.toLowerCase().includes("pdf")
        ? [profile.jathagam]
        : []),
    ];

    if (imageDocs.length === 0) {
      setThumbUrls({});
      return;
    }

    if (!adminToken) {
      const publicMap: Record<string, string> = {};
      for (const doc of imageDocs) {
        publicMap[doc.id] = getPublicDocumentUrl(profile.id, doc.id);
      }
      setThumbUrls(publicMap);
      return;
    }

    let cancelled = false;
    const createdBlobUrls: string[] = [];

    void Promise.all(
      imageDocs.map(async (doc) => {
        try {
          const url = await fetchAdminDocumentBlobUrl(
            adminToken,
            profile.id,
            doc.id
          );
          createdBlobUrls.push(url);
          return [doc.id, url] as const;
        } catch {
          return null;
        }
      })
    ).then((entries) => {
      if (cancelled) {
        createdBlobUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      const nextMap: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) nextMap[entry[0]] = entry[1];
      }
      setThumbUrls(nextMap);
    });

    return () => {
      cancelled = true;
      createdBlobUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [profile, adminToken]);

  if (!profile) return null;

  const adminView = isAdminProfile(profile);
  const displayName = adminView ? profile.fullName : profile.displayName;
  const updateLogs = adminView ? profile.updateLogs : [];
  const paginatedLogs = updateLogs.slice(
    (logPage - 1) * logPageSize,
    logPage * logPageSize
  );

  async function handleSaveUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !adminToken) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await postProfileStatusUpdate(adminToken, profile.id, {
        isActive: selectedActive,
        message: shareNote.trim() || undefined,
      });
      setShareNote("");
      setSuccess(
        `Updated to ${updated.isActive ? "Active" : "Deactive"} and logged with date & time.`
      );
      onProfileUpdated(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save status update."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleFindMatches() {
    if (!profile) return;
    setLoadingMatches(true);
    setMatchError(null);

    try {
      const response = await fetchProfileMatches(profile.id, adminToken, 5);
      setMatches(response.recommendations);
    } catch (err) {
      setMatchError(
        err instanceof Error
          ? err.message
          : "Unable to get AI match recommendations. Ensure Python AI service is running."
      );
    } finally {
      setLoadingMatches(false);
    }
  }

  async function handleConfirmDelete() {
    if (!profile || !adminToken) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteAdminProfile(adminToken, profile.id);
      setConfirmDeleteOpen(false);
      onProfileDeleted?.(profile.id);
      onClose();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete profile."
      );
    } finally {
      setDeleting(false);
    }
  }

  function openEditModal() {
    if (!profile || !adminToken || !isAdminProfile(profile)) return;
    setEditError(null);
    setEditNotice(null);
    setEditForm({
      fullName: profile.fullName,
      gender: profile.gender,
      dateOfBirth: profile.dateOfBirth,
      maritalStatus: profile.maritalStatus,
      heightCm: profile.heightCm ?? undefined,
      complexion: profile.complexion ?? "",
      religion: profile.religion,
      caste: profile.caste ?? "",
      subCaste: profile.subCaste ?? "",
      gothram: profile.gothram ?? "",
      starNakshatra: profile.starNakshatra ?? "",
      motherTongue: profile.motherTongue,
      education: profile.education,
      occupation: profile.occupation,
      annualIncome: profile.annualIncome ?? "",
      city: profile.city,
      state: profile.state,
      country: profile.country || "India",
      contactPhone: profile.contactPhone ?? "",
      aboutMe: profile.aboutMe ?? "",
      fatherName: profile.fatherName ?? "",
      fatherOccupation: profile.fatherOccupation ?? "",
      motherName: profile.motherName ?? "",
      motherOccupation: profile.motherOccupation ?? "",
      familyType: profile.familyType ?? "Nuclear",
      familyValues: profile.familyValues ?? "Moderate",
      nativePlace: profile.nativePlace ?? "",
      familyDetails: profile.familyDetails ?? "",
      brothersCount: profile.brothersCount,
      marriedBrothersCount: profile.marriedBrothersCount,
      sistersCount: profile.sistersCount,
      marriedSistersCount: profile.marriedSistersCount,
      siblingsDetails: profile.siblingsDetails ?? "",
      partnerPreferences: profile.partnerPreferences ?? "",
      isPublished: profile.isPublished,
      isArchived: profile.isArchived,
    });
    setEditOpen(true);
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !adminToken || !editForm) return;
    setSavingEdit(true);
    setEditError(null);

    try {
      const updated = await updateAdminProfile(adminToken, profile.id, editForm);
      setEditOpen(false);
      setSuccess(`Profile ${updated.profileCode} details updated.`);
      onProfileUpdated(updated);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleEditUploadImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!profile || !adminToken || files.length === 0) return;

    setUploadingImage(true);
    setEditError(null);
    setEditNotice(null);
    try {
      const updated = await uploadProfileDocuments(adminToken, profile.id, {
        photoFiles: files,
      });
      setEditNotice(
        `Uploaded ${files.length} image${files.length > 1 ? "s" : ""} for ${updated.profileCode}.`
      );
      onProfileUpdated(updated);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to upload image."
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleEditUploadJathagam(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!profile || !adminToken || !file) return;

    setUploadingJathagam(true);
    setEditError(null);
    setEditNotice(null);
    try {
      const updated = await uploadProfileDocuments(adminToken, profile.id, {
        jathagamFile: file,
      });
      setEditNotice(`Uploaded Jathagam "${file.name}" for ${updated.profileCode}.`);
      onProfileUpdated(updated);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to upload Jathagam."
      );
    } finally {
      setUploadingJathagam(false);
    }
  }

  async function handleConfirmDeleteDocument() {
    if (!profile || !adminToken || !docPendingDelete) return;
    setDeletingDoc(true);
    setDocDeleteError(null);

    try {
      const updated = await deleteProfileDocument(
        adminToken,
        profile.id,
        docPendingDelete.id
      );
      setSuccess(`${docPendingDelete.label} removed from ${profile.profileCode}.`);
      setDocPendingDelete(null);
      onProfileUpdated(updated);
    } catch (err) {
      setDocDeleteError(
        err instanceof Error ? err.message : "Failed to remove file."
      );
    } finally {
      setDeletingDoc(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`View ${profile.profileCode}`}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Popup Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#fde68a] bg-[#fef9c3] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg border border-[#facc15] bg-white px-2.5 py-1 text-xs font-bold text-[#1f2937]">
              {profile.profileCode}
            </span>
            <h2 className="text-lg font-bold text-[#1f2937]">{displayName}</h2>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                profile.isActive
                  ? "border border-emerald-300 bg-emerald-100 text-emerald-900"
                  : "border border-red-300 bg-red-100 text-red-900"
              }`}
            >
              {profile.isActive ? "Active" : "Deactive"}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3.5 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Close
          </button>
        </div>

        {/* Popup Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-[#fffdf2] p-6">
          {/* Active / Deactive Mode & Share Information Text Box */}
          <section className="rounded-2xl border border-[#facc15] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1f2937]">
              Status Mode &amp; Share Profile Information Update
            </h3>

            {adminToken ? (
              <form onSubmit={handleSaveUpdate} className="mt-3 space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-[#4b5563]">
                    Profile Mode
                  </span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-xl border border-[#fde68a] bg-[#fef9c3] p-1">
                      <button
                        type="button"
                        onClick={() => setSelectedActive(true)}
                        className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                          selectedActive
                            ? "border border-emerald-400 bg-emerald-100 text-emerald-900"
                            : "text-[#4b5563] hover:text-[#1f2937]"
                        }`}
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedActive(false)}
                        className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                          !selectedActive
                            ? "border border-red-400 bg-red-100 text-red-900"
                            : "text-[#4b5563] hover:text-[#1f2937]"
                        }`}
                      >
                        Deactive
                      </button>
                    </div>
                    {adminView && (
                      <button
                        type="button"
                        onClick={openEditModal}
                        className="rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2 text-xs font-bold text-[#1f2937] shadow-sm transition hover:bg-[#fde047]"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="share-info-note"
                    className="block text-xs font-semibold text-[#1f2937]"
                  >
                    Shared Information / Update Note (Text Box)
                  </label>
                  <textarea
                    id="share-info-note"
                    rows={3}
                    value={shareNote}
                    onChange={(e) => setShareNote(e.target.value)}
                    placeholder="Enter details shared with the profile person (e.g., Shared MAT-1002 contact & jathagam with family)..."
                    className="mt-1.5 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
                  />
                </div>

                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                    {success}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2 text-xs font-bold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
                >
                  {saving ? "Saving Update..." : "Save Mode & Share Update"}
                </button>
              </form>
            ) : (
              <div className="mt-3 rounded-xl border border-[#fde68a] bg-[#fef9c3] p-3 text-xs text-[#1f2937]">
                Sign in as Administrator to switch Active / Deactive mode or
                record shared information updates with date &amp; time.{" "}
                <Link
                  href="/admin/login"
                  className="font-bold underline decoration-[#eab308]"
                >
                  Admin Login &rarr;
                </Link>
              </div>
            )}

            {/* Update History with Date & Time */}
            {adminView && (
              <div className="mt-5 border-t border-[#fde68a] pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#4b5563]">
                  Update &amp; Share History (Date &amp; Time)
                </h4>
                {updateLogs.length === 0 ? (
                  <p className="mt-2 text-xs text-[#4b5563]">
                    No updates logged yet. Save an update above to record the
                    first entry with date and time.
                  </p>
                ) : (
                  <div className="mt-2 overflow-hidden rounded-xl border border-[#fde68a]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#fef9c3] text-[#1f2937]">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              Date &amp; Time
                            </th>
                            <th className="px-3 py-2 font-semibold">Mode</th>
                            <th className="px-3 py-2 font-semibold">
                              Shared Information / Update
                            </th>
                            <th className="px-3 py-2 font-semibold">By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#fde68a] bg-white">
                          {paginatedLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="whitespace-nowrap px-3 py-2 text-[#4b5563]">
                                {new Date(log.createdAtUtc).toLocaleString()}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                    log.isActive
                                      ? "bg-emerald-100 text-emerald-900"
                                      : "bg-red-100 text-red-900"
                                  }`}
                                >
                                  {log.isActive ? "Active" : "Deactive"}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[#1f2937]">
                                {log.message}
                              </td>
                              <td className="px-3 py-2 text-[#4b5563]">
                                {log.updatedBy}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={logPage}
                      pageSize={logPageSize}
                      totalCount={updateLogs.length}
                      onPageChange={setLogPage}
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* AI Matchmaking Recommendations */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#1f2937]">
                  AI Matchmaking Recommendations
                </h3>
                <p className="text-xs text-[#4b5563]">
                  Score and rank compatible matches based on biodata &amp;
                  partner expectations.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingMatches}
                onClick={() => void handleFindMatches()}
                className="rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-2 text-xs font-bold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
              >
                {loadingMatches ? "Finding Matches..." : "Find AI Matches"}
              </button>
            </div>

            {matchError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                {matchError}
              </p>
            )}

            {matches !== null && matches.length === 0 && (
              <p className="mt-3 text-xs text-[#4b5563]">
                No active opposite-gender candidate profiles found to match
                against yet.
              </p>
            )}

            {matches !== null && matches.length > 0 && (
              <div className="mt-3 space-y-2.5">
                {matches.map((m) => (
                  <div
                    key={m.candidateId}
                    className="rounded-xl border border-[#fde68a] bg-[#fffdf2] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-2 py-0.5 text-xs font-bold text-[#1f2937]">
                          {m.profileCode}
                        </span>
                        <span className="text-xs font-bold text-[#1f2937]">
                          {m.displayName} &bull; {m.age} yrs &bull; {m.city},{" "}
                          {m.state}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#fef08a] px-2.5 py-0.5 text-xs font-bold text-[#1f2937]">
                        {m.compatibilityScore}% Match
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4b5563]">
                      {m.education} &bull; {m.occupation} &bull; {m.religion} (
                      {m.motherTongue})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.matchReasons.map((reason) => (
                        <span
                          key={reason}
                          className="rounded-md border border-[#fde68a] bg-white px-2 py-0.5 text-[11px] text-[#1f2937]"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Single-Click Photos & Jathagam */}
          <section className="rounded-2xl border border-[#fde68a] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1f2937]">
              Photos &amp; Jathagam (Single-Click View)
            </h3>
            <div className="mt-3 flex flex-wrap gap-3">
              {profile.photos.map((photo, idx) => {
                const label = `Image${profile.photos.length > 1 ? ` ${idx + 1}` : ""}`;
                const thumbUrl = thumbUrls[photo.id];
                return (
                  <div key={photo.id} className="relative inline-flex">
                    <button
                      type="button"
                      title={`View ${label}`}
                      onClick={() =>
                        onPreviewDocument(
                          profile.id,
                          profile.profileCode,
                          photo,
                          `Image ${idx + 1}`
                        )
                      }
                      className="group flex flex-col items-center overflow-hidden rounded-xl border border-[#facc15] bg-[#fffdf2] p-1 shadow-sm transition hover:bg-[#fef9c3]"
                    >
                      <div className="h-20 w-16 overflow-hidden rounded-lg bg-[#fef9c3]">
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt={label}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-[#4b5563]">
                            Loading
                          </div>
                        )}
                      </div>
                      <span className="mt-1 text-[10px] font-semibold text-[#1f2937]">
                        {label}
                      </span>
                    </button>
                    {adminToken && (
                      <button
                        type="button"
                        disabled={!deleteEnabled}
                        title={
                          deleteEnabled
                            ? `Remove ${label}`
                            : "Delete buttons are disabled in Settings"
                        }
                        aria-label={`Remove ${label}`}
                        onClick={() => {
                          setDocDeleteError(null);
                          setDocPendingDelete({
                            id: photo.id,
                            label,
                            kind: "photo",
                          });
                        }}
                        className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        &#10005;
                      </button>
                    )}
                  </div>
                );
              })}
              {profile.jathagam ? (
                <div className="relative inline-flex">
                  {(() => {
                    const isPdf = profile.jathagam.contentType
                      .toLowerCase()
                      .includes("pdf");
                    const thumbUrl = thumbUrls[profile.jathagam.id];
                    return (
                      <button
                        type="button"
                        title="View Jathagam"
                        onClick={() =>
                          onPreviewDocument(
                            profile.id,
                            profile.profileCode,
                            profile.jathagam!,
                            "Jathagam"
                          )
                        }
                        className="group flex flex-col items-center overflow-hidden rounded-xl border border-[#facc15] bg-[#fffdf2] p-1 shadow-sm transition hover:bg-[#fef9c3]"
                      >
                        <div className="h-20 w-16 overflow-hidden rounded-lg bg-[#fef9c3]">
                          {isPdf ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[#1f2937]">
                              <span className="rounded bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-extrabold">
                                PDF
                              </span>
                              <span className="text-[9px] text-[#4b5563]">
                                Tap to view
                              </span>
                            </div>
                          ) : thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumbUrl}
                              alt="Jathagam"
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-[#4b5563]">
                              Loading
                            </div>
                          )}
                        </div>
                        <span className="mt-1 text-[10px] font-semibold text-[#1f2937]">
                          Jathagam
                        </span>
                      </button>
                    );
                  })()}
                  {adminToken && (
                    <button
                      type="button"
                      disabled={!deleteEnabled}
                      title={
                        deleteEnabled
                          ? "Remove Jathagam"
                          : "Delete buttons are disabled in Settings"
                      }
                      aria-label="Remove Jathagam"
                      onClick={() => {
                        setDocDeleteError(null);
                        setDocPendingDelete({
                          id: profile.jathagam!.id,
                          label: "Jathagam",
                          kind: "jathagam",
                        });
                      }}
                      className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      &#10005;
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-xs text-[#4b5563]">
                  No Jathagam uploaded yet.
                </span>
              )}
            </div>
          </section>

          {/* Biodata Summary */}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-[#fde68a] bg-white p-5 shadow-sm">
              <h3 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-xs font-bold uppercase text-[#1f2937]">
                Personal Information
              </h3>
              <dl className="mt-2">
                <InfoRow
                  label="Gender / Age"
                  value={`${profile.gender}, ${profile.age} yrs`}
                />
                <InfoRow label="Marital Status" value={profile.maritalStatus} />
                <InfoRow
                  label="Height"
                  value={profile.heightCm ? `${profile.heightCm} cm` : null}
                />
                <InfoRow label="Complexion" value={profile.complexion} />
                <InfoRow label="Religion" value={profile.religion} />
                <InfoRow label="Caste" value={profile.caste} />
                <InfoRow label="Sub-Caste" value={profile.subCaste} />
                <InfoRow label="Gothram" value={profile.gothram} />
                <InfoRow label="Star / Nakshatra" value={profile.starNakshatra} />
                <InfoRow label="Mother Tongue" value={profile.motherTongue} />
                <InfoRow label="Education" value={profile.education} />
                <InfoRow label="Occupation" value={profile.occupation} />
                {adminView && (
                  <InfoRow label="Annual Income" value={profile.annualIncome} />
                )}
                {adminView && (
                  <InfoRow label="Contact Phone" value={profile.contactPhone} />
                )}
                <InfoRow
                  label="Location"
                  value={`${profile.city}, ${profile.state}, ${profile.country}`}
                />
              </dl>
              {profile.aboutMe && (
                <p className="mt-3 rounded-lg bg-[#fffdf2] p-2.5 text-xs text-[#1f2937]">
                  {profile.aboutMe}
                </p>
              )}
            </section>

            <div className="space-y-4">
              <section className="rounded-2xl border border-[#fde68a] bg-white p-5 shadow-sm">
                <h3 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-xs font-bold uppercase text-[#1f2937]">
                  Parents &amp; Siblings Details
                </h3>
                <dl className="mt-2">
                  <InfoRow label="Father's Name" value={profile.fatherName} />
                  <InfoRow
                    label="Father's Occupation"
                    value={profile.fatherOccupation}
                  />
                  <InfoRow label="Mother's Name" value={profile.motherName} />
                  <InfoRow
                    label="Mother's Occupation"
                    value={profile.motherOccupation}
                  />
                  <InfoRow label="Family Type" value={profile.familyType} />
                  <InfoRow label="Family Values" value={profile.familyValues} />
                  <InfoRow label="Native Place" value={profile.nativePlace} />
                  <InfoRow
                    label="Brothers"
                    value={`${profile.brothersCount} (Married: ${profile.marriedBrothersCount})`}
                  />
                  <InfoRow
                    label="Sisters"
                    value={`${profile.sistersCount} (Married: ${profile.marriedSistersCount})`}
                  />
                </dl>
                {profile.siblingsDetails && (
                  <p className="mt-2 rounded-lg bg-[#fffdf2] p-2.5 text-xs text-[#1f2937]">
                    {profile.siblingsDetails}
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-[#fde68a] bg-white p-5 shadow-sm">
                <h3 className="rounded-lg bg-[#fef9c3] px-3 py-1.5 text-xs font-bold uppercase text-[#1f2937]">
                  Partner Requirements &amp; Expectations
                </h3>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#1f2937]">
                  {profile.partnerPreferences ||
                    "No specific partner requirements mentioned."}
                </p>
              </section>
            </div>
          </div>
        </div>

        {/* Popup Bottom Footer with Right-Side Red Delete Button */}
        {adminToken && (
          <div className="flex items-center justify-end gap-3 border-t border-[#fde68a] bg-[#fef9c3] px-6 py-3">
            <button
              type="button"
              disabled={!deleteEnabled}
              title={
                deleteEnabled
                  ? "Delete Profile"
                  : "Delete buttons are disabled in Settings"
              }
              onClick={() => {
                setDeleteError(null);
                setConfirmDeleteOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span aria-hidden="true">&#10005;</span>
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Admin Edit Profile Modal */}
      {editOpen && editForm && adminToken && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${profile.profileCode}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !savingEdit && setEditOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#fde68a] bg-[#fef9c3] px-6 py-4">
              <h3 className="text-sm font-bold text-[#1f2937]">
                Edit Profile &mdash; {profile.profileCode}
              </h3>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditOpen(false)}
                className="rounded-lg border border-[#facc15] bg-white px-3 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a] disabled:opacity-60"
              >
                Cancel
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="flex-1 space-y-5 overflow-y-auto bg-[#fffdf2] p-6"
            >
              {editError && (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {editError}
                </p>
              )}

              {editNotice && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  {editNotice}
                </p>
              )}

              {/* Upload New Image or Jathagam (+ buttons) */}
              <div className="rounded-2xl border border-[#fde68a] bg-white p-4">
                <p className="text-xs font-bold text-[#1f2937]">
                  Upload New Image / Jathagam
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#facc15] bg-[#fef08a] px-3.5 py-2 text-xs font-bold text-[#1f2937] shadow-sm transition hover:bg-[#fde047]">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1f2937] text-sm font-bold leading-none text-[#fef08a]">
                      +
                    </span>
                    <span>
                      {uploadingImage
                        ? "Uploading..."
                        : `Add Image (${profile.photos.length})`}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp"
                      disabled={uploadingImage || savingEdit}
                      onChange={(e) => void handleEditUploadImages(e)}
                      className="hidden"
                    />
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#facc15] bg-[#fef9c3] px-3.5 py-2 text-xs font-bold text-[#1f2937] shadow-sm transition hover:bg-[#fef08a]">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1f2937] text-sm font-bold leading-none text-[#fef9c3]">
                      +
                    </span>
                    <span>
                      {uploadingJathagam
                        ? "Uploading..."
                        : profile.jathagam
                          ? "Replace Jathagam"
                          : "Add Jathagam"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      disabled={uploadingJathagam || savingEdit}
                      onChange={(e) => void handleEditUploadJathagam(e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-[#fde68a] bg-white p-4 sm:grid-cols-3">
                <div>
                  <label className={editLabelClass}>Full Name *</label>
                  <input
                    required
                    value={editForm.fullName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, fullName: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Gender *</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        gender: e.target.value as Gender,
                      })
                    }
                    className={editInputClass}
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label className={editLabelClass}>Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={editForm.dateOfBirth}
                    onChange={(e) =>
                      setEditForm({ ...editForm, dateOfBirth: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Marital Status *</label>
                  <select
                    value={editForm.maritalStatus}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        maritalStatus: e.target.value as MaritalStatus,
                      })
                    }
                    className={editInputClass}
                  >
                    <option value="NeverMarried">Never Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                    <option value="AwaitingDivorce">Awaiting Divorce</option>
                  </select>
                </div>
                <div>
                  <label className={editLabelClass}>Height (cm)</label>
                  <input
                    type="number"
                    value={editForm.heightCm ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        heightCm: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Complexion</label>
                  <input
                    value={editForm.complexion ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, complexion: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Religion *</label>
                  <input
                    required
                    value={editForm.religion}
                    onChange={(e) =>
                      setEditForm({ ...editForm, religion: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Caste</label>
                  <input
                    value={editForm.caste ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, caste: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Sub-Caste</label>
                  <input
                    value={editForm.subCaste ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, subCaste: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Gothram</label>
                  <input
                    value={editForm.gothram ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, gothram: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Star / Nakshatra</label>
                  <input
                    value={editForm.starNakshatra ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        starNakshatra: e.target.value,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Mother Tongue *</label>
                  <input
                    required
                    value={editForm.motherTongue}
                    onChange={(e) =>
                      setEditForm({ ...editForm, motherTongue: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Education *</label>
                  <input
                    required
                    value={editForm.education}
                    onChange={(e) =>
                      setEditForm({ ...editForm, education: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Occupation *</label>
                  <input
                    required
                    value={editForm.occupation}
                    onChange={(e) =>
                      setEditForm({ ...editForm, occupation: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Annual Income</label>
                  <input
                    value={editForm.annualIncome ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, annualIncome: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>City *</label>
                  <input
                    required
                    value={editForm.city}
                    onChange={(e) =>
                      setEditForm({ ...editForm, city: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>State *</label>
                  <input
                    required
                    value={editForm.state}
                    onChange={(e) =>
                      setEditForm({ ...editForm, state: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Contact Phone</label>
                  <input
                    value={editForm.contactPhone ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, contactPhone: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-[#fde68a] bg-white p-4 sm:grid-cols-3">
                <div>
                  <label className={editLabelClass}>Father&apos;s Name</label>
                  <input
                    value={editForm.fatherName ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, fatherName: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>
                    Father&apos;s Occupation
                  </label>
                  <input
                    value={editForm.fatherOccupation ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        fatherOccupation: e.target.value,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Native Place</label>
                  <input
                    value={editForm.nativePlace ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, nativePlace: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Mother&apos;s Name</label>
                  <input
                    value={editForm.motherName ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, motherName: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>
                    Mother&apos;s Occupation
                  </label>
                  <input
                    value={editForm.motherOccupation ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        motherOccupation: e.target.value,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Family Type</label>
                  <select
                    value={editForm.familyType ?? "Nuclear"}
                    onChange={(e) =>
                      setEditForm({ ...editForm, familyType: e.target.value })
                    }
                    className={editInputClass}
                  >
                    <option value="Nuclear">Nuclear</option>
                    <option value="Joint">Joint</option>
                  </select>
                </div>
                <div>
                  <label className={editLabelClass}>Brothers Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.brothersCount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        brothersCount: Number(e.target.value || 0),
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Married Brothers</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.marriedBrothersCount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        marriedBrothersCount: Number(e.target.value || 0),
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Sisters Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.sistersCount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        sistersCount: Number(e.target.value || 0),
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>Married Sisters</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.marriedSistersCount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        marriedSistersCount: Number(e.target.value || 0),
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={editLabelClass}>Siblings Details</label>
                  <input
                    value={editForm.siblingsDetails ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        siblingsDetails: e.target.value,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-[#fde68a] bg-white p-4">
                <div>
                  <label className={editLabelClass}>About Person</label>
                  <textarea
                    rows={2}
                    value={editForm.aboutMe ?? ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, aboutMe: e.target.value })
                    }
                    className={editInputClass}
                  />
                </div>
                <div>
                  <label className={editLabelClass}>
                    Partner Requirements &amp; Expectations
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.partnerPreferences ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        partnerPreferences: e.target.value,
                      })
                    }
                    className={editInputClass}
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1f2937]">
                  <input
                    type="checkbox"
                    checked={editForm.isPublished}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        isPublished: e.target.checked,
                      })
                    }
                  />
                  Published on Public Profiles Page
                </label>
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditOpen(false)}
                  className="rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2 text-xs font-bold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
                >
                  {savingEdit ? "Saving..." : "Save Profile Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Permission Confirmation Popup */}
      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Profile"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !deleting && setConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-red-200 bg-red-50 px-5 py-3.5">
              <h3 className="text-sm font-bold text-red-900">
                Confirm Delete Profile
              </h3>
            </div>

            <div className="p-5">
              <p className="text-sm text-[#1f2937]">
                Are you sure you want to delete{" "}
                <strong>
                  {profile.profileCode} ({displayName})
                </strong>
                ? This will permanently remove the profile, uploaded images,
                Jathagam, and update history.
              </p>

              {deleteError && (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                  {deleteError}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting || !deleteEnabled}
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span aria-hidden="true">&#10005;</span>
                  <span>{deleting ? "Deleting..." : "Yes, Delete"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Remove Image / Jathagam Confirmation Popup */}
      {docPendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Confirm Remove ${docPendingDelete.label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !deletingDoc && setDocPendingDelete(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-red-200 bg-red-50 px-5 py-3.5">
              <h3 className="text-sm font-bold text-red-900">
                Remove {docPendingDelete.label}
              </h3>
            </div>

            <div className="p-5">
              <p className="text-sm text-[#1f2937]">
                Are you sure you want to remove{" "}
                <strong>{docPendingDelete.label}</strong> from{" "}
                <strong>
                  {profile.profileCode} ({displayName})
                </strong>
                ?
              </p>

              {docDeleteError && (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                  {docDeleteError}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deletingDoc}
                  onClick={() => setDocPendingDelete(null)}
                  className="rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingDoc || !deleteEnabled}
                  onClick={() => void handleConfirmDeleteDocument()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span aria-hidden="true">&#10005;</span>
                  <span>{deletingDoc ? "Removing..." : "Yes, Remove"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
