import { ArticleMeta } from '../types/editor';
import { extractTitleFromMarkdown } from './wechatRenderer';

export interface ParsedMarkdownImport {
  markdown: string;
  extractedMeta: Partial<ArticleMeta>;
  hadFrontmatter: boolean;
}

const SUPPORTED_EXTENSIONS = /\.(md|markdown|mdown|mkd|txt)$/i;

export function isSupportedMarkdownFile(fileName: string, mimeType = ''): boolean {
  if (SUPPORTED_EXTENSIONS.test(fileName.trim())) return true;
  if (mimeType === 'text/markdown' || mimeType === 'text/x-markdown') return true;
  return false;
}

function stripQuotes(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Cleans BOM/line endings, strips optional YAML frontmatter (Obsidian/Typora/Hexo/Notion),
 * and extracts title/author/account/date metadata if present.
 */
export function parseImportedMarkdown(
  rawContent: string,
  fileName = ''
): ParsedMarkdownImport {
  const normalized = rawContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const extractedMeta: Partial<ArticleMeta> = {};
  let body = normalized;
  let hadFrontmatter = false;

  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (fmMatch) {
    hadFrontmatter = true;
    const fmBlock = fmMatch[1];
    body = normalized.slice(fmMatch[0].length).replace(/^\n+/, '');

    for (const line of fmBlock.split('\n')) {
      const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (!kv) continue;
      const key = kv[1].toLowerCase();
      const value = stripQuotes(kv[2]);
      if (!value) continue;

      if (key === 'title') extractedMeta.title = value;
      else if (key === 'author') extractedMeta.author = value;
      else if (key === 'account' || key === 'accountname' || key === 'wechat') {
        extractedMeta.accountName = value;
      } else if (key === 'date' || key === 'publishdate') {
        const dateOnly = value.match(/^(\d{4}-\d{2}-\d{2})/);
        extractedMeta.publishDate = dateOnly ? dateOnly[1] : value;
      }
    }
  }

  // Fallback title: first H1 heading in Markdown, then file name without extension
  if (!extractedMeta.title) {
    const h1Title = extractTitleFromMarkdown(body);
    if (h1Title) {
      extractedMeta.title = h1Title;
    } else if (fileName.trim()) {
      extractedMeta.title = fileName.trim().replace(SUPPORTED_EXTENSIONS, '');
    }
  }

  return {
    markdown: body,
    extractedMeta,
    hadFrontmatter,
  };
}
