import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Package,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { buildAndroidPackagingCommands, RuntimePlatformInfo } from '../utils/mobileLayout';

interface AndroidAppModalProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  platformInfo: RuntimePlatformInfo;
  onInstallPwa: () => Promise<boolean>;
  onClose: () => void;
}

export function AndroidAppModal({
  open,
  isInstallable,
  isInstalled,
  platformInfo,
  onInstallPwa,
  onClose,
}: AndroidAppModalProps) {
  const [packTab, setPackTab] = useState<'capacitor' | 'twa'>('capacitor');
  const [copiedKey, setCopiedKey] = useState<'capacitor' | 'twa' | null>(null);
  const [installing, setInstalling] = useState(false);

  if (!open) return null;

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://your-domain.com';
  const commands = buildAndroidPackagingCommands(origin);
  const activeCommand = packTab === 'capacitor' ? commands.capacitor : commands.twa;

  const handleCopyCommand = async (key: 'capacitor' | 'twa') => {
    try {
      await navigator.clipboard.writeText(commands[key]);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleTriggerInstall = async () => {
    setInstalling(true);
    try {
      await onInstallPwa();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-app-modal-title"
      data-testid="android-app-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
        {/* Mobile bottom-sheet drag indicator */}
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-100 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="android-app-modal-title"
              className="text-base font-bold text-zinc-900 flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4 text-[#07C160] shrink-0" aria-hidden="true" />
              <span>安装桌面 / 手机应用与安卓打包</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              已内置 PWA 离线引擎、自适应图标与 Capacitor 安卓工程配置，支持双端排版与一键封装 APK
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭安装与安卓打包窗口"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-5 space-y-5">
          {/* Direct PWA Install Callout */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900">
                {isInstalled
                  ? '已作为独立应用安装运行'
                  : isInstallable
                  ? '一键安装「墨简排版」到主屏幕'
                  : '浏览器直接安装为离线 App'}
              </p>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                {platformInfo.canInstallAsPwaHint}
              </p>
            </div>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                data-testid="pwa-install-btn"
                disabled={installing}
                onClick={handleTriggerInstall}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{installing ? '正在启动安装…' : '立即安装应用'}</span>
              </button>
            )}
          </div>

          {/* Android App Readiness Summary (Clean unboxed rows, zero pills) */}
          <div>
            <p className="text-xs font-semibold text-zinc-800 mb-2.5">安卓 App 打包就绪清单</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-zinc-600">
              {[
                {
                  title: 'Web App Manifest 与离线缓存',
                  desc: 'standalone 全屏模式 · Workbox 静态与字体缓存',
                },
                {
                  title: '安卓自适应 Maskable 图标',
                  desc: '含 192px / 512px 与安全区留白图标资源',
                },
                {
                  title: '触控与安全区适配',
                  desc: '底部拇指导航 · 软键盘自动避让 · 100dvh 安全区',
                },
                {
                  title: 'capacitor.config.json 已预置',
                  desc: '包名 app.mojian.editor · HTTPS WebView 安全策略',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-2 p-3 rounded-lg border border-zinc-200/80 bg-white"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#07C160] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">{item.title}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Packaging CLI Steps */}
          <div className="pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div
                role="tablist"
                aria-label="安卓打包方式切换"
                className="grid grid-cols-2 sm:inline-flex items-center p-0.5 bg-zinc-100 rounded-lg w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={packTab === 'capacitor'}
                  onClick={() => setPackTab('capacitor')}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    packTab === 'capacitor'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Package className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Capacitor APK</span>
                  <span className="hidden sm:inline">Capacitor 打包 APK（推荐）</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={packTab === 'twa'}
                  onClick={() => setPackTab('twa')}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    packTab === 'twa'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">TWA 封装</span>
                  <span className="hidden sm:inline">Bubblewrap TWA 封装</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleCopyCommand(packTab)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedKey === packTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">已复制命令</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>复制打包命令</span>
                  </>
                )}
              </button>
            </div>

            <pre className="p-3.5 rounded-xl bg-zinc-950 text-zinc-100 text-[12px] leading-relaxed font-code overflow-x-auto studio-scroll">
              <code>{activeCommand}</code>
            </pre>
            <p className="text-[11px] text-zinc-500 mt-2 leading-relaxed">
              {packTab === 'capacitor'
                ? '项目根目录已提供 capacitor.config.json，导出源码后执行上述命令即可生成完全离线可用的原生安卓 APK / AAB。'
                : '如果你已部署到 HTTPS 域名，Bubblewrap 可直接读取 /manifest.webmanifest 封装为超轻量的 Chrome Trusted Web Activity 安卓安装包。'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
