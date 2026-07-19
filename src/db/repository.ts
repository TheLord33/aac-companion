import type { SQLiteDatabase } from 'expo-sqlite';
import { generateId } from '../lib/id';
import type { CategoryKey } from '../theme/theme';
import {
  categoryFromRow,
  symbolFromRow,
  type Category,
  type CategoryRow,
  type Symbol,
  type SymbolRow,
} from './types';

export async function listCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT * FROM categories WHERE deleted = 0 ORDER BY sort_order ASC'
  );
  return rows.map(categoryFromRow);
}

export async function listSymbols(db: SQLiteDatabase, categoryId?: string): Promise<Symbol[]> {
  const rows = categoryId
    ? await db.getAllAsync<SymbolRow>(
        'SELECT * FROM symbols WHERE deleted = 0 AND category_id = ? ORDER BY sort_order ASC',
        [categoryId]
      )
    : await db.getAllAsync<SymbolRow>(
        'SELECT * FROM symbols WHERE deleted = 0 ORDER BY sort_order ASC'
      );
  return rows.map(symbolFromRow);
}

export async function upsertCategory(
  db: SQLiteDatabase,
  input: { id?: string; name: string; colorKey: CategoryKey; sortOrder: number }
): Promise<Category> {
  const id = input.id ?? generateId();
  const updatedAt = Date.now();
  await db.runAsync(
    `INSERT INTO categories (id, name, color_key, sort_order, updated_at, deleted)
     VALUES (?, ?, ?, ?, ?, 0)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       color_key = excluded.color_key,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at,
       deleted = 0`,
    [id, input.name, input.colorKey, input.sortOrder, updatedAt]
  );
  return { id, name: input.name, colorKey: input.colorKey, sortOrder: input.sortOrder, updatedAt, deleted: false };
}

export async function upsertSymbol(
  db: SQLiteDatabase,
  input: {
    id?: string;
    categoryId: string;
    label: string;
    emoji?: string | null;
    imageUri?: string | null;
    colorKey: CategoryKey;
    sortOrder: number;
  }
): Promise<Symbol> {
  const id = input.id ?? generateId();
  const updatedAt = Date.now();
  const emoji = input.emoji ?? null;
  const imageUri = input.imageUri ?? null;
  await db.runAsync(
    `INSERT INTO symbols (id, category_id, label, emoji, image_uri, color_key, sort_order, updated_at, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(id) DO UPDATE SET
       category_id = excluded.category_id,
       label = excluded.label,
       emoji = excluded.emoji,
       image_uri = excluded.image_uri,
       color_key = excluded.color_key,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at,
       deleted = 0`,
    [id, input.categoryId, input.label, emoji, imageUri, input.colorKey, input.sortOrder, updatedAt]
  );
  return {
    id,
    categoryId: input.categoryId,
    label: input.label,
    emoji,
    imageUri,
    colorKey: input.colorKey,
    sortOrder: input.sortOrder,
    updatedAt,
    deleted: false,
  };
}

export async function softDeleteSymbol(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE symbols SET deleted = 1, updated_at = ? WHERE id = ?', [Date.now(), id]);
}

export async function softDeleteCategory(db: SQLiteDatabase, id: string): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE categories SET deleted = 1, updated_at = ? WHERE id = ?', [now, id]);
    await db.runAsync('UPDATE symbols SET deleted = 1, updated_at = ? WHERE category_id = ?', [now, id]);
  });
}

// Sync-only writers: unlike upsertCategory/upsertSymbol these persist the
// exact row (id, updated_at, deleted) handed to them instead of generating
// fresh values, so a pull from the server doesn't bump local timestamps.
export async function writeCategoryRaw(db: SQLiteDatabase, row: CategoryRow): Promise<void> {
  await db.runAsync(
    `INSERT INTO categories (id, name, color_key, sort_order, updated_at, deleted)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       color_key = excluded.color_key,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at,
       deleted = excluded.deleted`,
    [row.id, row.name, row.color_key, row.sort_order, row.updated_at, row.deleted]
  );
}

export async function writeSymbolRaw(db: SQLiteDatabase, row: SymbolRow): Promise<void> {
  await db.runAsync(
    `INSERT INTO symbols (id, category_id, label, emoji, image_uri, color_key, sort_order, updated_at, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       category_id = excluded.category_id,
       label = excluded.label,
       emoji = excluded.emoji,
       image_uri = excluded.image_uri,
       color_key = excluded.color_key,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at,
       deleted = excluded.deleted`,
    [row.id, row.category_id, row.label, row.emoji, row.image_uri, row.color_key, row.sort_order, row.updated_at, row.deleted]
  );
}

export async function listAllCategoriesRaw(db: SQLiteDatabase): Promise<CategoryRow[]> {
  return db.getAllAsync<CategoryRow>('SELECT * FROM categories');
}

export async function listAllSymbolsRaw(db: SQLiteDatabase): Promise<SymbolRow[]> {
  return db.getAllAsync<SymbolRow>('SELECT * FROM symbols');
}

export async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string | null }>(
    'SELECT value FROM meta WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}
