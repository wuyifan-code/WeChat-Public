export type ViewportCategory = 'phone' | 'tablet' | 'desktop';

export interface RuntimePlatformInfo {
  os: 'android' | 'ios' | 'desktop';
  isStandalone: boolean;
  isAndroidWebView: boolean;
  canInstallAsPwaHint: string;
}

export interface CapacitorConfigLike {
  appId?: string;
  appName?: string;
  webDir?: string;
  server?: {
    androidScheme?: string;
  };
}

/**
 * Classifies viewport width into phone (<768), tablet/foldable (768..1023), or desktop (>=1024).
 */
export function classifyViewportMode(width: number): ViewportCategory {
  if (width < 768) return 'phone';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Detects whether a mobile virtual keyboard is currently open based on layout vs visual viewport height.
 */
export function isVirtualKeyboardOpen(layoutHeight: number, visualHeight: number): boolean {
  if (layoutHeight <= 0 || visualHeight <= 0) return false;
  const delta = layoutHeight - visualHeight;
  return delta >= 140 && visualHeight / layoutHeight < 0.82;
}

/**
 * Identifies Android / iOS / Desktop and whether running inside a standalone PWA or Android WebView.
 */
export function detectRuntimePlatform(
  userAgent: string,
  isStandalone: boolean
): RuntimePlatformInfo {
  const ua = (userAgent || '').toLowerCase();
  const isAndroid = ua.includes('android');
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroidWebView =
    isAndroid && (ua.includes('; wv)') || ua.includes('capacitor') || ua.includes('crosswalk'));

  const os: RuntimePlatformInfo['os'] = isAndroid ? 'android' : isIOS ? 'ios' : 'desktop';

  let canInstallAsPwaHint = '在 Chrome / Edge 地址栏点击「安装」图标，或直接通过 Capacitor 打包安卓 APK';
  if (isStandalone || isAndroidWebView) {
    canInstallAsPwaHint = '当前已运行在独立应用模式，支持离线写作与本地双层备份';
  } else if (isAndroid) {
    canInstallAsPwaHint = '在安卓 Chrome 右上角菜单点击「添加到主屏幕 / 安装应用」即可像原生 App 一样启动';
  } else if (isIOS) {
    canInstallAsPwaHint = '在 Safari 底部点击「分享」按钮，选择「添加到主屏幕」即可独立全屏使用';
  }

  return {
    os,
    isStandalone,
    isAndroidWebView,
    canInstallAsPwaHint,
  };
}

/**
 * Validates Capacitor Android configuration for clean APK/AAB builds.
 */
export function validateCapacitorAndroidConfig(config: CapacitorConfigLike): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const appId = config.appId?.trim() ?? '';
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(appId)) {
    issues.push('appId 需为合法反向域名包名（如 app.mojian.editor）');
  }
  if (!config.appName?.trim()) {
    issues.push('缺少 appName 应用名称');
  }
  if (!config.webDir?.trim()) {
    issues.push('缺少 webDir 构建产物目录');
  }
  if (config.server?.androidScheme && config.server.androidScheme !== 'https') {
    issues.push('建议将 server.androidScheme 设为 https 以保证 IndexedDB 与剪贴板权限正常');
  }
  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Builds copy-ready CLI steps for packaging the app as a native Android APK/AAB.
 */
export function buildAndroidPackagingCommands(manifestOrigin: string): {
  capacitor: string;
  twa: string;
} {
  const cleanOrigin = (manifestOrigin || 'https://your-domain.com').replace(/\/+$/, '');
  const capacitor = [
    '# 1. 安装 Capacitor 安卓打包依赖',
    'npm install @capacitor/core @capacitor/android',
    'npm install -D @capacitor/cli',
    '',
    '# 2. 构建前端生产包并同步至安卓工程（已内置 capacitor.config.json）',
    'npm run build',
    'npx cap add android',
    'npx cap sync android',
    '',
    '# 3. 在 Android Studio 中打开并生成签名 APK / AAB',
    'npx cap open android',
  ].join('\n');

  const twa = [
    '# 使用 Google Bubblewrap 将 PWA 直接封装为轻量安卓 TWA APK',
    'npm install -g @bubblewrap/cli',
    `bubblewrap init --manifest=${cleanOrigin}/manifest.webmanifest`,
    'bubblewrap build',
  ].join('\n');

  return { capacitor, twa };
}
