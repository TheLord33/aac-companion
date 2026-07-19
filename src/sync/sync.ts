import type { SQLiteDatabase } from 'expo-sqlite';
import {
  listAllCategoriesRaw,
  listAllSymbolsRaw,
  setMeta,
  writeCategoryRaw,
  writeSymbolRaw,
} from '../db/repository';
import type { CategoryRow, SymbolRow } from '../db/types';
import { supabase } from '../lib/supabase';
import { isLocalFileUri, uploadSymbolImage } from '../lib/uploadSymbolImage';
import { mergeRows } from './merge';

// Local-only photos (file://) must become shared URLs before another device
// can see them. Uploads happen just before the push half of a sync, and the
// local row is rewritten in place so this only happens once per photo.
async function publishLocalImages(db: SQLiteDatabase, familyId: string, rows: SymbolRow[]): Promise<SymbolRow[]> {
  const published: SymbolRow[] = [];
  for (const row of rows) {
    if (!isLocalFileUri(row.image_uri)) {
      published.push(row);
      continue;
    }
    const publicUrl = await uploadSymbolImage(familyId, row.id, row.image_uri as string);
    const updatedRow: SymbolRow = { ...row, image_uri: publicUrl };
    await writeSymbolRaw(db, updatedRow);
    published.push(updatedRow);
  }
  return published;
}

// Postgres `bigint` comes back through supabase-js as a string to avoid
// precision loss; epoch-milliseconds fits well within Number.MAX_SAFE_INTEGER
// for the foreseeable future, so a plain Number() cast is safe here.
function normalizeRemoteCategory(row: any): CategoryRow {
  return {
    id: row.id,
    name: row.name,
    color_key: row.color_key,
    sort_order: row.sort_order,
    updated_at: Number(row.updated_at),
    deleted: row.deleted ? 1 : 0,
  };
}

function normalizeRemoteSymbol(row: any): SymbolRow {
  return {
    id: row.id,
    category_id: row.category_id,
    label: row.label,
    emoji: row.emoji,
    image_uri: row.image_uri,
    color_key: row.color_key,
    sort_order: row.sort_order,
    updated_at: Number(row.updated_at),
    deleted: row.deleted ? 1 : 0,
  };
}

function toRemoteCategoryPayload(row: CategoryRow, familyId: string) {
  return {
    id: row.id,
    family_id: familyId,
    name: row.name,
    color_key: row.color_key,
    sort_order: row.sort_order,
    updated_at: row.updated_at,
    deleted: !!row.deleted,
  };
}

function toRemoteSymbolPayload(row: SymbolRow, familyId: string) {
  return {
    id: row.id,
    family_id: familyId,
    category_id: row.category_id,
    label: row.label,
    emoji: row.emoji,
    image_uri: row.image_uri,
    color_key: row.color_key,
    sort_order: row.sort_order,
    updated_at: row.updated_at,
    deleted: !!row.deleted,
  };
}

export async function syncNow(db: SQLiteDatabase, familyId: string): Promise<void> {
  const [localCategories, localSymbols] = await Promise.all([
    listAllCategoriesRaw(db),
    listAllSymbolsRaw(db),
  ]);

  const [{ data: remoteCategoriesRaw, error: categoryError }, { data: remoteSymbolsRaw, error: symbolError }] =
    await Promise.all([
      supabase.from('categories').select('*').eq('family_id', familyId),
      supabase.from('symbols').select('*').eq('family_id', familyId),
    ]);

  if (categoryError) throw categoryError;
  if (symbolError) throw symbolError;

  const remoteCategories = (remoteCategoriesRaw ?? []).map(normalizeRemoteCategory);
  const remoteSymbols = (remoteSymbolsRaw ?? []).map(normalizeRemoteSymbol);

  // Categories must land locally/remotely before symbols that reference them,
  // since symbols.category_id has a foreign key on both sides.
  const categoryMerge = mergeRows(localCategories, remoteCategories);
  await db.withTransactionAsync(async () => {
    for (const row of categoryMerge.toLocal) await writeCategoryRaw(db, row);
  });
  if (categoryMerge.toRemote.length) {
    const { error } = await supabase
      .from('categories')
      .upsert(categoryMerge.toRemote.map((row) => toRemoteCategoryPayload(row, familyId)), {
        onConflict: 'id',
      });
    if (error) throw error;
  }

  const symbolMerge = mergeRows(localSymbols, remoteSymbols);
  await db.withTransactionAsync(async () => {
    for (const row of symbolMerge.toLocal) await writeSymbolRaw(db, row);
  });
  if (symbolMerge.toRemote.length) {
    const symbolsToPush = await publishLocalImages(db, familyId, symbolMerge.toRemote);
    const { error } = await supabase
      .from('symbols')
      .upsert(symbolsToPush.map((row) => toRemoteSymbolPayload(row, familyId)), {
        onConflict: 'id',
      });
    if (error) throw error;
  }

  await setMeta(db, 'last_synced_at', String(Date.now()));
}
