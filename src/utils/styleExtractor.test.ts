import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractStyleFromImagePixels,
  extractStyleFromWeChatHtml,
  normalizeCssColor,
} from './styleExtractor';

test('normalizes hex, rgb/rgba, and named CSS colors accurately', () => {
  assert.equal(normalizeCssColor('#07c160'), '#07C160');
  assert.equal(normalizeCssColor('#333'), '#333333');
  assert.equal(normalizeCssColor('rgb(63, 63, 63)'), '#3F3F3F');
  assert.equal(normalizeCssColor('rgba(159, 43, 43, 0.9)'), '#9F2B2B');
  assert.equal(normalizeCssColor('2px solid #8c6b4f'), '#8C6B4F');
  assert.equal(normalizeCssColor('rgba(0, 0, 0, 0)'), null);
});

test('extracts container side padding, muted accent color, paper tint, heading style, and body typography', () => {
  const pastedWeChatHtml = `
    <section style="background-color: #FAF8F4; padding: 0 22px; font-family: 'Noto Serif SC', Songti SC, serif;">
      <h2 style="border-left: 3px solid #8C6B4F; color: #2E2A26;">一、章节标题</h2>
      <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.85; letter-spacing: 1px; color: rgb(63, 60, 56); text-align: justify; text-indent: 2em;">
        这是一段从公众号复制出来的正文，包含<strong style="color: #8C6B4F;">低饱和茶褐强调</strong>。
      </p>
      <p style="margin: 0; font-size: 15px; line-height: 1.85; letter-spacing: 1px; color: #3F3C38; text-align: justify;">
        第二段正文内容，内层段落没有重复设左右边距，但外层容器设置了 22px 侧边距。
      </p>
    </section>
  `;

  const extracted = extractStyleFromWeChatHtml(pastedWeChatHtml);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.settings.sidePadding, 22);
  assert.equal(extracted.settings.textColor, '#3F3C38');
  assert.equal(extracted.settings.accentColor, '#8C6B4F');
  assert.equal(extracted.settings.paperBg, '#FAF8F4');
  assert.equal(extracted.settings.headingStyle, 'left-bar');
  assert.equal(extracted.settings.fontSize, 15);
  assert.equal(extracted.settings.lineHeight, 1.85);
  assert.equal(extracted.settings.letterSpacing, 1);
  assert.equal(extracted.settings.fontFamily, 'serif');
  assert.equal(extracted.settings.textAlign, 'justify');
  assert.equal(extracted.settings.firstLineIndent, true);
});

test('detects WeChat URL paste and returns actionable url-pasted reason', () => {
  const res = extractStyleFromWeChatHtml('https://mp.weixin.qq.com/s/0S9UCllO5K2I6fCmDjal2A');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'url-pasted');
});

test('returns no-styles reason for plain text without inline styling', () => {
  const result = extractStyleFromWeChatHtml('这是一段没有样式的纯文本');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'no-styles');
});

test('extracts palette and side margin from synthetic article screenshot pixel buffer', () => {
  const w = 100;
  const h = 100;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Fill entire image with warm ivory paper #F8F0E8 (248, 240, 232)
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 248;
    rgba[i * 4 + 1] = 240;
    rgba[i * 4 + 2] = 232;
    rgba[i * 4 + 3] = 255;
  }
  // Draw dark charcoal text lines (#303030) between x=10..90 (10% margin on each side -> ~37px on 375px)
  for (let y = 20; y < 80; y += 6) {
    for (let x = 10; x < 90; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = 48;
      rgba[idx + 1] = 48;
      rgba[idx + 2] = 48;
    }
  }
  // Draw a cinnabar accent heading bar (#A03030)
  for (let y = 22; y < 26; y++) {
    for (let x = 10; x < 50; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = 160;
      rgba[idx + 1] = 48;
      rgba[idx + 2] = 48;
    }
  }

  const extracted = extractStyleFromImagePixels(rgba, w, h);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.settings.paperBg, '#F8F0E8');
  assert.equal(extracted.settings.textColor, '#303030');
  assert.equal(extracted.settings.accentColor, '#A03030');
  assert.ok((extracted.settings.sidePadding ?? 0) >= 16);
});
