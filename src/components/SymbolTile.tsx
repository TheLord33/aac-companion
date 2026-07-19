import * as Haptics from 'expo-haptics';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Symbol } from '../db/types';
import { colors, radii, spacing, withOpacity } from '../theme/theme';

interface Props {
  symbol: Symbol;
  size: number;
  onPress: (symbol: Symbol) => void;
}

export function SymbolTile({ symbol, size, onPress }: Props) {
  const tint = colors.categories[symbol.colorKey] ?? colors.categories.core;

  function handlePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(symbol);
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.tile,
        { width: size, height: size, backgroundColor: withOpacity(tint, pressed ? 0.35 : 0.18), borderColor: tint },
      ]}
    >
      <View style={styles.iconArea}>
        {symbol.imageUri ? (
          <Image source={{ uri: symbol.imageUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <Text style={styles.emoji}>{symbol.emoji ?? '❓'}</Text>
        )}
      </View>
      <Text numberOfLines={2} style={styles.label}>
        {symbol.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    margin: spacing.xs,
  },
  iconArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 40,
  },
  image: {
    width: '80%',
    height: '80%',
    borderRadius: radii.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
});
