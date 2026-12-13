import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeChinesePunctuation, normalizeMarkdownPunctuation } from './punctuation.ts';

test('normalizes half-width punctuation next to CJK characters while protecting inline code and links', () => {
  const input = '你好,世界!请参考 `const a = [1, 2];` 以及 [文档(v1)](https://example.com/a,b.html),谢谢.';
  const output = normalizeChinesePunctuation(input);

  assert.equal(
    output,
    '你好，世界！请参考 `const a = [1, 2];` 以及 [文档(v1)](https://example.com/a,b.html)，谢谢。'
  );
});

test('converts ASCII parentheses wrapping Chinese text and trailing punctuation without touching pure English parentheses', () => {
  const input = '这是(核心说明)!以及 pure English (test) 内容:确认?';
  const output = normalizeChinesePunctuation(input);

  assert.equal(output, '这是（核心说明）！以及 pure English (test) 内容：确认？');
});

test('skips fenced code blocks and callout directives across full Markdown documents', () => {
  const md = [
    ':::intro',
    '这是一段导语,包含半角标点!',
    ':::',
    '',
    '```js',
    'const msg = "你好,世界!";',
    '```',
    '',
    '正文结尾.',
  ].join('\n');

  const out = normalizeMarkdownPunctuation(md);
  assert.ok(out.includes('这是一段导语，包含半角标点！'));
  assert.ok(out.includes('const msg = "你好,世界!";'));
  assert.ok(out.includes('正文结尾。'));
  assert.ok(out.includes(':::intro'));
});
