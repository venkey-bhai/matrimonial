import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  deleteAdminProfile,
  deleteProfileDocument,
  fetchAdminDocumentBlobUrl,
  fetchAdminProfileById,
  fetchProfileMatches,
  fetchPublicProfileById,
  getApiBaseUrl,
  getPublicDocumentUrl,
  postProfileStatusUpdate,
  updateAdminProfile,
  uploadProfileDocuments,
  type AdminProfile,
  type Gender,
  type MaritalStatus,
  type MatchRecommendation,
  type PickedFileAsset,
  type ProfileDocumentItem,
  type PublicProfileDetail,
  type UpdateProfilePayload,
} from '@/constants/api';
import { useAdminAuth } from '@/constants/AuthContext';

type DetailProfile = AdminProfile | PublicProfileDetail;

function isAdminDetail(p: DetailProfile): p is AdminProfile {
  return 'fullName' in p;
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{String(value)}</Text>
    </View>
  );
}

export default function ProfileDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAdminAuth();

  const [profile, setProfile] = useState<DetailProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedActive, setSelectedActive] = useState(true);
  const [shareNote, setShareNote] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [matches, setMatches] = useState<MatchRecommendation[] | null>(null);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [docPendingDelete, setDocPendingDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateProfilePayload | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingJathagam, setUploadingJathagam] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    contentType: string;
    fileName: string;
  } | null>(null);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = token
        ? await fetchAdminProfileById(token, id)
        : await fetchPublicProfileById(id);
      setProfile(data);
      setSelectedActive(data.isActive);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load profile details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!profile) {
      setThumbUrls({});
      return;
    }

    const imageDocs: ProfileDocumentItem[] = [
      ...profile.photos.filter(
        (doc) => !doc.contentType.toLowerCase().includes('pdf')
      ),
      ...(profile.jathagam &&
        !profile.jathagam.contentType.toLowerCase().includes('pdf')
        ? [profile.jathagam]
        : []),
    ];

    if (imageDocs.length === 0) {
      setThumbUrls({});
      return;
    }

    if (!token || Platform.OS !== 'web') {
      const urlMap: Record<string, string> = {};
      for (const doc of imageDocs) {
        urlMap[doc.id] = token
          ? `${getApiBaseUrl()}/api/v1/admin/profiles/${profile.id}/documents/${doc.id}`
          : getPublicDocumentUrl(profile.id, doc.id);
      }
      setThumbUrls(urlMap);
      return;
    }

    let cancelled = false;
    const createdBlobUrls: string[] = [];

    void Promise.all(
      imageDocs.map(async (doc) => {
        try {
          const url = await fetchAdminDocumentBlobUrl(
            token,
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
  }, [profile, token]);

  async function handleSaveStatusUpdate() {
    if (!profile || !token) return;
    setSavingUpdate(true);
    setError(null);
    setStatusMessage(null);
    try {
      const updated = await postProfileStatusUpdate(token, profile.id, {
        isActive: selectedActive,
        message: shareNote.trim() || undefined,
      });
      setProfile(updated);
      setShareNote('');
      setStatusMessage(
        `Saved (${updated.isActive ? 'Active' : 'Deactive'}) with date & time.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save update.');
    } finally {
      setSavingUpdate(false);
    }
  }

  async function handleFindMatches() {
    if (!profile) return;
    setLoadingMatches(true);
    setError(null);
    try {
      const res = await fetchProfileMatches(profile.id, token, 5);
      setMatches(res.recommendations);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI matchmaking failed.'
      );
    } finally {
      setLoadingMatches(false);
    }
  }

  async function handleConfirmDelete() {
    if (!profile || !token) return;
    setDeleting(true);
    try {
      await deleteAdminProfile(token, profile.id);
      setConfirmDeleteOpen(false);
      router.replace('/(tabs)/profiles');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  async function handleConfirmDeleteDocument() {
    if (!profile || !token || !docPendingDelete) return;
    setDeletingDoc(true);
    setError(null);
    try {
      const updated = await deleteProfileDocument(
        token,
        profile.id,
        docPendingDelete.id
      );
      setProfile(updated);
      setStatusMessage(
        `${docPendingDelete.label} removed from ${profile.profileCode}.`
      );
      setDocPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove file.');
      setDocPendingDelete(null);
    } finally {
      setDeletingDoc(false);
    }
  }

  function openEditModal() {
    if (!profile || !token || !isAdminDetail(profile)) return;
    setEditError(null);
    setEditNotice(null);
    setEditForm({
      fullName: profile.fullName,
      gender: profile.gender,
      dateOfBirth: profile.dateOfBirth,
      maritalStatus: profile.maritalStatus,
      heightCm: profile.heightCm ?? undefined,
      complexion: profile.complexion ?? '',
      religion: profile.religion,
      caste: profile.caste ?? '',
      subCaste: profile.subCaste ?? '',
      gothram: profile.gothram ?? '',
      starNakshatra: profile.starNakshatra ?? '',
      motherTongue: profile.motherTongue,
      education: profile.education,
      occupation: profile.occupation,
      annualIncome: profile.annualIncome ?? '',
      city: profile.city,
      state: profile.state,
      country: profile.country || 'India',
      contactPhone: profile.contactPhone ?? '',
      aboutMe: profile.aboutMe ?? '',
      fatherName: profile.fatherName ?? '',
      fatherOccupation: profile.fatherOccupation ?? '',
      motherName: profile.motherName ?? '',
      motherOccupation: profile.motherOccupation ?? '',
      familyType: profile.familyType ?? 'Nuclear',
      familyValues: profile.familyValues ?? 'Moderate',
      nativePlace: profile.nativePlace ?? '',
      familyDetails: profile.familyDetails ?? '',
      brothersCount: profile.brothersCount,
      marriedBrothersCount: profile.marriedBrothersCount,
      sistersCount: profile.sistersCount,
      marriedSistersCount: profile.marriedSistersCount,
      siblingsDetails: profile.siblingsDetails ?? '',
      partnerPreferences: profile.partnerPreferences ?? '',
      isPublished: profile.isPublished,
      isArchived: profile.isArchived,
    });
    setEditOpen(true);
  }

  async function handleSaveEdit() {
    if (!profile || !token || !editForm) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = await updateAdminProfile(token, profile.id, editForm);
      setProfile(updated);
      setSelectedActive(updated.isActive);
      setEditOpen(false);
      setStatusMessage(`Profile ${updated.profileCode} details updated.`);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to update profile.'
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleEditAddImages() {
    if (!profile || !token) return;
    setEditError(null);
    setEditNotice(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/*'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (res.canceled || res.assets.length === 0) return;

    const picked: PickedFileAsset[] = res.assets.slice(0, 10).map((a) => ({
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      file: (a as unknown as { file?: File }).file,
    }));

    setUploadingImage(true);
    try {
      const updated = await uploadProfileDocuments(token, profile.id, {
        photoFiles: picked,
      });
      setProfile(updated);
      setEditNotice(
        `Uploaded ${picked.length} image${picked.length > 1 ? 's' : ''}.`
      );
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to upload image.'
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleEditAddJathagam() {
    if (!profile || !token) return;
    setEditError(null);
    setEditNotice(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;

    const a = res.assets[0];
    const picked: PickedFileAsset = {
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      file: (a as unknown as { file?: File }).file,
    };

    setUploadingJathagam(true);
    try {
      const updated = await uploadProfileDocuments(token, profile.id, {
        jathagamFile: picked,
      });
      setProfile(updated);
      setEditNotice(`Uploaded Jathagam "${a.name}".`);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to upload Jathagam.'
      );
    } finally {
      setUploadingJathagam(false);
    }
  }

  async function handleViewDocument(doc: ProfileDocumentItem, label: string) {
    if (!profile) return;
    try {
      let url = getPublicDocumentUrl(profile.id, doc.id);
      if (token && Platform.OS === 'web') {
        url = await fetchAdminDocumentBlobUrl(token, profile.id, doc.id);
      }
      if (Platform.OS !== 'web' && doc.contentType.includes('pdf')) {
        await WebBrowser.openBrowserAsync(url);
        return;
      }
      setPreviewDoc({
        title: `${profile.profileCode} - ${label}`,
        url,
        contentType: doc.contentType,
        fileName: doc.fileName,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to open document.'
      );
    }
  }

  function closePreview() {
    if (previewDoc?.url.startsWith('blob:')) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  }

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.card}>
          <ActivityIndicator color="#CA8A04" size="large" />
        </View>
      </ScreenContainer>
    );
  }

  if (!profile) {
    return (
      <ScreenContainer>
        <View style={styles.card}>
          <Text style={styles.errorText}>{error || 'Profile not found.'}</Text>
        </View>
      </ScreenContainer>
    );
  }

  const adminView = isAdminDetail(profile);
  const displayName = adminView ? profile.fullName : profile.displayName;

  return (
    <ScreenContainer>
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.codeBadge}>
            <Text style={styles.codeText}>{profile.profileCode}</Text>
          </View>
          <Text style={styles.title}>{displayName}</Text>
          <View
            style={[
              styles.modeBadge,
              profile.isActive ? styles.activeBadge : styles.deactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.modeText,
                profile.isActive ? styles.activeText : styles.deactiveText,
              ]}
            >
              {profile.isActive ? 'Active' : 'Deactive'}
            </Text>
          </View>
        </View>

        <View style={styles.buttonRow}>
          {profile.photos.map((photo, idx) => {
            const label = `Image${profile.photos.length > 1 ? ` ${idx + 1}` : ''}`;
            const thumbUri = thumbUrls[photo.id];
            return (
              <View key={photo.id} style={styles.docItemGroup}>
                <Pressable
                  onPress={() =>
                    void handleViewDocument(photo, `Image ${idx + 1}`)
                  }
                  style={styles.stampCard}
                >
                  {thumbUri ? (
                    <Image
                      source={{
                        uri: thumbUri,
                        headers:
                          token && Platform.OS !== 'web'
                            ? { Authorization: `Bearer ${token}` }
                            : undefined,
                      }}
                      style={styles.stampImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.stampPlaceholder}>
                      <Text style={styles.stampPlaceholderText}>...</Text>
                    </View>
                  )}
                  <Text style={styles.stampCaption}>{label}</Text>
                </Pressable>
                {token ? (
                  <Pressable
                    accessibilityLabel={`Remove ${label}`}
                    onPress={() =>
                      setDocPendingDelete({ id: photo.id, label })
                    }
                    style={styles.docRemoveBtn}
                  >
                    <Text style={styles.docRemoveBtnText}>&#10005;</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
          {profile.jathagam ? (
            <View style={styles.docItemGroup}>
              <Pressable
                onPress={() =>
                  void handleViewDocument(profile.jathagam!, 'Jathagam')
                }
                style={styles.stampCard}
              >
                {profile.jathagam.contentType.toLowerCase().includes('pdf') ? (
                  <View style={styles.stampPlaceholder}>
                    <Text style={styles.stampPdfBadge}>PDF</Text>
                  </View>
                ) : thumbUrls[profile.jathagam.id] ? (
                  <Image
                    source={{
                      uri: thumbUrls[profile.jathagam.id],
                      headers:
                        token && Platform.OS !== 'web'
                          ? { Authorization: `Bearer ${token}` }
                          : undefined,
                    }}
                    style={styles.stampImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.stampPlaceholder}>
                    <Text style={styles.stampPlaceholderText}>...</Text>
                  </View>
                )}
                <Text style={styles.stampCaption}>Jathagam</Text>
              </Pressable>
              {token ? (
                <Pressable
                  accessibilityLabel="Remove Jathagam"
                  onPress={() =>
                    setDocPendingDelete({
                      id: profile.jathagam!.id,
                      label: 'Jathagam',
                    })
                  }
                  style={styles.docRemoveBtn}
                >
                  <Text style={styles.docRemoveBtnText}>&#10005;</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {token ? (
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>
            Status Mode &amp; Share Information Update
          </Text>
          <View style={styles.buttonRow}>
            <Pressable
              onPress={() => setSelectedActive(true)}
              style={[
                styles.modeBtn,
                selectedActive && styles.activeBadge,
              ]}
            >
              <Text style={styles.btnText}>Active</Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedActive(false)}
              style={[
                styles.modeBtn,
                !selectedActive && styles.deactiveBadge,
              ]}
            >
              <Text style={styles.btnText}>Deactive</Text>
            </Pressable>
            {adminView ? (
              <Pressable onPress={openEditModal} style={styles.editBtn}>
                <Text style={styles.btnText}>Edit</Text>
              </Pressable>
            ) : null}
          </View>

          <TextInput
            value={shareNote}
            onChangeText={setShareNote}
            multiline
            numberOfLines={3}
            placeholder="Share information / update note..."
            placeholderTextColor="#9CA3AF"
            style={[styles.input, styles.textArea]}
          />

          {statusMessage ? (
            <Text style={styles.successText}>{statusMessage}</Text>
          ) : null}

          <Pressable
            disabled={savingUpdate}
            onPress={() => void handleSaveStatusUpdate()}
            style={styles.primaryBtn}
          >
            <Text style={styles.btnText}>
              {savingUpdate ? 'Saving...' : 'Save Mode & Share Update'}
            </Text>
          </Pressable>

          {adminView && profile.updateLogs.length > 0 ? (
            <View style={styles.logsBox}>
              <Text style={styles.subHeader}>Update History (Date &amp; Time)</Text>
              {profile.updateLogs.map((log) => (
                <View key={log.id} style={styles.logItem}>
                  <Text style={styles.logDate}>
                    {new Date(log.createdAtUtc).toLocaleString()} &bull;{' '}
                    {log.isActive ? 'Active' : 'Deactive'}
                  </Text>
                  <Text style={styles.logMsg}>{log.message}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionHeader, { flex: 1 }]}>
            AI Matchmaking Recommendations
          </Text>
          <Pressable
            disabled={loadingMatches}
            onPress={() => void handleFindMatches()}
            style={styles.primaryBtn}
          >
            <Text style={styles.btnText}>
              {loadingMatches ? 'Matching...' : 'Find AI Matches'}
            </Text>
          </Pressable>
        </View>

        {matches && matches.length === 0 ? (
          <Text style={styles.muted}>
            No active opposite-gender candidate profiles found.
          </Text>
        ) : null}

        {matches &&
          matches.map((m) => (
            <View key={m.candidateId} style={styles.matchItem}>
              <Text style={styles.matchTitle}>
                {m.profileCode} &bull; {m.displayName} ({m.compatibilityScore}%
                Match)
              </Text>
              <Text style={styles.muted}>
                {m.age} yrs &bull; {m.city}, {m.state} &bull; {m.education}
              </Text>
              <Text style={styles.matchReasons}>
                {m.matchReasons.join(' • ')}
              </Text>
            </View>
          ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeader}>Personal Information</Text>
        <Row label="Gender / Age" value={`${profile.gender}, ${profile.age} yrs`} />
        <Row label="Marital Status" value={profile.maritalStatus} />
        <Row label="Height" value={profile.heightCm ? `${profile.heightCm} cm` : null} />
        <Row label="Complexion" value={profile.complexion} />
        <Row label="Religion" value={profile.religion} />
        <Row label="Caste" value={profile.caste} />
        <Row label="Sub-Caste" value={profile.subCaste} />
        <Row label="Gothram" value={profile.gothram} />
        <Row label="Star / Nakshatra" value={profile.starNakshatra} />
        <Row label="Mother Tongue" value={profile.motherTongue} />
        <Row label="Education" value={profile.education} />
        <Row label="Occupation" value={profile.occupation} />
        {adminView ? <Row label="Annual Income" value={profile.annualIncome} /> : null}
        {adminView ? <Row label="Contact Phone" value={profile.contactPhone} /> : null}
        <Row
          label="Location"
          value={`${profile.city}, ${profile.state}, ${profile.country}`}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeader}>Parents &amp; Siblings Details</Text>
        <Row label="Father's Name" value={profile.fatherName} />
        <Row label="Father's Occupation" value={profile.fatherOccupation} />
        <Row label="Mother's Name" value={profile.motherName} />
        <Row label="Mother's Occupation" value={profile.motherOccupation} />
        <Row label="Family Type" value={profile.familyType} />
        <Row label="Family Values" value={profile.familyValues} />
        <Row label="Native Place" value={profile.nativePlace} />
        <Row
          label="Brothers"
          value={`${profile.brothersCount} (Married: ${profile.marriedBrothersCount})`}
        />
        <Row
          label="Sisters"
          value={`${profile.sistersCount} (Married: ${profile.marriedSistersCount})`}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeader}>
          Partner Requirements &amp; Expectations
        </Text>
        <Text style={styles.bodyText}>
          {profile.partnerPreferences ||
            'No specific partner requirements mentioned.'}
        </Text>
      </View>

      {token ? (
        <View style={styles.deleteFooter}>
          <Pressable
            onPress={() => setConfirmDeleteOpen(true)}
            style={styles.deleteBtn}
          >
            <Text style={styles.deleteBtnText}>&#10005; Delete</Text>
          </Pressable>
        </View>
      ) : null}

      <Modal
        visible={editOpen && Boolean(editForm)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!savingEdit) setEditOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.confirmCard, styles.editModalCard]}>
            <View style={styles.headerRow}>
              <Text style={[styles.sectionHeader, { flex: 1 }]}>
                Edit Profile &mdash; {profile.profileCode}
              </Text>
              <Pressable
                disabled={savingEdit}
                onPress={() => setEditOpen(false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </Pressable>
            </View>

            {editForm ? (
              <ScrollView
                style={styles.editScroll}
                contentContainerStyle={styles.editScrollContent}
                keyboardShouldPersistTaps="handled"
              >
                {editError ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{editError}</Text>
                  </View>
                ) : null}

                {editNotice ? (
                  <View style={styles.successBox}>
                    <Text style={styles.successText}>{editNotice}</Text>
                  </View>
                ) : null}

                <Text style={styles.subHeader}>Upload New Image / Jathagam</Text>
                <View style={styles.buttonRow}>
                  <Pressable
                    disabled={uploadingImage || savingEdit}
                    onPress={() => void handleEditAddImages()}
                    style={styles.plusUploadBtn}
                  >
                    <View style={styles.plusCircle}>
                      <Text style={styles.plusCircleText}>+</Text>
                    </View>
                    <Text style={styles.btnText}>
                      {uploadingImage
                        ? 'Uploading...'
                        : `Image (${profile.photos.length})`}
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={uploadingJathagam || savingEdit}
                    onPress={() => void handleEditAddJathagam()}
                    style={[styles.plusUploadBtn, styles.plusUploadJathagam]}
                  >
                    <View style={styles.plusCircle}>
                      <Text style={styles.plusCircleText}>+</Text>
                    </View>
                    <Text style={styles.btnText}>
                      {uploadingJathagam
                        ? 'Uploading...'
                        : profile.jathagam
                          ? 'Replace Jathagam'
                          : 'Jathagam'}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.subHeader}>Full Name *</Text>
                <TextInput
                  value={editForm.fullName}
                  onChangeText={(v) => setEditForm({ ...editForm, fullName: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Gender *</Text>
                <View style={styles.buttonRow}>
                  {(['Female', 'Male'] as Gender[]).map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => setEditForm({ ...editForm, gender: g })}
                      style={[
                        styles.modeBtn,
                        editForm.gender === g && styles.editChipActive,
                      ]}
                    >
                      <Text style={styles.btnText}>{g}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.subHeader}>Date of Birth * (YYYY-MM-DD)</Text>
                <TextInput
                  value={editForm.dateOfBirth}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, dateOfBirth: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Marital Status *</Text>
                <View style={styles.buttonRow}>
                  {(
                    [
                      'NeverMarried',
                      'Divorced',
                      'Widowed',
                      'AwaitingDivorce',
                    ] as MaritalStatus[]
                  ).map((ms) => (
                    <Pressable
                      key={ms}
                      onPress={() =>
                        setEditForm({ ...editForm, maritalStatus: ms })
                      }
                      style={[
                        styles.modeBtn,
                        editForm.maritalStatus === ms && styles.editChipActive,
                      ]}
                    >
                      <Text style={styles.btnText}>{ms}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.subHeader}>Height (cm)</Text>
                <TextInput
                  value={editForm.heightCm ? String(editForm.heightCm) : ''}
                  keyboardType="numeric"
                  onChangeText={(v) =>
                    setEditForm({
                      ...editForm,
                      heightCm: v ? Number(v) : undefined,
                    })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Complexion</Text>
                <TextInput
                  value={editForm.complexion ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, complexion: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Religion *</Text>
                <TextInput
                  value={editForm.religion}
                  onChangeText={(v) => setEditForm({ ...editForm, religion: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Caste</Text>
                <TextInput
                  value={editForm.caste ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, caste: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Sub-Caste</Text>
                <TextInput
                  value={editForm.subCaste ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, subCaste: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Gothram</Text>
                <TextInput
                  value={editForm.gothram ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, gothram: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Star / Nakshatra</Text>
                <TextInput
                  value={editForm.starNakshatra ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, starNakshatra: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Mother Tongue *</Text>
                <TextInput
                  value={editForm.motherTongue}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, motherTongue: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Education *</Text>
                <TextInput
                  value={editForm.education}
                  onChangeText={(v) => setEditForm({ ...editForm, education: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Occupation *</Text>
                <TextInput
                  value={editForm.occupation}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, occupation: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Annual Income</Text>
                <TextInput
                  value={editForm.annualIncome ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, annualIncome: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>City *</Text>
                <TextInput
                  value={editForm.city}
                  onChangeText={(v) => setEditForm({ ...editForm, city: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>State *</Text>
                <TextInput
                  value={editForm.state}
                  onChangeText={(v) => setEditForm({ ...editForm, state: v })}
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Contact Phone</Text>
                <TextInput
                  value={editForm.contactPhone ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, contactPhone: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>About Person</Text>
                <TextInput
                  value={editForm.aboutMe ?? ''}
                  multiline
                  onChangeText={(v) => setEditForm({ ...editForm, aboutMe: v })}
                  style={[styles.input, styles.textArea]}
                />

                <Text style={styles.subHeader}>Father&apos;s Name</Text>
                <TextInput
                  value={editForm.fatherName ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, fatherName: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Father&apos;s Occupation</Text>
                <TextInput
                  value={editForm.fatherOccupation ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, fatherOccupation: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Mother&apos;s Name</Text>
                <TextInput
                  value={editForm.motherName ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, motherName: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Mother&apos;s Occupation</Text>
                <TextInput
                  value={editForm.motherOccupation ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, motherOccupation: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Native Place</Text>
                <TextInput
                  value={editForm.nativePlace ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, nativePlace: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>Family Type</Text>
                <View style={styles.buttonRow}>
                  {['Nuclear', 'Joint'].map((ft) => (
                    <Pressable
                      key={ft}
                      onPress={() => setEditForm({ ...editForm, familyType: ft })}
                      style={[
                        styles.modeBtn,
                        editForm.familyType === ft && styles.editChipActive,
                      ]}
                    >
                      <Text style={styles.btnText}>{ft}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.subHeader}>Brothers / Married Brothers</Text>
                <View style={styles.buttonRow}>
                  <TextInput
                    value={String(editForm.brothersCount)}
                    keyboardType="numeric"
                    onChangeText={(v) =>
                      setEditForm({
                        ...editForm,
                        brothersCount: Number(v || 0),
                      })
                    }
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={String(editForm.marriedBrothersCount)}
                    keyboardType="numeric"
                    onChangeText={(v) =>
                      setEditForm({
                        ...editForm,
                        marriedBrothersCount: Number(v || 0),
                      })
                    }
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>

                <Text style={styles.subHeader}>Sisters / Married Sisters</Text>
                <View style={styles.buttonRow}>
                  <TextInput
                    value={String(editForm.sistersCount)}
                    keyboardType="numeric"
                    onChangeText={(v) =>
                      setEditForm({
                        ...editForm,
                        sistersCount: Number(v || 0),
                      })
                    }
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={String(editForm.marriedSistersCount)}
                    keyboardType="numeric"
                    onChangeText={(v) =>
                      setEditForm({
                        ...editForm,
                        marriedSistersCount: Number(v || 0),
                      })
                    }
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>

                <Text style={styles.subHeader}>Siblings Details</Text>
                <TextInput
                  value={editForm.siblingsDetails ?? ''}
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, siblingsDetails: v })
                  }
                  style={styles.input}
                />

                <Text style={styles.subHeader}>
                  Partner Requirements &amp; Expectations
                </Text>
                <TextInput
                  value={editForm.partnerPreferences ?? ''}
                  multiline
                  onChangeText={(v) =>
                    setEditForm({ ...editForm, partnerPreferences: v })
                  }
                  style={[styles.input, styles.textArea]}
                />

                <View style={styles.switchRow}>
                  <Text style={styles.subHeader}>Published on Profiles Page</Text>
                  <Switch
                    value={editForm.isPublished}
                    onValueChange={(v) =>
                      setEditForm({ ...editForm, isPublished: v })
                    }
                    trackColor={{ false: '#E5E7EB', true: '#FACC15' }}
                    thumbColor="#1F2937"
                  />
                </View>
              </ScrollView>
            ) : null}

            <View style={styles.deleteFooter}>
              <Pressable
                disabled={savingEdit}
                onPress={() => setEditOpen(false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={savingEdit}
                onPress={() => void handleSaveEdit()}
                style={styles.primaryBtn}
              >
                <Text style={styles.btnText}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(docPendingDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deletingDoc) setDocPendingDelete(null);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Remove {docPendingDelete?.label}
            </Text>
            <Text style={styles.bodyText}>
              Are you sure you want to remove {docPendingDelete?.label} from{' '}
              {profile.profileCode} ({displayName})?
            </Text>
            <View style={styles.deleteFooter}>
              <Pressable
                disabled={deletingDoc}
                onPress={() => setDocPendingDelete(null)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deletingDoc}
                onPress={() => void handleConfirmDeleteDocument()}
                style={styles.deleteBtn}
              >
                <Text style={styles.deleteBtnText}>
                  {deletingDoc ? 'Removing...' : '✕ Yes, Remove'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmDeleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setConfirmDeleteOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Confirm Delete Profile</Text>
            <Text style={styles.bodyText}>
              Are you sure you want to delete {profile.profileCode} ({displayName}
              )?
            </Text>
            <View style={styles.deleteFooter}>
              <Pressable
                disabled={deleting}
                onPress={() => setConfirmDeleteOpen(false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                onPress={() => void handleConfirmDelete()}
                style={styles.deleteBtn}
              >
                <Text style={styles.deleteBtnText}>
                  {deleting ? 'Deleting...' : '✕ Yes, Delete'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(previewDoc)}
        transparent
        animationType="fade"
        onRequestClose={closePreview}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <View style={styles.headerRow}>
              <Text style={[styles.sectionHeader, { flex: 1 }]}>
                {previewDoc?.title}
              </Text>
              <Pressable onPress={closePreview} style={styles.secondaryBtn}>
                <Text style={styles.btnText}>Close</Text>
              </Pressable>
            </View>
            {previewDoc &&
              previewDoc.contentType.toLowerCase().includes('pdf') ? (
              <Pressable
                onPress={() => void WebBrowser.openBrowserAsync(previewDoc.url)}
                style={styles.primaryBtn}
              >
                <Text style={styles.btnText}>Open PDF ({previewDoc.fileName})</Text>
              </Pressable>
            ) : previewDoc ? (
              <Image
                source={{ uri: previewDoc.url }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  codeBadge: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  modeBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  activeBadge: {
    backgroundColor: '#D1FAE5',
  },
  deactiveBadge: {
    backgroundColor: '#FEE2E2',
  },
  modeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeText: {
    color: '#065F46',
  },
  deactiveText: {
    color: '#991B1B',
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  primaryBtn: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
  },
  secondaryBtn: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modeBtn: {
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  editBtn: {
    marginLeft: 'auto',
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  editChipActive: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
  },
  editModalCard: {
    maxHeight: '88%',
  },
  editScroll: {
    maxHeight: 440,
  },
  editScrollContent: {
    gap: 6,
    paddingBottom: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  plusUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  plusUploadJathagam: {
    backgroundColor: '#FEF9C3',
  },
  plusCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusCircleText: {
    color: '#FEF08A',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 16,
  },
  successBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  sectionHeader: {
    backgroundColor: '#FEF9C3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '800',
    color: '#1F2937',
  },
  subHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomColor: '#FDE68A',
    borderBottomWidth: 1,
    paddingVertical: 6,
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'right',
    flexShrink: 1,
  },
  bodyText: {
    fontSize: 13,
    color: '#1F2937',
    lineHeight: 20,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#1F2937',
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  logsBox: {
    gap: 6,
    marginTop: 6,
  },
  logItem: {
    backgroundColor: '#FFFDF2',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  logDate: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  logMsg: {
    fontSize: 12,
    color: '#1F2937',
  },
  matchItem: {
    backgroundColor: '#FFFDF2',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  matchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  matchReasons: {
    fontSize: 11,
    color: '#1F2937',
  },
  muted: {
    fontSize: 12,
    color: '#4B5563',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '600',
  },
  successText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  deleteBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  deleteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  docItemGroup: {
    position: 'relative',
    alignItems: 'center',
  },
  stampCard: {
    backgroundColor: '#FFFDF2',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    alignItems: 'center',
    gap: 4,
  },
  stampImage: {
    width: 64,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#FEF9C3',
  },
  stampPlaceholder: {
    width: 64,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#FEF9C3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampPlaceholderText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  stampPdfBadge: {
    backgroundColor: '#FEF08A',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    fontSize: 11,
    fontWeight: '800',
    color: '#1F2937',
  },
  stampCaption: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1F2937',
  },
  docRemoveBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docRemoveBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  confirmTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#991B1B',
  },
  previewImage: {
    width: '100%',
    height: 320,
    backgroundColor: '#FFFDF2',
  },
});
