"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DocumentViewerModal,
  type PreviewDocument,
} from "@/components/DocumentViewerModal";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { Loading } from "@/components/Loading";
import { PageContainer } from "@/components/PageContainer";
import { Pagination } from "@/components/Pagination";
import { ProfileViewModal } from "@/components/ProfileViewModal";
import {
  fetchAdminDocumentBlobUrl,
  fetchAdminProfileById,
  fetchAdminProfiles,
  fetchPublicProfileById,
  fetchPublicProfiles,
  getPublicDocumentUrl,
  type AdminProfile,
  type ProfileDocumentItem,
  type ProfileFilterField,
  type PublicProfileDetail,
  type PublicProfileSummary,
} from "@/lib/api";
import {
  exportProfiles,
  type ExportFormat,
} from "@/lib/exportProfiles";

type TableRowProfile = PublicProfileSummary | AdminProfile;

interface ActiveFilters {
  filterField: ProfileFilterField;
  filterValue: string;
  gender: string;
}

const FILTER_FIELD_OPTIONS: {
  value: ProfileFilterField;
  label: string;
  placeholder: string;
}[] = [
  { value: "name", label: "Name", placeholder: "Enter name..." },
  {
    value: "fatherName",
    label: "Father Name",
    placeholder: "Enter father name...",
  },
  {
    value: "motherName",
    label: "Mother Name",
    placeholder: "Enter mother name...",
  },
  {
    value: "occupation",
    label: "Occupation",
    placeholder: "Enter occupation...",
  },
  { value: "location", label: "Location", placeholder: "Enter location..." },
  { value: "caste", label: "Caste", placeholder: "Enter caste..." },
  {
    value: "education",
    label: "Education",
    placeholder: "Enter education...",
  },
  {
    value: "profileCode",
    label: "Profile Code",
    placeholder: "Enter profile code...",
  },
];

function isAdminRow(row: TableRowProfile): row is AdminProfile {
  return "fullName" in row;
}

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<TableRowProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [filterField, setFilterField] = useState<ProfileFilterField>("name");
  const [filterValue, setFilterValue] = useState("");
  const [gender, setGender] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<ActiveFilters>({
    filterField: "name",
    filterValue: "",
    gender: "",
  });

  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<PreviewDocument | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<
    AdminProfile | PublicProfileDetail | null
  >(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement | null>(null);

  const selectedFieldOption =
    FILTER_FIELD_OPTIONS.find((opt) => opt.value === filterField) ??
    FILTER_FIELD_OPTIONS[0];

  const loadProfiles = useCallback(
    async (
      targetPage = page,
      targetPageSize = pageSize,
      tokenOverride?: string | null,
      filtersOverride?: ActiveFilters
    ) => {
      setFetching(true);
      setError(null);
      const tokenToUse =
        tokenOverride !== undefined ? tokenOverride : adminToken;
      const active = filtersOverride ?? appliedFilters;
      const trimmedValue = active.filterValue.trim() || undefined;

      try {
        if (tokenToUse) {
          const data = await fetchAdminProfiles(
            tokenToUse,
            targetPage,
            targetPageSize,
            {
              filterField: trimmedValue ? active.filterField : undefined,
              filterValue: trimmedValue,
              gender: active.gender || undefined,
            }
          );
          setProfiles(data.items);
          setTotalCount(data.totalCount);
        } else {
          const data = await fetchPublicProfiles({
            filterField: trimmedValue ? active.filterField : undefined,
            filterValue: trimmedValue,
            gender: active.gender || undefined,
            page: targetPage,
            pageSize: targetPageSize,
          });
          setProfiles(data.items);
          setTotalCount(data.totalCount);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the MatrimonialApp backend API."
        );
      } finally {
        setInitialLoading(false);
        setFetching(false);
      }
    },
    [adminToken, appliedFilters, page, pageSize]
  );

  useEffect(() => {
    const syncAuth = () => {
      const saved = sessionStorage.getItem("matrimonial_admin_token");
      setAdminToken(saved);
      setAuthReady(true);
    };

    syncAuth();
    window.addEventListener("matrimonial-auth-changed", syncAuth);
    return () =>
      window.removeEventListener("matrimonial-auth-changed", syncAuth);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    setPage(1);
    void loadProfiles(1, pageSize, adminToken, appliedFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, adminToken, pageSize]);

  useEffect(() => {
    if (!downloadMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(event.target as Node)
      ) {
        setDownloadMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDownloadMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [downloadMenuOpen]);

  async function handleExport(format: ExportFormat) {
    setDownloadMenuOpen(false);
    setActionError(null);
    setExporting(true);

    try {
      const trimmedValue = appliedFilters.filterValue.trim() || undefined;
      const allRows: TableRowProfile[] = [];
      let currentPage = 1;
      const batchSize = adminToken ? 100 : 50;
      let total = 0;

      do {
        const res = adminToken
          ? await fetchAdminProfiles(adminToken, currentPage, batchSize, {
              filterField: trimmedValue ? appliedFilters.filterField : undefined,
              filterValue: trimmedValue,
              gender: appliedFilters.gender || undefined,
            })
          : await fetchPublicProfiles({
              filterField: trimmedValue ? appliedFilters.filterField : undefined,
              filterValue: trimmedValue,
              gender: appliedFilters.gender || undefined,
              page: currentPage,
              pageSize: batchSize,
            });

        total = res.totalCount;
        allRows.push(...res.items);
        if (res.items.length === 0) break;
        currentPage += 1;
      } while (allRows.length < total);

      if (allRows.length === 0) {
        setActionError("No profiles available to download.");
        return;
      }

      await exportProfiles(allRows, format, Boolean(adminToken));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to export profiles."
      );
    } finally {
      setExporting(false);
    }
  }

  function closeDocumentPreview() {
    if (previewDoc?.url.startsWith("blob:")) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  }

  async function handlePreviewDocument(
    profileId: string,
    profileCode: string,
    doc: ProfileDocumentItem,
    label: string
  ) {
    setActionError(null);
    try {
      const url = adminToken
        ? await fetchAdminDocumentBlobUrl(adminToken, profileId, doc.id)
        : getPublicDocumentUrl(profileId, doc.id);

      setPreviewDoc({
        title: `${profileCode} — ${label}`,
        url,
        contentType: doc.contentType,
        fileName: doc.fileName,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to open document."
      );
    }
  }

  async function handleOpenViewPopup(row: TableRowProfile) {
    setActionError(null);
    try {
      if (adminToken) {
        const full = await fetchAdminProfileById(adminToken, row.id);
        setSelectedProfile(full);
      } else {
        const full = await fetchPublicProfileById(row.id);
        setSelectedProfile(full);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to load profile details."
      );
    }
  }

  return (
    <PageContainer wide>
      <DocumentViewerModal
        document={previewDoc}
        onClose={closeDocumentPreview}
      />

      <ProfileViewModal
        profile={selectedProfile}
        adminToken={adminToken}
        onClose={() => setSelectedProfile(null)}
        onPreviewDocument={(pid, code, doc, label) =>
          void handlePreviewDocument(pid, code, doc, label)
        }
        onProfileUpdated={(updated) => {
          setSelectedProfile(updated);
          setProfiles((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }}
        onProfileDeleted={(deletedId) => {
          setSelectedProfile(null);
          setProfiles((prev) => prev.filter((item) => item.id !== deletedId));
          setTotalCount((c) => Math.max(0, c - 1));
          void loadProfiles(page, pageSize);
        }}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextFilters: ActiveFilters = {
            filterField,
            filterValue,
            gender,
          };
          setAppliedFilters(nextFilters);
          setPage(1);
          void loadProfiles(1, pageSize, adminToken, nextFilters);
        }}
        className="mb-4 grid gap-3 rounded-2xl border border-[#fde68a] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[220px_1fr_auto_190px_auto]"
      >
        <div>
          <label
            htmlFor="filter-field"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            Search By
          </label>
          <select
            id="filter-field"
            value={filterField}
            onChange={(e) =>
              setFilterField(e.target.value as ProfileFilterField)
            }
            className="mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
          >
            {FILTER_FIELD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-value"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            {selectedFieldOption.label}
          </label>
          <input
            id="filter-value"
            type="text"
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            placeholder={selectedFieldOption.placeholder}
            className="mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={fetching}
            className="flex-1 whitespace-nowrap rounded-xl border border-[#facc15] bg-[#fef08a] px-6 py-2 text-sm font-semibold text-[#1f2937] transition-colors hover:bg-[#fde047] disabled:opacity-60 lg:flex-none"
          >
            Search
          </button>
          <button
            type="button"
            disabled={fetching}
            title="Refresh"
            aria-label="Refresh"
            onClick={() => {
              const resetFilters: ActiveFilters = {
                filterField: "name",
                filterValue: "",
                gender: "",
              };
              setFilterField(resetFilters.filterField);
              setFilterValue(resetFilters.filterValue);
              setGender(resetFilters.gender);
              setAppliedFilters(resetFilters);
              setPage(1);
              void loadProfiles(1, pageSize, adminToken, resetFilters);
            }}
            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#fde68a] bg-white text-[#1f2937] transition-colors hover:bg-[#fef9c3] disabled:opacity-60"
          >
            <svg
              className={`h-4 w-4 ${fetching ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        </div>

        <div>
          <label
            htmlFor="filter-gender"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            Gender
          </label>
          <select
            id="filter-gender"
            value={gender}
            onChange={(e) => {
              const nextGender = e.target.value;
              setGender(nextGender);
              const nextFilters: ActiveFilters = {
                ...appliedFilters,
                filterField,
                filterValue,
                gender: nextGender,
              };
              setAppliedFilters(nextFilters);
              setPage(1);
              void loadProfiles(1, pageSize, adminToken, nextFilters);
            }}
            className="mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none"
          >
            <option value="">All Genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
        </div>

        <div ref={downloadMenuRef} className="relative flex items-end justify-end">
          <button
            type="button"
            disabled={exporting || totalCount === 0}
            title="Download profiles"
            aria-label="Download profiles"
            aria-haspopup="menu"
            aria-expanded={downloadMenuOpen}
            onClick={() => setDownloadMenuOpen((open) => !open)}
            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#facc15] bg-[#fef08a] text-[#1f2937] transition-colors hover:bg-[#fde047] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {exporting ? (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" className="opacity-25" />
                <path d="M21 12a9 9 0 0 0-9-9" className="opacity-90" />
              </svg>
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            )}
          </button>

          {downloadMenuOpen && (
            <div
              role="menu"
              aria-label="Select download format"
              className="absolute right-0 top-[calc(100%+6px)] z-30 w-40 overflow-hidden rounded-xl border border-[#fde68a] bg-white py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("csv")}
                className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#1f2937] hover:bg-[#fef9c3]"
              >
                <span>CSV</span>
                <span className="text-[11px] font-normal text-[#4b5563]">
                  .csv
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("pdf")}
                className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#1f2937] hover:bg-[#fef9c3]"
              >
                <span>PDF</span>
                <span className="text-[11px] font-normal text-[#4b5563]">
                  .pdf
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExport("excel")}
                className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#1f2937] hover:bg-[#fef9c3]"
              >
                <span>Excel</span>
                <span className="text-[11px] font-normal text-[#4b5563]">
                  .xlsx
                </span>
              </button>
            </div>
          )}
        </div>
      </form>

      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {initialLoading && <Loading message="Loading profiles table..." />}

      {!initialLoading && error && (
        <ErrorDisplay
          title="Could not load profiles"
          message={error}
          onRetry={() => void loadProfiles(page, pageSize)}
        />
      )}

      {!initialLoading && !error && profiles.length === 0 && !fetching && (
        <div className="rounded-2xl border border-[#fde68a] bg-white p-8 text-center text-sm text-[#4b5563]">
          No profiles found matching your filter.
        </div>
      )}

      {!initialLoading && !error && (profiles.length > 0 || fetching) && (
        <div className="overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#fde68a] bg-[#fef9c3] px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#1f2937]">
                Total Profiles: {totalCount}
              </span>
              {fetching && (
                <span className="text-xs font-medium text-[#4b5563]">
                  Updating...
                </span>
              )}
            </div>
            {adminToken && (
              <span className="rounded-full border border-[#facc15] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1f2937]">
                Admin Mode (Active &amp; Deactive Visible)
              </span>
            )}
          </div>

          <div className="max-h-[65vh] overflow-auto overscroll-contain">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-[#fde68a] bg-[#fffdf2] text-xs uppercase text-[#4b5563] shadow-[0_1px_0_0_#fde68a]">
                <tr>
                  <th className="px-3 py-3 font-semibold">Code</th>
                  <th className="px-3 py-3 font-semibold">Name</th>
                  <th className="px-3 py-3 font-semibold">Gender / Age</th>
                  <th className="px-3 py-3 font-semibold">Location</th>
                  <th className="px-3 py-3 font-semibold">Caste</th>
                  <th className="px-3 py-3 font-semibold">
                    Education &amp; Job
                  </th>
                  <th className="px-3 py-3 font-semibold">Image</th>
                  <th className="px-3 py-3 font-semibold">Jathagam</th>
                  <th className="px-3 py-3 font-semibold">Mode</th>
                  <th className="px-3 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#fde68a]">
                {profiles.map((profile) => {
                  const firstPhoto = profile.photos?.[0];
                  const rowName = isAdminRow(profile)
                    ? profile.fullName
                    : profile.displayName;

                  return (
                    <tr
                      key={profile.id}
                      className="transition-colors hover:bg-[#fef9c3]/40"
                    >
                      <td className="whitespace-nowrap px-3 py-3 font-bold text-[#1f2937]">
                        {profile.profileCode}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-medium text-[#1f2937]">
                        {rowName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#4b5563]">
                        {profile.gender} &bull; {profile.age} yrs
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#4b5563]">
                        {profile.city}, {profile.state}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#4b5563]">
                        {profile.caste
                          ? "subCaste" in profile && profile.subCaste
                            ? `${profile.caste} (${profile.subCaste})`
                            : profile.caste
                          : "—"}
                      </td>
                      <td className="px-3 py-3 text-[#1f2937]">
                        <span className="block font-medium">
                          {profile.education}
                        </span>
                        <span className="block text-xs text-[#4b5563]">
                          {profile.occupation}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {firstPhoto ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handlePreviewDocument(
                                profile.id,
                                profile.profileCode,
                                firstPhoto,
                                "Profile Image"
                              )
                            }
                            className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-2.5 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                          >
                            View Image
                            {profile.photos.length > 1
                              ? ` (${profile.photos.length})`
                              : ""}
                          </button>
                        ) : (
                          <span className="text-xs text-[#4b5563]">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {profile.jathagam ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handlePreviewDocument(
                                profile.id,
                                profile.profileCode,
                                profile.jathagam!,
                                "Jathagam"
                              )
                            }
                            className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-2.5 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                          >
                            View Jathagam
                          </button>
                        ) : (
                          <span className="text-xs text-[#4b5563]">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${profile.isActive
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-red-100 text-red-900"
                            }`}
                        >
                          {profile.isActive ? "Active" : "Deactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleOpenViewPopup(profile)}
                          className="rounded-xl border border-[#facc15] bg-[#fef08a] px-3.5 py-1.5 text-xs font-bold text-[#1f2937] hover:bg-[#fde047]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              void loadProfiles(nextPage, pageSize);
            }}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
              void loadProfiles(1, nextSize);
            }}
          />
        </div>
      )}
    </PageContainer>
  );
}
