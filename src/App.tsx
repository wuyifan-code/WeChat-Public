import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AndroidAppModal } from './components/AndroidAppModal';
import { BackupModal } from './components/BackupModal';
import { CloneStyleModal } from './components/CloneStyleModal';
import { EditorPane } from './components/EditorPane';
import { ImageInsertModal } from './components/ImageInsertModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileToolSheet } from './components/MobileToolSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PasteGuideModal } from './components/PasteGuideModal';
import { PreviewPane } from './components/PreviewPane';
import { SourceCodeModal } from './components/SourceCodeModal';
import { StyleInspector } from './components/StyleInspector';
import { TemplatesModal } from './components/TemplatesModal';
import { TopBar } from './components/TopBar';
import { ARTICLE_TEMPLATES } from './data/templates';
import { DEFAULT_TYPOGRAPHY_SETTINGS, getThemeById } from './data/themes';
import { usePWAInstall, useVirtualKeyboard } from './hooks/usePWAInstall';
import {
  ArticleMeta,
  ArticleTemplate,
  CustomSavedStyle,
  MobileWorkspaceTab,
  PreviewViewportMode,
  ThemeId,
  TypographySettings,
} from './types/editor';
import { copyHtmlToWeChat } from './utils/clipboard';
import {
  BackupReason,
  createBackupSnapshot,
  DraftBackupSnapshot,
  findRecoverableBackup,
  loadAllDraftBackups,
  persistDraftBackup,
  persistDraftBackupSync,
  removeDraftBackup,
  shouldRecordBackup,
} from './utils/draftBackup';
import { normalizeMarkdownPunctuation } from './utils/punctuation';
import { analyzeTypographyAdvice } from './utils/typographyAdvice';
import {
  computeArticleStats,
  extractTitleFromMarkdown,
  renderMarkdownToWeChatHtml,
} from './utils/wechatRenderer';

const STORAGE_KEYS = {
  markdown: 'mojian_draft_markdown_v1',
  settings: 'mojian_typography_settings_v1',
  meta: 'mojian_article_meta_v1',
  savedStyles: 'mojian_saved_styles_v1',
};

const INITIAL_TEMPLATE = ARTICLE_TEMPLATES[0];

function loadSavedString(key: string, fallback: string): string {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? saved : fallback;
  } catch {
    return fallback;
  }
}

function loadSavedJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [markdown, setMarkdown] = useState<string>(() =>
    loadSavedString(STORAGE_KEYS.markdown, INITIAL_TEMPLATE.markdown)
  );
  const [settings, setSettings] = useState<TypographySettings>(() =>
    loadSavedJson(STORAGE_KEYS.settings, DEFAULT_TYPOGRAPHY_SETTINGS)
  );
  const [meta, setMeta] = useState<ArticleMeta>(() => {
    const loaded = loadSavedJson(STORAGE_KEYS.meta, INITIAL_TEMPLATE.meta);
    let hasSavedMarkdown = false;
    try {
      hasSavedMarkdown = localStorage.getItem(STORAGE_KEYS.markdown) !== null;
    } catch {
      hasSavedMarkdown = false;
    }
    if (!hasSavedMarkdown) {
      return { ...loaded, title: INITIAL_TEMPLATE.meta.title };
    }
    return loaded;
  });
  const [savedStyles, setSavedStyles] = useState<CustomSavedStyle[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.savedStyles);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CustomSavedStyle[];
      return Array.isArray(parsed)
        ? parsed.map((item) => ({
            ...item,
            settings: { ...DEFAULT_TYPOGRAPHY_SETTINGS, ...item.settings },
          }))
        : [];
    } catch {
      return [];
    }
  });
  const [activeSavedStyleId, setActiveSavedStyleId] = useState<string | null>(null);
  const [viewportMode, setViewportMode] = useState<PreviewViewportMode>('mobile');
  const [mobileTab, setMobileTab] = useState<MobileWorkspaceTab>('preview');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [savedNotice, setSavedNotice] = useState<string>('已自动保存');
  const skipNextAutoSaveNoticeRef = useRef(false);
  const noticeTimerRef = useRef<number | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [backups, setBackups] = useState<DraftBackupSnapshot[]>([]);
  const [backupStorageEngine, setBackupStorageEngine] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [recoverableBannerBackup, setRecoverableBannerBackup] = useState<DraftBackupSnapshot | null>(null);
  const latestStateRef = useRef({ markdown, meta, settings, backups });
  latestStateRef.current = { markdown, meta, settings, backups };

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [cloneStyleOpen, setCloneStyleOpen] = useState(false);
  const [backupsOpen, setBackupsOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [androidAppOpen, setAndroidAppOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [tabletStyleDrawerOpen, setTabletStyleDrawerOpen] = useState(false);

  const { isInstallable, isInstalled, platformInfo, install: installPwa } = usePWAInstall();
  const isKeyboardOpen = useVirtualKeyboard();

  // Sync changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.markdown, markdown);
      if (skipNextAutoSaveNoticeRef.current) {
        skipNextAutoSaveNoticeRef.current = false;
      } else {
        setSavedNotice('已自动保存');
      }
    } catch {
      setSavedNotice('本地存储不可用');
    }
  }, [markdown]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify(meta));
    } catch {
      // Ignore storage quota issues
    }
  }, [meta]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedStyles, JSON.stringify(savedStyles));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedStyles]);

  const showTemporaryNotice = useCallback((text: string, durationMs = 5000) => {
    skipNextAutoSaveNoticeRef.current = true;
    setSavedNotice(text);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setSavedNotice('已自动保存');
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  const recordBackupSnapshot = useCallback(
    async (
      reason: BackupReason,
      overrideMarkdown?: string,
      overrideMeta?: ArticleMeta,
      overrideSettings?: TypographySettings
    ) => {
      const current = latestStateRef.current;
      const md = overrideMarkdown ?? current.markdown;
      const m = overrideMeta ?? current.meta;
      const s = overrideSettings ?? current.settings;
      if (!shouldRecordBackup(md, current.backups[0], reason)) {
        return;
      }
      const snapshot = createBackupSnapshot(md, m, s, reason);
      const nextList = await persistDraftBackup(snapshot, current.backups);
      setBackups(nextList);
    },
    []
  );

  // Hydrate durable backups from IndexedDB + localStorage mirror on mount
  useEffect(() => {
    let active = true;
    void loadAllDraftBackups().then(({ snapshots, storageEngine }) => {
      if (!active) return;
      setBackups(snapshots);
      setBackupStorageEngine(storageEngine);
      const recoverable = findRecoverableBackup(snapshots, latestStateRef.current.markdown);
      // Surface one-click recovery banner if IndexedDB holds an unsaved/newer draft differing from loaded canvas
      if (recoverable && recoverable.markdown.trim() !== INITIAL_TEMPLATE.markdown.trim()) {
        setRecoverableBannerBackup(recoverable);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Debounced durable backup into IndexedDB + localStorage mirror while writing
  useEffect(() => {
    const trimmed = markdown.trim();
    if (!trimmed || trimmed === INITIAL_TEMPLATE.markdown.trim()) return;
    const timer = window.setTimeout(() => {
      void recordBackupSnapshot('auto');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [markdown, meta, settings, recordBackupSnapshot]);

  // Synchronous emergency checkpoint right before accidental page refresh or tab close
  useEffect(() => {
    const flushBeforeUnload = () => {
      const current = latestStateRef.current;
      if (current.markdown.trim() === INITIAL_TEMPLATE.markdown.trim()) {
        return;
      }
      if (!shouldRecordBackup(current.markdown, current.backups[0], 'before-unload')) {
        return;
      }
      const snapshot = createBackupSnapshot(
        current.markdown,
        current.meta,
        current.settings,
        'before-unload'
      );
      persistDraftBackupSync(snapshot, current.backups);
    };
    window.addEventListener('beforeunload', flushBeforeUnload);
    window.addEventListener('pagehide', flushBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', flushBeforeUnload);
      window.removeEventListener('pagehide', flushBeforeUnload);
    };
  }, []);

  const renderResult = useMemo(
    () => renderMarkdownToWeChatHtml(markdown, settings),
    [markdown, settings]
  );

  const stats = useMemo(() => computeArticleStats(markdown), [markdown]);
  const typographyAdvice = useMemo(() => analyzeTypographyAdvice(markdown), [markdown]);

  const handleMarkdownChange = useCallback((next: string) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setMarkdown(next);
    const extracted = extractTitleFromMarkdown(next);
    if (extracted) {
      setMeta((prev) => (prev.title === extracted ? prev : { ...prev, title: extracted }));
    }
  }, []);

  const handleImportMarkdown = useCallback(
    (importedMarkdown: string, extractedMeta: Partial<ArticleMeta>, fileName: string) => {
      void recordBackupSnapshot('before-import');
      setRecoverableBannerBackup(null);
      showTemporaryNotice(`已导入 ${fileName}`, 6000);
      setMarkdown(importedMarkdown);
      if (Object.keys(extractedMeta).length > 0) {
        setMeta((prev) => ({
          ...prev,
          ...extractedMeta,
        }));
      }
    },
    [recordBackupSnapshot, showTemporaryNotice]
  );

  const handleNormalizePunctuation = useCallback(() => {
    showTemporaryNotice('已规范全角标点', 5000);
    setMarkdown((prev) => normalizeMarkdownPunctuation(prev));
  }, [showTemporaryNotice]);

  const handleRestoreBackup = useCallback(
    (snapshot: DraftBackupSnapshot) => {
      const current = latestStateRef.current;
      // Preserve current non-empty user draft before restoring so restore is always reversible
      if (
        current.markdown.trim() &&
        current.markdown.trim() !== INITIAL_TEMPLATE.markdown.trim() &&
        current.markdown.trim() !== snapshot.markdown.trim()
      ) {
        const safetySnap = createBackupSnapshot(
          current.markdown,
          current.meta,
          current.settings,
          'auto'
        );
        void persistDraftBackup(safetySnap, current.backups).then(setBackups);
      }
      setRecoverableBannerBackup(null);
      setActiveSavedStyleId(null);
      showTemporaryNotice('已恢复最近备份', 5000);
      setMarkdown(snapshot.markdown);
      setMeta({ ...snapshot.meta });
      setSettings({ ...DEFAULT_TYPOGRAPHY_SETTINGS, ...snapshot.settings });
    },
    [showTemporaryNotice]
  );

  const handleCreateManualBackup = useCallback(() => {
    const current = latestStateRef.current;
    if (!current.markdown.trim()) return;
    const snap = createBackupSnapshot(
      current.markdown,
      current.meta,
      current.settings,
      'manual'
    );
    void persistDraftBackup(snap, current.backups).then((nextList) => {
      setBackups(nextList);
      showTemporaryNotice('已创建手动备份快照', 4000);
    });
  }, [showTemporaryNotice]);

  const handleDeleteBackup = useCallback((id: string) => {
    void removeDraftBackup(id, latestStateRef.current.backups).then((nextList) => {
      setBackups(nextList);
      setRecoverableBannerBackup((prev) => (prev?.id === id ? null : prev));
    });
  }, []);

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    const theme = getThemeById(themeId);
    const shouldAutoNumber =
      themeId === 'teal-journal' ||
      themeId === 'paper-editorial' ||
      themeId === 'cool-blue' ||
      themeId === 'zen-sage' ||
      themeId === 'business-insight';
    setActiveSavedStyleId(null);
    setSettings((prev) => ({
      ...prev,
      themeId,
      accentColor: theme.defaultAccent,
      textColor: theme.textColor,
      fontFamily: theme.defaultFontFamily,
      autoNumberHeadings: shouldAutoNumber,
      headingStyle: undefined,
      paperBg: theme.paperBg,
      quoteBg: undefined,
      quoteBorder: undefined,
    }));
  }, []);

  const handleSaveClonedStyle = useCallback((saved: CustomSavedStyle) => {
    setSavedStyles((prev) => [saved, ...prev]);
    setActiveSavedStyleId(saved.id);
    setSettings({ ...DEFAULT_TYPOGRAPHY_SETTINGS, ...saved.settings });
  }, []);

  const handleApplySavedStyle = useCallback((saved: CustomSavedStyle) => {
    setActiveSavedStyleId(saved.id);
    setSettings({ ...DEFAULT_TYPOGRAPHY_SETTINGS, ...saved.settings });
  }, []);

  const handleDeleteSavedStyle = useCallback((id: string) => {
    setSavedStyles((prev) => prev.filter((item) => item.id !== id));
    setActiveSavedStyleId((prev) => (prev === id ? null : prev));
  }, []);

  const handleSaveCurrentStyle = useCallback(() => {
    const theme = getThemeById(settings.themeId);
    const id = `custom-${Date.now()}`;
    const newSaved: CustomSavedStyle = {
      id,
      name: `${theme.name} · 边距 ${settings.sidePadding}px`,
      settings: { ...settings },
    };
    setSavedStyles((prev) => [newSaved, ...prev]);
    setActiveSavedStyleId(id);
  }, [settings]);

  const handleCopyWeChat = useCallback(async () => {
    if (!markdown.trim()) {
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 2200);
      return;
    }
    const outcome = await copyHtmlToWeChat(renderResult.html, markdown);
    setCopyStatus(outcome.ok ? 'copied' : 'error');
    setTimeout(() => setCopyStatus('idle'), 2500);
  }, [markdown, renderResult.html]);

  // Keyboard shortcut: Ctrl/Cmd + Shift + C to copy formatted WeChat HTML
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        void handleCopyWeChat();
      }
      if (e.key === 'Escape') {
        setTemplatesOpen(false);
        setCloneStyleOpen(false);
        setBackupsOpen(false);
        setSourceOpen(false);
        setGuideOpen(false);
        setImageModalOpen(false);
        setAndroidAppOpen(false);
        setMobileMoreOpen(false);
        setTabletStyleDrawerOpen(false);
        setClearConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyWeChat]);

  const anyOverlayOpen =
    templatesOpen ||
    cloneStyleOpen ||
    backupsOpen ||
    sourceOpen ||
    guideOpen ||
    imageModalOpen ||
    androidAppOpen ||
    mobileMoreOpen ||
    tabletStyleDrawerOpen ||
    clearConfirmOpen;

  // Android hardware / gesture Back button closes open sheet or modal cleanly instead of exiting
  useEffect(() => {
    if (!anyOverlayOpen) return;
    window.history.pushState({ mojianOverlay: true }, '');
    const handlePopState = () => {
      setTemplatesOpen(false);
      setCloneStyleOpen(false);
      setBackupsOpen(false);
      setSourceOpen(false);
      setGuideOpen(false);
      setImageModalOpen(false);
      setAndroidAppOpen(false);
      setMobileMoreOpen(false);
      setTabletStyleDrawerOpen(false);
      setClearConfirmOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [anyOverlayOpen]);

  const handleApplyTemplate = useCallback(
    (template: ArticleTemplate) => {
      void recordBackupSnapshot('before-template');
      setRecoverableBannerBackup(null);
      const theme = getThemeById(template.recommendedTheme);
      const shouldAutoNumber =
        template.recommendedTheme === 'teal-journal' ||
        template.recommendedTheme === 'paper-editorial' ||
        template.recommendedTheme === 'cool-blue' ||
        template.recommendedTheme === 'zen-sage' ||
        template.recommendedTheme === 'business-insight';
      setActiveSavedStyleId(null);
      setMarkdown(template.markdown);
      setMeta(template.meta);
      setSettings((prev) => ({
        ...prev,
        themeId: template.recommendedTheme,
        accentColor: theme.defaultAccent,
        textColor: theme.textColor,
        fontFamily: theme.defaultFontFamily,
        autoNumberHeadings: shouldAutoNumber,
        headingStyle: undefined,
        paperBg: theme.paperBg,
        quoteBg: undefined,
        quoteBorder: undefined,
      }));
    },
    [recordBackupSnapshot]
  );

  const handleResetStyles = useCallback(() => {
    setActiveSavedStyleId(null);
    setSettings(DEFAULT_TYPOGRAPHY_SETTINGS);
  }, []);

  const handleInsertImage = useCallback((mdImage: string) => {
    setMarkdown((prev) => `${prev}${prev.endsWith('\n') ? '' : '\n'}${mdImage}`);
  }, []);

  const handleConfirmClear = () => {
    void recordBackupSnapshot('before-clear');
    setMarkdown('');
    setMeta((prev) => ({ ...prev, title: '' }));
    setClearConfirmOpen(false);
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F3F4F6] text-zinc-900 overflow-hidden">
      {/* Strict 3-Zone Top Bar */}
      <TopBar
        copyStatus={copyStatus}
        onCopyWeChat={handleCopyWeChat}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenCloneStyle={() => setCloneStyleOpen(true)}
        onOpenBackups={() => setBackupsOpen(true)}
        onOpenSourceCode={() => setSourceOpen(true)}
        onOpenAndroidApp={() => setAndroidAppOpen(true)}
      />

      {/* Offline status indicator (only visible when device is offline) */}
      <OfflineIndicator />

      {/* Main Responsive Workspace: Phone 1-Pane | Tablet 2-Pane Split | Desktop 3-Pane Studio */}
      <main className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(360px,1fr)_minmax(420px,1.08fr)_304px] xl:grid-cols-[minmax(420px,1fr)_minmax(480px,1.12fr)_320px]">
        <div className={`min-h-0 h-full ${mobileTab === 'editor' ? 'block' : 'hidden md:block'}`}>
          <EditorPane
            markdown={markdown}
            stats={stats}
            advice={typographyAdvice}
            savedNotice={savedNotice}
            recoverableBackup={recoverableBannerBackup}
            onChange={handleMarkdownChange}
            onImportMarkdown={handleImportMarkdown}
            onNormalizePunctuation={handleNormalizePunctuation}
            onRestoreBackup={handleRestoreBackup}
            onOpenBackups={() => setBackupsOpen(true)}
            onDismissRecoveryBanner={() => setRecoverableBannerBackup(null)}
            onOpenImageModal={() => setImageModalOpen(true)}
            onClearRequest={() => setClearConfirmOpen(true)}
          />
        </div>

        <div className={`min-h-0 h-full ${mobileTab === 'preview' ? 'block' : 'hidden md:block'}`}>
          <PreviewPane
            renderedHtml={renderResult.html}
            audit={renderResult.audit}
            isEmpty={markdown.trim().length === 0}
            meta={meta}
            viewportMode={viewportMode}
            onViewportModeChange={setViewportMode}
            onMetaChange={setMeta}
            onLoadSample={() => handleApplyTemplate(INITIAL_TEMPLATE)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenTabletStyleDrawer={() => setTabletStyleDrawerOpen(true)}
          />
        </div>

        <div className={`min-h-0 h-full ${mobileTab === 'style' ? 'block md:hidden lg:block' : 'hidden lg:block'}`}>
          <StyleInspector
            settings={settings}
            savedStyles={savedStyles}
            activeSavedStyleId={activeSavedStyleId}
            onChange={(next) => {
              setSettings(next);
            }}
            onSelectTheme={handleSelectTheme}
            onApplySavedStyle={handleApplySavedStyle}
            onDeleteSavedStyle={handleDeleteSavedStyle}
            onSaveCurrentStyle={handleSaveCurrentStyle}
            onOpenCloneStyle={() => setCloneStyleOpen(true)}
            onReset={handleResetStyles}
          />
        </div>
      </main>

      {/* Mobile Ergonomic Bottom Tab Bar (auto-hides while Android virtual keyboard is open) */}
      {!isKeyboardOpen && (
        <MobileBottomNav
          activeTab={mobileTab}
          moreOpen={mobileMoreOpen}
          onSelectTab={(tab) => {
            setMobileMoreOpen(false);
            setMobileTab(tab);
          }}
          onOpenMore={() => setMobileMoreOpen(true)}
        />
      )}

      {/* Tablet Slide-Over Style Drawer (768px - 1023px split-screen mode) */}
      {tabletStyleDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="平板端排版样式面板"
          data-testid="tablet-style-drawer"
          className="hidden md:flex lg:hidden fixed inset-0 z-50 justify-end bg-zinc-950/35"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTabletStyleDrawerOpen(false);
          }}
        >
          <div className="w-[340px] max-w-[85vw] h-full bg-white shadow-2xl flex flex-col">
            <StyleInspector
              settings={settings}
              savedStyles={savedStyles}
              activeSavedStyleId={activeSavedStyleId}
              onChange={(next) => setSettings(next)}
              onSelectTheme={handleSelectTheme}
              onApplySavedStyle={handleApplySavedStyle}
              onDeleteSavedStyle={handleDeleteSavedStyle}
              onSaveCurrentStyle={handleSaveCurrentStyle}
              onOpenCloneStyle={() => {
                setTabletStyleDrawerOpen(false);
                setCloneStyleOpen(true);
              }}
              onReset={handleResetStyles}
              onClose={() => setTabletStyleDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Tool Bottom Sheet */}
      <MobileToolSheet
        open={mobileMoreOpen}
        backupCount={backups.length}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onClose={() => setMobileMoreOpen(false)}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenCloneStyle={() => setCloneStyleOpen(true)}
        onOpenBackups={() => setBackupsOpen(true)}
        onOpenSourceCode={() => setSourceOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenAndroidApp={() => setAndroidAppOpen(true)}
        onInstallPwa={installPwa}
      />

      {/* Android App & PWA Install / Packaging Modal */}
      <AndroidAppModal
        open={androidAppOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        platformInfo={platformInfo}
        onInstallPwa={installPwa}
        onClose={() => setAndroidAppOpen(false)}
      />

      {/* Modals */}
      <TemplatesModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />

      <CloneStyleModal
        open={cloneStyleOpen}
        existingCount={savedStyles.length}
        currentSettings={settings}
        onClose={() => setCloneStyleOpen(false)}
        onSaveAndApply={handleSaveClonedStyle}
      />

      <BackupModal
        open={backupsOpen}
        snapshots={backups}
        currentMarkdown={markdown}
        storageEngine={backupStorageEngine}
        onClose={() => setBackupsOpen(false)}
        onRestore={handleRestoreBackup}
        onCreateManualBackup={handleCreateManualBackup}
        onDeleteBackup={handleDeleteBackup}
      />

      <SourceCodeModal
        open={sourceOpen}
        html={renderResult.html}
        markdown={markdown}
        title={meta.title}
        footnoteCount={renderResult.footnotes.length}
        imageCount={renderResult.imageCount}
        onClose={() => setSourceOpen(false)}
      />

      <PasteGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      <ImageInsertModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onInsert={handleInsertImage}
      />

      {/* Lightweight Clear Confirmation Dialog (never using window.confirm/alert) */}
      {clearConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setClearConfirmOpen(false);
          }}
        >
          <div className="bg-white border border-zinc-200 rounded-xl shadow-xl w-full max-w-sm p-5">
            <h2 id="clear-dialog-title" className="text-sm font-bold text-zinc-900 mb-1.5">
              确认清空当前文稿？
            </h2>
            <p className="text-xs text-zinc-500 leading-relaxed mb-5">
              清空后将移除左侧编辑区中的所有 Markdown 内容。你可以随时从「范文模板」重新载入示例。
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClearConfirmOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
              >
                确认清空
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
