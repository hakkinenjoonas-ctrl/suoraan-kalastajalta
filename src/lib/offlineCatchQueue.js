import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const STORAGE_PREFIX = "suoraan-kalastajalta:offline-catch-queue:";

function storageKey(userId) {
  return `${STORAGE_PREFIX}${String(userId || "unknown")}`;
}

function isNativeRuntime() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function readRaw(key) {
  if (isNativeRuntime()) {
    return (await Preferences.get({ key })).value;
  }
  return globalThis.localStorage?.getItem(key) ?? null;
}

async function writeRaw(key, value) {
  if (isNativeRuntime()) {
    await Preferences.set({ key, value });
    return;
  }
  globalThis.localStorage?.setItem(key, value);
}

export async function getOfflineCatchQueue(userId) {
  try {
    const raw = await readRaw(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.payload) : [];
  } catch {
    return [];
  }
}

export async function saveOfflineCatchQueue(userId, items) {
  const normalized = Array.isArray(items) ? items.filter((item) => item?.id && item?.payload) : [];
  await writeRaw(storageKey(userId), JSON.stringify(normalized));
  return normalized;
}

export async function enqueueOfflineCatch(userId, item) {
  const queue = await getOfflineCatchQueue(userId);
  const next = [...queue.filter((queued) => queued.id !== item.id), item];
  return saveOfflineCatchQueue(userId, next);
}

export async function removeOfflineCatch(userId, queueId) {
  const queue = await getOfflineCatchQueue(userId);
  return saveOfflineCatchQueue(userId, queue.filter((item) => item.id !== queueId));
}

export function createOfflineCatchQueueItem(payload, now = new Date()) {
  const id = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `offline-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    clientSyncId: id,
    createdAt: now.toISOString(),
    payload: { ...payload, client_sync_id: id },
  };
}

export function isOfflineNow() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}
