export type Gender = "Male" | "Female";
export type MaritalStatus =
  | "NeverMarried"
  | "Divorced"
  | "Widowed"
  | "AwaitingDivorce";
export type ProfileDocumentType = "ProfilePhoto" | "Jathagam";

export interface ProfileDocumentItem {
  id: string;
  documentType: ProfileDocumentType;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
}

export interface ProfileUpdateLogItem {
  id: string;
  isActive: boolean;
  message: string;
  updatedBy: string;
  createdAtUtc: string;
}

export interface PublicProfileSummary {
  id: string;
  profileCode: string;
  displayName: string;
  gender: Gender;
  age: number;
  maritalStatus: MaritalStatus;
  religion: string;
  caste?: string | null;
  motherTongue: string;
  education: string;
  occupation: string;
  city: string;
  state: string;
  isActive: boolean;
  photos: ProfileDocumentItem[];
  jathagam?: ProfileDocumentItem | null;
}

export interface PublicProfileDetail extends PublicProfileSummary {
  heightCm?: number | null;
  complexion?: string | null;
  caste?: string | null;
  subCaste?: string | null;
  gothram?: string | null;
  starNakshatra?: string | null;
  country: string;
  aboutMe?: string | null;
  fatherName?: string | null;
  fatherOccupation?: string | null;
  motherName?: string | null;
  motherOccupation?: string | null;
  familyType?: string | null;
  familyValues?: string | null;
  nativePlace?: string | null;
  familyDetails?: string | null;
  brothersCount: number;
  marriedBrothersCount: number;
  sistersCount: number;
  marriedSistersCount: number;
  siblingsDetails?: string | null;
  partnerPreferences?: string | null;
}

export interface AdminProfile extends PublicProfileDetail {
  fullName: string;
  dateOfBirth: string;
  annualIncome?: string | null;
  contactPhone?: string | null;
  isPublished: boolean;
  isActive: boolean;
  isArchived: boolean;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
  updateLogs: ProfileUpdateLogItem[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface AdminLoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  userId: string;
  email: string;
  role: string;
}

export interface PasswordResetResult {
  succeeded: boolean;
  message: string;
  errors: string[];
}

export interface DashboardStats {
  totalProfiles: number;
  publishedProfiles: number;
  draftProfiles: number;
  archivedProfiles: number;
}

export interface DatabaseStatus {
  database: string;
  connected: boolean;
  message: string;
}

export interface ExtractedBiodata {
  fullName?: string | null;
  gender?: Gender | null;
  dateOfBirth?: string | null;
  maritalStatus?: MaritalStatus | null;
  heightCm?: number | null;
  complexion?: string | null;
  religion?: string | null;
  caste?: string | null;
  subCaste?: string | null;
  gothram?: string | null;
  starNakshatra?: string | null;
  motherTongue?: string | null;
  education?: string | null;
  occupation?: string | null;
  annualIncome?: string | null;
  city?: string | null;
  state?: string | null;
  contactPhone?: string | null;
  aboutMe?: string | null;
  fatherName?: string | null;
  fatherOccupation?: string | null;
  motherName?: string | null;
  motherOccupation?: string | null;
  familyType?: string | null;
  familyValues?: string | null;
  nativePlace?: string | null;
  brothersCount?: number | null;
  marriedBrothersCount?: number | null;
  sistersCount?: number | null;
  marriedSistersCount?: number | null;
  siblingsDetails?: string | null;
  partnerPreferences?: string | null;
  rawText: string;
  warnings: string[];
}

export interface MatchRecommendation {
  candidateId: string;
  profileCode: string;
  displayName: string;
  gender: string;
  age: number;
  city: string;
  state: string;
  religion: string;
  motherTongue: string;
  education: string;
  occupation: string;
  compatibilityScore: number;
  matchReasons: string[];
}

export interface MatchRecommendationsResponse {
  targetProfileCode: string;
  recommendations: MatchRecommendation[];
}

export interface CreateProfilePayload {
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  maritalStatus: MaritalStatus;
  heightCm?: number | null;
  complexion?: string;
  religion: string;
  caste?: string;
  subCaste?: string;
  gothram?: string;
  starNakshatra?: string;
  motherTongue: string;
  education: string;
  occupation: string;
  annualIncome?: string;
  city: string;
  state: string;
  country: string;
  contactPhone?: string;
  aboutMe?: string;
  fatherName?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherOccupation?: string;
  familyType?: string;
  familyValues?: string;
  nativePlace?: string;
  familyDetails?: string;
  brothersCount: number;
  marriedBrothersCount: number;
  sistersCount: number;
  marriedSistersCount: number;
  siblingsDetails?: string;
  partnerPreferences?: string;
  isPublished: boolean;
}

export interface UpdateProfilePayload extends CreateProfilePayload {
  isArchived: boolean;
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5015"
)
  .split(",")[0]
  .trim()
  .replace(/\/$/, "");

export function getPublicDocumentUrl(
  profileId: string,
  documentId: string
): string {
  return `${API_BASE_URL}/api/v1/profiles/${profileId}/documents/${documentId}`;
}

export async function fetchAdminDocumentBlobUrl(
  token: string,
  profileId: string,
  documentId: string
): Promise<string> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles/${profileId}/documents/${documentId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok) {
    throw new Error(`Unable to load document (status ${response.status}).`);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        message?: string;
        title?: string;
        detail?: string;
        errors?: string[];
      };
      if (body.errors?.length) {
        message = body.errors.join(" ");
      } else if (body.message || body.detail || body.title) {
        message = body.message ?? body.detail ?? body.title ?? message;
      }
    } catch {
      // Keep default status message
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export type ProfileFilterField =
  | "name"
  | "fatherName"
  | "motherName"
  | "occupation"
  | "location"
  | "caste"
  | "education"
  | "profileCode";

export async function fetchPublicProfiles(params?: {
  filterField?: ProfileFilterField;
  filterValue?: string;
  search?: string;
  gender?: string;
  city?: string;
  religion?: string;
  caste?: string;
  page?: number;
  pageSize?: number;
}): Promise<PagedResult<PublicProfileSummary>> {
  const qs = new URLSearchParams();
  if (params?.filterValue) {
    qs.set("filterField", params.filterField ?? "name");
    qs.set("filterValue", params.filterValue);
  }
  if (params?.search) qs.set("search", params.search);
  if (params?.gender) qs.set("gender", params.gender);
  if (params?.city) qs.set("city", params.city);
  if (params?.religion) qs.set("religion", params.religion);
  if (params?.caste) qs.set("caste", params.caste);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));

  const query = qs.toString();
  const url = `${API_BASE_URL}/api/v1/profiles${query ? `?${query}` : ""}`;
  const response = await fetch(url, { cache: "no-store" });
  return handleResponse<PagedResult<PublicProfileSummary>>(response);
}

export async function fetchProfileCastes(
  token?: string | null
): Promise<string[]> {
  try {
    const url = token
      ? `${API_BASE_URL}/api/v1/admin/profiles/castes`
      : `${API_BASE_URL}/api/v1/profiles/castes`;
    const response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: "no-store",
    });
    if (!response.ok) return [];
    return (await response.json()) as string[];
  } catch {
    return [];
  }
}

export async function fetchPublicProfileById(
  id: string
): Promise<PublicProfileDetail> {
  const response = await fetch(`${API_BASE_URL}/api/v1/profiles/${id}`, {
    cache: "no-store",
  });
  return handleResponse<PublicProfileDetail>(response);
}

export async function loginAdmin(
  userIdOrEmail: string,
  password: string
): Promise<AdminLoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: userIdOrEmail,
      email: userIdOrEmail,
      password,
    }),
  });
  return handleResponse<AdminLoginResponse>(response);
}

export async function resetAdminPassword(payload: {
  userIdOrEmail: string;
  currentPassword?: string;
  recoveryKey?: string;
  newPassword: string;
}): Promise<PasswordResetResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<PasswordResetResult>(response);
}

export async function changeAdminPassword(
  token: string,
  payload: {
    currentPassword: string;
    newPassword: string;
  }
): Promise<PasswordResetResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<PasswordResetResult>(response);
}

export async function fetchDatabaseStatus(): Promise<DatabaseStatus> {
  const response = await fetch(`${API_BASE_URL}/api/v1/health/db`, {
    cache: "no-store",
  });
  return (await response.json()) as DatabaseStatus;
}

export async function fetchAdminStats(token: string): Promise<DashboardStats> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/dashboard/stats`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  return handleResponse<DashboardStats>(response);
}

export async function fetchAdminProfiles(
  token: string,
  page = 1,
  pageSize = 10,
  filters?: {
    filterField?: ProfileFilterField;
    filterValue?: string;
    gender?: string;
  }
): Promise<PagedResult<AdminProfile>> {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (filters?.filterValue) {
    qs.set("filterField", filters.filterField ?? "name");
    qs.set("filterValue", filters.filterValue);
  }
  if (filters?.gender) {
    qs.set("gender", filters.gender);
  }
  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles?${qs.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );
  return handleResponse<PagedResult<AdminProfile>>(response);
}

export async function fetchAdminProfileById(
  token: string,
  id: string
): Promise<AdminProfile> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/profiles/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  return handleResponse<AdminProfile>(response);
}

export async function postProfileStatusUpdate(
  token: string,
  id: string,
  payload: { isActive: boolean; message?: string }
): Promise<AdminProfile> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles/${id}/status-update`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  return handleResponse<AdminProfile>(response);
}

export async function createAdminProfile(
  token: string,
  payload: CreateProfilePayload,
  jathagamFile: File,
  photoFiles: File[]
): Promise<AdminProfile> {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      formData.append(key, String(value));
    }
  });
  formData.append("JathagamFile", jathagamFile);
  for (const photo of photoFiles) {
    formData.append("PhotoFiles", photo);
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/admin/profiles`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return handleResponse<AdminProfile>(response);
}

export async function uploadProfileDocuments(
  token: string,
  profileId: string,
  files: { jathagamFile?: File | null; photoFiles?: File[] }
): Promise<AdminProfile> {
  const formData = new FormData();
  if (files.jathagamFile) {
    formData.append("JathagamFile", files.jathagamFile);
  }
  if (files.photoFiles) {
    for (const photo of files.photoFiles) {
      formData.append("PhotoFiles", photo);
    }
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles/${profileId}/documents`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }
  );
  return handleResponse<AdminProfile>(response);
}

export async function togglePublishProfile(
  token: string,
  id: string,
  published: boolean
): Promise<AdminProfile> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles/${id}/publish?published=${published}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return handleResponse<AdminProfile>(response);
}

export async function extractBiodataWithAi(
  token: string,
  file: File
): Promise<ExtractedBiodata> {
  const formData = new FormData();
  formData.append("File", file);

  const response = await fetch(`${API_BASE_URL}/api/v1/admin/ai/extract-biodata`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return handleResponse<ExtractedBiodata>(response);
}

export async function fetchProfileMatches(
  profileId: string,
  token?: string | null,
  topK = 5
): Promise<MatchRecommendationsResponse> {
  const url = token
    ? `${API_BASE_URL}/api/v1/admin/ai/matches/${profileId}?topK=${topK}`
    : `${API_BASE_URL}/api/v1/profiles/${profileId}/matches?topK=${topK}`;

  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    cache: "no-store",
  });
  return handleResponse<MatchRecommendationsResponse>(response);
}

export async function deleteAdminProfile(
  token: string,
  id: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/profiles/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    let message = `Delete failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        message?: string;
        detail?: string;
        title?: string;
      };
      message = body.message ?? body.detail ?? body.title ?? message;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
}

export async function deleteProfileDocument(
  token: string,
  profileId: string,
  documentId: string
): Promise<AdminProfile> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/profiles/${profileId}/documents/${documentId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return handleResponse<AdminProfile>(response);
}

export async function updateAdminProfile(
  token: string,
  id: string,
  payload: UpdateProfilePayload
): Promise<AdminProfile> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/profiles/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<AdminProfile>(response);
}

export interface AboutSectionItem {
  id: string;
  title: string;
  content: string;
}

export interface AppSettings {
  matrimonialName: string;
  supportEmail: string;
  contactPhone: string;
  officeHours: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  supportNotice: string;
  aboutSections: AboutSectionItem[];
  enableDeleteButtons: boolean;
  updatedAtUtc: string;
}

export type UpdateAppSettingsPayload = Omit<AppSettings, "updatedAtUtc">;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  matrimonialName: "MatrimonialApp",
  supportEmail: "support@matrimonialapp.example",
  contactPhone: "",
  officeHours: "Monday - Saturday, 10:00 AM - 6:00 PM IST",
  addressLine1: "India (Placeholder Contact Details)",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  supportNotice:
    "Direct inquiry submission forms will be enabled in a future stage once backend communication endpoints are implemented.",
  aboutSections: [
    {
      id: "our-mission",
      title: "Our Mission",
      content:
        "MatrimonialApp is built to make verified matrimonial profile discovery accessible to families at zero cost. The initial release offers open public discovery managed by a single trusted administrator, removing registration friction and commercial paywalls.",
    },
    {
      id: "technology-security",
      title: "Technology & Security",
      content:
        "Powered by ASP.NET Core 8, PostgreSQL, Next.js, Expo React Native, and Python FastAPI, the platform is architected with strict data privacy so uploaded documents remain protected while public profile discovery stays fast and reliable.",
    },
  ],
  enableDeleteButtons: true,
  updatedAtUtc: "",
};

export const APP_SETTINGS_CACHE_KEY = "matrimonial_app_settings_cache";
export const APP_SETTINGS_CHANGED_EVENT = "matrimonial-settings-changed";

export async function fetchAppSettings(): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/v1/settings`, {
    cache: "no-store",
  });
  return handleResponse<AppSettings>(response);
}

export async function updateAdminSettings(
  token: string,
  payload: UpdateAppSettingsPayload
): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const saved = await handleResponse<AppSettings>(response);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(APP_SETTINGS_CACHE_KEY, JSON.stringify(saved));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(APP_SETTINGS_CHANGED_EVENT, { detail: saved }));
  }
  return saved;
}
