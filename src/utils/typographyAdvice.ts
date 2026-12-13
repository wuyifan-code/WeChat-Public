export type TypographyIssueType =
  | 'long-paragraph'
  | 'missing-punctuation'
  | 'missing-subheadings';

export interface TypographyAdviceItem {
  id: string;
  type: TypographyIssueType;
  severity: 'warn' | 'tip';
  shortLabel: string;
  detail: string;
  lineNumber?: number;
  startOffset?: number;
  endOffset?: number;
  excerpt?: string;
}

export interface TypographyAdviceReport {
  issues: TypographyAdviceItem[];
  paragraphCount: number;
  avgParagraphLength: number;
  longestParagraphLength: number;
  longParagraphCount: number;
  punctuationIssueCount: number;
  summaryText: string;
}

export interface TypographyAdviceOptions {
  longParagraphThreshold?: number;
  endPunctuationMinLength?: number;
  unpunctuatedRunThreshold?: number;
  subheadingMinTotalChars?: number;
}

const DEFAULT_OPTIONS: Required<TypographyAdviceOptions> = {
  longParagraphThreshold: 160,
  endPunctuationMinLength: 25,
  unpunctuatedRunThreshold: 45,
  subheadingMinTotalChars: 500,
};

const VALID_END_PUNCTUATION_RE = /[。！？…!?.;；:：”’"」』》）)\]]$/;
const ANY_PAUSE_PUNCTUATION_RE = /[，。、；：！？…—,.!?;:()（）《》「」『』“”‘’"'—–\-\/\s]/;

interface ParsedParagraph {
  lineNumber: number;
  startOffset: number;
  endOffset: number;
  plainText: string;
}

/**
 * Strip inline Markdown markers while preserving visible text length for mobile reading estimation.
 */
function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Measure the longest continuous stretch without pause or sentence punctuation.
 * Ignores whitespace-delimited English words only when separated by normal spaces;
 * catches long Chinese/unspaced runs without commas or periods.
 */
function longestUnpunctuatedRun(text: string): number {
  let maxRun = 0;
  let currentRun = 0;

  for (const ch of text) {
    if (ANY_PAUSE_PUNCTUATION_RE.test(ch)) {
      if (currentRun > maxRun) maxRun = currentRun;
      currentRun = 0;
    } else {
      currentRun += 1;
    }
  }
  if (currentRun > maxRun) maxRun = currentRun;
  return maxRun;
}

function makeExcerpt(text: string, maxLen = 28): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen)}…`;
}

function isSkippableBlockLine(trimmed: string): boolean {
  if (!trimmed) return true;
  if (/^#{1,6}\s+/.test(trimmed)) return true;
  if (/^:::/.test(trimmed)) return true;
  if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return true;
  if (/^!\[.*\]\(.*\)$/.test(trimmed)) return true;
  if (/^!\[\[.*\]\]$/.test(trimmed)) return true;
  if (/^\|.*\|$/.test(trimmed)) return true;
  if (/^([-*+]|\d+[.)])\s+/.test(trimmed)) return true;
  return false;
}

/**
 * Analyze Markdown text using deterministic reading statistics tailored for WeChat mobile reading.
 */
export function analyzeTypographyAdvice(
  markdown: string,
  options?: TypographyAdviceOptions
): TypographyAdviceReport {
  const cfg = { ...DEFAULT_OPTIONS, ...options };
  const normalized = markdown.replace(/\r\n/g, '\n');

  if (!normalized.trim()) {
    return {
      issues: [],
      paragraphCount: 0,
      avgParagraphLength: 0,
      longestParagraphLength: 0,
      longParagraphCount: 0,
      punctuationIssueCount: 0,
      summaryText: '',
    };
  }

  const lines = normalized.split('\n');
  const paragraphs: ParsedParagraph[] = [];
  let inCodeFence = false;
  let inComment = false;
  let subheadingCount = 0;

  let offset = 0;
  let bufferLines: string[] = [];
  let bufferStartLine = 0;
  let bufferStartOffset = 0;
  let bufferEndOffset = 0;

  const flushParagraph = () => {
    if (bufferLines.length === 0) return;
    const joined = bufferLines.join(' ').trim();
    const plainText = stripInlineMarkdown(joined);
    if (plainText.length > 0) {
      paragraphs.push({
        lineNumber: bufferStartLine,
        startOffset: bufferStartOffset,
        endOffset: bufferEndOffset,
        plainText,
      });
    }
    bufferLines = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = offset;
    const lineEnd = offset + line.length;
    offset = lineEnd + 1; // +1 for '\n'

    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      flushParagraph();
      inCodeFence = !inCodeFence;
      continue;
    }

    if (inCodeFence) {
      continue;
    }

    if (trimmed.startsWith('<!--')) {
      flushParagraph();
      if (!trimmed.includes('-->')) inComment = true;
      continue;
    }
    if (inComment) {
      if (trimmed.includes('-->')) inComment = false;
      continue;
    }

    if (/^#{2,4}\s+/.test(trimmed)) {
      subheadingCount += 1;
      flushParagraph();
      continue;
    }

    // Handle blockquotes by unwrapping leading '>' markers
    const isQuote = /^>\s*/.test(trimmed);
    const unwrapped = isQuote ? trimmed.replace(/^>\s*/, '').trim() : trimmed;

    if (!unwrapped || (!isQuote && isSkippableBlockLine(trimmed))) {
      flushParagraph();
      continue;
    }

    if (bufferLines.length === 0) {
      bufferStartLine = i + 1;
      bufferStartOffset = lineStart;
    }
    bufferLines.push(unwrapped);
    bufferEndOffset = lineEnd;
  }
  flushParagraph();

  const issues: TypographyAdviceItem[] = [];
  let totalProseChars = 0;
  let longestParagraphLength = 0;
  let longParagraphCount = 0;
  let punctuationIssueCount = 0;

  for (const para of paragraphs) {
    const len = para.plainText.length;
    totalProseChars += len;
    if (len > longestParagraphLength) {
      longestParagraphLength = len;
    }

    // 1. Check overly long paragraphs for WeChat 375px mobile viewport
    if (len > cfg.longParagraphThreshold) {
      longParagraphCount += 1;
      issues.push({
        id: `long-paragraph-L${para.lineNumber}`,
        type: 'long-paragraph',
        severity: 'warn',
        shortLabel: `第 ${para.lineNumber} 行段落过长（${len} 字）`,
        detail: `移动端每行约 20 字，当前段落在手机屏将超过 ${Math.ceil(len / 20)} 行，建议在语义转折处拆分为 2–3 个短段。`,
        lineNumber: para.lineNumber,
        startOffset: para.startOffset,
        endOffset: para.endOffset,
        excerpt: makeExcerpt(para.plainText),
      });
    }

    // 2. Check missing sentence-ending punctuation or dense unpunctuated runs
    const maxRun = longestUnpunctuatedRun(para.plainText);
    const missingEnd =
      len >= cfg.endPunctuationMinLength && !VALID_END_PUNCTUATION_RE.test(para.plainText);
    const denseUnpunctuated = maxRun >= cfg.unpunctuatedRunThreshold;

    if (denseUnpunctuated || missingEnd) {
      punctuationIssueCount += 1;
      const shortLabel = denseUnpunctuated
        ? `第 ${para.lineNumber} 行连续 ${maxRun} 字缺少停顿标点`
        : `第 ${para.lineNumber} 行缺少句末标点`;
      const detail = denseUnpunctuated
        ? '连续长句缺少逗号或句号停顿容易造成阅读疲劳，建议补充标点断句。'
        : '正文段落结尾缺少句号、问号或感叹号等收束标点，建议补全以保持行文完整。';

      issues.push({
        id: `missing-punctuation-L${para.lineNumber}`,
        type: 'missing-punctuation',
        severity: 'warn',
        shortLabel,
        detail,
        lineNumber: para.lineNumber,
        startOffset: para.startOffset,
        endOffset: para.endOffset,
        excerpt: makeExcerpt(para.plainText),
      });
    }
  }

  // 3. Check missing subheadings in long prose articles
  if (totalProseChars >= cfg.subheadingMinTotalChars && subheadingCount === 0) {
    issues.push({
      id: 'missing-subheadings',
      type: 'missing-subheadings',
      severity: 'tip',
      shortLabel: `全文 ${totalProseChars} 字缺少小标题分段`,
      detail: '超过 500 字的公众号文章建议每隔 300–400 字插入一个二级标题（##），帮助读者快速扫读。',
    });
  }

  const paragraphCount = paragraphs.length;
  const avgParagraphLength = paragraphCount > 0 ? Math.round(totalProseChars / paragraphCount) : 0;

  let summaryText = '';
  if (paragraphCount > 0) {
    if (issues.length === 0) {
      summaryText = '排版节奏良好';
    } else if (longParagraphCount > 0 && punctuationIssueCount > 0) {
      summaryText = `${longParagraphCount} 处段落过长 · ${punctuationIssueCount} 处缺少标点`;
    } else if (longParagraphCount > 0) {
      summaryText = `${longParagraphCount} 处段落过长（最长 ${longestParagraphLength} 字），建议分段`;
    } else if (punctuationIssueCount > 0) {
      summaryText = `${punctuationIssueCount} 处缺乏必要标点或停顿，建议断句`;
    } else {
      summaryText = '长文缺少小标题，建议插入 ## 分节';
    }
  }

  return {
    issues,
    paragraphCount,
    avgParagraphLength,
    longestParagraphLength,
    longParagraphCount,
    punctuationIssueCount,
    summaryText,
  };
}
