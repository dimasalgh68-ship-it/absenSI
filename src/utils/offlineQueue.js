const QUEUE_KEY = 'absensi_offline_queue_v1';

function emitQueueChange(queue) {
  try {
    window.dispatchEvent(
      new CustomEvent('offlineQueueUpdated', { detail: { count: queue.length } })
    );
  } catch {}
}

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {}
  emitQueueChange(queue);
}

export function enqueueAttendance(payload) {
  const queue = getOfflineQueue();
  const item = {
    queueId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
    payload,
  };
  queue.push(item);
  saveOfflineQueue(queue);
  return item;
}

export async function syncOfflineQueue(submitFn) {
  const queue = getOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: 0 };
  }

  let synced = 0;
  const remaining = [];

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      await submitFn(item.payload);
      synced += 1;
    } catch (err) {
      if (err?.code === 'ALREADY') {
        // Sudah tercatat sebelumnya di server, anggap selesai
        synced += 1;
        continue;
      }
      // Jika masih error jaringan, hentikan loop dan simpan sisanya
      remaining.push(...queue.slice(i));
      break;
    }
  }

  saveOfflineQueue(remaining);
  return { synced, remaining: remaining.length };
}
