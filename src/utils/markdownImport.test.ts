import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupportedMarkdownFile, parseImportedMarkdown } from './markdownImport';

test('validates supported Markdown file extensions and rejects binary files', () => {
  assert.equal(isSupportedMarkdownFile('essay.md'), true);
  assert.equal(isSupportedMarkdownFile('notes.MARKDOWN'), true);
  assert.equal(isSupportedMarkdownFile('draft.txt'), true);
  assert.equal(isSupportedMarkdownFile('report.pdf', 'application/pdf'), false);
  assert.equal(isSupportedMarkdownFile('article.docx'), false);
});

test('strips YAML frontmatter and extracts title, author, account, and date', () => {
  const raw = [
    '\uFEFF---',
    'title: "深度写作的节奏"',
    'author: 林书禾',
    'account: 纸上风物志',
    'date: 2026-11-22 10:30:00',
    '---',
    '',
    '## 一、正文开始',
    '',
    '这是导入后的第一段正文。',
  ].join('\r\n');

  const parsed = parseImportedMarkdown(raw, 'backup.md');
  assert.equal(parsed.hadFrontmatter, true);
  assert.equal(parsed.extractedMeta.title, '深度写作的节奏');
  assert.equal(parsed.extractedMeta.author, '林书禾');
  assert.equal(parsed.extractedMeta.accountName, '纸上风物志');
  assert.equal(parsed.extractedMeta.publishDate, '2026-11-22');
  assert.equal(parsed.markdown.startsWith('## 一、正文开始'), true);
  assert.equal(parsed.markdown.includes('---'), false);
});

test('falls back to H1 heading or file name when frontmatter is absent', () => {
  const withH1 = parseImportedMarkdown('# 从一级标题提取的题目\n\n正文内容', 'untitled.md');
  assert.equal(withH1.hadFrontmatter, false);
  assert.equal(withH1.extractedMeta.title, '从一级标题提取的题目');

  const withoutH1 = parseImportedMarkdown('直接开始的纯正文段落。', '周报总结_11月.md');
  assert.equal(withoutH1.extractedMeta.title, '周报总结_11月');
});
