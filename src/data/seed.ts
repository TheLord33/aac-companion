import type { SQLiteDatabase } from 'expo-sqlite';
import { upsertCategory, upsertSymbol } from '../db/repository';
import type { CategoryKey } from '../theme/theme';

interface SeedSymbol {
  label: string;
  emoji: string;
}

interface SeedCategory {
  name: string;
  colorKey: CategoryKey;
  symbols: SeedSymbol[];
}

// A starter board covering the highest-frequency AAC "core" words plus a few
// common categories. Uses emoji instead of licensed symbol sets (PCS/SymbolStix)
// to avoid licensing issues; parents can replace any tile with a real photo later.
const STARTER_BOARD: SeedCategory[] = [
  {
    name: 'Core',
    colorKey: 'core',
    symbols: [
      { label: 'yes', emoji: '✅' },
      { label: 'no', emoji: '❌' },
      { label: 'more', emoji: '➕' },
      { label: 'stop', emoji: '🛑' },
      { label: 'help', emoji: '🆘' },
      { label: 'all done', emoji: '🏁' },
      { label: 'go', emoji: '▶️' },
      { label: 'want', emoji: '🙋' },
    ],
  },
  {
    name: 'Feelings',
    colorKey: 'feelings',
    symbols: [
      { label: 'happy', emoji: '😀' },
      { label: 'sad', emoji: '😢' },
      { label: 'mad', emoji: '😠' },
      { label: 'scared', emoji: '😨' },
      { label: 'hurt', emoji: '🤕' },
      { label: 'tired', emoji: '😴' },
      { label: 'excited', emoji: '🤩' },
      { label: 'sick', emoji: '🤒' },
    ],
  },
  {
    name: 'Needs',
    colorKey: 'needs',
    symbols: [
      { label: 'bathroom', emoji: '🚽' },
      { label: 'water', emoji: '💧' },
      { label: 'break', emoji: '⏸️' },
      { label: 'hug', emoji: '🤗' },
      { label: 'quiet', emoji: '🤫' },
      { label: 'outside', emoji: '🌳' },
    ],
  },
  {
    name: 'Food',
    colorKey: 'food',
    symbols: [
      { label: 'eat', emoji: '🍽️' },
      { label: 'drink', emoji: '🥤' },
      { label: 'snack', emoji: '🍪' },
      { label: 'apple', emoji: '🍎' },
      { label: 'milk', emoji: '🥛' },
      { label: 'more food', emoji: '🍽️' },
    ],
  },
  {
    name: 'People',
    colorKey: 'people',
    symbols: [
      { label: 'mom', emoji: '👩' },
      { label: 'dad', emoji: '👨' },
      { label: 'teacher', emoji: '🍎' },
      { label: 'friend', emoji: '🧑‍🤝‍🧑' },
    ],
  },
  {
    name: 'Actions',
    colorKey: 'actions',
    symbols: [
      { label: 'play', emoji: '🧸' },
      { label: 'read', emoji: '📖' },
      { label: 'sleep', emoji: '🛏️' },
      { label: 'open', emoji: '🔓' },
      { label: 'wash hands', emoji: '🧼' },
      { label: 'listen', emoji: '🎧' },
    ],
  },
];

export async function seedIfEmpty(db: SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categories'
  );
  if (existing && existing.count > 0) return;

  await db.withTransactionAsync(async () => {
    for (let c = 0; c < STARTER_BOARD.length; c++) {
      const category = STARTER_BOARD[c];
      const savedCategory = await upsertCategory(db, {
        name: category.name,
        colorKey: category.colorKey,
        sortOrder: c,
      });
      for (let s = 0; s < category.symbols.length; s++) {
        const symbol = category.symbols[s];
        await upsertSymbol(db, {
          categoryId: savedCategory.id,
          label: symbol.label,
          emoji: symbol.emoji,
          colorKey: category.colorKey,
          sortOrder: s,
        });
      }
    }
  });
}
