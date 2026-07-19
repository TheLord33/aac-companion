import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getMeta } from '../db/repository';
import { useFamily } from '../lib/FamilyProvider';
import { syncNow } from './sync';

interface SyncState {
  syncing: boolean;
  lastError: string | null;
  lastSyncedAt: number | null;
  triggerSync: () => Promise<void>;
}

export function useSync(): SyncState {
  const db = useSQLiteContext();
  const { familyId } = useFamily();
  const [syncing, setSyncing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const inFlight = useRef(false);

  const triggerSync = useCallback(async () => {
    if (!familyId || inFlight.current) return;
    inFlight.current = true;
    setSyncing(true);
    try {
      await syncNow(db, familyId);
      setLastError(null);
      const stored = await getMeta(db, 'last_synced_at');
      setLastSyncedAt(stored ? Number(stored) : null);
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
      inFlight.current = false;
    }
  }, [db, familyId]);

  useEffect(() => {
    getMeta(db, 'last_synced_at').then((stored) => setLastSyncedAt(stored ? Number(stored) : null));
  }, [db]);

  useEffect(() => {
    triggerSync();
  }, [triggerSync]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') triggerSync();
    });
    return () => subscription.remove();
  }, [triggerSync]);

  return { syncing, lastError, lastSyncedAt, triggerSync };
}
