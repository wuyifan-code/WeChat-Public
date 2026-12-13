import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from '../data/themes';
import {
  computeArticleStats,
  extractTitleFromMarkdown,
  renderMarkdownToWeChatHtml,
} from './wechatRenderer';

test('renders headings, paragraphs, bold, and inline code with WeChat-safe inline styles', () => {
  const md = '# 主标题\n\n## 二级标题\n\n这是一段包含 **重点加粗** 与 `inlineCode` 的正文。';
  const stripped = renderMarkdownToWeChatHtml(md, DEFAULT_TYPOGRAPHY_SETTINGS);

  assert.match(stripped.html, /^<section data-role="wechat-article" style="/);
  // By default stripLeadingH1 is true so WeChat's own title header isn't duplicated
  assert.equal(stripped.html.includes('<h1'), false);
  assert.match(stripped.html, /<h2 style="[^"]*">二级标题<\/h2>/);
  assert.match(stripped.html, /<strong style="[^"]*color: #07C160;">重点加粗<\/strong>/);
  assert.match(stripped.html, /<code style="[^"]*">inlineCode<\/code>/);
  // Must not rely on external CSS class names
  assert.equal(stripped.html.includes('class="'), false);

  const kept = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    stripLeadingH1: false,
  });
  assert.match(kept.html, /<h1 style="[^"]*">主标题<\/h1>/);
});

test('converts external links to superscript footnotes when enabled and deduplicates identical URLs', () => {
  const md =
    '阅读 [指南A](https://example.com/a) 和 [指南B](https://example.com/b)，再次引用 [指南A](https://example.com/a)。';
  const withFootnotes = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    convertLinksToFootnotes: true,
  });

  assert.equal(withFootnotes.footnotes.length, 2);
  assert.equal(withFootnotes.linkCount, 3);
  assert.match(withFootnotes.html, /\[1\]<\/sup>/);
  assert.match(withFootnotes.html, /\[2\]<\/sup>/);
  assert.match(withFootnotes.html, /参考链接/);
  assert.match(withFootnotes.html, /https:\/\/example\.com\/a/);

  const withoutFootnotes = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    convertLinksToFootnotes: false,
  });
  assert.equal(withoutFootnotes.footnotes.length, 0);
  assert.match(withoutFootnotes.html, /<a href="https:\/\/example\.com\/a"/);
  assert.equal(withoutFootnotes.html.includes('参考链接'), false);
});

test('applies typography settings such as font size, side padding, text color, first-line indent, and accent color', () => {
  const md = '普通段落文本。';
  const result = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    themeId: 'editorial-serif',
    accentColor: '#9F2B2B',
    textColor: '#3F3F3F',
    sidePadding: 20,
    fontSize: 17,
    lineHeight: 2.0,
    firstLineIndent: true,
  });

  assert.match(result.html, /padding: 4px 20px;/);
  assert.match(result.html, /color: #3F3F3F;/);
  assert.match(result.html, /font-size: 17px;/);
  assert.match(result.html, /line-height: 2;/);
  assert.match(result.html, /text-indent: 2em;/);
});

test('renders tables, blockquotes, lists, images with captions, and fenced code blocks', () => {
  const md = [
    '> 一段有深度的摘录',
    '',
    '- 无序条目一',
    '- 无序条目二',
    '',
    '1. 有序步骤一',
    '2. 有序步骤二',
    '',
    '| 列一 | 列二 |',
    '| --- | --- |',
    '| 数据A | 数据B |',
    '',
    '![示例图注](/src/assets/images/sample.jpg)',
    '',
    '```ts',
    'const count = 42;',
    '```',
  ].join('\n');

  const result = renderMarkdownToWeChatHtml(md, DEFAULT_TYPOGRAPHY_SETTINGS);
  assert.equal(result.imageCount, 1);
  assert.match(result.html, /<blockquote style="/);
  assert.match(result.html, /<ul style="/);
  assert.match(result.html, /<ol style="/);
  assert.match(result.html, /<table style="/);
  assert.match(result.html, /<figcaption style="[^"]*">示例图注<\/figcaption>/);
  assert.match(result.html, /<pre style="/);
  assert.match(result.html, /#FF5F56/); // Mac traffic-light header enabled by default
});

test('escapes raw HTML tags and rejects javascript: URLs for safety', () => {
  const md = '测试 <script>alert(1)</script> 以及 [恶意链接](javascript:alert(2))';
  const result = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    convertLinksToFootnotes: false,
  });

  assert.equal(result.html.includes('<script>'), false);
  assert.match(result.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.equal(result.html.includes('javascript:'), false);
});

test('computes article statistics and extracts H1 title accurately', () => {
  const md = '# 文章标题\n\n你好世界 Hello World\n\n![图](/a.jpg)\n\n[链接](https://example.com)';
  const stats = computeArticleStats(md);

  assert.equal(extractTitleFromMarkdown(md), '文章标题');
  assert.equal(stats.cjkChars, 10);
  assert.equal(stats.latinWords, 2);
  assert.equal(stats.imageCount, 1);
  assert.equal(stats.linkCount, 1);
  assert.equal(stats.headingCount, 1);
  assert.equal(stats.readingMinutes, 1);
});

test('renders extended callouts (intro, quote, tip, prompt), underline highlights, Obsidian images, and auto-numbered H2s with zero <div> compliance', () => {
  const md = [
    ':::intro',
    '这是一份==核心高亮==导语,自动规范标点.',
    ':::',
    '',
    '## 1. 第一章节',
    '',
    '<!-- 内部注释不渲染 -->',
    '',
    '![[demo-shot.png]]',
    '',
    ':::tip',
    '**排坑提醒**：保持全内联写法。',
    ':::',
    '',
    ':::prompt 提示词 · PROMPT',
    '第一行提示词内容。',
    ':::',
    '',
    ':::quote',
    '工具的终点是把注意力还给思考本身。',
    ':::',
  ].join('\n');

  const result = renderMarkdownToWeChatHtml(md, {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    themeId: 'teal-journal',
    accentColor: '#0F766E',
    autoNumberHeadings: true,
    autoNormalizePunctuation: true,
  });

  assert.equal(result.audit.ok, true);
  assert.equal(result.audit.zeroDivs, true);
  assert.equal(result.audit.zeroStyleTags, true);
  assert.match(result.html, /TL;DR · 核心导语/);
  assert.match(result.html, /border-bottom: 2px solid #99F6E4/);
  assert.match(result.html, /导语，自动规范标点。/);
  assert.match(result.html, />01<\/span>.*第一章节/);
  assert.equal(result.html.includes('内部注释不渲染'), false);
  assert.match(result.html, /配图占位：demo-shot\.png/);
  assert.match(result.html, /data-callout="tip"/);
  assert.match(result.html, /data-callout="prompt"/);
  assert.match(result.html, /上下滑动查看全文/);
  assert.match(result.html, /data-callout="quote"/);
});

