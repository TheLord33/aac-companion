import * as Clipboard from 'expo-clipboard';
import * as Speech from 'expo-speech';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { useAuth } from '../src/lib/AuthProvider';
import { useFamily } from '../src/lib/FamilyProvider';
import {
  getSpeechRate,
  getTileSize,
  getVoiceIdentifier,
  setSpeechRate,
  setTileSize,
  setVoiceIdentifier,
  type TileSize,
} from '../src/lib/speechSettings';
import { supabase } from '../src/lib/supabase';
import { useSync } from '../src/sync/useSync';
import { colors, radii, spacing, withOpacity } from '../src/theme/theme';

const RATE_OPTIONS: { label: string; value: number }[] = [
  { label: 'Slow', value: 0.65 },
  { label: 'Normal', value: 0.85 },
  { label: 'Fast', value: 1.1 },
];

const TILE_OPTIONS: { label: string; value: TileSize }[] = [
  { label: 'Large', value: 'large' },
  { label: 'Medium', value: 'medium' },
  { label: 'Small', value: 'small' },
];

export default function Settings() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { familyName, inviteCode } = useFamily();
  const { syncing, lastError, lastSyncedAt, triggerSync } = useSync();

  const [rate, setRate] = useState(0.85);
  const [tileSize, setTileSizeState] = useState<TileSize>('medium');
  const [voices, setVoices] = useState<Speech.Voice[]>([]);
  const [voiceIdentifier, setVoiceIdentifierState] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getSpeechRate().then(setRate);
    getTileSize().then(setTileSizeState);
    getVoiceIdentifier().then(setVoiceIdentifierState);
    Speech.getAvailableVoicesAsync().then((all) =>
      setVoices(all.filter((v) => v.language?.toLowerCase().startsWith('en')))
    );
  }, []);

  async function handleRateChange(value: number) {
    setRate(value);
    await setSpeechRate(value);
  }

  async function handleTileSizeChange(value: TileSize) {
    setTileSizeState(value);
    await setTileSize(value);
  }

  async function handleVoiceChange(identifier: string | null) {
    setVoiceIdentifierState(identifier);
    await setVoiceIdentifier(identifier);
    Speech.speak('This is what I sound like.', { voice: identifier ?? undefined, rate });
  }

  async function handleCopyInviteCode() {
    if (!inviteCode) return;
    await Clipboard.setStringAsync(inviteCode);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account. If you are the last parent in this family, the family board is deleted too. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDeleteAccount },
      ]
    );
  }

  async function confirmDeleteAccount() {
    setDeleting(true);
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    setDeleting(false);
    if (error) {
      Alert.alert('Could not delete account', error.message);
      return;
    }
    await signOut();
    router.replace('/sign-in');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Settings</Text>

      <Section title="Family">
        <Text style={styles.rowText}>{familyName ?? '—'}</Text>
        {inviteCode ? (
          <Pressable style={styles.inviteRow} onPress={handleCopyInviteCode}>
            <Text style={styles.inviteCode}>{inviteCode}</Text>
            <Text style={styles.inviteHint}>Tap to copy · share with the other parent</Text>
          </Pressable>
        ) : null}
      </Section>

      <Section title="Sync">
        <Text style={styles.rowText}>
          {syncing ? 'Syncing…' : lastError ? `Sync issue: ${lastError}` : 'Up to date'}
        </Text>
        {lastSyncedAt ? (
          <Text style={styles.mutedText}>Last synced {new Date(lastSyncedAt).toLocaleString()}</Text>
        ) : null}
        <PrimaryButton label="Sync now" variant="secondary" onPress={triggerSync} loading={syncing} />
      </Section>

      <Section title="Speaking rate">
        <View style={styles.optionRow}>
          {RATE_OPTIONS.map((option) => (
            <OptionChip
              key={option.label}
              label={option.label}
              selected={rate === option.value}
              onPress={() => handleRateChange(option.value)}
            />
          ))}
        </View>
      </Section>

      <Section title="Tile size">
        <View style={styles.optionRow}>
          {TILE_OPTIONS.map((option) => (
            <OptionChip
              key={option.value}
              label={option.label}
              selected={tileSize === option.value}
              onPress={() => handleTileSizeChange(option.value)}
            />
          ))}
        </View>
      </Section>

      <Section title="Voice">
        <OptionChip label="System default" selected={!voiceIdentifier} onPress={() => handleVoiceChange(null)} />
        {voices.slice(0, 25).map((voice) => (
          <Pressable
            key={voice.identifier}
            style={styles.voiceRow}
            onPress={() => handleVoiceChange(voice.identifier)}
          >
            <Text style={styles.rowText}>
              {voiceIdentifier === voice.identifier ? '● ' : '○ '}
              {voice.name} ({voice.language})
            </Text>
          </Pressable>
        ))}
      </Section>

      <Section title="Account">
        <PrimaryButton label="Sign out" variant="secondary" onPress={signOut} />
        <PrimaryButton
          label="Delete account"
          variant="secondary"
          onPress={handleDeleteAccount}
          loading={deleting}
        />
      </Section>

      <PrimaryButton label="Back to board" onPress={() => router.back()} />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function OptionChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? colors.primary : withOpacity(colors.primary, 0.1) },
      ]}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingTop: spacing.xl },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
  rowText: { fontSize: 16, color: colors.text },
  mutedText: { fontSize: 13, color: colors.textMuted },
  inviteRow: { backgroundColor: colors.background, borderRadius: radii.sm, padding: spacing.sm },
  inviteCode: { fontSize: 22, fontWeight: '800', letterSpacing: 4, color: colors.primary },
  inviteHint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  optionRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.lg },
  chipText: { fontWeight: '700', color: colors.text },
  voiceRow: { paddingVertical: spacing.xs },
});
