import * as Clipboard from 'expo-clipboard';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../theme/theme';

interface Props {
  familyName: string | null;
  inviteCode: string | null;
}

export function InviteCodeCard({ familyName, inviteCode }: Props) {
  async function handleCopy() {
    if (!inviteCode) return;
    await Clipboard.setStringAsync(inviteCode);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.familyName}>{familyName ?? '—'}</Text>
      {inviteCode ? (
        <Pressable style={styles.inviteRow} onPress={handleCopy}>
          <Text style={styles.inviteCode}>{inviteCode}</Text>
          <Text style={styles.inviteHint}>Tap to copy · share with the other parent</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  familyName: { fontSize: 16, color: colors.text },
  inviteRow: { backgroundColor: colors.background, borderRadius: radii.sm, padding: spacing.sm },
  inviteCode: { fontSize: 22, fontWeight: '800', letterSpacing: 4, color: colors.primary },
  inviteHint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
