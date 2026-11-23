import { useRef, useState } from 'react';
import {
  Bold,
  ChevronDown,
  Code2,
  FileUp,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Table,
  Trash2,
} from 'lucide-react';
import { WECHAT_SNIPPETS } from '../data/templates';
import { ArticleMeta, ArticleStats } from '../types/editor';
import { isSupportedMarkdownFile, parseImportedMarkdown } from '../utils/markdownImport';

interface EditorPaneProps {
  markdown: string;
  stats: ArticleStats;
  savedNotice: string;
  onChange: (nextMarkdown: string) => void;
  onImportMarkdown: (
    importedMarkdown: string,
    extractedMeta: Partial<ArticleMeta>,
    fileName: string
  ) => void;
  onOpenImageModal: () => void;
  onClearRequest: () => void;
}

export function EditorPane({
  markdown,
  stats,
  savedNotice,
  onChange,
  onImportMarkdown,
  onOpenImageModal,
  onClearRequest,
}: EditorPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importError, setImportError] = useState('');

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
    'inline-flex items-center justify-center w-6 h-7 rounded-md text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 shrink-0';

  return (
    <section
      aria-label="Markdown 写作区"
      className="flex flex-col h-full bg-white border-r border-zinc-200/90 min-w-0"
    >
      {/* Single-row h-11 formatting toolbar aligned with center and right column headers */}
      <div className="h-11 px-2.5 border-b border-zinc-200/80 flex items-center justify-between gap-1.5 bg-white shrink-0">
        <div
          data-testid="editor-format-strip"
          className="flex items-center gap-0 flex-nowrap overflow-x-auto min-w-0"
        >
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入一级标题"
            title="一级标题 (#)"
            onClick={() => insertBlock('# 一级标题\n')}
          >
            <Heading1 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入二级标题"
            title="二级标题 (##)"
            onClick={() => insertBlock('## 二级小节标题\n')}
          >
            <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={toolbarBtn}
            aria-label="插入三级标题"
            title="三级标题 (###)"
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
            aria-label="插入有序列表"
            title="有序列表 (1.)"
            onClick={() => insertBlock('1. 第一步\n2. 第二步\n')}
          >
            <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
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

        {/* Right side: Import MD, Snippet dropdown & Clear */}
        <div className="flex items-center gap-0.5 shrink-0 relative">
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
            title="导入本地 .md 文档（也支持直接拖入写作区）"
            className="inline-flex items-center gap-1 px-1.5 h-7 rounded-md text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>导入MD</span>
          </button>

          <button
            type="button"
            aria-expanded={snippetsOpen}
            aria-haspopup="menu"
            onClick={() => setSnippetsOpen((prev) => !prev)}
            className="inline-flex items-center gap-0.5 px-1.5 h-7 rounded-md text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>组件</span>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {snippetsOpen && (
            <div
              role="menu"
              className="absolute right-8 top-9 z-30 w-40 bg-white border border-zinc-200 rounded-lg shadow-lg py-1"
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
                  className="w-full text-left px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className="inline-flex items-center justify-center w-6 h-7 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            aria-label="清空正文内容"
            title="清空正文"
            onClick={onClearRequest}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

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
          className="w-full h-full resize-none px-5 py-4 text-[14px] leading-[1.8] text-zinc-800 bg-white placeholder:text-zinc-400 focus:outline-none studio-scroll font-code"
        />

        {isDraggingFile && (
          <div className="absolute inset-3 z-20 rounded-xl border-2 border-dashed border-[#07C160] bg-emerald-50/90 flex flex-col items-center justify-center pointer-events-none">
            <FileUp className="w-7 h-7 text-[#07C160] mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-zinc-900">松开即可导入 Markdown 文档</p>
            <p className="text-xs text-zinc-500 mt-1">支持 .md / .markdown / .txt，自动识别文首 Frontmatter 标题</p>
          </div>
        )}
      </div>

      {/* Quiet unboxed metrics bar */}
      <footer className="h-9 shrink-0 px-5 border-t border-zinc-200/80 bg-zinc-50/70 flex items-center justify-between text-xs text-zinc-500">
        <div
          className="flex items-center gap-2 tabular-nums whitespace-nowrap overflow-hidden text-ellipsis"
          data-testid="article-stats"
        >
          <span>{stats.totalChars.toLocaleString('zh-CN')} 字</span>
          <span aria-hidden="true">·</span>
          <span>约 {stats.readingMinutes} 分钟阅读</span>
          <span aria-hidden="true">·</span>
          <span>{stats.imageCount} 张图</span>
          <span aria-hidden="true">·</span>
          <span>{stats.linkCount} 处外链</span>
        </div>
        <span
          data-testid="saved-notice"
          className="text-zinc-400 whitespace-nowrap shrink-0 ml-2 truncate max-w-[180px]"
          title={savedNotice}
        >
          {savedNotice}
        </span>
      </footer>
    </section>
  );
}
