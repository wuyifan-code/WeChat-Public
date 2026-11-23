import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Eye, FileEdit, LayoutTemplate, Palette } from 'lucide-react';
import { CloneStyleModal } from './components/CloneStyleModal';
import { EditorPane } from './components/EditorPane';
import { ImageInsertModal } from './components/ImageInsertModal';
import { PasteGuideModal } from './components/PasteGuideModal';
import { PreviewPane } from './components/PreviewPane';
import { SourceCodeModal } from './components/SourceCodeModal';
import { StyleInspector } from './components/StyleInspector';
import { TemplatesModal } from './components/TemplatesModal';
import { TopBar } from './components/TopBar';
import { ARTICLE_TEMPLATES } from './data/templates';
import { DEFAULT_TYPOGRAPHY_SETTINGS, getThemeById } from './data/themes';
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
  const [meta, setMeta] = useState<ArticleMeta>(() =>
    loadSavedJson(STORAGE_KEYS.meta, INITIAL_TEMPLATE.meta)
  );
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

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [cloneStyleOpen, setCloneStyleOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);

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
      skipNextAutoSaveNoticeRef.current = true;
      setMarkdown(importedMarkdown);
      if (Object.keys(extractedMeta).length > 0) {
        setMeta((prev) => ({
          ...prev,
          ...extractedMeta,
        }));
      }
      setSavedNotice(`已导入 ${fileName}`);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setSavedNotice('已自动保存');
        noticeTimerRef.current = null;
      }, 6000);
    },
    []
  );

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    const theme = getThemeById(themeId);
    setActiveSavedStyleId(null);
    setSettings((prev) => ({
      ...prev,
      themeId,
      accentColor: theme.defaultAccent,
      textColor: theme.textColor,
      fontFamily: theme.defaultFontFamily,
      headingStyle: undefined,
      paperBg: undefined,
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
        setSourceOpen(false);
        setGuideOpen(false);
        setImageModalOpen(false);
        setClearConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyWeChat]);

  const handleApplyTemplate = useCallback((template: ArticleTemplate) => {
    const theme = getThemeById(template.recommendedTheme);
    setMarkdown(template.markdown);
    setMeta(template.meta);
    setSettings((prev) => ({
      ...prev,
      themeId: template.recommendedTheme,
      accentColor: theme.defaultAccent,
      textColor: theme.textColor,
      fontFamily: theme.defaultFontFamily,
    }));
  }, []);

  const handleResetStyles = useCallback(() => {
    setActiveSavedStyleId(null);
    setSettings(DEFAULT_TYPOGRAPHY_SETTINGS);
  }, []);

  const handleInsertImage = useCallback((mdImage: string) => {
    setMarkdown((prev) => `${prev}${prev.endsWith('\n') ? '' : '\n'}${mdImage}`);
  }, []);

  const handleConfirmClear = () => {
    setMarkdown('');
    setMeta((prev) => ({ ...prev, title: '' }));
    setClearConfirmOpen(false);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#F3F4F6] text-zinc-900 overflow-hidden">
      {/* Strict 3-Zone Top Bar */}
      <TopBar
        copyStatus={copyStatus}
        onCopyWeChat={handleCopyWeChat}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenCloneStyle={() => setCloneStyleOpen(true)}
        onOpenSourceCode={() => setSourceOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
      />

      {/* Compact Mobile Sub-Navigation (<= 44px height so TopBar + SubNav stay within 15% of 844px mobile viewport) */}
      <div className="flex lg:hidden items-center justify-between px-3 py-1.5 bg-white border-b border-zinc-200 shrink-0">
        <div role="tablist" aria-label="移动端工作区切换" className="flex items-center gap-1">
          {(
            [
              { id: 'editor', label: '写作', icon: FileEdit },
              { id: 'preview', label: '预览', icon: Eye },
              { id: 'style', label: '样式', icon: Palette },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            aria-label="打开范文模板"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-600 hover:text-zinc-900 rounded-md hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
          >
            <LayoutTemplate className="w-3.5 h-3.5" aria-hidden="true" />
            <span>模板</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceOpen(true)}
            aria-label="查看内联 HTML 源码"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-600 hover:text-zinc-900 rounded-md hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>源码</span>
          </button>
        </div>
      </div>

      {/* Main 3-Pane Desktop Studio / Single-Pane Mobile Workspace */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(360px,1fr)_minmax(420px,1.08fr)_304px] xl:grid-cols-[minmax(420px,1fr)_minmax(480px,1.12fr)_320px]">
        <div className={`min-h-0 h-full ${mobileTab === 'editor' ? 'block' : 'hidden lg:block'}`}>
          <EditorPane
            markdown={markdown}
            stats={stats}
            advice={typographyAdvice}
            savedNotice={savedNotice}
            onChange={handleMarkdownChange}
            onImportMarkdown={handleImportMarkdown}
            onOpenImageModal={() => setImageModalOpen(true)}
            onClearRequest={() => setClearConfirmOpen(true)}
          />
        </div>

        <div className={`min-h-0 h-full ${mobileTab === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <PreviewPane
            renderedHtml={renderResult.html}
            isEmpty={markdown.trim().length === 0}
            meta={meta}
            viewportMode={viewportMode}
            onViewportModeChange={setViewportMode}
            onMetaChange={setMeta}
            onLoadSample={() => handleApplyTemplate(INITIAL_TEMPLATE)}
          />
        </div>

        <div className={`min-h-0 h-full ${mobileTab === 'style' ? 'block' : 'hidden lg:block'}`}>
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
