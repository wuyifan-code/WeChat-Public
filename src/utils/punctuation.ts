/**
 * Converts half-width ASCII punctuation adjacent to Chinese characters into full-width
 * CJK punctuation while strictly preserving inline code (`...`), Markdown links (`[..](..)`),
 * and raw URLs.
 */
export function normalizeChinesePunctuation(text: string): string {
  const segments = text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/\S+)/g);
  return segments
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg;
      let s = seg;
      s = s.replace(/\(([^()]*[\u4e00-\u9fa5][^()]*)\)/g, '（$1）');
      s = s.replace(/([\u4e00-\u9fa5）》」』”]),/g, '$1，');
      s = s.replace(/,([\u4e00-\u9fa5（《「『“])/g, '，$1');
      s = s.replace(/([\u4e00-\u9fa5）》」』”])\.(?!\d)/g, '$1。');
      s = s.replace(/([\u4e00-\u9fa5）》」』”]):/g, '$1：');
      s = s.replace(/([\u4e00-\u9fa5）》」』”]);/g, '$1；');
      s = s.replace(/([\u4e00-\u9fa5）》」』”])\?/g, '$1？');
      s = s.replace(/([\u4e00-\u9fa5）》」』”])!/g, '$1！');
      return s;
    })
    .join('');
}

/**
 * Normalizes half-width Chinese punctuation across a full Markdown document
 * while skipping fenced code blocks, callout directives, and HTML comments.
 */
export function normalizeMarkdownPunctuation(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inCodeFence = false;
  let inComment = false;

  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('```')) {
        inCodeFence = !inCodeFence;
        return line;
      }
      if (inCodeFence) return line;

      if (trimmed.startsWith('<!--')) {
        if (!trimmed.includes('-->')) inComment = true;
        return line;
      }
      if (inComment) {
        if (trimmed.includes('-->')) inComment = false;
        return line;
      }

      if (/^:::/.test(trimmed) || /^\|[\s:-]+\|/.test(trimmed)) {
        return line;
      }

      return normalizeChinesePunctuation(line);
    })
    .join('\n');
}
