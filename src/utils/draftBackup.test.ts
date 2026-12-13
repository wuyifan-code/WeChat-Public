import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from '../data/themes';
import {
  buildBackupTitlePreview,
  createBackupSnapshot,
  findRecoverableBackup,
  formatBackupTime,
  mergeBackupSnapshots,
  shouldRecordBackup,
} from './draftBackup.ts';

const SAMPLE_META = {
  title: '备份测试文章',
  author: '林书禾',
  accountName: '墨简周刊',
  publishDate: '2026-11-24',
};

test('merges IndexedDB and localStorage snapshots newest-first and deduplicates identical content', () => {
  const s1 = createBackupSnapshot('# 草稿一\n\n内容一。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'auto', 1000);
  const s2 = createBackupSnapshot('# 草稿一\n\n内容一。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'before-unload', 2000);
  const s3 = createBackupSnapshot('# 草稿二\n\n最新编辑内容。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'before-unload', 3000);

  const merged = mergeBackupSnapshots([s1, s3], [s2, s1], 10);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].savedAt, 3000);
  assert.equal(merged[1].savedAt, 2000);
});

test('shouldRecordBackup avoids duplicate noise and always captures safety checkpoints', () => {
  const latest = createBackupSnapshot('第一版正文。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'auto', 10_000);

  // Identical content -> skip
  assert.equal(shouldRecordBackup('第一版正文。', latest, 'auto', 20_000), false);
  // Empty content -> skip
  assert.equal(shouldRecordBackup('   \n  ', latest, 'before-clear', 20_000), false);
  // Small edit within auto interval -> skip
  assert.equal(shouldRecordBackup('第一版正文。补充', latest, 'auto', 12_000, 8000), false);
  // Small edit after auto interval -> record
  assert.equal(shouldRecordBackup('第一版正文。补充', latest, 'auto', 20_000, 8000), true);
  // Safety checkpoint (before-unload / before-clear) -> always record if content differs
  assert.equal(shouldRecordBackup('第一版正文。补充', latest, 'before-unload', 10_500, 8000), true);
});

test('findRecoverableBackup picks latest snapshot different from current editor content', () => {
  const newestSame = createBackupSnapshot('当前内容。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'auto', 3000);
  const previousEdited = createBackupSnapshot('上一次未保存的灵感草稿。', SAMPLE_META, DEFAULT_TYPOGRAPHY_SETTINGS, 'before-unload', 2000);

  const found = findRecoverableBackup([newestSame, previousEdited], '当前内容。');
  assert.ok(found);
  assert.equal(found.markdown, '上一次未保存的灵感草稿。');

  const none = findRecoverableBackup([newestSame], '当前内容。');
  assert.equal(none, null);
});

test('builds clean title preview fallback and Chinese relative timestamps', () => {
  const fromHeading = buildBackupTitlePreview('# 自动提取的标题\n\n正文', {
    ...SAMPLE_META,
    title: '旧的元信息标题',
  });
  assert.equal(fromHeading, '自动提取的标题');

  const fromBody = buildBackupTitlePreview('没有标题但有第一行正文内容', {
    ...SAMPLE_META,
    title: '',
  });
  assert.equal(fromBody, '没有标题但有第一行正文内容');

  const now = new Date('2026-11-24T15:30:00Z').getTime();
  assert.equal(formatBackupTime(now - 10_000, now), '刚刚');
  assert.equal(formatBackupTime(now - 5 * 60_000, now), '5 分钟前');
});
