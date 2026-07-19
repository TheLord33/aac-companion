import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import type { PropsWithChildren } from 'react';
import { seedIfEmpty } from '../data/seed';
import { SCHEMA_SQL } from './schema';

async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(SCHEMA_SQL);
  await seedIfEmpty(db);
}

export function DatabaseProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider databaseName="aac-companion.db" onInit={initDatabase} useSuspense>
      {children}
    </SQLiteProvider>
  );
}
