import AsyncStorage from '@react-native-async-storage/async-storage';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import type { PropsWithChildren } from 'react';
import { ONBOARDING_SEEN_KEY } from '../lib/onboarding';
import { SCHEMA_SQL } from './schema';

async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(SCHEMA_SQL);

  // Seeding the starter board now happens only when a family is actually
  // created (see family-setup.tsx) - a joining parent's device must stay
  // empty here so the first sync pull populates it from the real family
  // data, instead of racing it with a fresh set of starter symbols.
  //
  // Backfill: a device that already had a populated board before this
  // change existed shouldn't suddenly be shown onboarding.
  const alreadyRecorded = await AsyncStorage.getItem(ONBOARDING_SEEN_KEY);
  if (alreadyRecorded === null) {
    const existing = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM categories'
    );
    if (existing && existing.count > 0) {
      await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    }
  }
}

export function DatabaseProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider databaseName="aac-companion.db" onInit={initDatabase} useSuspense>
      {children}
    </SQLiteProvider>
  );
}
