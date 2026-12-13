import { useRef, useState } from 'react';
import {
  AlertCircle,
  Bold,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  CornerDownRight,
  FileUp,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  Minus,
  Quote,
  RotateCcw,
  Sparkles,
  Table,
  Trash2,
  X,
} from 'lucide-react';
import { WECHAT_SNIPPETS } from '../data/templates';
import { ArticleMeta, ArticleStats } from '../types/editor';
import { DraftBackupSnapshot, formatBackupTime } from '../utils/draftBackup';
import { isSupportedMarkdownFile, parseImportedMarkdown } from '../utils/markdownImport';
import { TypographyAdviceItem, TypographyAdviceReport } from '../utils/typographyAdvice';

interface EditorPaneProps {
  markdown: string;
  stats: ArticleStats;
  advice: TypographyAdviceReport;
  savedNotice: string;
  recoverableBackup: DraftBackupSnapshot | null;
  onChange: (nextMarkdown: string) => void;
  onImportMarkdown: (
    importedMarkdown: string,
    extractedMeta: Partial<ArticleMeta>,
    fileName: string
  ) => void;
  onNormalizePunctuation: () => void;
  onRestoreBackup: (snapshot: DraftBackupSnapshot) => void;
  onOpenBackups: () => void;
  onDismissRecoveryBanner: () => void;
  onOpenImageModal: () => void;
  onClearRequest: () => void;
}

export function EditorPane({
  markdown,
  stats,
  advice,
  savedNotice,
  recoverableBackup,
  onChange,
  onImportMarkdown,
  onNormalizePunctuation,
  onRestoreBackup,
  onOpenBackups,
  onDismissRecoveryBanner,
  onOpenImageModal,
  onClearRequest,
}: EditorPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importError, setImportError] = useState('');

  const handleJumpToIssue = (issue: TypographyAdviceItem) => {
    const el = textareaRef.current;
    if (!el || issue.startOffset === undefined || issue.endOffset === undefined) {
      setAdviceOpen(false);
      return;
    }
    el.focus();
    el.setSelectionRange(issue.startOffset, issue.endOffset);
    // Approximate scroll position based on line number so the highlighted paragraph is visible
    if (issue.lineNumber) {
      const approxLineHeight = 25;
      el.scrollTop = Math.max(0, (issue.lineNumber - 3) * approxLineHeight);
    }
    setAdviceOpen(false);
  };

  const handleMarkdownFile = async (file: File) => {
    if (!isSupportedMarkdownFile(file.name, file.type)) {
      setImportError('仅支持导入 .md / .markdown / .txt 文本文档');
      return;
    }
    try {
      const content = await file.text();
      if (!content.trim()) {
        setImportError(`文件「${file.name}」内容为空`);
        return;
      }
      const parsed = parseImportedMarkdown(content, file.name);
      setImportError('');
      onImportMarkdown(parsed.markdown, parsed.extractedMeta, file.name);
    } catch {
      setImportError('读取文件失败，请确认文件编码为 UTF-8 后重试');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleMarkdownFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      if (!isDraggingFile) setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      void handleMarkdownFile(file);
    }
  };

  const insertAroundSelection = (prefix: string, suffix: string, placeholder: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${markdown}${prefix}${placeholder}${suffix}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = markdown.slice(start, end) || placeholder;
    const updated = markdown.slice(0, start) + prefix + selected + suffix + markdown.slice(end);
    onChange(updated);

    requestAnimationFrame(() => {
      el.focus();
      const nextStart = start + prefix.length;
      el.setSelectionRange(nextStart, nextStart + selected.length);
    });
  };

  const insertBlock = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${markdown}\n${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const before = markdown.slice(0, start);
    const after = markdown.slice(el.selectionEnd);
    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = `${needsLeadingNewline ? '\n' : ''}${snippet}`;
    const updated = before + insertion + after;
    onChange(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertAroundSelection('  ', '', '');
    }
  };

  const toolbarBtn =
    'inline-flex items-center justify-center min-w-[34px] h-9 lg:min-w-0 lg:w-[23px] lg:h-7 rounded-md text-zinc-600 hover:text-zinc-950 active:bg-zinc-100 hover:bg-zinc-100 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 shrink-0';

  return (
    <section
      aria-label="Markdown 写作区"
      className="flex flex-col h-full bg-white md:border-r border-zinc-200/90 min-w-0"
    >
      {/* Formatting toolbar: swipeable touch rail with fade affordance on mobile/tablet (<lg), crisp single-row h-11 on desktop */}
      <div className="h-11 px-2 border-b border-zinc-200/80 flex items-center justify-between gap-1 bg-white shrink-0 relative">
        <div className="relative flex-1 min-w-0">
          <div
            data-testid="editor-format-strip"
            className="flex items-center gap-0.5 lg:gap-0 flex-nowrap overflow-x-auto no-scrollbar pr-4 lg:pr-0"
          >
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入二级标题"
            title="二级章节标题 (##)"
            onClick={() => insertBlock('## 二级小节标题\n')}
          >
            <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入三级标题"
            title="三级要点标题 (###)"
            onClick={() => insertBlock('### 三级要点标题\n')}
          >
            <Heading3 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <span className="w-px h-3.5 bg-zinc-200 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            className={toolbarBtn}
            aria-label="文字加粗"
            title="加粗 (**文字**)"
            onClick={() => insertAroundSelection('**', '**', '重点文字')}
          >
            <Bold className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="文字斜体"
            title="斜体 (*文字*)"
            onClick={() => insertAroundSelection('*', '*', '斜体文字')}
          >
            <Italic className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="关键词下划线高亮"
            title="主题下划线高亮 (==关键词==)"
            onClick={() => insertAroundSelection('==', '==', '核心关键词')}
          >
            <Highlighter className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入引用块"
            title="引用块 (>)"
            onClick={() => insertBlock('> 在这里输入摘录或金句内容\n')}
          >
            <Quote className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <span className="w-px h-3.5 bg-zinc-200 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入无序列表"
            title="无序列表 (-)"
            onClick={() => insertBlock('- 列表条目一\n- 列表条目二\n')}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入代码块"
            title="代码块"
            onClick={() => insertBlock('```ts\nconst greeting = "你好，公众号";\n```\n')}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入表格"
            title="Markdown 表格"
            onClick={() =>
              insertBlock('| 维度 | 说明 |\n| --- | --- |\n| 示例一 | 填写内容 |\n')
            }
          >
            <Table className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入外链"
            title="插入链接（支持自动转文末脚注）"
            onClick={() => insertAroundSelection('[', '](https://example.com)', '参考资料名称')}
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入图片"
            title="插入图片与图注"
            onClick={onOpenImageModal}
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入分割线"
            title="装饰分割线 (---)"
            onClick={() => insertBlock('\n---\n')}
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          </div>
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white via-white/85 to-transparent"
          />
        </div>

        {/* Right side: Punctuation Normalize, Import MD, Snippet dropdown & Clear */}
        <div className="flex items-center gap-0.5 shrink-0 pl-1 border-l border-zinc-100 lg:border-l-0 lg:pl-0">
          <button
            type="button"
            data-testid="normalize-punct-btn"
            onClick={onNormalizePunctuation}
            title="将正文中的半角中文标点一键转为全角（自动保护代码块与链接）"
            className="inline-flex items-center gap-1 px-1.5 h-9 lg:h-7 rounded-md text-xs font-medium text-teal-700 hover:text-teal-900 hover:bg-teal-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>标点</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain"
            onChange={handleFileInputChange}
            aria-label="选择本地 Markdown 文档"
            data-testid="md-file-input"
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="导入 Markdown 文档"
            title="导入本地 .md 文档（也支持直接拖入写作区）"
            className="inline-flex items-center justify-center gap-1 min-w-[32px] lg:min-w-0 px-1.5 h-9 lg:h-7 rounded-md text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">导入MD</span>
          </button>

          <button
            type="button"
            aria-expanded={snippetsOpen}
            aria-haspopup="menu"
            onClick={() => setSnippetsOpen((prev) => !prev)}
            className="inline-flex items-center gap-0.5 px-1.5 h-9 lg:h-7 rounded-md text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>组件</span>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {snippetsOpen && (
            <div
              role="menu"
              className="absolute right-2 top-11 z-30 w-52 bg-white border border-zinc-200 rounded-xl shadow-lg py-1"
            >
              {WECHAT_SNIPPETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    insertBlock(item.content);
                    setSnippetsOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 lg:py-2 text-xs text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className="inline-flex items-center justify-center w-8 h-9 lg:w-6 lg:h-7 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            aria-label="清空正文内容"
            title="清空正文"
            onClick={onClearRequest}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Unsaved backup recovery banner (auto-detected from IndexedDB after reload) */}
      {recoverableBackup && (
        <div
          data-testid="backup-recovery-banner"
          role="status"
          className="px-4 py-2 bg-emerald-50/90 border-b border-emerald-200/80 flex items-center justify-between gap-2 text-xs text-emerald-950 shrink-0"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <RotateCcw className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="truncate">
              检测到上次备份「{recoverableBackup.titlePreview}」（{formatBackupTime(recoverableBackup.savedAt)} ·{' '}
              {recoverableBackup.charCount} 字）
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="banner-restore-backup-btn"
              onClick={() => onRestoreBackup(recoverableBackup)}
              className="px-2 py-0.5 text-[11px] font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded cursor-pointer whitespace-nowrap"
            >
              恢复最近备份
            </button>
            <button
              type="button"
              onClick={onOpenBackups}
              className="text-[11px] text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
            >
              全部快照
            </button>
            <button
              type="button"
              onClick={onDismissRecoveryBanner}
              aria-label="忽略备份恢复提示"
              className="text-emerald-700/70 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Inline import error notice */}
      {importError && (
        <div
          role="alert"
          className="px-4 py-2 bg-red-50 border-b border-red-100 flex items-center justify-between gap-2 text-xs text-red-700 shrink-0"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError('')}
            className="text-red-500 hover:text-red-800 cursor-pointer shrink-0"
          >
            关闭
          </button>
        </div>
      )}

      {/* Main Markdown textarea with drag-and-drop .md support */}
      <div
        className="flex-1 min-h-0 relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <textarea
          ref={textareaRef}
          value={markdown}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Markdown 正文编辑器"
          data-testid="markdown-editor"
          spellCheck={false}
          placeholder="在这里用 Markdown 写作，或直接将本地 .md 文档拖入此区域……&#10;&#10;支持 # 标题、**加粗**、> 引用、表格、代码块、图片与外链转脚注。"
          className="w-full h-full resize-none px-4 sm:px-5 py-4 text-[16px] lg:text-[14px] leading-[1.8] text-zinc-800 bg-white placeholder:text-zinc-400 focus:outline-none studio-scroll font-code"
        />

        {isDraggingFile && (
          <div className="absolute inset-3 z-20 rounded-xl border-2 border-dashed border-[#07C160] bg-emerald-50/90 flex flex-col items-center justify-center pointer-events-none">
            <FileUp className="w-7 h-7 text-[#07C160] mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-zinc-900">松开即可导入 Markdown 文档</p>
            <p className="text-xs text-zinc-500 mt-1">支持 .md / .markdown / .txt，自动识别文首 Frontmatter 标题</p>
          </div>
        )}
      </div>

      {/* Quiet status bar with deterministic typography optimization advice */}
      <footer className="relative shrink-0 border-t border-zinc-200/80 bg-zinc-50/70 text-xs text-zinc-500">
        {adviceOpen && (
          <div
            data-testid="typography-advice-popover"
            role="region"
            aria-label="排版优化建议详情"
            className="absolute bottom-full left-3 right-3 mb-1.5 z-30 bg-white border border-zinc-200 rounded-xl shadow-lg overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between gap-2 bg-zinc-50/60">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900">排版统计与优化建议</p>
                <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                  共 {advice.paragraphCount} 段 · 均长 {advice.avgParagraphLength} 字 · 最长{' '}
                  {advice.longestParagraphLength} 字
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdviceOpen(false)}
                aria-label="关闭排版建议"
                className="w-6 h-6 inline-flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {advice.issues.length === 0 ? (
              <div className="px-4 py-3 text-xs text-zinc-600 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>当前正文段落长度与标点停顿均衡，适合微信移动端连续阅读。</span>
              </div>
            ) : (
              <ul className="max-h-56 overflow-y-auto studio-scroll divide-y divide-zinc-100">
                {advice.issues.map((item) => {
                  const canJump = item.startOffset !== undefined && item.endOffset !== undefined;
                  return (
                    <li key={item.id}>
                      {canJump ? (
                        <button
                          type="button"
                          onClick={() => handleJumpToIssue(item)}
                          className="w-full text-left px-4 py-2.5 hover:bg-amber-50/60 transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-900">
                              {item.shortLabel}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 opacity-80 group-hover:opacity-100 shrink-0">
                              <CornerDownRight className="w-3 h-3" aria-hidden="true" />
                              定位段落
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                            {item.detail}
                          </p>
                          {item.excerpt && (
                            <p className="text-[11px] text-zinc-400 mt-1 truncate font-code">
                              「{item.excerpt}」
                            </p>
                          )}
                        </button>
                      ) : (
                        <div className="px-4 py-2.5">
                          <span className="text-xs font-medium text-zinc-900">
                            {item.shortLabel}
                          </span>
                          <p className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {advice.issues.length > 0 && (
          <div
            data-testid="typography-advice-bar"
            role="status"
            aria-live="polite"
            className="h-8 px-4 border-b border-amber-200/70 bg-amber-50/80 flex items-center justify-between gap-2 text-amber-900"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium">排版提示：{advice.summaryText}</span>
            </div>
            <button
              type="button"
              data-testid="typography-advice-toggle"
              aria-expanded={adviceOpen}
              onClick={() => setAdviceOpen((prev) => !prev)}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>详情 ({advice.issues.length})</span>
              {adviceOpen ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}

        <div className="h-9 px-3.5 sm:px-4 flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 sm:gap-2 tabular-nums whitespace-nowrap overflow-hidden text-ellipsis min-w-0"
            data-testid="article-stats"
          >
            <span>{stats.totalChars.toLocaleString('zh-CN')} 字</span>
            <span aria-hidden="true">·</span>
            <span>约 {stats.readingMinutes} 分钟</span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">{stats.imageCount} 张图</span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">{stats.linkCount} 处外链</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {advice.issues.length === 0 && advice.paragraphCount > 0 && (
              <button
                type="button"
                data-testid="typography-advice-toggle"
                aria-expanded={adviceOpen}
                onClick={() => setAdviceOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 whitespace-nowrap cursor-pointer"
                title="点击查看段落长度统计"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>排版良好</span>
              </button>
            )}
            <span
              data-testid="saved-notice"
              className="text-zinc-400 whitespace-nowrap shrink-0 truncate max-w-[160px]"
              title={savedNotice}
            >
              {savedNotice}
            </span>
          </div>
        </div>
      </footer>
    </section>
  );
}
