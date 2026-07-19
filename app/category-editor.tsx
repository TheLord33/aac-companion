import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FormField } from '../src/components/FormField';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { listCategories, softDeleteCategory, upsertCategory } from '../src/db/repository';
import type { Category } from '../src/db/types';
import { useSync } from '../src/sync/useSync';
import { colors, type CategoryKey, radii, spacing } from '../src/theme/theme';

const COLOR_OPTIONS: CategoryKey[] = ['core', 'needs', 'feelings', 'food', 'actions', 'people'];

export default function CategoryEditor() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { triggerSync } = useSync();
  const params = useLocalSearchParams<{ categoryId?: string }>();

  const [existing, setExisting] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [colorKey, setColorKey] = useState<CategoryKey>('core');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!params.categoryId) return;
    listCategories(db).then((all) => {
      const found = all.find((c) => c.id === params.categoryId) ?? null;
      setExisting(found);
      if (found) {
        setName(found.name);
        setColorKey(found.colorKey);
      }
    });
  }, [db, params.categoryId]);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    const all = await listCategories(db);
    await upsertCategory(db, {
      id: existing?.id,
      name: name.trim(),
      colorKey,
      sortOrder: existing?.sortOrder ?? all.length,
    });
    setSaving(false);
    triggerSync();
    router.back();
  }

  async function handleDelete() {
    if (!existing) return;
    await softDeleteCategory(db, existing.id);
    triggerSync();
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{existing ? 'Edit category' : 'Add category'}</Text>

      <FormField label="Name" value={name} onChangeText={setName} placeholder="e.g. School" />

      <Text style={styles.sectionLabel}>Color</Text>
      <View style={styles.colorRow}>
        {COLOR_OPTIONS.map((key) => (
          <Pressable
            key={key}
            onPress={() => setColorKey(key)}
            style={[
              styles.swatch,
              { backgroundColor: colors.categories[key] },
              colorKey === key && styles.swatchSelected,
            ]}
          />
        ))}
      </View>

      <View style={{ height: spacing.lg }} />
      <PrimaryButton label="Save" onPress={handleSave} loading={saving} disabled={!name.trim()} />
      {existing ? (
        <PrimaryButton label="Delete category" variant="secondary" onPress={handleDelete} />
      ) : null}
      <PrimaryButton label="Cancel" variant="secondary" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.textMuted, marginTop: spacing.sm },
  colorRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  swatch: { width: 44, height: 44, borderRadius: radii.sm },
  swatchSelected: { borderWidth: 3, borderColor: colors.text },
});
