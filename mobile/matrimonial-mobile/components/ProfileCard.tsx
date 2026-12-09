import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  type AdminProfile,
  type ProfileDocumentItem,
  type PublicProfileSummary,
} from '@/constants/api';

type CardProfile = PublicProfileSummary | AdminProfile;

function isAdminCard(p: CardProfile): p is AdminProfile {
  return 'fullName' in p;
}

interface ProfileCardProps {
  profile: CardProfile;
  onViewProfile: () => void;
  onViewDocument?: (doc: ProfileDocumentItem, label: string) => void;
}

export function ProfileCard({
  profile,
  onViewProfile,
  onViewDocument,
}: ProfileCardProps) {
  const firstPhoto = profile.photos?.[0];
  const displayName = isAdminCard(profile)
    ? profile.fullName
    : profile.displayName;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.codeBadge}>
          <Text style={styles.codeText}>{profile.profileCode}</Text>
        </View>
        <Text style={styles.nameText} numberOfLines={1}>
          {displayName}
        </Text>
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

      <Text style={styles.metaText}>
        {profile.gender} &bull; {profile.age} yrs &bull; {profile.city},{' '}
        {profile.state}
      </Text>
      <Text style={styles.subText}>
        {profile.religion} ({profile.motherTongue}) &bull; {profile.education}{' '}
        &bull; {profile.occupation}
      </Text>

      <View style={styles.actionsRow}>
        {firstPhoto && onViewDocument ? (
          <Pressable
            onPress={() => onViewDocument(firstPhoto, 'Profile Image')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>
              View Image
              {profile.photos.length > 1 ? ` (${profile.photos.length})` : ''}
            </Text>
          </Pressable>
        ) : null}

        {profile.jathagam && onViewDocument ? (
          <Pressable
            onPress={() => onViewDocument(profile.jathagam!, 'Jathagam')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>View Jathagam</Text>
          </Pressable>
        ) : null}

        <Pressable onPress={onViewProfile} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>View</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeBadge: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  codeText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '700',
  },
  nameText: {
    flex: 1,
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  modeBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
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
  metaText: {
    color: '#1F2937',
    fontSize: 13,
    fontWeight: '600',
  },
  subText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
  },
  secondaryBtn: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: {
    marginLeft: 'auto',
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  primaryBtnText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '700',
  },
});
