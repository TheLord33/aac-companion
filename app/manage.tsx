import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { softDeleteSymbol } from '../src/db/repository';
import { useBoardData } from '../src/db/useBoardData';
import { useSQLiteContext } from 'expo-sqlite';
import { useSync } from '../src/sync/useSync';
import { colors, radii, spacing, withOpacity } from '../src/theme/theme';

export default function Manage() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { categories, symbols, reload } = useBoardData();
  const { triggerSync } = useSync();

  async function handleDeleteSymbol(id: string) {
    await softDeleteSymbol(db, id);
    await reload();
    triggerSync();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Parent Tools</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.close}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <PrimaryButton label="+ Add category" onPress={() => router.push('/category-editor')} />

        {categories.map((category) => (
          <View key={category.id} style={styles.categoryBlock}>
            <View style={styles.categoryHeader}>
              <View
                style={[
                  styles.categoryDot,
                  { backgroundColor: colors.categories[category.colorKey] ?? colors.categories.core },
                ]}
              />
              <Text style={styles.categoryName}>{category.name}</Text>
              <Pressable onPress={() => router.push({ pathname: '/category-editor', params: { categoryId: category.id } })}>
                <Text style={styles.editLink}>Edit</Text>
              </Pressable>
            </View>

            {symbols
              .filter((symbol) => symbol.categoryId === category.id)
              .map((symbol) => (
                <View key={symbol.id} style={styles.symbolRow}>
                  <Text style={styles.symbolEmoji}>{symbol.emoji ?? '🖼️'}</Text>
                  <Text style={styles.symbolLabel}>{symbol.label}</Text>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/symbol-editor', params: { symbolId: symbol.id } })
                    }
                  >
                    <Text style={styles.editLink}>Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => handleDeleteSymbol(symbol.id)}>
                    <Text style={styles.deleteLink}>Delete</Text>
                  </Pressable>
                </View>
              ))}

            <Pressable
              style={styles.addSymbolRow}
              onPress={() => router.push({ pathname: '/symbol-editor', params: { categoryId: category.id } })}
            >
              <Text style={styles.addSymbolText}>+ Add symbol to {category.name}</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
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
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  close: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  content: { padding: spacing.md, gap: spacing.md },
  categoryBlock: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  categoryDot: { width: 14, height: 14, borderRadius: 7 },
  categoryName: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
  editLink: { color: colors.primary, fontWeight: '600', marginLeft: spacing.sm },
  deleteLink: { color: colors.danger, fontWeight: '600', marginLeft: spacing.sm },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  symbolEmoji: { fontSize: 20, width: 32 },
  symbolLabel: { flex: 1, fontSize: 16, color: colors.text },
  addSymbolRow: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radii.sm,
    backgroundColor: withOpacity(colors.primary, 0.08),
  },
  addSymbolText: { color: colors.primary, fontWeight: '700' },
});
