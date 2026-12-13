import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { copyPlainText, downloadTextFile } from '../utils/clipboard';

interface SourceCodeModalProps {
  open: boolean;
  html: string;
  markdown: string;
  title: string;
  footnoteCount: number;
  imageCount: number;
  onClose: () => void;
}

export function SourceCodeModal({
  open,
  html,
  markdown,
  title,
  footnoteCount,
  imageCount,
  onClose,
}: SourceCodeModalProps) {
  const [copiedHtml, setCopiedHtml] = useState(false);

  if (!open) return null;

  const safeSlug = (title || 'wechat-article').replace(/[^\u4e00-\u9fffA-Za-z0-9_-]+/g, '-').slice(0, 32);

  const handleCopyHtml = async () => {
    const ok = await copyPlainText(html);
    if (ok) {
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-3xl max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="source-modal-title" className="text-base font-bold text-zinc-900">
              微信公众号内联 HTML 源码
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              全内联样式 · 无外部 CSS 类 · {footnoteCount} 条文末脚注 · {imageCount} 张图片 ·{' '}
              {(new Blob([html]).size / 1024).toFixed(1)} KB
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭源码窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-auto studio-scroll p-5 bg-zinc-950">
          <pre className="text-xs leading-relaxed text-zinc-200 font-code whitespace-pre-wrap break-all">
            {html}
          </pre>
        </div>

        <div className="px-6 py-3.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${title || '公众号排版稿'}</title></head><body style="max-width:680px;margin:32px auto;padding:0 16px;">${html}</body></html>`,
                  `${safeSlug}.html`,
                  'text/html;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>下载 HTML</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(markdown, `${safeSlug}.md`, 'text/markdown;charset=utf-8')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>下载 Markdown</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyHtml}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            {copiedHtml ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>已复制 HTML 代码</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>复制 HTML 源码</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
