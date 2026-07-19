import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HoldToUnlockButton } from '../src/components/HoldToUnlockButton';
import { InviteCodeCard } from '../src/components/InviteCodeCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { SymbolTile } from '../src/components/SymbolTile';
import type { Symbol } from '../src/db/types';
import { useFamily } from '../src/lib/FamilyProvider';
import { setOnboardingSeen } from '../src/lib/onboarding';
import { useSync } from '../src/sync/useSync';
import { colors, radii, spacing, withOpacity } from '../src/theme/theme';

const SAMPLE_SYMBOLS: Symbol[] = [
  { id: 'demo-more', categoryId: 'demo', label: 'more', emoji: '➕', imageUri: null, colorKey: 'core', sortOrder: 0, updatedAt: 0, deleted: false },
  { id: 'demo-want', categoryId: 'demo', label: 'want', emoji: '🙋', imageUri: null, colorKey: 'core', sortOrder: 1, updatedAt: 0, deleted: false },
  { id: 'demo-snack', categoryId: 'demo', label: 'snack', emoji: '🍪', imageUri: null, colorKey: 'food', sortOrder: 2, updatedAt: 0, deleted: false },
];

const STEPS = [
  {
    key: 'board',
    title: 'Welcome to your board',
    body: "This is your child's communication board. Tap any symbol and it's spoken out loud right away — no typing needed.",
  },
  {
    key: 'sentence',
    title: 'Build a sentence, then speak it',
    body: 'Tapping more than one symbol adds each one to the sentence strip at the top. Press ▶ to speak the whole sentence, or ✕ to clear it and start over.',
  },
  {
    key: 'hold',
    title: 'Getting to Parent Tools',
    body: 'To add, edit, or remove symbols, press and hold "Parent Tools" for about a second. That short hold keeps your child from opening edit mode by accident. Try it below.',
  },
  {
    key: 'invite',
    title: 'Bring in the other parent',
    body: "Share this code with another parent or caregiver. Once they sign up and enter it, their app syncs to this same board automatically.",
  },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const { familyName, inviteCode } = useFamily();
  useSync();
  const [step, setStep] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const isLast = step === STEPS.length - 1;

  async function finish() {
    await setOnboardingSeen(true);
    if (router.canGoBack()) router.back();
    else router.replace('/board');
  }

  function next() {
    if (isLast) finish();
    else setStep((s) => s + 1);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.dots}>
          {STEPS.map((s, i) => (
            <View key={s.key} style={[styles.dot, i === step && styles.dotActive]} />
          ))}
        </View>
        <Pressable onPress={finish} hitSlop={8}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{STEPS[step].title}</Text>
        <Text style={styles.body}>{STEPS[step].body}</Text>

        <View style={styles.previewCard}>
          {step === 0 && <BoardPreview />}
          {step === 1 && <SentenceStripPreview />}
          {step === 2 && (
            <View style={styles.holdDemo}>
              <HoldToUnlockButton label="Hold: Parent Tools" onUnlock={() => setUnlocked(true)} />
              {unlocked ? <Text style={styles.unlockedHint}>Nice — that's the gesture!</Text> : null}
            </View>
          )}
          {step === 3 && <InviteCodeCard familyName={familyName} inviteCode={inviteCode} />}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {step > 0 ? (
          <PrimaryButton label="Back" variant="secondary" onPress={() => setStep((s) => s - 1)} />
        ) : null}
        <PrimaryButton label={isLast ? 'Done' : 'Next'} onPress={next} />
      </View>
    </View>
  );
}

function BoardPreview() {
  return (
    <View pointerEvents="none">
      <View style={styles.mockTabs}>
        <View style={[styles.mockTab, { backgroundColor: colors.categories.core }]}>
          <Text style={[styles.mockTabText, { color: '#fff' }]}>Core</Text>
        </View>
        <View style={[styles.mockTab, { backgroundColor: withOpacity(colors.categories.food, 0.15) }]}>
          <Text style={[styles.mockTabText, { color: colors.categories.food }]}>Food</Text>
        </View>
      </View>
      <View style={styles.mockTileRow}>
        {SAMPLE_SYMBOLS.map((symbol) => (
          <SymbolTile key={symbol.id} symbol={symbol} size={84} onPress={() => {}} />
        ))}
      </View>
      <Text style={styles.mockCaption}>👆 tap a symbol to hear it</Text>
    </View>
  );
}

function SentenceStripPreview() {
  return (
    <View pointerEvents="none" style={styles.mockStrip}>
      <View style={styles.mockStripChips}>
        {SAMPLE_SYMBOLS.map((symbol) => (
          <View key={symbol.id} style={styles.mockChip}>
            <Text style={styles.mockChipText}>
              {symbol.emoji} {symbol.label}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.mockStripButton}>▶</Text>
      <Text style={styles.mockStripButton}>✕</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingTop: spacing.xl,
  },
  dots: { flexDirection: 'row', gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary },
  skip: { color: colors.textMuted, fontWeight: '600', fontSize: 15 },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  body: { fontSize: 16, color: colors.textMuted, lineHeight: 22 },
  previewCard: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  holdDemo: { alignItems: 'flex-start', gap: spacing.sm },
  unlockedHint: { color: colors.success, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mockTabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  mockTab: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.lg },
  mockTabText: { fontWeight: '700', fontSize: 13 },
  mockTileRow: { flexDirection: 'row', justifyContent: 'center' },
  mockCaption: { textAlign: 'center', color: colors.textMuted, fontSize: 13, marginTop: spacing.xs },
  mockStrip: { flexDirection: 'row', alignItems: 'center' },
  mockStripChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, flex: 1 },
  mockChip: { backgroundColor: colors.background, borderRadius: radii.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  mockChipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  mockStripButton: { fontSize: 18, color: colors.primary, marginLeft: spacing.sm },
});
