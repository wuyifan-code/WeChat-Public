import { getThemeById } from '../data/themes';
import { ArticleStats, FontFamilyPreset, ParagraphGapPreset, RenderResult, TypographySettings, WeChatTheme } from '../types/editor';

const FONT_STACKS: Record<FontFamilyPreset, string> = {
  sans: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif",
  serif: "'Noto Serif SC', 'Songti SC', 'STSong', 'Source Han Serif CN', Georgia, serif",
  mixed: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
};

const HEADING_SERIF_STACK = "'Noto Serif SC', 'Songti SC', 'STSong', Georgia, serif";

const PARAGRAPH_MARGINS: Record<ParagraphGapPreset, string> = {
  compact: '0 0 12px 0',
  normal: '0 0 18px 0',
  relaxed: '0 0 24px 0',
};

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed.replace(/"/g, '&quot;');
  }
  return '';
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(7, 193, 96, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function highlightCodeLine(line: string): string {
  const escaped = escapeHtml(line);
  if (/^\s*(\/\/|#|--)/.test(line)) {
    return `<span style="color: #7D8590; font-style: italic;">${escaped}</span>`;
  }

  // Tokenize strings, keywords, and numbers safely without double-replacing tags
  const tokenRegex =
    /(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|`[^`]*?`)|\b(const|let|var|function|return|export|import|from|if|else|for|while|async|await|type|interface|class|new|true|false|null|undefined|void|def|print|SELECT|FROM|WHERE)\b|\b(\d+(?:\.\d+)?)\b/g;

  return escaped.replace(tokenRegex, (match, strToken, kwToken, numToken) => {
    if (strToken) {
      return `<span style="color: #A5D6FF;">${strToken}</span>`;
    }
    if (kwToken) {
      return `<span style="color: #FF7B72;">${kwToken}</span>`;
    }
    if (numToken) {
      return `<span style="color: #79C0FF;">${numToken}</span>`;
    }
    return match;
  });
}

function renderHeading(
  level: number,
  innerHtml: string,
  h2Index: number,
  theme: WeChatTheme,
  accent: string,
  fontFamily: FontFamilyPreset
): string {
  const headingFont =
    fontFamily === 'serif' || fontFamily === 'mixed'
      ? HEADING_SERIF_STACK
      : FONT_STACKS.sans;

  if (level === 1) {
    return `<h1 style="margin: 8px 0 22px 0; padding: 0; font-family: ${headingFont}; font-size: 22px; font-weight: 700; line-height: 1.4; color: ${theme.textColor}; letter-spacing: 0.4px;">${innerHtml}</h1>`;
  }

  if (level === 2) {
    const numLabel = String(h2Index).padStart(2, '0');
    switch (theme.headingStyle) {
      case 'editorial-center':
        return `<section style="margin: 32px 0 18px 0; text-align: center;"><h2 style="display: inline-block; margin: 0; padding: 0 12px 8px 12px; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-bottom: 1px solid ${accent}; letter-spacing: 1px;">${innerHtml}</h2></section>`;
      case 'minimal-dot':
        return `<h2 style="margin: 30px 0 16px 0; padding: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor};"><span style="display: inline-block; width: 7px; height: 7px; border-radius: 9999px; background-color: ${accent}; margin-right: 9px; vertical-align: middle; margin-top: -2px;"></span><span style="vertical-align: middle;">${innerHtml}</span></h2>`;
      case 'pill-bar':
        return `<section style="margin: 30px 0 16px 0;"><h2 style="display: inline-block; margin: 0; padding: 5px 14px; font-family: ${headingFont}; font-size: 17px; font-weight: 700; line-height: 1.4; color: ${accent}; background-color: ${hexToRgba(accent, 0.08)}; border-radius: 6px; letter-spacing: 0.6px;">${innerHtml}</h2></section>`;
      case 'numbered-block':
        return `<section style="margin: 32px 0 16px 0; padding-bottom: 8px; border-bottom: 1px solid ${hexToRgba(accent, 0.18)};"><span style="display: inline-block; margin-right: 10px; padding: 1px 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; font-weight: 700; color: #FFFFFF; background-color: ${accent}; border-radius: 3px; vertical-align: middle;">${numLabel}</span><h2 style="display: inline; margin: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; vertical-align: middle;">${innerHtml}</h2></section>`;
      case 'noir-frame':
        return `<section style="margin: 32px 0 18px 0; padding: 10px 0; border-top: 2px solid ${theme.textColor}; border-bottom: 1px solid #E4E4E7;"><h2 style="margin: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.4; color: ${theme.textColor}; letter-spacing: 0.8px;"><span style="color: ${accent}; margin-right: 8px;">${numLabel}</span>${innerHtml}</h2></section>`;
      case 'left-bar':
        return `<h2 style="margin: 30px 0 16px 0; padding: 2px 0 2px 11px; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-left: 3px solid ${accent}; letter-spacing: 0.4px;">${innerHtml}</h2>`;
      case 'underline':
      default:
        return `<section style="margin: 30px 0 16px 0;"><h2 style="display: inline-block; margin: 0; padding: 0 0 6px 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-bottom: 2px solid ${accent}; letter-spacing: 0.4px;">${innerHtml}</h2></section>`;
    }
  }

  if (level === 3) {
    return `<h3 style="margin: 24px 0 12px 0; padding: 0; font-family: ${headingFont}; font-size: 16px; font-weight: 700; line-height: 1.45; color: ${accent}; letter-spacing: 0.3px;">${innerHtml}</h3>`;
  }

  return `<h4 style="margin: 20px 0 10px 0; padding: 0; font-family: ${headingFont}; font-size: 15px; font-weight: 700; line-height: 1.5; color: ${theme.textColor};">${innerHtml}</h4>`;
}

export function renderMarkdownToWeChatHtml(
  markdown: string,
  settings: TypographySettings
): RenderResult {
  const baseTheme = getThemeById(settings.themeId);
  const textColor = settings.textColor || baseTheme.textColor;
  const theme: WeChatTheme = {
    ...baseTheme,
    textColor,
    headingStyle: settings.headingStyle || baseTheme.headingStyle,
    quoteBg: settings.quoteBg || baseTheme.quoteBg,
    quoteBorder: settings.quoteBorder || baseTheme.quoteBorder,
  };
  const accent = settings.accentColor || theme.defaultAccent;
  const paperBg = settings.paperBg && settings.paperBg.toUpperCase() !== '#FFFFFF' ? settings.paperBg : '';
  const sidePadding = Math.max(0, Math.min(36, Number.isFinite(settings.sidePadding) ? settings.sidePadding : 12));
  const bodyFont = FONT_STACKS[settings.fontFamily] || FONT_STACKS.sans;
  const paragraphMargin = PARAGRAPH_MARGINS[settings.paragraphGap] || PARAGRAPH_MARGINS.normal;
  const indentRule = settings.firstLineIndent ? 'text-indent: 2em; ' : '';

  const footnotes: Array<{ index: number; label: string; url: string }> = [];
  const footnoteByUrl = new Map<string, number>();
  let imageCount = 0;
  let linkCount = 0;

  const formatInline = (raw: string): string => {
    const codeSlots: string[] = [];
    // Extract inline code first so markdown inside backticks isn't transformed
    let processed = raw.replace(/`([^`]+)`/g, (_m, codeContent: string) => {
      const idx = codeSlots.length;
      codeSlots.push(
        `<code style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.88em; padding: 2px 5px; margin: 0 2px; border-radius: 4px; background-color: ${hexToRgba(accent, 0.09)}; color: ${accent};">${escapeHtml(codeContent)}</code>`
      );
      return `\u0000CODE${idx}\u0000`;
    });

    const linkSlots: string[] = [];
    // Extract inline links before escaping HTML
    processed = processed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, rawUrl: string) => {
      const safeUrl = sanitizeUrl(rawUrl);
      const safeLabel = escapeHtml(label);
      if (!safeUrl) {
        return safeLabel;
      }
      linkCount += 1;
      const idx = linkSlots.length;
      if (settings.convertLinksToFootnotes) {
        let fnIndex = footnoteByUrl.get(safeUrl);
        if (!fnIndex) {
          fnIndex = footnotes.length + 1;
          footnoteByUrl.set(safeUrl, fnIndex);
          footnotes.push({ index: fnIndex, label: label.trim(), url: safeUrl });
        }
        linkSlots.push(
          `<span style="color: ${accent}; border-bottom: 1px solid ${hexToRgba(accent, 0.45)}; padding-bottom: 1px;">${safeLabel}</span><sup style="color: ${accent}; font-size: 11px; font-weight: 600; margin-left: 2px;">[${fnIndex}]</sup>`
        );
      } else {
        linkSlots.push(
          `<a href="${safeUrl}" style="color: ${accent}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(accent, 0.45)}; padding-bottom: 1px;">${safeLabel}</a>`
        );
      }
      return `\u0000LINK${idx}\u0000`;
    });

    processed = escapeHtml(processed);

    // Bold + Italic
    processed = processed.replace(
      /\*\*\*([^*]+)\*\*\*/g,
      `<strong style="font-weight: 700; color: ${theme.textColor};"><em style="font-style: italic;">$1</em></strong>`
    );
    // Bold
    processed = processed.replace(
      /\*\*([^*]+)\*\*/g,
      `<strong style="font-weight: 700; color: ${accent};">$1</strong>`
    );
    // Italic
    processed = processed.replace(
      /(?<!\*)\*([^*]+)\*(?!\*)/g,
      `<em style="font-style: italic; color: ${theme.mutedColor};">$1</em>`
    );
    // Strikethrough
    processed = processed.replace(
      /~~([^~]+)~~/g,
      `<del style="text-decoration: line-through; color: ${theme.mutedColor};">$1</del>`
    );
    // Highlight ==text==
    processed = processed.replace(
      /==([^=]+)==/g,
      `<span style="background-color: ${hexToRgba(accent, 0.16)}; padding: 1px 4px; border-radius: 3px; color: ${theme.textColor};">$1</span>`
    );

    // Restore link & inline code tokens
    processed = processed.replace(/\u0000LINK(\d+)\u0000/g, (_m, i: string) => linkSlots[Number(i)] ?? '');
    processed = processed.replace(/\u0000CODE(\d+)\u0000/g, (_m, i: string) => codeSlots[Number(i)] ?? '');

    return processed;
  };

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let h2Counter = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced Code Block
    const fenceMatch = trimmed.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;

      const highlightedBody = codeLines.map((cl) => highlightCodeLine(cl)).join('\n');
      const headerHtml = settings.macCodeHeader
        ? `<section style="padding: 9px 14px 6px 14px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.06);"><span><span style="display: inline-block; width: 9px; height: 9px; border-radius: 9999px; background-color: #FF5F56; margin-right: 6px;"></span><span style="display: inline-block; width: 9px; height: 9px; border-radius: 9999px; background-color: #FFBD2E; margin-right: 6px;"></span><span style="display: inline-block; width: 9px; height: 9px; border-radius: 9999px; background-color: #27C93F;"></span></span>${
            lang
              ? `<span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #8B949E; letter-spacing: 0.4px;">${escapeHtml(lang)}</span>`
              : ''
          }</section>`
        : '';

      blocks.push(
        `<section style="margin: 20px 0; border-radius: 8px; overflow: hidden; background-color: ${theme.codeBg};">${headerHtml}<pre style="margin: 0; padding: 14px 16px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.65; color: ${theme.codeText}; white-space: pre;"><code>${highlightedBody}</code></pre></section>`
      );
      continue;
    }

    // Horizontal Rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        `<section style="margin: 28px 0; text-align: center;"><span style="display: inline-block; width: 64px; height: 1px; background-color: ${hexToRgba(accent, 0.35)}; vertical-align: middle;"></span><span style="display: inline-block; width: 5px; height: 5px; border-radius: 9999px; background-color: ${accent}; margin: 0 10px; vertical-align: middle;"></span><span style="display: inline-block; width: 64px; height: 1px; background-color: ${hexToRgba(accent, 0.35)}; vertical-align: middle;"></span></section>`
      );
      i += 1;
      continue;
    }

    // Standalone Image ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1].trim();
      const safeUrl = sanitizeUrl(imgMatch[2]);
      if (safeUrl) {
        imageCount += 1;
        const captionHtml =
          settings.showImageCaptions && alt
            ? `<figcaption style="margin-top: 8px; font-size: 12px; line-height: 1.5; color: ${theme.mutedColor}; text-align: center;">${escapeHtml(alt)}</figcaption>`
            : '';
        blocks.push(
          `<figure style="margin: 22px 0; padding: 0; text-align: center;"><img src="${safeUrl}" alt="${escapeHtml(alt)}" style="display: block; max-width: 100%; height: auto; margin: 0 auto; border-radius: 8px;" />${captionHtml}</figure>`
        );
      }
      i += 1;
      continue;
    }

    // ATX Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      if (level === 1 && settings.stripLeadingH1 && blocks.length === 0) {
        i += 1;
        continue;
      }
      if (level === 2) h2Counter += 1;
      const content = formatInline(headingMatch[2].trim());
      blocks.push(renderHeading(level, content, h2Counter, theme, accent, settings.fontFamily));
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const quoteHtml = quoteLines
        .filter((ql) => ql.trim().length > 0)
        .map(
          (ql) =>
            `<p style="margin: 0 0 6px 0; font-size: ${Math.max(13, settings.fontSize - 1)}px; line-height: ${settings.lineHeight}; letter-spacing: ${settings.letterSpacing}px; color: ${theme.mutedColor};">${formatInline(ql)}</p>`
        )
        .join('')
        .replace(/margin: 0 0 6px 0;(?![\s\S]*margin: 0 0 6px 0;)/, 'margin: 0;');

      blocks.push(
        `<blockquote style="margin: 20px 0; padding: 14px 18px; background-color: ${theme.quoteBg}; border: 1px solid ${theme.quoteBorder}; border-radius: 8px;"><span style="display: block; font-family: Georgia, serif; font-size: 24px; line-height: 1; color: ${hexToRgba(accent, 0.55)}; margin-bottom: 4px;">&ldquo;</span>${quoteHtml}</blockquote>`
      );
      continue;
    }

    // GFM Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(lines[i + 1].trim())
    ) {
      const parseRow = (rowStr: string): string[] =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // Skip header and separator row
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }

      const theadCells = headers
        .map(
          (h) =>
            `<th style="padding: 9px 12px; text-align: left; font-weight: 600; font-size: 13px; color: ${theme.textColor}; background-color: ${theme.tableHeaderBg}; border: 1px solid #E5E7EB;">${formatInline(h)}</th>`
        )
        .join('');

      const tbodyRows = rows
        .map((row, rowIdx) => {
          const rowBg = rowIdx % 2 === 1 ? '#FAFAFA' : '#FFFFFF';
          const cells = headers
            .map((_, colIdx) => {
              const cellText = row[colIdx] ?? '';
              return `<td style="padding: 9px 12px; font-size: 13px; line-height: 1.6; color: ${theme.textColor}; background-color: ${rowBg}; border: 1px solid #E5E7EB;">${formatInline(cellText)}</td>`;
            })
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');

      blocks.push(
        `<section style="margin: 20px 0; overflow-x: auto;"><table style="width: 100%; border-collapse: collapse; border-spacing: 0;"><thead><tr>${theadCells}</tr></thead><tbody>${tbodyRows}</tbody></table></section>`
      );
      continue;
    }

    // Unordered List
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      const listHtml = items
        .map(
          (item) =>
            `<li style="margin: 0 0 8px 0; padding: 0; list-style: none; font-size: ${settings.fontSize}px; line-height: ${settings.lineHeight}; letter-spacing: ${settings.letterSpacing}px; color: ${theme.textColor};"><span style="color: ${accent}; font-weight: 700; margin-right: 8px;">&bull;</span><span>${formatInline(item)}</span></li>`
        )
        .join('');
      blocks.push(`<ul style="margin: 14px 0 18px 0; padding: 0;">${listHtml}</ul>`);
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      const listHtml = items
        .map(
          (item, idx) =>
            `<li style="margin: 0 0 8px 0; padding: 0; list-style: none; font-size: ${settings.fontSize}px; line-height: ${settings.lineHeight}; letter-spacing: ${settings.letterSpacing}px; color: ${theme.textColor};"><span style="color: ${accent}; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin-right: 8px;">${idx + 1}.</span><span>${formatInline(item)}</span></li>`
        )
        .join('');
      blocks.push(`<ol style="margin: 14px 0 18px 0; padding: 0;">${listHtml}</ol>`);
      continue;
    }

    // Paragraph (combine consecutive plain text lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|```|>|[-*+]\s+|\d+\.\s+|!\[[^\]]*\]\([^)]+\)$|(-{3,}|\*{3,}|_{3,})$|\|)/.test(
        lines[i].trim()
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    const paraContent = formatInline(paraLines.join(' '));
    blocks.push(
      `<p style="margin: ${paragraphMargin}; ${indentRule}font-size: ${settings.fontSize}px; line-height: ${settings.lineHeight}; letter-spacing: ${settings.letterSpacing}px; color: ${theme.textColor}; text-align: ${settings.textAlign}; word-break: break-word;">${paraContent}</p>`
    );
  }

  // Append WeChat-friendly Footnotes Reference Appendix
  if (settings.convertLinksToFootnotes && footnotes.length > 0) {
    const fnItems = footnotes
      .map(
        (fn) =>
          `<p style="margin: 0 0 6px 0; font-size: 12px; line-height: 1.6; color: ${theme.mutedColor}; word-break: break-all;"><span style="color: ${accent}; font-weight: 600; margin-right: 6px;">[${fn.index}]</span><span style="color: ${theme.textColor}; margin-right: 6px;">${escapeHtml(fn.label)}:</span><span>${escapeHtml(fn.url)}</span></p>`
      )
      .join('');

    blocks.push(
      `<section style="margin: 32px 0 8px 0; padding-top: 16px; border-top: 1px solid #E5E7EB;"><p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; color: ${theme.textColor}; letter-spacing: 0.4px;">参考链接</p>${fnItems}</section>`
    );
  }

  const paperBgRule = paperBg ? `background-color: ${paperBg}; ` : '';
  const rootHtml = `<section data-role="wechat-article" style="${paperBgRule}font-family: ${bodyFont}; font-size: ${settings.fontSize}px; line-height: ${settings.lineHeight}; color: ${theme.textColor}; letter-spacing: ${settings.letterSpacing}px; padding: ${paperBg ? '16px' : '4px'} ${sidePadding}px; box-sizing: border-box;">${blocks.join('')}</section>`;

  return {
    html: rootHtml,
    footnotes,
    imageCount,
    linkCount,
  };
}

export function computeArticleStats(markdown: string): ArticleStats {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const imageMatches = markdown.match(/!\[[^\]]*\]\([^)]+\)/g) ?? [];
  const allLinks = markdown.match(/(?<!!)\[[^\]]+\]\([^)]+\)/g) ?? [];
  const headings = markdown.match(/^#{1,4}\s+.+$/gm) ?? [];

  // Strip Markdown syntax tokens for readable text counting
  const plainText = withoutCode
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`~=|_-]/g, ' ');

  const cjkMatches = plainText.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? [];
  const latinMatches = plainText.match(/[A-Za-z0-9]+/g) ?? [];
  const cjkChars = cjkMatches.length;
  const latinWords = latinMatches.length;
  const totalChars = cjkChars + latinWords;

  // Average Chinese reading speed ~420 chars/min
  const readingMinutes = totalChars === 0 ? 0 : Math.max(1, Math.ceil(totalChars / 420));

  return {
    cjkChars,
    latinWords,
    totalChars,
    readingMinutes,
    imageCount: imageMatches.length,
    linkCount: allLinks.length,
    headingCount: headings.length,
  };
}

export function extractTitleFromMarkdown(markdown: string): string {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : '';
}
