import { useState } from 'react';
import { Monitor, Smartphone, SlidersHorizontal, FileText } from 'lucide-react';
import { ArticleMeta, PreviewViewportMode } from '../types/editor';

interface PreviewPaneProps {
  renderedHtml: string;
  isEmpty: boolean;
  meta: ArticleMeta;
  viewportMode: PreviewViewportMode;
  onViewportModeChange: (mode: PreviewViewportMode) => void;
  onMetaChange: (nextMeta: ArticleMeta) => void;
  onLoadSample: () => void;
}

export function PreviewPane({
  renderedHtml,
  isEmpty,
  meta,
  viewportMode,
  onViewportModeChange,
  onMetaChange,
  onLoadSample,
}: PreviewPaneProps) {
  const [metaExpanded, setMetaExpanded] = useState(false);

  return (
    <section
      aria-label="公众号实时预览区"
      className="flex flex-col h-full bg-[#F3F4F6] min-w-0 relative"
    >
      {/* Desktop preview stage control bar aligned at h-11; hidden on mobile to keep top chrome compact */}
      <div className="hidden lg:flex h-11 px-4 bg-[#F3F4F6] border-b border-zinc-200/80 items-center justify-between gap-3 shrink-0">
        <div
          role="group"
          aria-label="预览视口切换"
          className="inline-flex items-center p-0.5 bg-zinc-200/75 rounded-lg"
        >
          <button
            type="button"
            onClick={() => onViewportModeChange('mobile')}
            aria-pressed={viewportMode === 'mobile'}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              viewportMode === 'mobile'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>手机端 375px</span>
          </button>
          <button
            type="button"
            onClick={() => onViewportModeChange('desktop')}
            aria-pressed={viewportMode === 'desktop'}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              viewportMode === 'desktop'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            <span>宽屏阅读</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMetaExpanded((prev) => !prev)}
          aria-expanded={metaExpanded}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            metaExpanded
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>文章信息</span>
        </button>
      </div>

      {/* Optional collapsible WeChat article header metadata editor */}
      {metaExpanded && (
        <div className="px-4 py-3 bg-white border-b border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
          <label className="flex flex-col gap-1 text-xs text-zinc-600 sm:col-span-2">
            <span>公众号展示标题</span>
            <input
              type="text"
              value={meta.title}
              onChange={(e) => onMetaChange({ ...meta, title: e.target.value })}
              placeholder="输入文章标题"
              className="px-3 py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-600">
            <span>公众号名称</span>
            <input
              type="text"
              value={meta.accountName}
              onChange={(e) => onMetaChange({ ...meta, accountName: e.target.value })}
              placeholder="例如：纸上风物志"
              className="px-3 py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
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
                className="px-3 py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-zinc-600">
              <span>日期</span>
              <input
                type="text"
                value={meta.publishDate}
                onChange={(e) => onMetaChange({ ...meta, publishDate: e.target.value })}
                placeholder="2026-11-22"
                className="px-3 py-1.5 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:border-emerald-600 focus:bg-white font-code tabular-nums"
              />
            </label>
          </div>
        </div>
      )}

      {/* Scrollable WeChat preview surface */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-6 flex justify-center items-start">
        <div
          data-testid="wechat-preview-frame"
          className={`w-full bg-white border border-zinc-200/90 shadow-xs transition-all duration-200 ${
            viewportMode === 'mobile'
              ? 'max-w-[390px] rounded-[24px] overflow-hidden'
              : 'max-w-[680px] rounded-xl overflow-hidden'
          }`}
        >
          {/* Authentic minimal WeChat mobile top bar */}
          {viewportMode === 'mobile' && (
            <div className="px-5 pt-3 pb-2.5 border-b border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400 select-none">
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
          <div className={viewportMode === 'mobile' ? 'px-5 pt-5 pb-8' : 'px-10 pt-8 pb-12'}>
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
                  在左侧输入 Markdown 文稿，或载入内置范文立即体验微信公众号实时排版。
                </p>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded-lg transition-colors cursor-pointer"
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
    </section>
  );
}
