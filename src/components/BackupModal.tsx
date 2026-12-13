import { BookmarkPlus, Clock, Database, RotateCcw, Trash2, X } from 'lucide-react';
import {
  DraftBackupSnapshot,
  findRecoverableBackup,
  formatBackupReason,
  formatBackupTime,
} from '../utils/draftBackup';

interface BackupModalProps {
  open: boolean;
  snapshots: DraftBackupSnapshot[];
  currentMarkdown: string;
  storageEngine: 'indexeddb' | 'localstorage';
  onClose: () => void;
  onRestore: (snapshot: DraftBackupSnapshot) => void;
  onCreateManualBackup: () => void;
  onDeleteBackup: (id: string) => void;
}

export function BackupModal({
  open,
  snapshots,
  currentMarkdown,
  storageEngine,
  onClose,
  onRestore,
  onCreateManualBackup,
  onDeleteBackup,
}: BackupModalProps) {
  if (!open) return null;

  const latestRecoverable = findRecoverableBackup(snapshots, currentMarkdown);
  const latestSnapshot = latestRecoverable ?? snapshots[0] ?? null;
  const isLatestSameAsCurrent =
    latestSnapshot !== null && latestSnapshot.markdown.trim() === currentMarkdown.trim();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      data-testid="backup-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="backup-modal-title" className="text-base font-bold text-zinc-900">
              恢复最近备份与历史快照
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              <span>
                {storageEngine === 'indexeddb'
                  ? 'IndexedDB + 本地双层持久存储，页面意外刷新、清空或切换模板前自动保留快照'
                  : '本地持久存储，页面意外刷新、清空或切换模板前自动保留快照'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭恢复备份窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* One-click restore highlight card + manual checkpoint action */}
        <div className="px-6 py-4 bg-zinc-50/80 border-b border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          {latestSnapshot ? (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900 truncate">
                最近可恢复：{latestSnapshot.titlePreview}
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                {formatBackupReason(latestSnapshot.reason)} · {formatBackupTime(latestSnapshot.savedAt)} ·{' '}
                {latestSnapshot.charCount.toLocaleString('zh-CN')} 字
                {isLatestSameAsCurrent ? ' · 与当前内容一致' : ''}
              </p>
            </div>
          ) : (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-800">暂无历史备份记录</p>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                继续编辑或点击右侧手动创建快照后，将自动沉淀到本地 IndexedDB 中。
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="manual-backup-btn"
              onClick={onCreateManualBackup}
              disabled={!currentMarkdown.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:border-zinc-400 hover:text-zinc-950 rounded-lg transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>备份当前</span>
            </button>

            <button
              type="button"
              data-testid="restore-latest-backup-btn"
              disabled={!latestSnapshot}
              onClick={() => {
                if (latestSnapshot) {
                  onRestore(latestSnapshot);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded-lg transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>恢复最近备份</span>
            </button>
          </div>
        </div>

        {/* Snapshots timeline list */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll divide-y divide-zinc-100">
          {snapshots.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-zinc-400">
              编辑器会在输入停顿、刷新页面前、清空画布前自动生成安全快照，最多保留 15 个版本。
            </div>
          ) : (
            snapshots.map((snap, idx) => {
              const sameAsCurrent = snap.markdown.trim() === currentMarkdown.trim();
              const excerpt = snap.markdown
                .replace(/^#+\s+/gm, '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 72);
              return (
                <div
                  key={snap.id}
                  data-testid={`backup-item-${idx}`}
                  className="px-6 py-3.5 hover:bg-zinc-50/70 transition-colors flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-zinc-900 truncate max-w-[280px]">
                        {snap.titlePreview}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {formatBackupReason(snap.reason)}
                      </span>
                      {sameAsCurrent && (
                        <span className="text-[11px] text-emerald-700 font-medium">当前版本</span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1 line-clamp-1 font-code">
                      {excerpt || '（空白内容）'}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px] text-zinc-400 tabular-nums">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span>{formatBackupTime(snap.savedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{snap.charCount.toLocaleString('zh-CN')} 字</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onRestore(snap);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-900 hover:text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      恢复此版本
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBackup(snap.id)}
                      aria-label={`删除备份 ${snap.titlePreview}`}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
