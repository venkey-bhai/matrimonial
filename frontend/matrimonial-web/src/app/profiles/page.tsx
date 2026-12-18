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
  fetchProfileCastes,
  fetchPublicProfileById,
  fetchPublicProfiles,
  getPublicDocumentUrl,
  type AdminProfile,
  type ProfileDocumentItem,
  type PublicProfileDetail,
  type PublicProfileSummary,
} from "@/lib/api";

type TableRowProfile = PublicProfileSummary | AdminProfile;

function isAdminRow(row: TableRowProfile): row is AdminProfile {
  return "fullName" in row;
}

function mergeCastes(existing: string[], incoming: (string | null | undefined)[]): string[] {
  const map = new Map<string, string>();
  for (const c of [...existing, ...incoming]) {
    const trimmed = c?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!map.has(key)) map.set(key, trimmed);
  }
  return Array.from(map.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
}

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<TableRowProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("");
  const [caste, setCaste] = useState("");
  const [casteOptions, setCasteOptions] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const prevTextRef = useRef({ search: "", city: "" });

  const [previewDoc, setPreviewDoc] = useState<PreviewDocument | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<
    AdminProfile | PublicProfileDetail | null
  >(null);

  const loadProfiles = useCallback(
    async (
      targetPage = page,
      targetPageSize = pageSize,
      tokenOverride?: string | null
    ) => {
      setFetching(true);
      setError(null);
      const tokenToUse =
        tokenOverride !== undefined ? tokenOverride : adminToken;

      try {
        if (tokenToUse) {
          const hasFilter = Boolean(
            search.trim() || gender || caste.trim() || city.trim()
          );
          if (!hasFilter) {
            const data = await fetchAdminProfiles(
              tokenToUse,
              targetPage,
              targetPageSize
            );
            setProfiles(data.items);
            setTotalCount(data.totalCount);
            setCasteOptions((prev) =>
              mergeCastes(
                prev,
                data.items.map((item) => item.caste)
              )
            );
          } else {
            const data = await fetchAdminProfiles(tokenToUse, 1, 100);
            setCasteOptions((prev) =>
              mergeCastes(
                prev,
                data.items.map((item) => item.caste)
              )
            );
            const filtered = data.items.filter((item) => {
              if (gender && item.gender !== gender) return false;
              if (
                caste &&
                (item.caste ?? "").trim().toLowerCase() !==
                  caste.trim().toLowerCase()
              ) {
                return false;
              }
              if (
                city &&
                !item.city.toLowerCase().includes(city.trim().toLowerCase())
              ) {
                return false;
              }
              if (search) {
                const q = search.trim().toLowerCase();
                const hit =
                  item.profileCode.toLowerCase().includes(q) ||
                  item.fullName.toLowerCase().includes(q) ||
                  item.education.toLowerCase().includes(q) ||
                  item.occupation.toLowerCase().includes(q) ||
                  item.city.toLowerCase().includes(q) ||
                  (item.caste ?? "").toLowerCase().includes(q);
                if (!hit) return false;
              }
              return true;
            });
            const start = (targetPage - 1) * targetPageSize;
            setProfiles(filtered.slice(start, start + targetPageSize));
            setTotalCount(filtered.length);
          }
        } else {
          const data = await fetchPublicProfiles({
            search: search.trim() || undefined,
            gender: gender || undefined,
            caste: caste.trim() || undefined,
            city: city.trim() || undefined,
            page: targetPage,
            pageSize: targetPageSize,
          });
          setProfiles(data.items);
          setTotalCount(data.totalCount);
          setCasteOptions((prev) =>
            mergeCastes(
              prev,
              data.items.map((item) => item.caste)
            )
          );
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
    [adminToken, search, gender, caste, city, page, pageSize]
  );

  useEffect(() => {
    const syncAuth = () => {
      const saved = sessionStorage.getItem("matrimonial_admin_token");
      setAdminToken(saved);
      setAuthReady(true);
      void fetchProfileCastes(saved).then((castes) => {
        if (castes.length > 0) {
          setCasteOptions((prev) => mergeCastes(prev, castes));
        }
      });
    };

    syncAuth();
    window.addEventListener("matrimonial-auth-changed", syncAuth);
    return () =>
      window.removeEventListener("matrimonial-auth-changed", syncAuth);
  }, []);

  useEffect(() => {
    if (!authReady) return;

    const textChanged =
      prevTextRef.current.search !== search ||
      prevTextRef.current.city !== city;
    prevTextRef.current = { search, city };

    const delay = textChanged ? 250 : 0;
    const timer = window.setTimeout(() => {
      setPage(1);
      void loadProfiles(1, pageSize, adminToken);
    }, delay);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, adminToken, search, gender, caste, city, pageSize]);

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
          if (updated.caste) {
            setCasteOptions((prev) => mergeCastes(prev, [updated.caste]));
          }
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
          setPage(1);
          void loadProfiles(1, pageSize);
        }}
        className="mb-4 grid gap-3 rounded-2xl border border-[#fde68a] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_0.9fr_1fr_auto]"
      >
        <div>
          <label
            htmlFor="filter-search"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            Keyword
          </label>
          <input
            id="filter-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, education, job, caste, code..."
            className="mt-1 w-full rounded-xl border border-[#fde68a] px-3 py-2 text-sm text-[#1f2937]"
          />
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
            onChange={(e) => setGender(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#fde68a] px-3 py-2 text-sm text-[#1f2937]"
          >
            <option value="">All Genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-caste"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            Caste
          </label>
          <select
            id="filter-caste"
            value={caste}
            onChange={(e) => setCaste(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#fde68a] px-3 py-2 text-sm text-[#1f2937]"
          >
            <option value="">All Castes</option>
            {casteOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-city"
            className="block text-xs font-semibold text-[#1f2937]"
          >
            City
          </label>
          <input
            id="filter-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city..."
            className="mt-1 w-full rounded-xl border border-[#fde68a] px-3 py-2 text-sm text-[#1f2937]"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full whitespace-nowrap rounded-xl border border-[#facc15] bg-[#fef08a] px-6 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047] lg:w-auto"
          >
            Search
          </button>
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
