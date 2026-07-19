import { Redirect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { FormField } from '../src/components/FormField';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { seedIfEmpty } from '../src/data/seed';
import { useAuth } from '../src/lib/AuthProvider';
import { useFamily } from '../src/lib/FamilyProvider';
import { colors, spacing } from '../src/theme/theme';

export default function FamilySetup() {
  const db = useSQLiteContext();
  const { session, signOut } = useAuth();
  const { familyId, createFamily, joinFamily } = useFamily();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!session) return <Redirect href="/sign-in" />;
  if (familyId) return <Redirect href="/" />;

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    const result =
      mode === 'create' ? await createFamily(familyName) : await joinFamily(inviteCode);
    if (!result.error && mode === 'create') {
      // Only a brand-new family gets the starter board - a device joining an
      // existing family relies on the first sync pull to populate its local
      // board from the real family data instead.
      await seedIfEmpty(db);
    }
    setLoading(false);
    if (result.error) setError(result.error);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Set up your board</Text>
        <Text style={styles.subtitle}>
          Create a new family board, or join one with an invite code from another parent.
        </Text>

        <View style={styles.toggleRow}>
          <PrimaryButton
            label="Create new"
            variant={mode === 'create' ? 'primary' : 'secondary'}
            onPress={() => setMode('create')}
          />
          <View style={{ width: spacing.sm }} />
          <PrimaryButton
            label="Join existing"
            variant={mode === 'join' ? 'primary' : 'secondary'}
            onPress={() => setMode('join')}
          />
        </View>

        {mode === 'create' ? (
          <FormField
            label="Family name"
            placeholder="e.g. The Rivera Family"
            value={familyName}
            onChangeText={setFamilyName}
          />
        ) : (
          <FormField
            label="Invite code"
            placeholder="e.g. 8F3K2A"
            value={inviteCode}
            onChangeText={(text) => setInviteCode(text.toUpperCase())}
            autoCapitalize="characters"
          />
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={mode === 'create' ? 'Create family board' : 'Join family board'}
          onPress={handleSubmit}
          loading={loading}
        />

        <PrimaryButton label="Sign out" variant="secondary" onPress={signOut} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textMuted, marginBottom: spacing.sm },
  toggleRow: { flexDirection: 'row', marginBottom: spacing.md },
  error: { color: colors.danger },
});
