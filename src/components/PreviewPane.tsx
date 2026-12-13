import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  FileText,
  Monitor,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { ArticleMeta, PreviewViewportMode, WeChatComplianceAudit } from '../types/editor';

interface PreviewPaneProps {
  renderedHtml: string;
  audit: WeChatComplianceAudit;
  isEmpty: boolean;
  meta: ArticleMeta;
  viewportMode: PreviewViewportMode;
  onViewportModeChange: (mode: PreviewViewportMode) => void;
  onMetaChange: (nextMeta: ArticleMeta) => void;
  onLoadSample: () => void;
  onOpenGuide: () => void;
  onOpenTabletStyleDrawer?: () => void;
}

export function PreviewPane({
  renderedHtml,
  audit,
  isEmpty,
  meta,
  viewportMode,
  onViewportModeChange,
  onMetaChange,
  onLoadSample,
  onOpenGuide,
  onOpenTabletStyleDrawer,
}: PreviewPaneProps) {
  const [metaExpanded, setMetaExpanded] = useState(false);

  return (
    <section
      aria-label="公众号实时预览区"
      className="flex flex-col h-full bg-white md:bg-[#F3F4F6] min-w-0 relative"
    >
      {/* Tablet & Desktop preview stage control bar aligned at h-11 */}
      <div className="hidden md:flex h-11 px-3 lg:px-4 bg-[#F3F4F6] border-b border-zinc-200/80 items-center justify-between gap-2 shrink-0">
        <div
          role="group"
          aria-label="预览视口切换"
          className="inline-flex items-center p-0.5 bg-zinc-200/75 rounded-lg shrink-0"
        >
          <button
            type="button"
            onClick={() => onViewportModeChange('mobile')}
            aria-pressed={viewportMode === 'mobile'}
            className={`inline-flex items-center gap-1.5 px-2 lg:px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              viewportMode === 'mobile'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="lg:hidden">手机</span>
            <span className="hidden lg:inline">手机端 375px</span>
          </button>
          <button
            type="button"
            onClick={() => onViewportModeChange('desktop')}
            aria-pressed={viewportMode === 'desktop'}
            className={`inline-flex items-center gap-1.5 px-2 lg:px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              viewportMode === 'desktop'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="lg:hidden">宽屏</span>
            <span className="hidden lg:inline">宽屏阅读</span>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onOpenTabletStyleDrawer && (
            <button
              type="button"
              onClick={onOpenTabletStyleDrawer}
              data-testid="tablet-open-style-btn"
              className="inline-flex lg:hidden items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-700 hover:text-zinc-950 bg-white border border-zinc-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-[#07C160]" aria-hidden="true" />
              <span>样式</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenGuide}
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>粘贴指引</span>
          </button>
          <button
            type="button"
            onClick={() => setMetaExpanded((prev) => !prev)}
            aria-expanded={metaExpanded}
            className={`inline-flex items-center gap-1 px-2 lg:px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              metaExpanded
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="lg:hidden">信息</span>
            <span className="hidden lg:inline">文章信息</span>
          </button>
        </div>
      </div>

      {/* Collapsible WeChat article header metadata editor (Desktop & Mobile) */}
      {metaExpanded && (
        <div
          data-testid="article-meta-editor"
          className="px-4 py-3 bg-white border-b border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0"
        >
          <label className="flex flex-col gap-1 text-xs text-zinc-600 sm:col-span-2">
            <span>公众号展示标题</span>
            <input
              type="text"
              value={meta.title}
              onChange={(e) => onMetaChange({ ...meta, title: e.target.value })}
              placeholder="输入文章标题"
              className="px-3 py-2 md:py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-600">
            <span>公众号名称</span>
            <input
              type="text"
              value={meta.accountName}
              onChange={(e) => onMetaChange({ ...meta, accountName: e.target.value })}
              placeholder="例如：纸上风物志"
              className="px-3 py-2 md:py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs text-zinc-600">
              <span>作者</span>
              <input
                type="text"
                value={meta.author}
                onChange={(e) => onMetaChange({ ...meta, author: e.target.value })}
                placeholder="作者署名"
                className="px-3 py-2 md:py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-zinc-600">
              <span>日期</span>
              <input
                type="text"
                value={meta.publishDate}
                onChange={(e) => onMetaChange({ ...meta, publishDate: e.target.value })}
                placeholder="2026-11-22"
                className="px-3 py-2 md:py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white font-code tabular-nums"
              />
            </label>
          </div>
        </div>
      )}

      {/* Scrollable WeChat preview surface: full-bleed native reading on phones (<md), framed studio on tablet/desktop */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-0 py-0 md:px-4 md:py-6 flex flex-col md:flex-row md:justify-center md:items-start">
        {/* Scrollable mobile-only compact utility row (does NOT count toward fixed sticky cap!) */}
        <div className="md:hidden px-4 py-2.5 border-b border-zinc-100 bg-zinc-50/70 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {audit.ok ? '微信全内联规范已通过' : audit.issues[0]}
            </span>
          </div>
          <button
            type="button"
            data-testid="mobile-meta-toggle-btn"
            onClick={() => setMetaExpanded((prev) => !prev)}
            aria-expanded={metaExpanded}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metaExpanded
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-700 bg-white border border-zinc-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>文章信息</span>
          </button>
        </div>

        <div
          data-testid="wechat-preview-frame"
          className={`w-full bg-white transition-all duration-200 md:border md:border-zinc-200/90 md:shadow-xs ${
            viewportMode === 'mobile'
              ? 'md:max-w-[390px] md:rounded-[24px] md:overflow-hidden'
              : 'md:max-w-[680px] md:rounded-xl md:overflow-hidden'
          }`}
        >
          {/* Authentic minimal WeChat mobile top bar (only shown inside framed desktop/tablet preview, never doubled on real phones) */}
          {viewportMode === 'mobile' && (
            <div className="hidden md:flex px-5 pt-3 pb-2.5 border-b border-zinc-100 items-center justify-between text-[11px] text-zinc-400 select-none">
              <span className="font-code font-medium text-zinc-700 tabular-nums">9:41</span>
              <span className="text-xs font-medium text-zinc-600 truncate max-w-[180px]">
                {meta.accountName || '公众号文章预览'}
              </span>
              <span className="tracking-widest text-zinc-400" aria-hidden="true">
                •••
              </span>
            </div>
          )}

          {/* Simulated WeChat Official Account article header */}
          <div
            className={
              viewportMode === 'mobile'
                ? 'px-4 sm:px-5 pt-5 pb-10 md:pb-8'
                : 'px-4 sm:px-6 md:px-10 pt-5 md:pt-8 pb-12'
            }
          >
            {meta.title && !isEmpty && (
              <div className="mb-6 pb-4 border-b border-zinc-100">
                <h2 className="text-[21px] font-bold leading-[1.4] text-zinc-900 mb-3 text-balance">
                  {meta.title}
                </h2>
                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[13px] text-zinc-400">
                  {meta.author && <span>{meta.author}</span>}
                  {meta.accountName && (
                    <span className="text-[#576B95] font-medium">{meta.accountName}</span>
                  )}
                  {meta.publishDate && (
                    <span className="tabular-nums">{meta.publishDate}</span>
                  )}
                </div>
              </div>
            )}

            {/* Live rendered inline-styled WeChat HTML */}
            {isEmpty ? (
              <div className="py-16 text-center flex flex-col items-center">
                <FileText className="w-8 h-8 text-zinc-300 mb-3" aria-hidden="true" />
                <p className="text-sm font-medium text-zinc-700 mb-1">画布当前为空</p>
                <p className="text-xs text-zinc-500 mb-5 max-w-[240px] leading-relaxed">
                  在写作区输入 Markdown 文稿，或载入内置范文立即体验微信公众号实时排版。
                </p>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded-lg transition-colors cursor-pointer"
                >
                  载入推荐范文
                </button>
              </div>
            ) : (
              <div
                data-testid="wechat-rendered-article"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Quiet bottom compliance bar (Desktop & Tablet aligned at h-9; mobile shows compliance cleanly in scrollable strip above) */}
      <footer
        data-testid="wechat-compliance-bar"
        className="hidden md:flex h-9 px-4 border-t border-zinc-200/80 bg-white/85 items-center justify-between gap-3 text-[11px] text-zinc-500 shrink-0"
      >
        {audit.ok ? (
          <div className="flex items-center gap-2 min-w-0 truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="text-emerald-700 font-medium shrink-0">微信规范通过</span>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="truncate">零 &lt;div&gt; · 零 &lt;style&gt; · 全内联样式</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0 truncate text-amber-700">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{audit.issues.join(' · ')}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onOpenGuide}
          className="font-code text-[10px] text-zinc-400 hover:text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ctrl/Cmd + Shift + C 快速复制
        </button>
      </footer>
    </section>
  );
}
