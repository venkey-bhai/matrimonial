import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type Gender = 'Male' | 'Female';
export type MaritalStatus =
  | 'NeverMarried'
  | 'Divorced'
  | 'Widowed'
  | 'AwaitingDivorce';

export interface ProfileDocumentItem {
  id: string;
  documentType: 'ProfilePhoto' | 'Jathagam';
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

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/$/, '');
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:5015`;
    }
    return 'http://localhost:5015';
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:5015`;
    }
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:5015'
    : 'http://localhost:5015';
}

export function getPublicDocumentUrl(
  profileId: string,
  documentId: string
): string {
  return `${getApiBaseUrl()}/api/v1/profiles/${profileId}/documents/${documentId}`;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as {
        message?: string;
        detail?: string;
        title?: string;
        errors?: string[];
      };
      if (body.errors?.length) {
        message = body.errors.join(' ');
      } else if (body.message || body.detail || body.title) {
        message = body.message ?? body.detail ?? body.title ?? message;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export async function loginAdmin(
  userIdOrEmail: string,
  password: string
): Promise<AdminLoginResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: userIdOrEmail,
      email: userIdOrEmail,
      password,
    }),
  });
  return handleResponse<AdminLoginResponse>(res);
}

export async function resetAdminPassword(payload: {
  userIdOrEmail: string;
  currentPassword?: string;
  recoveryKey?: string;
  newPassword: string;
}): Promise<PasswordResetResult> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<PasswordResetResult>(res);
}

export async function fetchPublicProfiles(params?: {
  search?: string;
  gender?: string;
  city?: string;
  page?: number;
  pageSize?: number;
}): Promise<PagedResult<PublicProfileSummary>> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.gender) qs.set('gender', params.gender);
  if (params?.city) qs.set('city', params.city);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));

  const query = qs.toString();
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/profiles${query ? `?${query}` : ''}`
  );
  return handleResponse<PagedResult<PublicProfileSummary>>(res);
}

export async function fetchAdminProfiles(
  token: string,
  page = 1,
  pageSize = 10
): Promise<PagedResult<AdminProfile>> {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/admin/profiles?${qs.toString()}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return handleResponse<PagedResult<AdminProfile>>(res);
}

export async function fetchPublicProfileById(
  id: string
): Promise<PublicProfileDetail> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/profiles/${id}`);
  return handleResponse<PublicProfileDetail>(res);
}

export async function fetchAdminProfileById(
  token: string,
  id: string
): Promise<AdminProfile> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/admin/profiles/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse<AdminProfile>(res);
}

export async function postProfileStatusUpdate(
  token: string,
  id: string,
  payload: { isActive: boolean; message?: string }
): Promise<AdminProfile> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/admin/profiles/${id}/status-update`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  return handleResponse<AdminProfile>(res);
}

export async function deleteAdminProfile(
  token: string,
  id: string
): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/admin/profiles/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Delete failed (${res.status})`);
  }
}

export async function deleteProfileDocument(
  token: string,
  profileId: string,
  documentId: string
): Promise<AdminProfile> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/admin/profiles/${profileId}/documents/${documentId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return handleResponse<AdminProfile>(res);
}

export interface PickedFileAsset {
  uri: string;
  name: string;
  mimeType?: string;
  file?: File;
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

function appendPickedFile(
  formData: FormData,
  fieldName: string,
  asset: PickedFileAsset
) {
  if (Platform.OS === 'web' && asset.file) {
    formData.append(fieldName, asset.file, asset.name);
  } else {
    formData.append(fieldName, {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType || 'application/octet-stream',
    } as unknown as Blob);
  }
}

export async function createAdminProfile(
  token: string,
  payload: CreateProfilePayload,
  jathagamFile: PickedFileAsset,
  photoFiles: PickedFileAsset[]
): Promise<AdminProfile> {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });
  appendPickedFile(formData, 'JathagamFile', jathagamFile);
  for (const photo of photoFiles) {
    appendPickedFile(formData, 'PhotoFiles', photo);
  }

  const res = await fetch(`${getApiBaseUrl()}/api/v1/admin/profiles`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return handleResponse<AdminProfile>(res);
}

export async function extractBiodataWithAi(
  token: string,
  file: PickedFileAsset
): Promise<ExtractedBiodata> {
  const formData = new FormData();
  appendPickedFile(formData, 'File', file);

  const res = await fetch(`${getApiBaseUrl()}/api/v1/admin/ai/extract-biodata`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return handleResponse<ExtractedBiodata>(res);
}

export async function uploadProfileDocuments(
  token: string,
  profileId: string,
  files: { jathagamFile?: PickedFileAsset | null; photoFiles?: PickedFileAsset[] }
): Promise<AdminProfile> {
  const formData = new FormData();
  if (files.jathagamFile) {
    appendPickedFile(formData, 'JathagamFile', files.jathagamFile);
  }
  if (files.photoFiles) {
    for (const photo of files.photoFiles) {
      appendPickedFile(formData, 'PhotoFiles', photo);
    }
  }

  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/admin/profiles/${profileId}/documents`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }
  );
  return handleResponse<AdminProfile>(res);
}

export async function updateAdminProfile(
  token: string,
  id: string,
  payload: UpdateProfilePayload
): Promise<AdminProfile> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/admin/profiles/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<AdminProfile>(res);
}

export async function fetchProfileMatches(
  profileId: string,
  token?: string | null,
  topK = 5
): Promise<MatchRecommendationsResponse> {
  const url = token
    ? `${getApiBaseUrl()}/api/v1/admin/ai/matches/${profileId}?topK=${topK}`
    : `${getApiBaseUrl()}/api/v1/profiles/${profileId}/matches?topK=${topK}`;

  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return handleResponse<MatchRecommendationsResponse>(res);
}

export async function fetchAdminDocumentBlobUrl(
  token: string,
  profileId: string,
  documentId: string
): Promise<string> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/admin/profiles/${profileId}/documents/${documentId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Unable to load document (${res.status}).`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
