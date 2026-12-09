import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <Text style={styles.heroTag}>100% FREE &bull; COMMUNITY PLATFORM</Text>
        <Text style={styles.heroTitle}>MatrimonialApp</Text>
        <Text style={styles.heroSubtitle}>
          Thoughtful Indian matrimonial profile discovery for families across
          Android, iOS, and Web.
        </Text>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={() => router.push('/(tabs)/profiles')}
            style={styles.ctaButton}
          >
            <Text style={styles.ctaText}>Explore Profiles</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/admin')}
            style={styles.outlineButton}
          >
            <Text style={styles.ctaText}>Admin Login</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.cardTitle}>Platform Highlights</Text>
        <Text style={styles.cardBody}>
          &bull; Public profile discovery without login barriers{'\n'}
          &bull; Single-click photo &amp; Jathagam document viewing{'\n'}
          &bull; AI-powered matchmaking compatibility recommendations{'\n'}
          &bull; 100% free with zero subscription fees
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
    gap: 10,
  },
  heroTag: {
    color: '#374151',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#1F2937',
    fontSize: 28,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  ctaButton: {
    backgroundColor: '#FDE047',
    borderWidth: 1,
    borderColor: '#EAB308',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  outlineButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FACC15',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  ctaText: {
    color: '#1F2937',
    fontWeight: '700',
    fontSize: 14,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  cardBody: {
    color: '#4B5563',
    fontSize: 14,
    lineHeight: 22,
  },
});
