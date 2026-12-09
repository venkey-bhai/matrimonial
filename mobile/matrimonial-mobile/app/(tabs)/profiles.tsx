import { useFocusEffect, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ProfileCard } from '@/components/ProfileCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  fetchAdminDocumentBlobUrl,
  fetchAdminProfiles,
  fetchPublicProfiles,
  getPublicDocumentUrl,
  type AdminProfile,
  type ProfileDocumentItem,
  type PublicProfileSummary,
} from '@/constants/api';
import { useAdminAuth } from '@/constants/AuthContext';

type ListProfile = PublicProfileSummary | AdminProfile;

export default function ProfilesDiscoveryScreen() {
  const router = useRouter();
  const { token } = useAdminAuth();

  const [profiles, setProfiles] = useState<ListProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    contentType: string;
    fileName: string;
  } | null>(null);

  const loadProfiles = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError(null);
      try {
        if (token) {
          const hasFilter = Boolean(search.trim() || gender || city.trim());
          if (!hasFilter) {
            const data = await fetchAdminProfiles(token, targetPage, pageSize);
            setProfiles(data.items);
            setTotalCount(data.totalCount);
          } else {
            const data = await fetchAdminProfiles(token, 1, 100);
            const filtered = data.items.filter((item) => {
              if (gender && item.gender !== gender) return false;
              if (
                city &&
                !item.city.toLowerCase().includes(city.trim().toLowerCase())
              ) {
                return false;
              }
              if (search) {
                const q = search.trim().toLowerCase();
                if (
                  !item.profileCode.toLowerCase().includes(q) &&
                  !item.fullName.toLowerCase().includes(q) &&
                  !item.education.toLowerCase().includes(q) &&
                  !item.occupation.toLowerCase().includes(q) &&
                  !item.city.toLowerCase().includes(q)
                ) {
                  return false;
                }
              }
              return true;
            });
            const start = (targetPage - 1) * pageSize;
            setProfiles(filtered.slice(start, start + pageSize));
            setTotalCount(filtered.length);
          }
        } else {
          const data = await fetchPublicProfiles({
            search: search || undefined,
            gender: gender || undefined,
            city: city || undefined,
            page: targetPage,
            pageSize,
          });
          setProfiles(data.items);
          setTotalCount(data.totalCount);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to the backend API.'
        );
      } finally {
        setLoading(false);
      }
    },
    [token, search, gender, city, page]
  );

  useFocusEffect(
    useCallback(() => {
      void loadProfiles(page);
    }, [loadProfiles, page])
  );

  async function handleViewDocument(
    profile: ListProfile,
    doc: ProfileDocumentItem,
    label: string
  ) {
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

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <ScreenContainer>
      <View style={styles.filterBox}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, code, job..."
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />
        <TextInput
          value={city}
          onChangeText={setCity}
          placeholder="Filter by city..."
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />
        <View style={styles.genderRow}>
          {['', 'Female', 'Male'].map((g) => (
            <Pressable
              key={g || 'all'}
              onPress={() => setGender(g)}
              style={[
                styles.genderChip,
                gender === g && styles.genderChipActive,
              ]}
            >
              <Text style={styles.genderText}>{g || 'All'}</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => {
              setPage(1);
              void loadProfiles(1);
            }}
            style={styles.searchBtn}
          >
            <Text style={styles.searchBtnText}>Search</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color="#CA8A04" size="large" />
          <Text style={styles.muted}>Loading profiles...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadProfiles(page)}
            style={styles.searchBtn}
          >
            <Text style={styles.searchBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : profiles.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.muted}>No profiles found.</Text>
          {token ? (
            <Pressable
              onPress={() => router.push('/create-profile')}
              style={styles.createProfileBtn}
            >
              <Text style={styles.createProfileBtnText}>+ Create Profile</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          <View style={styles.countHeaderRow}>
            <Text style={styles.countText}>
              Showing {profiles.length} of {totalCount} profile(s)
            </Text>
            {token ? (
              <Pressable
                onPress={() => router.push('/create-profile')}
                style={styles.createProfileBtn}
              >
                <Text style={styles.createProfileBtnText}>+ Create Profile</Text>
              </Pressable>
            ) : null}
          </View>

          {profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onViewDocument={(doc, label) =>
                void handleViewDocument(profile, doc, label)
              }
              onViewProfile={() =>
                router.push({
                  pathname: '/profile/[id]',
                  params: { id: profile.id },
                })
              }
            />
          ))}

          <View style={styles.paginationRow}>
            <Pressable
              disabled={page <= 1}
              onPress={() => {
                const next = page - 1;
                setPage(next);
                void loadProfiles(next);
              }}
              style={[styles.pageBtn, page <= 1 && styles.disabled]}
            >
              <Text style={styles.pageBtnText}>Previous</Text>
            </Pressable>

            <Text style={styles.pageLabel}>
              Page {page} of {totalPages}
            </Text>

            <Pressable
              disabled={page >= totalPages}
              onPress={() => {
                const next = page + 1;
                setPage(next);
                void loadProfiles(next);
              }}
              style={[styles.pageBtn, page >= totalPages && styles.disabled]}
            >
              <Text style={styles.pageBtnText}>Next</Text>
            </Pressable>
          </View>
        </>
      )}

      <Modal
        visible={Boolean(previewDoc)}
        transparent
        animationType="fade"
        onRequestClose={closePreview}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {previewDoc?.title}
              </Text>
              <Pressable onPress={closePreview} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Close</Text>
              </Pressable>
            </View>
            {previewDoc &&
            previewDoc.contentType.toLowerCase().includes('pdf') ? (
              <View style={styles.pdfBox}>
                <Text style={styles.muted}>{previewDoc.fileName}</Text>
                <Pressable
                  onPress={() => void WebBrowser.openBrowserAsync(previewDoc.url)}
                  style={styles.searchBtn}
                >
                  <Text style={styles.searchBtnText}>Open PDF</Text>
                </Pressable>
              </View>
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
  filterBox: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1F2937',
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  genderChip: {
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  genderChipActive: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
  },
  genderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  searchBtn: {
    marginLeft: 'auto',
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchBtnText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '700',
  },
  countHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  countText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  createProfileBtn: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  createProfileBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  centerBox: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  muted: {
    fontSize: 13,
    color: '#4B5563',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
  },
  pageBtn: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  pageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  disabled: {
    opacity: 0.45,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF9C3',
    borderBottomColor: '#FDE68A',
    borderBottomWidth: 1,
    padding: 12,
    gap: 10,
  },
  modalTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  closeBtn: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  previewImage: {
    width: '100%',
    height: 360,
    backgroundColor: '#FFFDF2',
  },
  pdfBox: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
});
