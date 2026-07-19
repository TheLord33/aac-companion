import type { CategoryKey } from '../theme/theme';

export interface Category {
  id: string;
  name: string;
  colorKey: CategoryKey;
  sortOrder: number;
  updatedAt: number;
  deleted: boolean;
}

export interface Symbol {
  id: string;
  categoryId: string;
  label: string;
  emoji: string | null;
  imageUri: string | null;
  colorKey: CategoryKey;
  sortOrder: number;
  updatedAt: number;
  deleted: boolean;
}

export interface CategoryRow {
  id: string;
  name: string;
  color_key: string;
  sort_order: number;
  updated_at: number;
  deleted: number;
}

export interface SymbolRow {
  id: string;
  category_id: string;
  label: string;
  emoji: string | null;
  image_uri: string | null;
  color_key: string;
  sort_order: number;
  updated_at: number;
  deleted: number;
}

export function categoryFromRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    colorKey: row.color_key as CategoryKey,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
    deleted: !!row.deleted,
  };
}

export function symbolFromRow(row: SymbolRow): Symbol {
  return {
    id: row.id,
    categoryId: row.category_id,
    label: row.label,
    emoji: row.emoji,
    imageUri: row.image_uri,
    colorKey: row.color_key as CategoryKey,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
    deleted: !!row.deleted,
  };
}
