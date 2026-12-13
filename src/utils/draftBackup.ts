import { ArticleMeta, TypographySettings } from '../types/editor';
import { computeArticleStats, extractTitleFromMarkdown } from './wechatRenderer';

export type BackupReason =
  | 'auto'
  | 'before-unload'
  | 'before-clear'
  | 'before-template'
  | 'before-import'
  | 'manual';

export interface DraftBackupSnapshot {
  id: string;
  markdown: string;
  meta: ArticleMeta;
  settings: TypographySettings;
  savedAt: number;
  charCount: number;
  reason: BackupReason;
  titlePreview: string;
}

const DB_NAME = 'mojian_draft_backups_db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
export const BACKUP_MIRROR_KEY = 'mojian_draft_backups_v2';
export const MAX_BACKUP_SNAPSHOTS = 15;

export function buildBackupTitlePreview(markdown: string, meta: ArticleMeta): string {
  const fromH1 = extractTitleFromMarkdown(markdown);
  if (fromH1) return fromH1;
  const fromMeta = meta.title?.trim();
  if (fromMeta) return fromMeta;
  const firstLine = markdown
    .split('\n')
    .map((line) => line.replace(/^[#>*\-\s:`]+/, '').trim())
    .find((line) => line.length > 0);
  if (!firstLine) return '未命名草稿';
  return firstLine.length > 32 ? `${firstLine.slice(0, 32)}…` : firstLine;
}

export function createBackupSnapshot(
  markdown: string,
  meta: ArticleMeta,
  settings: TypographySettings,
  reason: BackupReason,
  savedAt = Date.now()
): DraftBackupSnapshot {
  const stats = computeArticleStats(markdown);
  return {
    id: `bak-${savedAt}-${Math.random().toString(36).slice(2, 7)}`,
    markdown,
    meta: { ...meta },
    settings: { ...settings },
    savedAt,
    charCount: stats.totalChars,
    reason,
    titlePreview: buildBackupTitlePreview(markdown, meta),
  };
}

/**
 * Pure helper to merge and deduplicate snapshots from IndexedDB and localStorage mirror.
 * Keeps newest-first ordering and collapses consecutive identical markdown payloads.
 */
export function mergeBackupSnapshots(
  primary: DraftBackupSnapshot[],
  secondary: DraftBackupSnapshot[],
  maxCount = MAX_BACKUP_SNAPSHOTS
): DraftBackupSnapshot[] {
  const byId = new Map<string, DraftBackupSnapshot>();
  for (const item of [...primary, ...secondary]) {
    if (!item || typeof item.markdown !== 'string' || !item.markdown.trim()) continue;
    const existing = byId.get(item.id);
    if (!existing || item.savedAt > existing.savedAt) {
      byId.set(item.id, item);
    }
  }

  const sorted = Array.from(byId.values()).sort((a, b) => b.savedAt - a.savedAt);
  const deduped: DraftBackupSnapshot[] = [];

  for (const snap of sorted) {
    const prev = deduped[deduped.length - 1];
    // Collapse identical back-to-back markdown snapshots to keep history meaningful
    if (prev && prev.markdown.trim() === snap.markdown.trim()) {
      continue;
    }
    deduped.push(snap);
    if (deduped.length >= maxCount) break;
  }

  return deduped;
}

/**
 * Determines whether a new backup snapshot should be recorded.
 */
export function shouldRecordBackup(
  markdown: string,
  latest: DraftBackupSnapshot | undefined,
  reason: BackupReason,
  now = Date.now(),
  minAutoIntervalMs = 8000
): boolean {
  const trimmed = markdown.trim();
  if (!trimmed) return false;
  if (!latest) return true;

  const sameContent = latest.markdown.trim() === trimmed;
  if (sameContent) {
    return false;
  }

  // Always capture explicit user/safety checkpoints immediately when content changed
  if (reason !== 'auto') {
    return true;
  }

  // For background auto-backups, respect minimum interval unless significant edits occurred
  const elapsed = now - latest.savedAt;
  const lengthDelta = Math.abs(trimmed.length - latest.markdown.trim().length);
  return elapsed >= minAutoIntervalMs || lengthDelta >= 40;
}

/**
 * Finds the most recent recoverable snapshot whose content differs from the active editor content.
 * Returns null if no different snapshot exists.
 */
export function findRecoverableBackup(
  snapshots: DraftBackupSnapshot[],
  currentMarkdown: string
): DraftBackupSnapshot | null {
  const currentTrimmed = currentMarkdown.trim();
  for (const snap of snapshots) {
    if (snap.markdown.trim() && snap.markdown.trim() !== currentTrimmed) {
      return snap;
    }
  }
  return null;
}

export function formatBackupReason(reason: BackupReason): string {
  switch (reason) {
    case 'before-unload':
      return '离开/刷新前自动备份';
    case 'before-clear':
      return '清空画布前备份';
    case 'before-template':
      return '切换范文前备份';
    case 'before-import':
      return '导入文档前备份';
    case 'manual':
      return '手动快照';
    case 'auto':
    default:
      return '自动备份';
  }
}

export function formatBackupTime(savedAt: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - savedAt) / 1000));
  if (diffSec < 45) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  const d = new Date(savedAt);
  const nowDate = new Date(now);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const sameDay =
    d.getFullYear() === nowDate.getFullYear() &&
    d.getMonth() === nowDate.getMonth() &&
    d.getDate() === nowDate.getDate();
  if (sameDay) return `今天 ${hh}:${mm}`;
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${mon}-${day} ${hh}:${mm}`;
}

// ==========================================
// Dual-Layer Storage: IndexedDB + localStorage Mirror
// ==========================================

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openBackupDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('savedAt', 'savedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadLocalStorageBackups(): DraftBackupSnapshot[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(BACKUP_MIRROR_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DraftBackupSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalStorageBackupsSync(snapshots: DraftBackupSnapshot[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    // Keep up to 10 compact snapshots in localStorage mirror to stay well below quota
    const trimmed = snapshots.slice(0, 10);
    localStorage.setItem(BACKUP_MIRROR_KEY, JSON.stringify(trimmed));
  } catch {
    // If quota exceeded (e.g. embedded data URLs), try keeping only the latest 3
    try {
      localStorage.setItem(BACKUP_MIRROR_KEY, JSON.stringify(snapshots.slice(0, 3)));
    } catch {
      // Ignore quota errors gracefully; IndexedDB remains durable primary
    }
  }
}

async function readAllFromIndexedDb(): Promise<DraftBackupSnapshot[]> {
  const db = await openBackupDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        resolve(Array.isArray(req.result) ? (req.result as DraftBackupSnapshot[]) : []);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

async function writeSnapshotToIndexedDb(
  snapshot: DraftBackupSnapshot,
  prunedIdsToKeep: Set<string>
): Promise<boolean> {
  const db = await openBackupDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(snapshot);

      // Prune old snapshots beyond MAX_BACKUP_SNAPSHOTS
      const keysReq = store.getAllKeys();
      keysReq.onsuccess = () => {
        for (const key of keysReq.result) {
          if (typeof key === 'string' && !prunedIdsToKeep.has(key)) {
            store.delete(key);
          }
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function deleteSnapshotFromIndexedDb(id: string): Promise<void> {
  const db = await openBackupDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export interface BackupLoadResult {
  snapshots: DraftBackupSnapshot[];
  storageEngine: 'indexeddb' | 'localstorage';
}

export async function loadAllDraftBackups(): Promise<BackupLoadResult> {
  const lsSnapshots = loadLocalStorageBackups();
  const idbAvailable = isIndexedDbAvailable();
  const idbSnapshots = idbAvailable ? await readAllFromIndexedDb() : [];
  const merged = mergeBackupSnapshots(idbSnapshots, lsSnapshots, MAX_BACKUP_SNAPSHOTS);
  return {
    snapshots: merged,
    storageEngine: idbAvailable ? 'indexeddb' : 'localstorage',
  };
}

export async function persistDraftBackup(
  snapshot: DraftBackupSnapshot,
  existingSnapshots: DraftBackupSnapshot[]
): Promise<DraftBackupSnapshot[]> {
  const nextList = mergeBackupSnapshots([snapshot], existingSnapshots, MAX_BACKUP_SNAPSHOTS);
  // Mirror synchronously first for immediate reload durability
  saveLocalStorageBackupsSync(nextList);
  // Persist durably into IndexedDB
  const keepIds = new Set(nextList.map((s) => s.id));
  await writeSnapshotToIndexedDb(snapshot, keepIds);
  return nextList;
}

/**
 * Synchronous checkpoint specifically for beforeunload/pagehide where async IndexedDB
 * transactions may be cut short by the browser.
 */
export function persistDraftBackupSync(
  snapshot: DraftBackupSnapshot,
  existingSnapshots: DraftBackupSnapshot[]
): DraftBackupSnapshot[] {
  const nextList = mergeBackupSnapshots([snapshot], existingSnapshots, MAX_BACKUP_SNAPSHOTS);
  saveLocalStorageBackupsSync(nextList);
  // Best-effort fire-and-forget write to IndexedDB
  void writeSnapshotToIndexedDb(snapshot, new Set(nextList.map((s) => s.id)));
  return nextList;
}

export async function removeDraftBackup(
  id: string,
  existingSnapshots: DraftBackupSnapshot[]
): Promise<DraftBackupSnapshot[]> {
  const nextList = existingSnapshots.filter((item) => item.id !== id);
  saveLocalStorageBackupsSync(nextList);
  await deleteSnapshotFromIndexedDb(id);
  return nextList;
}
