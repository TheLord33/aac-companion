interface SyncRow {
  id: string;
  updated_at: number;
}

interface MergeResult<T> {
  toLocal: T[];
  toRemote: T[];
}

// Last-write-wins merge by updated_at (client wall-clock ms). Good enough for
// a small family board edited by one or two parents; not a CRDT, so two
// simultaneous edits to the same tile on different offline devices will
// resolve to whichever device's clock is later, not a field-level merge.
export function mergeRows<T extends SyncRow>(local: T[], remote: T[]): MergeResult<T> {
  const localById = new Map(local.map((row) => [row.id, row]));
  const remoteById = new Map(remote.map((row) => [row.id, row]));
  const allIds = new Set([...localById.keys(), ...remoteById.keys()]);

  const toLocal: T[] = [];
  const toRemote: T[] = [];

  for (const id of allIds) {
    const localRow = localById.get(id);
    const remoteRow = remoteById.get(id);

    if (localRow && remoteRow) {
      if (localRow.updated_at > remoteRow.updated_at) {
        toRemote.push(localRow);
      } else if (remoteRow.updated_at > localRow.updated_at) {
        toLocal.push(remoteRow);
      }
    } else if (localRow) {
      toRemote.push(localRow);
    } else if (remoteRow) {
      toLocal.push(remoteRow);
    }
  }

  return { toLocal, toRemote };
}
