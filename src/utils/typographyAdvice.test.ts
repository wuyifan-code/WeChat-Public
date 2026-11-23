import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeTypographyAdvice } from './typographyAdvice.ts';

test('reports healthy pacing when paragraphs are concise and properly punctuated', () => {
  const md = [
    '# 慢写作的节奏',
    '',
    '清晨六点半，窗格把阳光切成规整的几何块落在石台面上。好的排版像安静的纸张，让读者专注在思想本身。',
    '',
    '## 一、核心原则',
    '',
    '以下是移动端排版最关键的三个要素：',
    '',
    '- 字号保持 15px 到 16px',
    '- 行距维持 1.75 到 1.9 倍',
    '- 每段控制在四到六行以内',
    '',
    '> 优秀的排版应当像一块擦拭干净的玻璃，读者几乎察觉不到它的存在。',
  ].join('\n');

  const report = analyzeTypographyAdvice(md);
  assert.equal(report.issues.length, 0);
  assert.equal(report.longParagraphCount, 0);
  assert.equal(report.punctuationIssueCount, 0);
  assert.equal(report.summaryText, '排版节奏良好');
  assert.ok(report.paragraphCount >= 3);
});

test('flags overly long paragraphs with exact line number and jump offsets', () => {
  const longPara =
    '在微信公众号的移动端阅读场景里，每一行大约只能容纳二十个汉字左右，如果作者一口气写下将近两百字却不做任何分段处理，读者打开文章第一眼看到的就会是一堵密密麻麻的文字高墙，这不仅会迅速消耗注意力，还会显著拉低文章的完读率与分享意愿，因此我们在写作复盘时通常会刻意把每一段控制在三到五行之间，让观点与论据之间拥有呼吸的空间，从而给读者更从容的阅读节奏。';
  const md = `# 标题\n\n短开场白。\n\n${longPara}`;

  const report = analyzeTypographyAdvice(md);
  assert.equal(report.longParagraphCount, 1);
  assert.equal(report.punctuationIssueCount, 0);
  const issue = report.issues.find((item) => item.type === 'long-paragraph');
  assert.ok(issue);
  assert.equal(issue.lineNumber, 5);
  assert.ok((issue.startOffset ?? 0) > 0);
  assert.equal(md.slice(issue.startOffset, issue.endOffset), longPara);
  assert.match(report.summaryText, /1 处段落过长/);
});

test('flags missing end punctuation and dense unpunctuated runs', () => {
  const missingEnd = '这是一段超过二十五个汉字但结尾忘记加句号或者任何收束标点的正文段落';
  const denseRun =
    '很多作者在赶稿的时候经常一口气把一整段想法全部打出来中间完全不加逗号也不加句号导致读者在手机屏幕上读起来非常吃力喘不过气来。';
  const md = `${missingEnd}\n\n${denseRun}`;

  const report = analyzeTypographyAdvice(md);
  assert.equal(report.punctuationIssueCount, 2);
  const lines = report.issues
    .filter((i) => i.type === 'missing-punctuation')
    .map((i) => i.lineNumber);
  assert.deepEqual(lines, [1, 3]);
  assert.match(report.summaryText, /2 处缺乏必要标点/);
});

test('combines long paragraph and missing punctuation into concise status bar summary', () => {
  const longUnpunctuated =
    '这是一段既非常长又完全缺少任何逗号句号停顿的测试文字内容我们用来验证系统是否能够同时识别出段落过长以及缺乏必要标点这两个移动端排版高频问题并准确地在底部状态栏给出精炼清晰的优化提示帮助作者第一时间定位到对应行号然后快速拆分段落并补全标点符号让最终发布到微信公众号的文章读起来更加舒展流畅同时具备杂志般的留白节奏与视觉层次感避免出现密不透风的文字墙现象';
  const report = analyzeTypographyAdvice(longUnpunctuated);
  assert.equal(report.longParagraphCount, 1);
  assert.equal(report.punctuationIssueCount, 1);
  assert.equal(report.summaryText, '1 处段落过长 · 1 处缺少标点');
});

test('ignores fenced code blocks, tables, images, and suggests subheadings for long unstructured text', () => {
  const para =
    '这是一段结构清晰、标点完整的普通正文段落，字数大约在九十个字左右，既不会触发段落过长警告，也不会触发标点缺失提醒。我们重复多段来构成一篇超过五百字但缺少二级小标题的长文，借此验证分级提示逻辑是否正常生效。';
  const md = [
    '```ts',
    'const veryLongCodeLineWithoutAnyChinesePunctuation = "abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz0123456789";',
    '```',
    '',
    '| 列一 | 列二 |',
    '| --- | --- |',
    '| 数据 | 说明 |',
    '',
    para,
    '',
    para,
    '',
    para,
    '',
    para,
    '',
    para,
    '',
    para,
  ].join('\n');

  const report = analyzeTypographyAdvice(md);
  assert.equal(report.longParagraphCount, 0);
  assert.equal(report.punctuationIssueCount, 0);
  assert.equal(report.issues.length, 1);
  assert.equal(report.issues[0].type, 'missing-subheadings');
  assert.match(report.summaryText, /缺少小标题/);
});
