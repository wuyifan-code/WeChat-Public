import {
  BookOpen,
  ChevronRight,
  Code2,
  Download,
  History,
  LayoutTemplate,
  Smartphone,
  Wand2,
  X,
} from 'lucide-react';

interface MobileToolSheetProps {
  open: boolean;
  backupCount: number;
  isInstallable: boolean;
  isInstalled: boolean;
  onClose: () => void;
  onOpenTemplates: () => void;
  onOpenCloneStyle: () => void;
  onOpenBackups: () => void;
  onOpenSourceCode: () => void;
  onOpenGuide: () => void;
  onOpenAndroidApp: () => void;
  onInstallPwa: () => Promise<boolean>;
}

export function MobileToolSheet({
  open,
  backupCount,
  isInstallable,
  isInstalled,
  onClose,
  onOpenTemplates,
  onOpenCloneStyle,
  onOpenBackups,
  onOpenSourceCode,
  onOpenGuide,
  onOpenAndroidApp,
  onInstallPwa,
}: MobileToolSheetProps) {
  if (!open) return null;

  const runAndClose = (fn: () => void) => {
    onClose();
    fn();
  };

  const rows = [
    {
      id: 'templates',
      icon: LayoutTemplate,
      title: '范文模板',
      subtitle: '内置多风格公众号示例文章一键载入',
      onClick: () => runAndClose(onOpenTemplates),
    },
    {
      id: 'clone',
      icon: Wand2,
      title: '克隆文章样式',
      subtitle: '粘贴喜欢的公众号正文或截图自动提取配色与边距',
      onClick: () => runAndClose(onOpenCloneStyle),
    },
    {
      id: 'backups',
      icon: History,
      title: '恢复最近备份',
      subtitle:
        backupCount > 0
          ? `本地已保存 ${backupCount} 份持久快照，随时回退`
          : 'IndexedDB + 本地双层持久备份',
      onClick: () => runAndClose(onOpenBackups),
    },
    {
      id: 'source',
      icon: Code2,
      title: '查看内联源码',
      subtitle: '预览并复制纯内联微信兼容 HTML 代码',
      onClick: () => runAndClose(onOpenSourceCode),
    },
    {
      id: 'guide',
      icon: BookOpen,
      title: '公众号粘贴指引',
      subtitle: '手机端与电脑端粘贴到微信后台的操作说明',
      onClick: () => runAndClose(onOpenGuide),
    },
    {
      id: 'android',
      icon: Smartphone,
      title: '安装应用 / 安卓打包',
      subtitle: isInstalled
        ? '已运行在独立应用模式 · 查看 APK 打包步骤'
        : '添加到手机桌面离线使用，或打包为原生安卓 APK',
      onClick: () => runAndClose(onOpenAndroidApp),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-tool-sheet-title"
      data-testid="mobile-tool-sheet"
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-2xl border-t border-zinc-200 shadow-2xl overflow-hidden pb-safe">
        <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>

        <div className="px-5 py-2.5 border-b border-zinc-100 flex items-center justify-between">
          <h2 id="mobile-tool-sheet-title" className="text-sm font-bold text-zinc-900">
            排版工具箱
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭工具箱"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Direct one-tap PWA install banner when Chromium beforeinstallprompt is active */}
        {!isInstalled && isInstallable && (
          <div className="px-4 pt-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                void onInstallPwa();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#07C160] hover:bg-[#06AD56] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>一键安装「墨简排版」到手机桌面</span>
            </button>
          </div>
        )}

        <div className="p-2 divide-y divide-zinc-100 max-h-[70dvh] overflow-y-auto studio-scroll">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                data-testid={`mobile-tool-${row.id}`}
                onClick={row.onClick}
                className="w-full min-h-[56px] px-3 py-3 flex items-center justify-between gap-3 text-left active:bg-zinc-50 hover:bg-zinc-50/80 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 truncate">{row.title}</p>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{row.subtitle}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
