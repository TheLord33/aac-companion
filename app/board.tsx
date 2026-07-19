import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { HoldToUnlockButton } from '../src/components/HoldToUnlockButton';
import { SymbolTile } from '../src/components/SymbolTile';
import { useBoardData } from '../src/db/useBoardData';
import type { Symbol } from '../src/db/types';
import { speak } from '../src/lib/speech';
import { getTileSize, type TileSize } from '../src/lib/speechSettings';
import { useSync } from '../src/sync/useSync';
import { colors, radii, spacing, withOpacity } from '../src/theme/theme';

const COLUMNS_BY_TILE_SIZE: Record<TileSize, number> = {
  large: 3,
  medium: 4,
  small: 5,
};

export default function Board() {
  const router = useRouter();
  const { categories, symbols, loading } = useBoardData();
  const { syncing, lastError } = useSync();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [strip, setStrip] = useState<Symbol[]>([]);
  const [tileSize, setTileSize] = useState<TileSize>('medium');

  useEffect(() => {
    getTileSize().then(setTileSize);
  }, []);

  useEffect(() => {
    if (!selectedCategoryId && categories.length > 0) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  const visibleSymbols = useMemo(
    () => symbols.filter((symbol) => symbol.categoryId === selectedCategoryId),
    [symbols, selectedCategoryId]
  );

  const columns = COLUMNS_BY_TILE_SIZE[tileSize];
  const tileWidth = (Dimensions.get('window').width - spacing.md * 2) / columns - spacing.xs * 2;

  const handleTilePress = useCallback((symbol: Symbol) => {
    speak(symbol.label);
    setStrip((current) => [...current, symbol]);
  }, []);

  function speakStrip() {
    if (strip.length === 0) return;
    speak(strip.map((s) => s.label).join(', '));
  }

  function clearStrip() {
    setStrip([]);
  }

  if (loading) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.syncDotRow}>
          <View style={[styles.syncDot, { backgroundColor: lastError ? colors.danger : colors.success }]} />
          <Text style={styles.syncLabel}>{syncing ? 'Syncing…' : lastError ? 'Sync issue' : 'Synced'}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconButton} onPress={() => router.push('/settings')}>
            <Text style={styles.iconButtonText}>⚙️</Text>
          </Pressable>
          <HoldToUnlockButton label="Hold: Parent Tools" onUnlock={() => router.push('/manage')} />
        </View>
      </View>

      <View style={styles.strip}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripContent}>
          {strip.length === 0 ? (
            <Text style={styles.stripPlaceholder}>Tap symbols to build a sentence…</Text>
          ) : (
            strip.map((symbol, index) => (
              <View key={`${symbol.id}-${index}`} style={styles.stripChip}>
                <Text style={styles.stripChipText}>
                  {symbol.emoji ?? ''} {symbol.label}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
        <Pressable style={styles.stripButton} onPress={speakStrip}>
          <Text style={styles.stripButtonText}>▶</Text>
        </Pressable>
        <Pressable style={styles.stripButton} onPress={clearStrip}>
          <Text style={styles.stripButtonText}>✕</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsContent}>
        {categories.map((category) => {
          const isSelected = category.id === selectedCategoryId;
          const tint = colors.categories[category.colorKey] ?? colors.categories.core;
          return (
            <Pressable
              key={category.id}
              onPress={() => setSelectedCategoryId(category.id)}
              style={[
                styles.tab,
                { backgroundColor: isSelected ? tint : withOpacity(tint, 0.15), borderColor: tint },
              ]}
            >
              <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>{category.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        key={columns}
        data={visibleSymbols}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        contentContainerStyle={styles.grid}
        renderItem={({ item }) => <SymbolTile symbol={item} size={tileWidth} onPress={handleTilePress} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  syncDotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  syncDot: { width: 8, height: 8, borderRadius: 4 },
  syncLabel: { fontSize: 12, color: colors.textMuted },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconButtonText: { fontSize: 20 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  stripContent: { flexGrow: 1, alignItems: 'center', gap: spacing.xs },
  stripPlaceholder: { color: colors.textMuted, fontSize: 14 },
  stripChip: {
    backgroundColor: colors.background,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  stripChipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  stripButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripButtonText: { fontSize: 18, color: colors.primary },
  tabs: { maxHeight: 52, marginBottom: spacing.sm },
  tabsContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: 2,
    marginRight: spacing.sm,
    justifyContent: 'center',
  },
  tabText: { fontWeight: '700', color: colors.text },
  tabTextSelected: { color: '#fff' },
  grid: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xl },
});
