import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useAdminAuth } from '@/constants/AuthContext';

export default function TabLayout() {
  const router = useRouter();
  const { token, clearSession } = useAdminAuth();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1F2937',
        tabBarInactiveTintColor: '#4B5563',
        tabBarActiveBackgroundColor: '#FEF08A',
        tabBarStyle: {
          backgroundColor: '#FEF9C3',
          borderTopColor: '#FDE68A',
          borderTopWidth: 1,
          height: 56,
        },
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: '700',
        },
        tabBarIconStyle: {
          display: 'none',
        },
        headerStyle: {
          backgroundColor: '#FEF9C3',
          borderBottomColor: '#FDE68A',
          borderBottomWidth: 1,
        },
        headerTitleStyle: {
          color: '#1F2937',
          fontWeight: '700',
        },
        headerRight: () =>
          token ? (
            <Pressable
              onPress={() => {
                clearSession();
                router.replace('/(tabs)/admin');
              }}
              style={styles.authButton}
            >
              <Text style={styles.authButtonText}>Logout</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push('/(tabs)/admin')}
              style={styles.authButton}
            >
              <Text style={styles.authButtonText}>Login</Text>
            </Pressable>
          ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="profiles"
        options={{
          title: 'Profiles',
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: token ? 'Admin (Active)' : 'Admin Login',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  authButton: {
    marginRight: 14,
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  authButtonText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '700',
  },
});
