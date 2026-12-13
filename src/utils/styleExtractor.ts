import {
  FontFamilyPreset,
  HeadingStylePreset,
  TextAlignPreset,
  TypographySettings,
} from '../types/editor';

export interface ExtractedWeChatStyle {
  ok: boolean;
  reason?: 'url-pasted' | 'no-styles';
  detectedFields: string[];
  settings: Partial<TypographySettings>;
}

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#FFFFFF',
  gray: '#808080',
  grey: '#808080',
  dimgray: '#696969',
  darkgray: '#A9A9A9',
  navy: '#000080',
  teal: '#008080',
  maroon: '#800000',
  olive: '#808000',
  darkred: '#8B0000',
  darkblue: '#00008B',
  darkgreen: '#006400',
};

/**
 * Converts CSS rgb/rgba, 3/6-digit hex, or common named colors into uppercase #RRGGBB.
 */
export function normalizeCssColor(raw: string): string | null {
  const value = raw.trim().toLowerCase().replace(/!important/g, '').trim();
  if (!value || value === 'transparent' || value === 'inherit' || value === 'initial') {
    return null;
  }
  if (NAMED_COLORS[value]) return NAMED_COLORS[value];

  const hex6 = value.match(/#([0-9a-f]{6})\b/);
  if (hex6) return `#${hex6[1].toUpperCase()}`;

  const hex3 = value.match(/#([0-9a-f]{3})\b/);
  if (hex3) {
    const [r, g, b] = hex3[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  const rgbMatch = value.match(
    /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+))?\s*\)/
  );
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]));
    const g = Math.min(255, Number(rgbMatch[2]));
    const b = Math.min(255, Number(rgbMatch[3]));
    const a = rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1;
    if (a < 0.25) return null;
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  return null;
}

export function getColorMetrics(hex: string): { saturation: number; luma: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const saturation = max === 0 ? 0 : delta / max;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return { saturation, luma };
}

function parseLengthToPx(rawVal: string, baseFontPx = 15): number | null {
  const clean = rawVal.trim().toLowerCase().replace(/!important/g, '').trim();
  const px = clean.match(/^([\d.]+)px$/);
  if (px) return Math.round(Number(px[1]));

  const em = clean.match(/^([\d.]+)(?:em|rem)$/);
  if (em) return Math.round(Number(em[1]) * baseFontPx);

  const pct = clean.match(/^([\d.]+)%$/);
  if (pct) return Math.round((Number(pct[1]) / 100) * 375);

  return null;
}

function parseHorizontalInsetPx(declaration: string, prop: 'padding' | 'margin'): number | null {
  const leftMatch = declaration.match(new RegExp(`${prop}-left\\s*:\\s*([^;]+)`, 'i'));
  const rightMatch = declaration.match(new RegExp(`${prop}-right\\s*:\\s*([^;]+)`, 'i'));
  if (leftMatch || rightMatch) {
    const l = leftMatch ? parseLengthToPx(leftMatch[1]) : null;
    const r = rightMatch ? parseLengthToPx(rightMatch[1]) : null;
    if (l !== null && r !== null) return Math.round((l + r) / 2);
    return l ?? r;
  }

  const shorthand = declaration.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'i'));
  if (shorthand) {
    const parts = shorthand[1]
      .replace(/!important/gi, '')
      .trim()
      .split(/\s+/);
    if (parts.length === 1) {
      return parseLengthToPx(parts[0]);
    }
    if (parts.length >= 2) {
      const right = parseLengthToPx(parts[1]);
      const left = parts.length >= 4 ? parseLengthToPx(parts[3]) : right;
      if (right !== null && left !== null) return Math.round((left + right) / 2);
      return right ?? left;
    }
  }
  return null;
}

function mostFrequent<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  const counts = new Map<T, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  let best: T | null = null;
  let bestCount = -1;
  for (const [val, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      best = val;
    }
  }
  return best;
}

function extractTagStyles(html: string): Array<{ tag: string; style: string }> {
  const results: Array<{ tag: string; style: string }> = [];
  const tagRegex = /<([a-zA-Z][a-zA-Z0-9]*)[^>]*?\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const style = (match[2] ?? match[3] ?? '').trim();
    if (style) results.push({ tag, style });
  }
  return results;
}

export function isWeChatArticleUrl(input: string): boolean {
  const trimmed = input.trim();
  return /^https?:\/\/mp\.weixin\.qq\.com\//i.test(trimmed) && !trimmed.includes('<');
}

/**
 * Extracts side margin, ink color, accent color, paper/quote tint, heading style,
 * font size, line height, letter spacing, font family, and alignment from WeChat HTML.
 */
export function extractStyleFromWeChatHtml(html: string): ExtractedWeChatStyle {
  if (isWeChatArticleUrl(html)) {
    return { ok: false, reason: 'url-pasted', detectedFields: [], settings: {} };
  }

  const taggedStyles = extractTagStyles(html);
  if (taggedStyles.length === 0) {
    return { ok: false, reason: 'no-styles', detectedFields: [], settings: {} };
  }

  const containerInsets: number[] = [];
  const paragraphInsets: number[] = [];
  const fontSizes: number[] = [];
  const lineHeights: number[] = [];
  const letterSpacings: number[] = [];
  const neutralTextColors: string[] = [];
  const priorityAccentColors: string[] = [];
  const generalAccentColors: string[] = [];
  const paperBgCandidates: string[] = [];
  const quoteBgCandidates: string[] = [];
  const quoteBorderCandidates: string[] = [];
  const alignments: TextAlignPreset[] = [];
  let detectedHeadingStyle: HeadingStylePreset | undefined;
  let detectedSerif = 0;
  let detectedSans = 0;
  let detectedIndent = false;

  for (const { tag, style } of taggedStyles) {
    const isHeading = tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4';
    const isEmphasis = tag === 'strong' || tag === 'b' || tag === 'em' || tag === 'a';
    const isContainer = tag === 'section' || tag === 'div' || tag === 'article';
    const isQuote = tag === 'blockquote';

    // 1. Horizontal side padding / margin
    const padX = parseHorizontalInsetPx(style, 'padding');
    const marX = parseHorizontalInsetPx(style, 'margin');
    const combinedInset = (padX ?? 0) + (marX ?? 0);
    if (combinedInset >= 4 && combinedInset <= 36) {
      if (isContainer) containerInsets.push(combinedInset);
      else if (tag === 'p') paragraphInsets.push(combinedInset);
    }

    // 2. Font size (body range 13–18px)
    const fsMatch = style.match(/font-size\s*:\s*([^;]+)/i);
    if (fsMatch && !isHeading) {
      const px = parseLengthToPx(fsMatch[1]);
      if (px !== null && px >= 13 && px <= 18) fontSizes.push(px);
    }

    // 3. Line height (unitless, em, or px)
    const lhMatch = style.match(/line-height\s*:\s*([\d.]+)(em|px|%)?/i);
    if (lhMatch && !isHeading) {
      const val = Number(lhMatch[1]);
      const unit = (lhMatch[2] || '').toLowerCase();
      if (!unit || unit === 'em') {
        if (val >= 1.4 && val <= 2.3) lineHeights.push(Math.round(val * 20) / 20);
      } else if (unit === 'px' && val >= 20 && val <= 40) {
        const ratio = Math.round((val / 15) * 20) / 20;
        if (ratio >= 1.4 && ratio <= 2.3) lineHeights.push(ratio);
      } else if (unit === '%' && val >= 140 && val <= 230) {
        lineHeights.push(Math.round((val / 100) * 20) / 20);
      }
    }

    // 4. Letter spacing
    const lsMatch = style.match(/letter-spacing\s*:\s*([\d.]+)px/i);
    if (lsMatch) {
      const ls = Math.round(Number(lsMatch[1]) * 10) / 10;
      if (ls >= 0 && ls <= 2.5) letterSpacings.push(ls);
    }

    // 5. Text color & Border colors (including shorthand border-bottom: 2px solid #xxx)
    const colorDecls = style.matchAll(
      /(?:^|;)\s*(color|border-left|border-bottom|border-top|border|border-color|border-bottom-color|border-left-color)\s*:\s*([^;]+)/gi
    );
    for (const cd of colorDecls) {
      const prop = cd[1].toLowerCase();
      const hex = normalizeCssColor(cd[2]);
      if (!hex) continue;
      const { saturation, luma } = getColorMetrics(hex);

      if (isQuote && prop.startsWith('border')) {
        quoteBorderCandidates.push(hex);
      }

      if (luma > 0.88) continue;

      if (saturation >= 0.12 && luma > 0.06 && luma < 0.8) {
        if (isHeading || isEmphasis || prop.startsWith('border')) {
          priorityAccentColors.push(hex);
        } else {
          generalAccentColors.push(hex);
        }
      } else if (prop === 'color' && saturation < 0.18 && luma <= 0.55) {
        neutralTextColors.push(hex);
      }
    }

    // 6. Background colors (paper tint, quote surface, heading pill)
    const bgMatch = style.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
    if (bgMatch) {
      const bgHex = normalizeCssColor(bgMatch[1]);
      if (bgHex) {
        const { saturation, luma } = getColorMetrics(bgHex);
        if (isQuote && luma > 0.82 && luma < 0.995) {
          quoteBgCandidates.push(bgHex);
        } else if (isContainer && luma >= 0.9 && luma < 0.995 && saturation < 0.18) {
          paperBgCandidates.push(bgHex);
        } else if (isHeading && saturation >= 0.12 && luma < 0.85) {
          priorityAccentColors.push(bgHex);
          detectedHeadingStyle = detectedHeadingStyle ?? 'pill-bar';
        }
      }
    }

    // 7. Heading style heuristics
    if (isHeading && !detectedHeadingStyle) {
      if (/text-align\s*:\s*center/i.test(style)) {
        detectedHeadingStyle = 'editorial-center';
      } else if (/border-left\s*:/i.test(style)) {
        detectedHeadingStyle = 'left-bar';
      } else if (/border-top\s*:/i.test(style)) {
        detectedHeadingStyle = 'noir-frame';
      } else if (/border-bottom\s*:/i.test(style)) {
        detectedHeadingStyle = 'underline';
      }
    }

    // 8. Font family
    const ffMatch = style.match(/font-family\s*:\s*([^;]+)/i);
    if (ffMatch) {
      const ff = ffMatch[1].toLowerCase();
      if (/songti|stsong|noto serif|source han serif|georgia|fangsong|kaiti|serif/i.test(ff) && !/^[^,]*sans-serif/i.test(ff)) {
        detectedSerif += 1;
      } else if (/pingfang|microsoft yahei|helvetica|sans-serif|optima/i.test(ff)) {
        detectedSans += 1;
      }
    }

    // 9. Alignment & indent
    const taMatch = style.match(/text-align\s*:\s*(justify|left)/i);
    if (taMatch && !isHeading) {
      alignments.push(taMatch[1].toLowerCase() as TextAlignPreset);
    }
    if (/text-indent\s*:\s*2em/i.test(style)) {
      detectedIndent = true;
    }
  }

  const settings: Partial<TypographySettings> = {};
  const detectedFields: string[] = [];

  // Prefer outer container side padding, or highest consistent paragraph margin
  const bestSidePadding =
    containerInsets.length > 0
      ? Math.max(...containerInsets)
      : mostFrequent(paragraphInsets);
  if (bestSidePadding !== null) {
    settings.sidePadding = Math.max(0, Math.min(36, bestSidePadding));
    detectedFields.push(`侧边距 ${settings.sidePadding}px`);
  }

  const bestTextColor = mostFrequent(neutralTextColors);
  if (bestTextColor) {
    settings.textColor = bestTextColor;
    detectedFields.push(`正文墨色 ${bestTextColor}`);
  }

  const bestAccent =
    mostFrequent(priorityAccentColors) ?? mostFrequent(generalAccentColors);
  if (bestAccent) {
    settings.accentColor = bestAccent;
    detectedFields.push(`强调色 ${bestAccent}`);
  }

  const bestPaperBg = mostFrequent(paperBgCandidates);
  if (bestPaperBg) {
    settings.paperBg = bestPaperBg;
    detectedFields.push(`底色 ${bestPaperBg}`);
  }

  const bestQuoteBg = mostFrequent(quoteBgCandidates);
  if (bestQuoteBg) {
    settings.quoteBg = bestQuoteBg;
  }

  const bestQuoteBorder = mostFrequent(quoteBorderCandidates);
  if (bestQuoteBorder) {
    settings.quoteBorder = bestQuoteBorder;
  }

  if (detectedHeadingStyle) {
    settings.headingStyle = detectedHeadingStyle;
    const styleNames: Record<HeadingStylePreset, string> = {
      underline: '下划线标题',
      'editorial-center': '居中刊物标题',
      'left-bar': '左侧竖线标题',
      'pill-bar': '色块底纹标题',
      'numbered-block': '序号模块标题',
      'minimal-dot': '圆点标题',
      'noir-frame': '上下线框标题',
      'serif-rule': '衬线分割标题',
      'clean-blue': '徽标下划线标题',
      'editorial-section': '眉标刊物标题',
    };
    detectedFields.push(styleNames[detectedHeadingStyle]);
  }

  const bestFontSize = mostFrequent(fontSizes);
  if (bestFontSize !== null) {
    settings.fontSize = Math.max(14, Math.min(17, bestFontSize));
    detectedFields.push(`字号 ${settings.fontSize}px`);
  }

  const bestLineHeight = mostFrequent(lineHeights);
  if (bestLineHeight !== null) {
    settings.lineHeight = bestLineHeight;
    detectedFields.push(`行距 ${bestLineHeight}`);
  }

  const bestLetterSpacing = mostFrequent(letterSpacings);
  if (bestLetterSpacing !== null) {
    settings.letterSpacing = bestLetterSpacing;
    detectedFields.push(`字间距 ${bestLetterSpacing}px`);
  }

  if (detectedSerif > 0 || detectedSans > 0) {
    const fontFamily: FontFamilyPreset = detectedSerif > detectedSans ? 'serif' : 'sans';
    settings.fontFamily = fontFamily;
    detectedFields.push(fontFamily === 'serif' ? '衬线字体' : '无衬线字体');
  }

  const bestAlign = mostFrequent(alignments);
  if (bestAlign) {
    settings.textAlign = bestAlign;
    detectedFields.push(bestAlign === 'justify' ? '两端对齐' : '左对齐');
  }

  if (detectedIndent) {
    settings.firstLineIndent = true;
    detectedFields.push('首行缩进 2em');
  }

  if (detectedFields.length === 0) {
    return { ok: false, reason: 'no-styles', detectedFields: [], settings: {} };
  }

  return {
    ok: true,
    detectedFields,
    settings,
  };
}

/**
 * Pure pixel-buffer analyzer for extracting paper background, body ink color,
 * accent color, and estimated side margin directly from an article screenshot.
 */
export function extractStyleFromImagePixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): ExtractedWeChatStyle {
  if (width < 20 || height < 20 || rgba.length < width * height * 4) {
    return { ok: false, reason: 'no-styles', detectedFields: [], settings: {} };
  }

  const bucketHex = (r: number, g: number, b: number, step = 8): string => {
    const qr = Math.min(255, Math.round(r / step) * step);
    const qg = Math.min(255, Math.round(g / step) * step);
    const qb = Math.min(255, Math.round(b / step) * step);
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(qr)}${toHex(qg)}${toHex(qb)}`;
  };

  const bgCounts = new Map<string, number>();
  const inkCounts = new Map<string, number>();
  const accentCounts = new Map<string, number>();

  // Skip top 12% (phone status bar/title chrome) & bottom 8%
  const yStart = Math.floor(height * 0.12);
  const yEnd = Math.floor(height * 0.92);
  const stride = Math.max(1, Math.floor((width * height) / 45000));

  for (let y = yStart; y < yEnd; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const idx = (y * width + x) * 4;
      const a = rgba[idx + 3];
      if (a < 200) continue;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const hex = bucketHex(r, g, b, 8);
      const { saturation, luma } = getColorMetrics(hex);

      if (luma >= 0.88 && saturation < 0.16) {
        bgCounts.set(hex, (bgCounts.get(hex) ?? 0) + 1);
      } else if (saturation >= 0.22 && luma > 0.1 && luma < 0.78) {
        accentCounts.set(hex, (accentCounts.get(hex) ?? 0) + 1);
      } else if (saturation < 0.18 && luma >= 0.05 && luma <= 0.45) {
        inkCounts.set(hex, (inkCounts.get(hex) ?? 0) + 1);
      }
    }
  }

  const pickTop = (map: Map<string, number>): string | null => {
    let best: string | null = null;
    let max = 0;
    for (const [k, v] of map.entries()) {
      if (v > max) {
        max = v;
        best = k;
      }
    }
    return best;
  };

  const paperBg = pickTop(bgCounts) ?? '#FFFFFF';
  const textColor = pickTop(inkCounts) ?? '#2B2B2B';
  const accentColor = pickTop(accentCounts);

  // Estimate left/right blank side margin relative to paperBg across middle rows
  const bgR = parseInt(paperBg.slice(1, 3), 16);
  const bgG = parseInt(paperBg.slice(3, 5), 16);
  const bgB = parseInt(paperBg.slice(5, 7), 16);
  const isBgPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    return (
      Math.abs(rgba[idx] - bgR) +
        Math.abs(rgba[idx + 1] - bgG) +
        Math.abs(rgba[idx + 2] - bgB) <
      42
    );
  };

  const rowMargins: number[] = [];
  const rowStep = Math.max(2, Math.floor((yEnd - yStart) / 60));
  for (let y = yStart; y < yEnd; y += rowStep) {
    let left = 0;
    while (left < width * 0.35 && isBgPixel(left, y)) left += 1;
    let right = 0;
    while (right < width * 0.35 && isBgPixel(width - 1 - right, y)) right += 1;
    if (left < width * 0.3 && right < width * 0.3 && left > 2 && right > 2) {
      rowMargins.push(Math.min(left, right));
    }
  }

  // Use 20th percentile of detected margins so indented/short lines don't inflate side padding
  let sidePadding = 16;
  if (rowMargins.length >= 4) {
    rowMargins.sort((a, b) => a - b);
    const p20 = rowMargins[Math.floor(rowMargins.length * 0.2)];
    const scaledTo375 = Math.round((p20 / width) * 375);
    // Subtract WeChat's native ~14px viewport padding to get extra inner sidePadding
    sidePadding = Math.max(0, Math.min(32, Math.max(8, scaledTo375 - 10)));
  }

  const settings: Partial<TypographySettings> = {
    sidePadding,
    textColor,
  };
  const detectedFields: string[] = [`侧边距约 ${sidePadding}px`, `正文墨色 ${textColor}`];

  if (accentColor) {
    settings.accentColor = accentColor;
    detectedFields.push(`强调色 ${accentColor}`);
  }
  if (paperBg !== '#FFFFFF' && paperBg !== '#F8F8F8') {
    settings.paperBg = paperBg;
    detectedFields.push(`纸面底色 ${paperBg}`);
  }

  return {
    ok: true,
    detectedFields,
    settings,
  };
}
