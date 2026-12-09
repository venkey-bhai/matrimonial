import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import { loginAdmin, resetAdminPassword } from '@/constants/api';
import { useAdminAuth } from '@/constants/AuthContext';

export default function AdminLoginScreen() {
  const router = useRouter();
  const { token, userId, email, setSession, clearSession } = useAdminAuth();

  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [userIdOrEmail, setUserIdOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [verifyMethod, setVerifyMethod] = useState<'current' | 'recovery'>(
    'current'
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleLogin() {
    if (!userIdOrEmail.trim() || !password) {
      setError('Enter User ID / Email and Password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await loginAdmin(userIdOrEmail.trim(), password);
      setSession(res.accessToken, res.userId, res.email);
      setPassword('');
      router.push('/(tabs)/profiles');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset() {
    setError(null);
    setSuccess(null);

    if (!resetIdentifier.trim() || !newPassword) {
      setError('User ID / Email and New Password are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetAdminPassword({
        userIdOrEmail: resetIdentifier.trim(),
        currentPassword:
          verifyMethod === 'current' ? currentPassword : undefined,
        recoveryKey: verifyMethod === 'recovery' ? recoveryKey : undefined,
        newPassword,
      });
      setSuccess(res.message);
      setCurrentPassword('');
      setRecoveryKey('');
      setNewPassword('');
      setConfirmPassword('');
      setUserIdOrEmail(resetIdentifier.trim());
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (token) {
    return (
      <ScreenContainer>
        <View style={styles.card}>
          <Text style={styles.heading}>Administrator Signed In</Text>
          <Text style={styles.infoText}>
            User ID: <Text style={styles.bold}>{userId || email}</Text>
            {email && userId && email !== userId ? `\nEmail: ${email}` : ''}
          </Text>

          <View style={styles.row}>
            <Pressable
              onPress={() => router.push('/create-profile')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>+ Create Profile</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/profiles')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Manage Profiles</Text>
            </Pressable>

            <Pressable
              onPress={() => clearSession()}
              style={styles.logoutBtn}
            >
              <Text style={styles.logoutBtnText}>Logout</Text>
            </Pressable>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.tabSwitch}>
          <Pressable
            onPress={() => {
              setMode('login');
              setError(null);
            }}
            style={[styles.tabOption, mode === 'login' && styles.tabActive]}
          >
            <Text style={styles.tabText}>Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode('reset');
              setError(null);
              setSuccess(null);
            }}
            style={[styles.tabOption, mode === 'reset' && styles.tabActive]}
          >
            <Text style={styles.tabText}>Reset Password</Text>
          </Pressable>
        </View>

        {success ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {mode === 'login' ? (
          <View style={styles.form}>
            <Text style={styles.label}>User ID or Email</Text>
            <TextInput
              value={userIdOrEmail}
              onChangeText={setUserIdOrEmail}
              autoCapitalize="none"
              placeholder="Enter User ID or admin@gmail.com"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Enter administrator password"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Pressable
              disabled={submitting}
              onPress={() => void handleLogin()}
              style={[styles.submitBtn, submitting && styles.disabled]}
            >
              {submitting ? (
                <ActivityIndicator color="#1F2937" />
              ) : (
                <Text style={styles.submitBtnText}>Sign In</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.label}>User ID or Email</Text>
            <TextInput
              value={resetIdentifier}
              onChangeText={setResetIdentifier}
              autoCapitalize="none"
              placeholder="Enter User ID or admin@gmail.com"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Verify Using</Text>
            <View style={styles.row}>
              <Pressable
                onPress={() => setVerifyMethod('current')}
                style={[
                  styles.chipBtn,
                  verifyMethod === 'current' && styles.chipActive,
                ]}
              >
                <Text style={styles.chipText}>Current Password</Text>
              </Pressable>
              <Pressable
                onPress={() => setVerifyMethod('recovery')}
                style={[
                  styles.chipBtn,
                  verifyMethod === 'recovery' && styles.chipActive,
                ]}
              >
                <Text style={styles.chipText}>Recovery Key</Text>
              </Pressable>
            </View>

            {verifyMethod === 'current' ? (
              <>
                <Text style={styles.label}>Current Password</Text>
                <TextInput
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                  placeholder="Enter current password"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />
              </>
            ) : (
              <>
                <Text style={styles.label}>Recovery Key</Text>
                <TextInput
                  value={recoveryKey}
                  onChangeText={setRecoveryKey}
                  secureTextEntry
                  placeholder="Enter ADMIN_RECOVERY_KEY"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                />
              </>
            )}

            <Text style={styles.label}>New Password</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Min 10 chars (upper, lower, digit, symbol)"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Re-enter new password"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />

            <Pressable
              disabled={submitting}
              onPress={() => void handleReset()}
              style={[styles.submitBtn, submitting && styles.disabled]}
            >
              {submitting ? (
                <ActivityIndicator color="#1F2937" />
              ) : (
                <Text style={styles.submitBtnText}>Reset Password</Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 14,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  infoText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 22,
  },
  bold: {
    fontWeight: '700',
    color: '#1F2937',
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: '#FEF9C3',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  tabOption: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  form: {
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chipBtn: {
    flex: 1,
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  submitBtn: {
    marginTop: 6,
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#1F2937',
    fontWeight: '700',
    fontSize: 13,
  },
  logoutBtn: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#991B1B',
    fontWeight: '700',
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  successText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.6,
  },
});
