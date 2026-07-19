import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FormField } from '../src/components/FormField';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { listCategories, listSymbols, softDeleteSymbol, upsertSymbol } from '../src/db/repository';
import type { Category, Symbol } from '../src/db/types';
import { pickImageFromCamera, pickImageFromLibrary } from '../src/lib/pickSymbolImage';
import { useSync } from '../src/sync/useSync';
import { colors, radii, spacing, withOpacity } from '../src/theme/theme';

export default function SymbolEditor() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { triggerSync } = useSync();
  const params = useLocalSearchParams<{ symbolId?: string; categoryId?: string }>();

  const [categories, setCategories] = useState<Category[]>([]);
  const [existing, setExisting] = useState<Symbol | null>(null);
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | undefined>(params.categoryId);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const cats = await listCategories(db);
      setCategories(cats);
      if (params.symbolId) {
        const all = await listSymbols(db);
        const found = all.find((s) => s.id === params.symbolId) ?? null;
        setExisting(found);
        if (found) {
          setLabel(found.label);
          setEmoji(found.emoji ?? '');
          setImageUri(found.imageUri);
          setCategoryId(found.categoryId);
        }
      } else if (!categoryId && cats.length > 0) {
        setCategoryId(cats[0].id);
      }
    })();
  }, [db, params.symbolId]);

  async function handlePickLibrary() {
    const uri = await pickImageFromLibrary();
    if (uri) setImageUri(uri);
  }

  async function handlePickCamera() {
    const uri = await pickImageFromCamera();
    if (uri) setImageUri(uri);
  }

  async function handleSave() {
    if (!categoryId || !label.trim()) return;
    setSaving(true);
    const category = categories.find((c) => c.id === categoryId);
    const symbols = await listSymbols(db, categoryId);
    await upsertSymbol(db, {
      id: existing?.id,
      categoryId,
      label: label.trim(),
      emoji: imageUri ? null : emoji.trim() || '❓',
      imageUri,
      colorKey: category?.colorKey ?? 'core',
      sortOrder: existing?.sortOrder ?? symbols.length,
    });
    setSaving(false);
    triggerSync();
    router.back();
  }

  async function handleDelete() {
    if (!existing) return;
    await softDeleteSymbol(db, existing.id);
    triggerSync();
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{existing ? 'Edit symbol' : 'Add symbol'}</Text>

      <FormField label="Label" value={label} onChangeText={setLabel} placeholder="e.g. more" autoCapitalize="none" />

      <Text style={styles.sectionLabel}>Picture</Text>
      <View style={styles.imageRow}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.preview} />
        ) : (
          <View style={styles.previewPlaceholder}>
            <Text style={{ fontSize: 32 }}>{emoji || '❓'}</Text>
          </View>
        )}
        <View style={styles.imageActions}>
          <PrimaryButton label="Choose photo" variant="secondary" onPress={handlePickLibrary} />
          <PrimaryButton label="Take photo" variant="secondary" onPress={handlePickCamera} />
          {imageUri ? (
            <PrimaryButton label="Use emoji instead" variant="secondary" onPress={() => setImageUri(null)} />
          ) : null}
        </View>
      </View>

      {!imageUri && (
        <FormField label="Emoji" value={emoji} onChangeText={setEmoji} placeholder="e.g. ➕" />
      )}

      <Text style={styles.sectionLabel}>Category</Text>
      <View style={styles.categoryGrid}>
        {categories.map((category) => {
          const selected = category.id === categoryId;
          const tint = colors.categories[category.colorKey] ?? colors.categories.core;
          return (
            <Pressable
              key={category.id}
              onPress={() => setCategoryId(category.id)}
              style={[
                styles.categoryChip,
                { backgroundColor: selected ? tint : withOpacity(tint, 0.15), borderColor: tint },
              ]}
            >
              <Text style={[styles.categoryChipText, selected && { color: '#fff' }]}>{category.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ height: spacing.lg }} />
      <PrimaryButton label="Save" onPress={handleSave} loading={saving} disabled={!label.trim() || !categoryId} />
      {existing ? <PrimaryButton label="Delete symbol" variant="secondary" onPress={handleDelete} /> : null}
      <PrimaryButton label="Cancel" variant="secondary" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.textMuted, marginTop: spacing.sm },
  imageRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  preview: { width: 80, height: 80, borderRadius: radii.md },
  previewPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageActions: { flex: 1, gap: spacing.xs },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  categoryChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.lg, borderWidth: 2 },
  categoryChipText: { fontWeight: '700', color: colors.text },
});
