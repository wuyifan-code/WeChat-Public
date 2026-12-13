import { useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import { ARTICLE_TEMPLATES } from '../data/templates';
import { getThemeById } from '../data/themes';
import { ArticleTemplate } from '../types/editor';

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (template: ArticleTemplate) => void;
}

export function TemplatesModal({ open, onClose, onApplyTemplate }: TemplatesModalProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-4xl max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="templates-modal-title" className="text-base font-bold text-zinc-900">
              刊物范文模板
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              选择一篇示例稿件，将同时载入对应正文结构与推荐排版主题
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭范文模板窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto studio-scroll grid grid-cols-1 md:grid-cols-2 gap-5">
          {ARTICLE_TEMPLATES.map((tpl) => {
            const recTheme = getThemeById(tpl.recommendedTheme);
            const isBroken = Boolean(failedImages[tpl.id]);
            return (
              <article
                key={tpl.id}
                className="flex flex-col border border-zinc-200 rounded-xl overflow-hidden bg-white hover:border-zinc-400 transition-colors"
              >
                <div className="aspect-16/9 w-full bg-zinc-100 overflow-hidden relative">
                  {isBroken ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-100 text-zinc-400 px-4 text-center">
                      <ImageOff className="w-5 h-5 mb-1.5" aria-hidden="true" />
                      <span className="text-xs">{tpl.category}</span>
                    </div>
                  ) : (
                    <img
                      src={tpl.coverImage}
                      alt={tpl.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [tpl.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-2">
                    <span>{tpl.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>推荐「{recTheme.name}」</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-900 leading-snug mb-2">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed flex-1 mb-4">
                    {tpl.summary}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyTemplate(tpl);
                      onClose();
                    }}
                    className="w-full py-2 px-3 text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-900 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    载入此范文
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
