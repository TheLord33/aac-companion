import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme/theme';

interface Props {
  label: string;
  holdMs?: number;
  onUnlock: () => void;
}

// A simple "hold for N seconds" gate for parent-only actions, so a child
// exploring the board doesn't accidentally wander into edit mode with a
// single tap - a common convention in commercial AAC apps.
export function HoldToUnlockButton({ label, holdMs = 1200, onUnlock }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [progress, setProgress] = useState(0);

  function start() {
    const startedAt = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setProgress(Math.min(1, elapsed / holdMs));
      if (elapsed >= holdMs) {
        clear();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onUnlock();
      }
    }, 50);
  }

  function clear() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setProgress(0);
  }

  return (
    <Pressable onPressIn={start} onPressOut={clear} style={styles.button}>
      <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: withAlphaPrimary(),
  },
  label: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
});

function withAlphaPrimary() {
  return colors.primary + '33';
}
