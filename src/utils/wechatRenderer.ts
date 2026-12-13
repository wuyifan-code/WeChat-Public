import { getThemeById } from '../data/themes';
import {
  ArticleStats,
  FontFamilyPreset,
  ParagraphGapPreset,
  RenderResult,
  TypographySettings,
  WeChatComplianceAudit,
  WeChatTheme,
} from '../types/editor';
import { normalizeChinesePunctuation } from './punctuation';

const FONT_STACKS: Record<FontFamilyPreset, string> = {
  sans: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif",
  serif: "'Noto Serif SC', 'Songti SC', 'STSong', 'Source Han Serif CN', Georgia, serif",
  mixed: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
};

const HEADING_SERIF_STACK = "'Noto Serif SC', 'Songti SC', 'STSong', Georgia, serif";
const MONO_STACK = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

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

/**
 * Audits rendered HTML for WeChat Official Account Editor compatibility:
 * zero <div>, zero <style>, zero CSS variables, zero forbidden positioning.
 */
export function auditWechatHtml(html: string): WeChatComplianceAudit {
  const markupOnly = html
    .replace(/<pre[\s\S]*?<\/pre>/gi, '')
    .replace(/<code[\s\S]*?<\/code>/gi, '');
  const zeroDivs = !/<div[\s>]/i.test(markupOnly);
  const zeroStyleTags = !/<style[\s>]/i.test(markupOnly);
  const zeroCssVars = !/style="[^"]*var\(--/i.test(html);
  const noForbiddenPosition = !/style="[^"]*position\s*:\s*(fixed|absolute|sticky)/i.test(html);

  const issues: string[] = [];
  if (!zeroDivs) issues.push('检测到 <div> 标签');
  if (!zeroStyleTags) issues.push('检测到 <style> 标签');
  if (!zeroCssVars) issues.push('检测到 CSS 变量');
  if (!noForbiddenPosition) issues.push('检测到禁用定位属性');

  return {
    ok: issues.length === 0,
    issues,
    zeroDivs,
    zeroStyleTags,
    zeroCssVars,
  };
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
  numStr: string,
  autoNumber: boolean,
  theme: WeChatTheme,
  accent: string,
  fontFamily: FontFamilyPreset,
  fontSize: number
): string {
  const headingFont =
    fontFamily === 'serif' || fontFamily === 'mixed'
      ? HEADING_SERIF_STACK
      : FONT_STACKS.sans;
  const underlineColor = theme.underlineColor || hexToRgba(accent, 0.35);

  if (level === 1) {
    return `<h1 style="margin: 8px 0 22px 0; padding: 0; font-family: ${headingFont}; font-size: 22px; font-weight: 700; line-height: 1.4; color: ${theme.textColor}; letter-spacing: 0.4px;">${innerHtml}</h1>`;
  }

  if (level === 2) {
    const numPrefixSpan = autoNumber
      ? `<span style="font-family: ${MONO_STACK}; font-size: 13px; font-weight: 600; color: ${theme.mutedColor}; margin-right: 9px; vertical-align: middle;">${numStr}</span>`
      : '';

    switch (theme.headingStyle) {
      case 'serif-rule': {
        const topHr =
          h2Index > 1
            ? `<section style="border-top: 1px solid ${theme.quoteBorder}; margin: 0 0 22px 0; height: 0;"></section>`
            : '';
        return `<section style="margin: ${h2Index > 1 ? '28px' : '24px'} 0 14px 0;">${topHr}<h2 style="margin: 0; padding: 0; font-family: ${HEADING_SERIF_STACK}; font-size: ${fontSize + 6}px; font-weight: 700; line-height: 1.4; color: ${accent};">${numPrefixSpan}<span style="vertical-align: middle;">${innerHtml}</span></h2></section>`;
      }
      case 'clean-blue': {
        const badge = autoNumber
          ? `<span style="display: inline-block; font-family: ${MONO_STACK}; font-size: 12px; font-weight: 700; color: ${accent}; background-color: ${theme.quoteBg}; border: 1px solid ${theme.quoteBorder}; padding: 1px 6px; border-radius: 4px; margin-right: 8px; vertical-align: middle;">${numStr}</span>`
          : '';
        return `<section style="margin: 28px 0 14px 0;"><h2 style="margin: 0; padding: 0; font-family: ${headingFont}; font-size: ${fontSize + 3}px; font-weight: 700; line-height: 1.45; color: ${theme.textColor};">${badge}<span style="vertical-align: middle; border-bottom: 2px solid ${underlineColor}; padding-bottom: 2px;">${innerHtml}</span></h2></section>`;
      }
      case 'editorial-section': {
        const eyebrow = autoNumber
          ? `<p style="margin: 0 0 4px 0; font-family: ${MONO_STACK}; font-size: 11px; letter-spacing: 0.14em; color: ${accent}; font-weight: 600;">SECTION ${numStr}</p>`
          : '';
        return `<section style="margin: 32px 0 16px 0; padding-top: 4px;">${eyebrow}<h2 style="margin: 0; padding: 0; font-family: ${headingFont}; font-size: ${fontSize + 3}px; font-weight: 700; line-height: 1.45; color: ${theme.textColor};">${innerHtml}</h2><section style="width: 28px; height: 2px; background-color: ${accent}; margin-top: 8px;"></section></section>`;
      }
      case 'editorial-center':
        return `<section style="margin: 32px 0 18px 0; text-align: center;"><h2 style="display: inline-block; margin: 0; padding: 0 12px 8px 12px; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-bottom: 1px solid ${accent}; letter-spacing: 1px;">${numPrefixSpan}${innerHtml}</h2></section>`;
      case 'minimal-dot':
        return `<h2 style="margin: 30px 0 16px 0; padding: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor};"><span style="display: inline-block; width: 7px; height: 7px; border-radius: 9999px; background-color: ${accent}; margin-right: 9px; vertical-align: middle; margin-top: -2px;"></span>${numPrefixSpan}<span style="vertical-align: middle;">${innerHtml}</span></h2>`;
      case 'pill-bar':
        return `<section style="margin: 30px 0 16px 0;"><h2 style="display: inline-block; margin: 0; padding: 5px 14px; font-family: ${headingFont}; font-size: 17px; font-weight: 700; line-height: 1.4; color: ${accent}; background-color: ${hexToRgba(accent, 0.08)}; border-radius: 6px; letter-spacing: 0.6px;">${autoNumber ? `${numStr} · ` : ''}${innerHtml}</h2></section>`;
      case 'numbered-block':
        return `<section style="margin: 32px 0 16px 0; padding-bottom: 8px; border-bottom: 1px solid ${hexToRgba(accent, 0.18)};"><span style="display: inline-block; margin-right: 10px; padding: 1px 6px; font-family: ${MONO_STACK}; font-size: 12px; font-weight: 700; color: #FFFFFF; background-color: ${accent}; border-radius: 3px; vertical-align: middle;">${numStr}</span><h2 style="display: inline; margin: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; vertical-align: middle;">${innerHtml}</h2></section>`;
      case 'noir-frame':
        return `<section style="margin: 32px 0 18px 0; padding: 10px 0; border-top: 2px solid ${theme.textColor}; border-bottom: 1px solid #E4E4E7;"><h2 style="margin: 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.4; color: ${theme.textColor}; letter-spacing: 0.8px;"><span style="color: ${accent}; margin-right: 8px;">${numStr}</span>${innerHtml}</h2></section>`;
      case 'left-bar':
        return `<h2 style="margin: 30px 0 16px 0; padding: 2px 0 2px 11px; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-left: 3px solid ${accent}; letter-spacing: 0.4px;">${numPrefixSpan}${innerHtml}</h2>`;
      case 'underline':
      default:
        return `<section style="margin: 30px 0 16px 0;"><h2 style="display: inline-block; margin: 0; padding: 0 0 6px 0; font-family: ${headingFont}; font-size: 18px; font-weight: 700; line-height: 1.45; color: ${theme.textColor}; border-bottom: 2px solid ${accent}; letter-spacing: 0.4px;">${numPrefixSpan}${innerHtml}</h2></section>`;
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
  const strongColor = theme.strongColor || accent;
  const underlineColor = theme.underlineColor || hexToRgba(accent, 0.45);
  const surfaceBg = theme.surfaceBg || theme.quoteBg;
  const inlineCodeBg = theme.inlineCodeBg || hexToRgba(accent, 0.09);
  const inlineCodeColor = theme.inlineCodeColor || accent;
  const resolvedPaperBg = settings.paperBg ?? theme.paperBg ?? '';
  const paperBg =
    resolvedPaperBg && resolvedPaperBg.toUpperCase() !== '#FFFFFF' ? resolvedPaperBg : '';
  const sidePadding = Math.max(
    0,
    Math.min(36, Number.isFinite(settings.sidePadding) ? settings.sidePadding : 12)
  );
  const bodyFont = FONT_STACKS[settings.fontFamily] || FONT_STACKS.sans;
  const paragraphMargin = PARAGRAPH_MARGINS[settings.paragraphGap] || PARAGRAPH_MARGINS.normal;
  const indentRule = settings.firstLineIndent ? 'text-indent: 2em; ' : '';

  const footnotes: Array<{ index: number; label: string; url: string }> = [];
  const footnoteByUrl = new Map<string, number>();
  let imageCount = 0;
  let linkCount = 0;

  const formatInline = (raw: string): string => {
    const normalizedRaw = settings.autoNormalizePunctuation
      ? normalizeChinesePunctuation(raw)
      : raw;

    const codeSlots: string[] = [];
    // Extract inline code first so markdown inside backticks isn't transformed
    let processed = normalizedRaw.replace(/`([^`]+)`/g, (_m, codeContent: string) => {
      const idx = codeSlots.length;
      codeSlots.push(
        `<code style="font-family: ${MONO_STACK}; font-size: 0.88em; padding: 2px 5px; margin: 0 2px; border-radius: 4px; background-color: ${inlineCodeBg}; color: ${inlineCodeColor};">${escapeHtml(codeContent)}</code>`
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
      `<strong style="font-weight: 700; color: ${strongColor};">$1</strong>`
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
    // Keyword Underline Highlight ==text==
    processed = processed.replace(
      /==([^=]+)==/g,
      `<span style="border-bottom: 2px solid ${underlineColor}; padding-bottom: 2px; font-weight: 600; color: ${theme.strongColor || theme.textColor};">$1</span>`
    );

    // Restore link & inline code tokens
    processed = processed.replace(/\u0000LINK(\d+)\u0000/g, (_m, idxStr: string) => linkSlots[Number(idxStr)] ?? '');
    processed = processed.replace(/\u0000CODE(\d+)\u0000/g, (_m, idxStr: string) => codeSlots[Number(idxStr)] ?? '');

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

    // Skip HTML / Obsidian plugin comments <!-- ... -->
    if (trimmed.startsWith('<!--')) {
      while (i < lines.length && !lines[i].includes('-->')) {
        i += 1;
      }
      i += 1;
      continue;
    }

    // Extended Callout Containers: :::intro, :::quote, :::tip, :::prompt [title]
    const calloutMatch = trimmed.match(/^:::(intro|quote|tip|prompt)(?:\s+(.*))?$/);
    if (calloutMatch) {
      const kind = calloutMatch[1];
      const customTitle = (calloutMatch[2] || '').trim();
      const innerLines: string[] = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ':::') {
        innerLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // consume closing :::

      if (kind === 'prompt') {
        const promptTitle = customTitle || '提示词 · PROMPT';
        const promptParagraphs = innerLines
          .map((l) => l.trim())
          .map((l) =>
            l
              ? `<p style="margin: 0 0 10px 0; font-size: ${Math.max(13, settings.fontSize - 1.5)}px; line-height: 1.75; color: ${theme.textColor};">${formatInline(l)}</p>`
              : `<p style="margin: 0 0 6px 0; font-size: 6px; line-height: 1;">&nbsp;</p>`
          )
          .join('');
        blocks.push(
          `<section data-callout="prompt" style="margin: 22px 0; border: 1px solid ${theme.quoteBorder}; border-radius: 8px; overflow: hidden; background-color: ${surfaceBg};">` +
            `<section style="margin: 0; padding: 10px 16px; border-bottom: 1px solid ${theme.quoteBorder}; line-height: 1.5;">` +
            `<table style="width: 100%; border-collapse: collapse; margin: 0; border: 0;"><tbody><tr>` +
            `<td style="padding: 0; border: 0; text-align: left;"><span style="color: ${accent}; font-size: 12px; font-weight: 700; letter-spacing: 0.8px;">${escapeHtml(promptTitle)}</span></td>` +
            `<td style="padding: 0; border: 0; text-align: right;"><span style="color: ${theme.mutedColor}; font-size: 11px;">上下滑动查看全文</span></td>` +
            `</tr></tbody></table></section>` +
            `<section style="height: 200px; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 12px 16px;">${promptParagraphs}</section>` +
            `</section>`
        );
        continue;
      }

      const bodyHtml = innerLines
        .map((l) => l.trim())
        .filter(Boolean)
        .map(
          (l) =>
            `<p style="margin: 0 0 6px 0; font-size: ${Math.max(13, settings.fontSize - 0.5)}px; line-height: 1.75; color: ${theme.textColor};">${formatInline(l)}</p>`
        )
        .join('')
        .replace(/margin: 0 0 6px 0;(?![\s\S]*margin: 0 0 6px 0;)/, 'margin: 0;');

      if (kind === 'intro') {
        blocks.push(
          `<section data-callout="intro" style="margin: 16px 0 22px 0; padding: 14px 16px; background-color: ${theme.quoteBg}; border-left: 3px solid ${accent}; border-radius: 0 8px 8px 0;">` +
            `<p style="margin: 0 0 6px 0; font-family: ${MONO_STACK}; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: ${accent};">${escapeHtml(customTitle || 'TL;DR · 核心导语')}</p>` +
            `${bodyHtml}</section>`
        );
      } else if (kind === 'quote') {
        const quoteBody = innerLines
          .map((l) => l.trim())
          .filter(Boolean)
          .map(
            (l) =>
              `<p style="margin: 0 0 6px 0; font-family: ${HEADING_SERIF_STACK}; font-size: ${settings.fontSize + 0.5}px; font-weight: 600; line-height: 1.8; color: ${theme.strongColor || theme.textColor}; text-align: center;">${formatInline(l)}</p>`
          )
          .join('')
          .replace(/margin: 0 0 6px 0;(?![\s\S]*margin: 0 0 6px 0;)/, 'margin: 0;');
        blocks.push(
          `<section data-callout="quote" style="margin: 24px 0; padding: 18px 20px; border-top: 1px solid ${theme.quoteBorder}; border-bottom: 1px solid ${theme.quoteBorder}; background-color: ${surfaceBg};">` +
            `<p style="margin: 0 0 6px 0; text-align: center; font-family: Georgia, serif; font-size: 22px; line-height: 1; color: ${accent};">&ldquo;</p>` +
            `${quoteBody}</section>`
        );
      } else {
        blocks.push(
          `<section data-callout="tip" style="margin: 18px 0; padding: 13px 15px; background-color: ${surfaceBg}; border: 1px solid ${theme.quoteBorder}; border-left: 3px solid ${accent}; border-radius: 6px;">` +
            `${bodyHtml}</section>`
        );
      }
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
              ? `<span style="font-family: ${MONO_STACK}; font-size: 11px; color: #8B949E; letter-spacing: 0.4px;">${escapeHtml(lang)}</span>`
              : ''
          }</section>`
        : '';

      blocks.push(
        `<section style="margin: 20px 0; border-radius: 8px; overflow: hidden; background-color: ${theme.codeBg};">${headerHtml}<pre style="margin: 0; padding: 14px 16px; overflow-x: auto; font-family: ${MONO_STACK}; font-size: 13px; line-height: 1.65; color: ${theme.codeText}; white-space: pre;"><code>${highlightedBody}</code></pre></section>`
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

    // Obsidian Wiki-link Image Placeholder ![[filename.jpg]]
    const obsidianImgMatch = trimmed.match(/^!\[\[([^\]]+)\]\]$/);
    if (obsidianImgMatch) {
      const imgName = obsidianImgMatch[1].split('|')[0].trim();
      imageCount += 1;
      blocks.push(
        `<section style="margin: 20px 0; padding: 14px 16px; border: 1px dashed ${theme.quoteBorder}; border-radius: 8px; background-color: ${surfaceBg}; text-align: center;">` +
          `<p style="margin: 0; font-family: ${MONO_STACK}; font-size: 12px; color: ${theme.mutedColor};">[配图占位：${escapeHtml(imgName)} · 请在微信后台上传替换]</p>` +
          `</section>`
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
      let rawTitle = headingMatch[2].trim();
      let numStr = String(h2Counter + 1).padStart(2, '0');
      if (level === 2) {
        h2Counter += 1;
        numStr = String(h2Counter).padStart(2, '0');
        const existingNum = rawTitle.match(/^(\d{1,2})[\s.、/]+(.*)$/);
        if (settings.autoNumberHeadings && existingNum) {
          numStr = existingNum[1].padStart(2, '0');
          rawTitle = existingNum[2].trim();
        }
      }
      const content = formatInline(rawTitle);
      blocks.push(
        renderHeading(
          level,
          content,
          h2Counter,
          numStr,
          settings.autoNumberHeadings,
          theme,
          accent,
          settings.fontFamily,
          settings.fontSize
        )
      );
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
            `<li style="margin: 0 0 8px 0; padding: 0; list-style: none; font-size: ${settings.fontSize}px; line-height: ${settings.lineHeight}; letter-spacing: ${settings.letterSpacing}px; color: ${theme.textColor};"><span style="color: ${accent}; font-weight: 700; font-family: ${MONO_STACK}; margin-right: 8px;">${idx + 1}.</span><span>${formatInline(item)}</span></li>`
        )
        .join('');
      blocks.push(`<ol style="margin: 14px 0 18px 0; padding: 0;">${listHtml}</ol>`);
      continue;
    }

    // Paragraph (combine consecutive plain text lines with guaranteed forward progress)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !(
        paraLines.length > 0 &&
        /^(#{1,4}\s+|```|:::|<!--|>|[-*+]\s+|\d+\.\s+|!\[[^\]]*\]\([^)]+\)$|!\[\[[^\]]+\]\]$|(-{3,}|\*{3,}|_{3,})$|\|)/.test(
          lines[i].trim()
        )
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    if (paraLines.length === 0) {
      i += 1;
      continue;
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
  const audit = auditWechatHtml(rootHtml);

  return {
    html: rootHtml,
    footnotes,
    imageCount,
    linkCount,
    audit,
  };
}

export function computeArticleStats(markdown: string): ArticleStats {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const imageMatches = markdown.match(/!\[[^\]]*\]\([^)]+\)|!\[\[[^\]]+\]\]/g) ?? [];
  const allLinks = markdown.match(/(?<!!)\[[^\]]+\]\([^)]+\)/g) ?? [];
  const headings = markdown.match(/^#{1,4}\s+.+$/gm) ?? [];

  // Strip Markdown syntax tokens and callout directives for readable text counting
  const plainText = withoutCode
    .replace(/^:::(intro|quote|tip|prompt)?.*$/gm, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/!\[\[[^\]]+\]\]/g, '')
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
