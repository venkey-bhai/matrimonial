"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  DocumentViewerModal,
  type PreviewDocument,
} from "@/components/DocumentViewerModal";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { Loading } from "@/components/Loading";
import { PageContainer } from "@/components/PageContainer";
import { Pagination } from "@/components/Pagination";
import {
  changeAdminPassword,
  createAdminProfile,
  deleteProfileDocument,
  extractBiodataWithAi,
  fetchAdminDocumentBlobUrl,
  fetchAdminProfiles,
  fetchAdminStats,
  fetchDatabaseStatus,
  togglePublishProfile,
  uploadProfileDocuments,
  type AdminProfile,
  type DashboardStats,
  type DatabaseStatus,
  type Gender,
  type MaritalStatus,
  type ProfileDocumentItem,
} from "@/lib/api";

const inputClass =
  "mt-1 w-full rounded-xl border border-[#fde68a] bg-white px-3 py-2 text-sm text-[#1f2937] focus:border-[#facc15] focus:outline-none";
const labelClass = "block text-xs font-semibold text-[#1f2937]";

export default function AdminDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [totalProfiles, setTotalProfiles] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  // 1. Personal Information
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<Gender>("Female");
  const [dateOfBirth, setDateOfBirth] = useState("1997-05-15");
  const [maritalStatus, setMaritalStatus] =
    useState<MaritalStatus>("NeverMarried");
  const [heightCm, setHeightCm] = useState("");
  const [complexion, setComplexion] = useState("");
  const [religion, setReligion] = useState("Hindu");
  const [caste, setCaste] = useState("");
  const [subCaste, setSubCaste] = useState("");
  const [gothram, setGothram] = useState("");
  const [starNakshatra, setStarNakshatra] = useState("");
  const [motherTongue, setMotherTongue] = useState("Hindi");
  const [education, setEducation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [annualIncome, setAnnualIncome] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("India");
  const [contactPhone, setContactPhone] = useState("");
  const [aboutMe, setAboutMe] = useState("");

  // 2. Parents Details
  const [fatherName, setFatherName] = useState("");
  const [fatherOccupation, setFatherOccupation] = useState("");
  const [motherName, setMotherName] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [familyType, setFamilyType] = useState("Nuclear");
  const [familyValues, setFamilyValues] = useState("Moderate");
  const [nativePlace, setNativePlace] = useState("");
  const [familyDetails, setFamilyDetails] = useState("");

  // 3. Siblings Details
  const [brothersCount, setBrothersCount] = useState("0");
  const [marriedBrothersCount, setMarriedBrothersCount] = useState("0");
  const [sistersCount, setSistersCount] = useState("0");
  const [marriedSistersCount, setMarriedSistersCount] = useState("0");
  const [siblingsDetails, setSiblingsDetails] = useState("");

  // 4. Partner Requirements & Expectations (Text Box)
  const [partnerPreferences, setPartnerPreferences] = useState("");

  // 5. Files (Images optional, Jathagam mandatory)
  const [jathagamFile, setJathagamFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [isPublished, setIsPublished] = useState(true);
  const [creating, setCreating] = useState(false);

  // AI Biodata Extraction state
  const [aiBiodataFile, setAiBiodataFile] = useState<File | null>(null);
  const [extractingAi, setExtractingAi] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Single-click document viewer state
  const [previewDoc, setPreviewDoc] = useState<PreviewDocument | null>(null);

  // Upload documents to existing profile
  const [uploadTargetProfile, setUploadTargetProfile] =
    useState<AdminProfile | null>(null);
  const [extraJathagamFile, setExtraJathagamFile] = useState<File | null>(null);
  const [extraPhotoFiles, setExtraPhotoFiles] = useState<File[]>([]);
  const [uploadingExtra, setUploadingExtra] = useState(false);

  // Remove individual image / Jathagam state
  const [docPendingDelete, setDocPendingDelete] = useState<{
    profile: AdminProfile;
    docId: string;
    label: string;
  } | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [docDeleteError, setDocDeleteError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (authToken: string, targetPage = page, targetSize = pageSize) => {
      setLoading(true);
      setError(null);
      try {
        const [db, dashboardStats, list] = await Promise.all([
          fetchDatabaseStatus().catch(() => null),
          fetchAdminStats(authToken),
          fetchAdminProfiles(authToken, targetPage, targetSize),
        ]);
        setDbStatus(db);
        setStats(dashboardStats);
        setProfiles(list.items);
        setTotalProfiles(list.totalCount);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load admin dashboard."
        );
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize]
  );

  useEffect(() => {
    const syncAuth = () => {
      const savedToken = sessionStorage.getItem("matrimonial_admin_token");
      const savedUserId = sessionStorage.getItem("matrimonial_admin_user_id");
      const savedEmail = sessionStorage.getItem("matrimonial_admin_email");
      setToken(savedToken);
      setAdminUserId(savedUserId);
      setAdminEmail(savedEmail);

      if (savedToken) {
        void loadDashboard(savedToken, 1, 10);
      } else {
        setStats(null);
        setProfiles([]);
        setTotalProfiles(0);
        void fetchDatabaseStatus()
          .then(setDbStatus)
          .catch(() => null)
          .finally(() => setLoading(false));
      }
    };

    syncAuth();
    window.addEventListener("matrimonial-auth-changed", syncAuth);
    return () =>
      window.removeEventListener("matrimonial-auth-changed", syncAuth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function closePreview() {
    if (previewDoc?.url.startsWith("blob:")) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  }

  async function handleSingleClickView(
    profile: AdminProfile,
    doc: ProfileDocumentItem,
    label: string
  ) {
    if (!token) return;
    try {
      const blobUrl = await fetchAdminDocumentBlobUrl(
        token,
        profile.id,
        doc.id
      );
      setPreviewDoc({
        title: `${profile.profileCode} — ${label}`,
        url: blobUrl,
        contentType: doc.contentType,
        fileName: doc.fileName,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to preview document."
      );
    }
  }

  function resetProfileForm() {
    setFullName("");
    setHeightCm("");
    setComplexion("");
    setCaste("");
    setSubCaste("");
    setGothram("");
    setStarNakshatra("");
    setEducation("");
    setOccupation("");
    setAnnualIncome("");
    setCity("");
    setStateName("");
    setContactPhone("");
    setAboutMe("");
    setFatherName("");
    setFatherOccupation("");
    setMotherName("");
    setMotherOccupation("");
    setNativePlace("");
    setFamilyDetails("");
    setBrothersCount("0");
    setMarriedBrothersCount("0");
    setSistersCount("0");
    setMarriedSistersCount("0");
    setSiblingsDetails("");
    setPartnerPreferences("");
    setJathagamFile(null);
    setPhotoFiles([]);
    setFileInputKey((k) => k + 1);
  }

  async function handleExtractBiodata() {
    if (!token || !aiBiodataFile) return;
    setExtractingAi(true);
    setError(null);
    setAiNotice(null);

    try {
      const extracted = await extractBiodataWithAi(token, aiBiodataFile);
      if (extracted.fullName) setFullName(extracted.fullName);
      if (extracted.gender) setGender(extracted.gender);
      if (extracted.dateOfBirth) setDateOfBirth(extracted.dateOfBirth);
      if (extracted.maritalStatus) setMaritalStatus(extracted.maritalStatus);
      if (extracted.heightCm) setHeightCm(String(extracted.heightCm));
      if (extracted.complexion) setComplexion(extracted.complexion);
      if (extracted.religion) setReligion(extracted.religion);
      if (extracted.caste) setCaste(extracted.caste);
      if (extracted.subCaste) setSubCaste(extracted.subCaste);
      if (extracted.gothram) setGothram(extracted.gothram);
      if (extracted.starNakshatra) setStarNakshatra(extracted.starNakshatra);
      if (extracted.motherTongue) setMotherTongue(extracted.motherTongue);
      if (extracted.education) setEducation(extracted.education);
      if (extracted.occupation) setOccupation(extracted.occupation);
      if (extracted.annualIncome) setAnnualIncome(extracted.annualIncome);
      if (extracted.city) setCity(extracted.city);
      if (extracted.state) setStateName(extracted.state);
      if (extracted.contactPhone) setContactPhone(extracted.contactPhone);
      if (extracted.aboutMe) setAboutMe(extracted.aboutMe);
      if (extracted.fatherName) setFatherName(extracted.fatherName);
      if (extracted.fatherOccupation)
        setFatherOccupation(extracted.fatherOccupation);
      if (extracted.motherName) setMotherName(extracted.motherName);
      if (extracted.motherOccupation)
        setMotherOccupation(extracted.motherOccupation);
      if (extracted.familyType) setFamilyType(extracted.familyType);
      if (extracted.familyValues) setFamilyValues(extracted.familyValues);
      if (extracted.nativePlace) setNativePlace(extracted.nativePlace);
      if (extracted.brothersCount !== null && extracted.brothersCount !== undefined) {
        setBrothersCount(String(extracted.brothersCount));
      }
      if (
        extracted.marriedBrothersCount !== null &&
        extracted.marriedBrothersCount !== undefined
      ) {
        setMarriedBrothersCount(String(extracted.marriedBrothersCount));
      }
      if (extracted.sistersCount !== null && extracted.sistersCount !== undefined) {
        setSistersCount(String(extracted.sistersCount));
      }
      if (
        extracted.marriedSistersCount !== null &&
        extracted.marriedSistersCount !== undefined
      ) {
        setMarriedSistersCount(String(extracted.marriedSistersCount));
      }
      if (extracted.siblingsDetails)
        setSiblingsDetails(extracted.siblingsDetails);
      if (extracted.partnerPreferences)
        setPartnerPreferences(extracted.partnerPreferences);

      const warnText =
        extracted.warnings.length > 0
          ? ` Warnings: ${extracted.warnings.join(" ")}`
          : "";
      setAiNotice(
        `AI extracted biodata fields from "${aiBiodataFile.name}". Review and edit below before saving.${warnText}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "AI biodata extraction failed. Ensure Python AI service is running on port 8000."
      );
    } finally {
      setExtractingAi(false);
    }
  }

  async function handleCreateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    if (!jathagamFile) {
      setError("Jathagam document is mandatory. Please select a Jathagam file.");
      return;
    }

    setCreating(true);
    setError(null);
    setCreateSuccess(null);

    try {
      const created = await createAdminProfile(
        token,
        {
          fullName,
          gender,
          dateOfBirth,
          maritalStatus,
          heightCm: heightCm ? Number(heightCm) : null,
          complexion: complexion || undefined,
          religion,
          caste: caste || undefined,
          subCaste: subCaste || undefined,
          gothram: gothram || undefined,
          starNakshatra: starNakshatra || undefined,
          motherTongue,
          education,
          occupation,
          annualIncome: annualIncome || undefined,
          city,
          state: stateName,
          country,
          contactPhone: contactPhone || undefined,
          aboutMe: aboutMe || undefined,
          fatherName: fatherName || undefined,
          fatherOccupation: fatherOccupation || undefined,
          motherName: motherName || undefined,
          motherOccupation: motherOccupation || undefined,
          familyType: familyType || undefined,
          familyValues: familyValues || undefined,
          nativePlace: nativePlace || undefined,
          familyDetails: familyDetails || undefined,
          brothersCount: Number(brothersCount) || 0,
          marriedBrothersCount: Number(marriedBrothersCount) || 0,
          sistersCount: Number(sistersCount) || 0,
          marriedSistersCount: Number(marriedSistersCount) || 0,
          siblingsDetails: siblingsDetails || undefined,
          partnerPreferences: partnerPreferences || undefined,
          isPublished,
        },
        jathagamFile,
        photoFiles
      );
      setCreateSuccess(
        `Profile ${created.profileCode} (${created.fullName}) saved with Jathagam and ${created.photos.length} photo(s).`
      );
      resetProfileForm();
      await loadDashboard(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create profile."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleExtraDocumentUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !uploadTargetProfile) return;
    if (!extraJathagamFile && extraPhotoFiles.length === 0) {
      setError("Select an Image or Jathagam file to upload.");
      return;
    }

    setUploadingExtra(true);
    setError(null);
    try {
      await uploadProfileDocuments(token, uploadTargetProfile.id, {
        jathagamFile: extraJathagamFile,
        photoFiles: extraPhotoFiles,
      });
      setCreateSuccess(
        `Documents uploaded for ${uploadTargetProfile.profileCode}.`
      );
      setUploadTargetProfile(null);
      setExtraJathagamFile(null);
      setExtraPhotoFiles([]);
      await loadDashboard(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload documents."
      );
    } finally {
      setUploadingExtra(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setPasswordMessage(null);

    if (newPassword !== confirmNewPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await changeAdminPassword(token, {
        currentPassword,
        newPassword,
      });
      setPasswordMessage(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change password."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleTogglePublish(profile: AdminProfile) {
    if (!token) return;
    try {
      await togglePublishProfile(token, profile.id, !profile.isPublished);
      await loadDashboard(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update publish status."
      );
    }
  }

  async function handleConfirmDeleteDocument() {
    if (!token || !docPendingDelete) return;
    setDeletingDoc(true);
    setDocDeleteError(null);
    try {
      const updated = await deleteProfileDocument(
        token,
        docPendingDelete.profile.id,
        docPendingDelete.docId
      );
      setProfiles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setCreateSuccess(
        `${docPendingDelete.label} removed from ${docPendingDelete.profile.profileCode}.`
      );
      setDocPendingDelete(null);
    } catch (err) {
      setDocDeleteError(
        err instanceof Error ? err.message : "Failed to remove file."
      );
    } finally {
      setDeletingDoc(false);
    }
  }

  // function handleSignOut() {
  //   sessionStorage.removeItem("matrimonial_admin_token");
  //   sessionStorage.removeItem("matrimonial_admin_user_id");
  //   sessionStorage.removeItem("matrimonial_admin_email");
  //   setToken(null);
  //   setAdminUserId(null);
  //   setAdminEmail(null);
  //   setStats(null);
  //   setProfiles([]);
  //   window.dispatchEvent(new Event("matrimonial-auth-changed"));
  // }

  return (
    <PageContainer>
      <DocumentViewerModal document={previewDoc} onClose={closePreview} />



      {!token && !loading && (
        <div className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm">
          <p className="text-sm text-[#4b5563]">
            Please sign in with the single administrator account to create and
            manage matrimonial profiles.
          </p>
          <Link
            href="/admin/login"
            className="mt-4 inline-block rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047]"
          >
            Go to Admin Login
          </Link>
        </div>
      )}

      {loading && <Loading message="Loading dashboard..." />}

      {!loading && error && (
        <div className="mb-6">
          <ErrorDisplay
            message={error}
            onRetry={token ? () => void loadDashboard(token) : undefined}
          />
        </div>
      )}

      {token && !loading && (
        <div className="space-y-8">


          {stats && (
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#fde68a] bg-white p-5">
                <p className="text-xs font-medium text-[#4b5563]">Total</p>
                <p className="mt-1 text-2xl font-bold text-[#1f2937]">
                  {stats.totalProfiles}
                </p>
              </div>
              <div className="rounded-2xl border border-[#fde68a] bg-[#fef9c3] p-5">
                <p className="text-xs font-medium text-[#4b5563]">Published</p>
                <p className="mt-1 text-2xl font-bold text-[#1f2937]">
                  {stats.publishedProfiles}
                </p>
              </div>
              <div className="rounded-2xl border border-[#fde68a] bg-white p-5">
                <p className="text-xs font-medium text-[#4b5563]">Drafts</p>
                <p className="mt-1 text-2xl font-bold text-[#1f2937]">
                  {stats.draftProfiles}
                </p>
              </div>
              <div className="rounded-2xl border border-[#fde68a] bg-white p-5">
                <p className="text-xs font-medium text-[#4b5563]">Archived</p>
                <p className="mt-1 text-2xl font-bold text-[#4b5563]">
                  {stats.archivedProfiles}
                </p>
              </div>
            </div>
          )}

          {/* Create Profile Form */}
          <form
            onSubmit={handleCreateProfile}
            className="space-y-8 rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm"
          >
            <div className="border-b border-[#fde68a] pb-4">
              <h2 className="text-xl font-bold text-[#1f2937]">
                Create Matrimonial Profile
              </h2>
              <p className="mt-1 text-xs text-[#4b5563]">
                Fields marked with * are mandatory (including Jathagam upload).
                Profile Images are optional.
              </p>
            </div>

            {/* AI Biodata Extraction Auto-Fill */}
            <div className="rounded-xl border border-[#facc15] bg-[#fef9c3]/70 p-4">
              <p className="text-xs font-bold text-[#1f2937]">
                AI Auto-Fill from Biodata / Document (Optional &mdash; PDF,
                DOCX, or Image)
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".pdf,.docx,.jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    setAiBiodataFile(e.target.files?.[0] ?? null)
                  }
                  className="text-xs text-[#1f2937] file:mr-3 file:rounded-lg file:border file:border-[#facc15] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1f2937]"
                />
                <button
                  type="button"
                  disabled={!aiBiodataFile || extractingAi}
                  onClick={() => void handleExtractBiodata()}
                  className="rounded-xl border border-[#facc15] bg-[#fef08a] px-4 py-1.5 text-xs font-bold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-55"
                >
                  {extractingAi ? "Extracting..." : "Extract & Auto-Fill"}
                </button>
              </div>
              {aiNotice && (
                <p className="mt-2 text-xs font-medium text-[#1f2937]">
                  {aiNotice}
                </p>
              )}
            </div>

            {createSuccess && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
              >
                {createSuccess}
              </div>
            )}

            {/* SECTION 1: PERSONAL INFORMATION */}
            <fieldset className="space-y-4">
              <legend className="w-full rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-bold text-[#1f2937]">
                1. Personal Information
              </legend>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="fullName" className={labelClass}>
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="gender" className={labelClass}>
                    Gender *
                  </label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className={inputClass}
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="dateOfBirth" className={labelClass}>
                    Date of Birth *
                  </label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="maritalStatus" className={labelClass}>
                    Marital Status *
                  </label>
                  <select
                    id="maritalStatus"
                    value={maritalStatus}
                    onChange={(e) =>
                      setMaritalStatus(e.target.value as MaritalStatus)
                    }
                    className={inputClass}
                  >
                    <option value="NeverMarried">Never Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                    <option value="AwaitingDivorce">Awaiting Divorce</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="heightCm" className={labelClass}>
                    Height (cm)
                  </label>
                  <input
                    id="heightCm"
                    type="number"
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="e.g. 165"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="complexion" className={labelClass}>
                    Complexion
                  </label>
                  <input
                    id="complexion"
                    type="text"
                    value={complexion}
                    onChange={(e) => setComplexion(e.target.value)}
                    placeholder="e.g. Fair / Wheatish"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="religion" className={labelClass}>
                    Religion *
                  </label>
                  <input
                    id="religion"
                    type="text"
                    required
                    value={religion}
                    onChange={(e) => setReligion(e.target.value)}
                    placeholder="e.g. Hindu"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="caste" className={labelClass}>
                    Caste
                  </label>
                  <input
                    id="caste"
                    type="text"
                    value={caste}
                    onChange={(e) => setCaste(e.target.value)}
                    placeholder="Enter caste"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="subCaste" className={labelClass}>
                    Sub-Caste
                  </label>
                  <input
                    id="subCaste"
                    type="text"
                    value={subCaste}
                    onChange={(e) => setSubCaste(e.target.value)}
                    placeholder="Enter sub-caste"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="gothram" className={labelClass}>
                    Gothram
                  </label>
                  <input
                    id="gothram"
                    type="text"
                    value={gothram}
                    onChange={(e) => setGothram(e.target.value)}
                    placeholder="Enter gothram"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="starNakshatra" className={labelClass}>
                    Star / Nakshatra
                  </label>
                  <input
                    id="starNakshatra"
                    type="text"
                    value={starNakshatra}
                    onChange={(e) => setStarNakshatra(e.target.value)}
                    placeholder="e.g. Rohini"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="motherTongue" className={labelClass}>
                    Mother Tongue *
                  </label>
                  <input
                    id="motherTongue"
                    type="text"
                    required
                    value={motherTongue}
                    onChange={(e) => setMotherTongue(e.target.value)}
                    placeholder="e.g. Hindi / Tamil / Telugu"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="education" className={labelClass}>
                    Education *
                  </label>
                  <input
                    id="education"
                    type="text"
                    required
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="e.g. B.Tech, MBA"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="occupation" className={labelClass}>
                    Occupation / Profession *
                  </label>
                  <input
                    id="occupation"
                    type="text"
                    required
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="e.g. Software Engineer"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="annualIncome" className={labelClass}>
                    Annual Income (Admin Only)
                  </label>
                  <input
                    id="annualIncome"
                    type="text"
                    value={annualIncome}
                    onChange={(e) => setAnnualIncome(e.target.value)}
                    placeholder="e.g. 12 LPA"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="city" className={labelClass}>
                    City *
                  </label>
                  <input
                    id="city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="stateName" className={labelClass}>
                    State *
                  </label>
                  <input
                    id="stateName"
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="e.g. Karnataka"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="country" className={labelClass}>
                    Country *
                  </label>
                  <input
                    id="country"
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. India"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="contactPhone" className={labelClass}>
                    Contact Phone (Admin Only)
                  </label>
                  <input
                    id="contactPhone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Enter family contact number"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="aboutMe" className={labelClass}>
                  About Candidate
                </label>
                <textarea
                  id="aboutMe"
                  rows={3}
                  value={aboutMe}
                  onChange={(e) => setAboutMe(e.target.value)}
                  placeholder="Write a brief personal introduction, hobbies, lifestyle..."
                  className={inputClass}
                />
              </div>
            </fieldset>

            {/* SECTION 2: PARENTS DETAILS */}
            <fieldset className="space-y-4">
              <legend className="w-full rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-bold text-[#1f2937]">
                2. Parents &amp; Family Details
              </legend>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="fatherName" className={labelClass}>
                    Father&apos;s Name
                  </label>
                  <input
                    id="fatherName"
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="Enter father's name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="fatherOccupation" className={labelClass}>
                    Father&apos;s Occupation
                  </label>
                  <input
                    id="fatherOccupation"
                    type="text"
                    value={fatherOccupation}
                    onChange={(e) => setFatherOccupation(e.target.value)}
                    placeholder="e.g. Business / Retired Officer"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="motherName" className={labelClass}>
                    Mother&apos;s Name
                  </label>
                  <input
                    id="motherName"
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="Enter mother's name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="motherOccupation" className={labelClass}>
                    Mother&apos;s Occupation
                  </label>
                  <input
                    id="motherOccupation"
                    type="text"
                    value={motherOccupation}
                    onChange={(e) => setMotherOccupation(e.target.value)}
                    placeholder="e.g. Homemaker / Teacher"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="familyType" className={labelClass}>
                    Family Type
                  </label>
                  <select
                    id="familyType"
                    value={familyType}
                    onChange={(e) => setFamilyType(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Nuclear">Nuclear</option>
                    <option value="Joint">Joint</option>
                    <option value="Extended">Extended</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="familyValues" className={labelClass}>
                    Family Values
                  </label>
                  <select
                    id="familyValues"
                    value={familyValues}
                    onChange={(e) => setFamilyValues(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Traditional">Traditional</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Liberal">Liberal</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="nativePlace" className={labelClass}>
                    Native Place
                  </label>
                  <input
                    id="nativePlace"
                    type="text"
                    value={nativePlace}
                    onChange={(e) => setNativePlace(e.target.value)}
                    placeholder="Enter ancestral / native place"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="familyDetails" className={labelClass}>
                  Additional Family Background Notes
                </label>
                <textarea
                  id="familyDetails"
                  rows={2}
                  value={familyDetails}
                  onChange={(e) => setFamilyDetails(e.target.value)}
                  placeholder="Optional extra details about parents and family background..."
                  className={inputClass}
                />
              </div>
            </fieldset>

            {/* SECTION 3: SIBLINGS DETAILS */}
            <fieldset className="space-y-4">
              <legend className="w-full rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-bold text-[#1f2937]">
                3. Siblings Details
              </legend>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="brothersCount" className={labelClass}>
                    Number of Brothers
                  </label>
                  <input
                    id="brothersCount"
                    type="number"
                    min={0}
                    max={20}
                    value={brothersCount}
                    onChange={(e) => setBrothersCount(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="marriedBrothersCount" className={labelClass}>
                    Married Brothers
                  </label>
                  <input
                    id="marriedBrothersCount"
                    type="number"
                    min={0}
                    max={20}
                    value={marriedBrothersCount}
                    onChange={(e) => setMarriedBrothersCount(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="sistersCount" className={labelClass}>
                    Number of Sisters
                  </label>
                  <input
                    id="sistersCount"
                    type="number"
                    min={0}
                    max={20}
                    value={sistersCount}
                    onChange={(e) => setSistersCount(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="marriedSistersCount" className={labelClass}>
                    Married Sisters
                  </label>
                  <input
                    id="marriedSistersCount"
                    type="number"
                    min={0}
                    max={20}
                    value={marriedSistersCount}
                    onChange={(e) => setMarriedSistersCount(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="siblingsDetails" className={labelClass}>
                  Siblings Details Notes
                </label>
                <textarea
                  id="siblingsDetails"
                  rows={2}
                  value={siblingsDetails}
                  onChange={(e) => setSiblingsDetails(e.target.value)}
                  placeholder="Describe siblings' education, occupation, or marital details..."
                  className={inputClass}
                />
              </div>
            </fieldset>

            {/* SECTION 4: PARTNER REQUIREMENTS & EXPECTATIONS */}
            <fieldset className="space-y-4">
              <legend className="w-full rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-bold text-[#1f2937]">
                4. Partner Requirements &amp; Expectations
              </legend>

              <div>
                <label htmlFor="partnerPreferences" className={labelClass}>
                  Expected Partner Requirements (Text Box)
                </label>
                <textarea
                  id="partnerPreferences"
                  rows={4}
                  value={partnerPreferences}
                  onChange={(e) => setPartnerPreferences(e.target.value)}
                  placeholder="Enter full expectations for partner (age range, education, profession, location, family values, etc.)..."
                  className={inputClass}
                />
              </div>
            </fieldset>

            {/* SECTION 5: PHOTOS & JATHAGAM UPLOADS */}
            <fieldset key={fileInputKey} className="space-y-4">
              <legend className="w-full rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2 text-sm font-bold text-[#1f2937]">
                5. Photos (Optional) &amp; Jathagam (Mandatory)
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#facc15] bg-[#fffdf2] p-4">
                  <label htmlFor="jathagamFile" className={labelClass}>
                    Jathagam / Horoscope * (Mandatory &mdash; PDF, JPG, PNG,
                    WEBP)
                  </label>
                  <input
                    id="jathagamFile"
                    type="file"
                    required
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) =>
                      setJathagamFile(e.target.files?.[0] ?? null)
                    }
                    className="mt-2 block w-full text-xs text-[#1f2937] file:mr-3 file:rounded-lg file:border file:border-[#facc15] file:bg-[#fef08a] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1f2937] hover:file:bg-[#fde047]"
                  />
                  {jathagamFile && (
                    <p className="mt-2 text-xs font-medium text-emerald-800">
                      Selected: {jathagamFile.name}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#fde68a] bg-[#fffdf2] p-4">
                  <label htmlFor="photoFiles" className={labelClass}>
                    Profile Images (Optional &mdash; JPG, PNG, WEBP, up to 10)
                  </label>
                  <input
                    id="photoFiles"
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) =>
                      setPhotoFiles(
                        e.target.files ? Array.from(e.target.files) : []
                      )
                    }
                    className="mt-2 block w-full text-xs text-[#1f2937] file:mr-3 file:rounded-lg file:border file:border-[#facc15] file:bg-[#fef08a] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1f2937] hover:file:bg-[#fde047]"
                  />
                  {photoFiles.length > 0 && (
                    <p className="mt-2 text-xs text-[#4b5563]">
                      {photoFiles.length} image(s) selected:{" "}
                      {photoFiles.map((f) => f.name).join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#fde68a] pt-4">
              <label className="flex items-center gap-2 text-sm font-medium text-[#1f2937]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Publish immediately to public discovery
              </label>

              <button
                type="submit"
                disabled={creating}
                className="rounded-xl border border-[#facc15] bg-[#fef08a] px-6 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
              >
                {creating ? "Saving Profile..." : "Save Profile"}
              </button>
            </div>
          </form>

          {/* Upload files to existing profile panel */}
          {uploadTargetProfile && (
            <form
              onSubmit={handleExtraDocumentUpload}
              className="rounded-2xl border border-[#facc15] bg-[#fef9c3]/50 p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#1f2937]">
                  Upload / Update Files for {uploadTargetProfile.profileCode} (
                  {uploadTargetProfile.fullName})
                </h3>
                <button
                  type="button"
                  onClick={() => setUploadTargetProfile(null)}
                  className="rounded-lg border border-[#fde68a] bg-white px-3 py-1 text-xs font-semibold text-[#1f2937]"
                >
                  Cancel
                </button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="extraJathagam" className={labelClass}>
                    Upload / Replace Jathagam (PDF, JPG, PNG, WEBP)
                  </label>
                  <input
                    id="extraJathagam"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) =>
                      setExtraJathagamFile(e.target.files?.[0] ?? null)
                    }
                    className="mt-2 block w-full text-xs text-[#1f2937]"
                  />
                </div>
                <div>
                  <label htmlFor="extraPhotos" className={labelClass}>
                    Add Profile Images (Optional)
                  </label>
                  <input
                    id="extraPhotos"
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) =>
                      setExtraPhotoFiles(
                        e.target.files ? Array.from(e.target.files) : []
                      )
                    }
                    className="mt-2 block w-full text-xs text-[#1f2937]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={uploadingExtra}
                className="mt-4 rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047]"
              >
                {uploadingExtra ? "Uploading..." : "Upload Files"}
              </button>
            </form>
          )}

          {/* Profiles List */}
          <div className="overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-sm">
            <div className="border-b border-[#fde68a] bg-[#fef9c3] px-6 py-3.5">
              <h2 className="text-base font-bold text-[#1f2937]">
                Managed Profiles ({totalProfiles})
              </h2>
            </div>
            {profiles.length === 0 ? (
              <p className="p-6 text-sm text-[#4b5563]">
                No profiles stored in PostgreSQL yet.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto p-6 pb-2">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#fde68a] text-xs uppercase text-[#4b5563]">
                      <tr>
                        <th className="py-2 pr-4">Code</th>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">City</th>
                        <th className="py-2 pr-4">Files (Single-Click View)</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#fde68a]">
                      {profiles.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-4 font-medium text-[#1f2937]">
                            {p.profileCode}
                          </td>
                          <td className="py-2.5 pr-4 text-[#1f2937]">
                            {p.fullName}
                          </td>
                          <td className="py-2.5 pr-4 text-[#4b5563]">
                            {p.city}, {p.state}
                          </td>
                          <td className="py-2.5 pr-4">
                            <div className="flex flex-wrap gap-1.5">
                              {p.photos.map((photo, idx) => {
                                const label = `Image${p.photos.length > 1 ? ` ${idx + 1}` : ""}`;
                                return (
                                  <div
                                    key={photo.id}
                                    className="inline-flex items-center gap-1"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleSingleClickView(
                                          p,
                                          photo,
                                          `Photo ${idx + 1}`
                                        )
                                      }
                                      className="rounded-lg border border-[#facc15] bg-[#fef08a] px-2.5 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
                                    >
                                      View {label}
                                    </button>
                                    <button
                                      type="button"
                                      title={`Remove ${label}`}
                                      aria-label={`Remove ${label} for ${p.profileCode}`}
                                      onClick={() => {
                                        setDocDeleteError(null);
                                        setDocPendingDelete({
                                          profile: p,
                                          docId: photo.id,
                                          label,
                                        });
                                      }}
                                      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white hover:bg-red-700"
                                    >
                                      &#10005;
                                    </button>
                                  </div>
                                );
                              })}
                              {p.jathagam ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleSingleClickView(
                                        p,
                                        p.jathagam!,
                                        "Jathagam"
                                      )
                                    }
                                    className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-2.5 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                                  >
                                    View Jathagam
                                  </button>
                                  <button
                                    type="button"
                                    title="Remove Jathagam"
                                    aria-label={`Remove Jathagam for ${p.profileCode}`}
                                    onClick={() => {
                                      setDocDeleteError(null);
                                      setDocPendingDelete({
                                        profile: p,
                                        docId: p.jathagam!.id,
                                        label: "Jathagam",
                                      });
                                    }}
                                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white hover:bg-red-700"
                                  >
                                    &#10005;
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-red-700">
                                  Missing Jathagam
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setUploadTargetProfile(p)}
                                className="rounded-lg border border-[#fde68a] bg-white px-2.5 py-1 text-xs font-medium text-[#4b5563] hover:bg-[#fef9c3]"
                              >
                                Upload
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 pr-4 text-[#1f2937]">
                            {p.isPublished ? "Published" : "Draft"}
                          </td>
                          <td className="py-2.5">
                            <button
                              type="button"
                              onClick={() => void handleTogglePublish(p)}
                              className="rounded-lg border border-[#facc15] bg-[#fef9c3] px-3 py-1 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                            >
                              {p.isPublished ? "Unpublish" : "Publish"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  totalCount={totalProfiles}
                  onPageChange={(nextPage) => {
                    setPage(nextPage);
                    if (token) void loadDashboard(token, nextPage, pageSize);
                  }}
                  onPageSizeChange={(nextSize) => {
                    setPageSize(nextSize);
                    setPage(1);
                    if (token) void loadDashboard(token, 1, nextSize);
                  }}
                />
              </>
            )}
          </div>

          {/* Change Administrator Password */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-[#fde68a] bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-[#1f2937]">
              Reset / Change Administrator Password
            </h2>
            {passwordMessage && (
              <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {passwordMessage}
              </p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="dashCurrentPass" className={labelClass}>
                  Current Password
                </label>
                <input
                  id="dashCurrentPass"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="dashNewPass" className={labelClass}>
                  New Password
                </label>
                <input
                  id="dashNewPass"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="10+ chars with upper/digit/symbol"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="dashConfirmPass" className={labelClass}>
                  Confirm New Password
                </label>
                <input
                  id="dashConfirmPass"
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={changingPassword}
              className="mt-4 rounded-xl border border-[#facc15] bg-[#fef08a] px-5 py-2.5 text-sm font-semibold text-[#1f2937] hover:bg-[#fde047] disabled:opacity-60"
            >
              {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )
      }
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
                  {docPendingDelete.profile.profileCode} (
                  {docPendingDelete.profile.fullName})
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
                  disabled={deletingDoc}
                  onClick={() => void handleConfirmDeleteDocument()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <span aria-hidden="true">&#10005;</span>
                  <span>{deletingDoc ? "Removing..." : "Yes, Remove"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer >
  );
}
