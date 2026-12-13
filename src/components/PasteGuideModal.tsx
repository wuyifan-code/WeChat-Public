import { X } from 'lucide-react';

interface PasteGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function PasteGuideModal({ open, onClose }: PasteGuideModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-lg max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 id="guide-modal-title" className="text-base font-bold text-zinc-900">
            粘贴到微信公众号编辑器指引
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭指引窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-zinc-700 leading-relaxed">
          <div className="flex gap-3.5">
            <span className="font-code text-xs font-bold text-zinc-900 pt-0.5 tabular-nums shrink-0">
              01.
            </span>
            <div>
              <p className="font-semibold text-zinc-900 mb-1">点击右上角「一键复制到公众号」</p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                工具会将当前预览效果完整转换为微信公众平台兼容的内联样式 HTML，并写入剪贴板（也可以使用快捷键{' '}
                <span className="font-code text-zinc-700">Ctrl / ⌘ + Shift + C</span>）。
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <span className="font-code text-xs font-bold text-zinc-900 pt-0.5 tabular-nums shrink-0">
              02.
            </span>
            <div>
              <p className="font-semibold text-zinc-900 mb-1">打开微信公众平台正文框直接粘贴</p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                进入微信公众平台后台（mp.weixin.qq.com）新建图文消息，点击正文输入区域后按{' '}
                <span className="font-code text-zinc-700">Ctrl+V</span> 或{' '}
                <span className="font-code text-zinc-700">⌘+V</span>，即可完整保留字号、行距、配色、引用块、代码块与文末脚注。
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <span className="font-code text-xs font-bold text-zinc-900 pt-0.5 tabular-nums shrink-0">
              03.
            </span>
            <div>
              <p className="font-semibold text-zinc-900 mb-1">关于外链与图片的小贴士</p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                由于微信公众平台不允许正文跳转到外部网站，建议保持右侧「外链转文末脚注」开启。若正文包含本地上传的图片，粘贴后请确认微信编辑器是否已完成自动转存，或在微信后台直接替换上传。
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-zinc-200 bg-zinc-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
