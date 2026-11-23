import { Check, Copy } from 'lucide-react';

interface TopBarProps {
  copyStatus: 'idle' | 'copied' | 'error';
  onCopyWeChat: () => void;
  onOpenTemplates: () => void;
  onOpenCloneStyle: () => void;
  onOpenSourceCode: () => void;
  onOpenGuide: () => void;
}

export function TopBar({
  copyStatus,
  onCopyWeChat,
  onOpenTemplates,
  onOpenCloneStyle,
  onOpenSourceCode,
  onOpenGuide,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-zinc-200/90 px-4 lg:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single text wordmark */}
      <a
        href="#top"
        onClick={(e) => e.preventDefault()}
        className="font-editorial text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
      >
        墨简排版
      </a>

      {/* Zone 2: 4 concise single-line navigation links */}
      <nav aria-label="主导航" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
        <button
          type="button"
          onClick={onOpenTemplates}
          className="hover:text-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-sm"
        >
          范文模板
        </button>
        <button
          type="button"
          onClick={onOpenCloneStyle}
          className="hover:text-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-sm"
        >
          克隆样式
        </button>
        <button
          type="button"
          onClick={onOpenSourceCode}
          className="hover:text-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-sm"
        >
          查看源码
        </button>
        <button
          type="button"
          onClick={onOpenGuide}
          className="hover:text-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-sm"
        >
          粘贴指引
        </button>
      </nav>

      {/* Zone 3: Single primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onCopyWeChat}
          data-testid="copy-wechat-btn"
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 ${
            copyStatus === 'copied'
              ? 'bg-emerald-700 text-white'
              : copyStatus === 'error'
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-[#07C160] text-white hover:bg-[#06AD56]'
          }`}
        >
          {copyStatus === 'copied' ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>已复制，去微信粘贴</span>
            </>
          ) : copyStatus === 'error' ? (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>复制失败，请查看源码</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>一键复制到公众号</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
