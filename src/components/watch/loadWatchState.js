import { base44 } from '@/api/base44Client';
import { activeWatches } from '@/components/watch/watchItems';

const pending = new Map();

async function flush(batch) {
  const ids = [...batch.requests.keys()];
  await Promise.all(Array.from({ length: Math.ceil(ids.length / 50) }, async (_, index) => {
    const chunk = ids.slice(index * 50, index * 50 + 50);
    try {
      const found = new Set();
      let cursor;
      do {
        const page = await base44.entities.WatchItem.filter({ ...activeWatches(batch.owner), item_type: batch.type, record_id: { $in: chunk } }, { sort: '-created_date', limit: 50, ...(cursor ? { cursor } : {}) });
        for (const row of page.items) found.add(row.record_id);
        cursor = page.next_cursor;
      } while (cursor && found.size < chunk.length);
      for (const id of chunk) for (const { resolve } of batch.requests.get(id)) resolve(found.has(id));
    } catch (error) {
      for (const id of chunk) for (const { reject } of batch.requests.get(id)) reject(error);
    }
  }));
}

// Cards mounted together share a filtered read instead of making one call per card.
export function loadWatchState(owner, type, id) {
  const key = JSON.stringify([owner, type]);
  if (!pending.has(key)) {
    pending.set(key, { owner, type, requests: new Map() });
    setTimeout(() => {
      const batch = pending.get(key);
      pending.delete(key);
      void flush(batch);
    }, 0);
  }
  const { requests } = pending.get(key);
  if (!requests.has(id)) requests.set(id, []);
  return new Promise((resolve, reject) => requests.get(id).push({ resolve, reject }));
}