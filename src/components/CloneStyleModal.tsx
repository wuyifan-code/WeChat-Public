import { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Image as ImageIcon, Sparkles, Upload, X } from 'lucide-react';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from '../data/themes';
import { CustomSavedStyle, HeadingStylePreset, TypographySettings } from '../types/editor';
import {
  ExtractedWeChatStyle,
  extractStyleFromImagePixels,
  extractStyleFromWeChatHtml,
  getColorMetrics,
  normalizeCssColor,
} from '../utils/styleExtractor';

interface CloneStyleModalProps {
  open: boolean;
  existingCount: number;
  currentSettings: TypographySettings;
  onClose: () => void;
  onSaveAndApply: (saved: CustomSavedStyle) => void;
}

type CloneMode = 'paste' | 'screenshot';

/**
 * Fallback DOM computed-style reader for pasted contentEditable elements where
 * styles came from inherited stylesheets or <style> blocks instead of inline style="".
 */
function extractFromRenderedDom(container: HTMLElement): ExtractedWeChatStyle {
  const elements = Array.from(container.querySelectorAll('section, div, p, h1, h2, h3, blockquote, strong, span'));
  const detectedFields: string[] = [];
  const settings: Partial<TypographySettings> = {};

  let maxInset = 0;
  let bodyColor: string | null = null;
  let accentColor: string | null = null;
  let paperBg: string | null = null;
  let fontSize: number | null = null;
  let lineHeight: number | null = null;
  let headingStyle: HeadingStylePreset | undefined;
  let isSerif = false;

  for (const el of elements) {
    const cs = window.getComputedStyle(el);
    const tag = el.tagName.toLowerCase();

    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const ml = parseFloat(cs.marginLeft) || 0;
    const mr = parseFloat(cs.marginRight) || 0;
    const inset = Math.round(Math.min(pl + ml, pr + mr));
    if (inset >= 4 && inset <= 36 && inset > maxInset) {
      maxInset = inset;
    }

    const col = normalizeCssColor(cs.color);
    if (col) {
      const { saturation, luma } = getColorMetrics(col);
      if (luma < 0.85) {
        if (saturation >= 0.12 && luma > 0.06 && luma < 0.8 && !accentColor) {
          accentColor = col;
        } else if (tag === 'p' && saturation < 0.18 && luma <= 0.55 && !bodyColor) {
          bodyColor = col;
        }
      }
    }

    const bg = normalizeCssColor(cs.backgroundColor);
    if (bg && (tag === 'section' || tag === 'div')) {
      const { luma, saturation } = getColorMetrics(bg);
      if (luma >= 0.9 && luma < 0.995 && saturation < 0.18 && !paperBg) {
        paperBg = bg;
      }
    }

    if (tag === 'p' && !fontSize) {
      const fs = Math.round(parseFloat(cs.fontSize) || 0);
      if (fs >= 13 && fs <= 18) fontSize = fs;
      const lhPx = parseFloat(cs.lineHeight);
      if (fs > 0 && Number.isFinite(lhPx) && lhPx > fs * 1.35 && lhPx < fs * 2.4) {
        lineHeight = Math.round((lhPx / fs) * 20) / 20;
      }
      if (/serif|songti|stsong|georgia/i.test(cs.fontFamily) && !/^[^,]*sans-serif/i.test(cs.fontFamily)) {
        isSerif = true;
      }
    }

    if ((tag === 'h1' || tag === 'h2' || tag === 'h3') && !headingStyle) {
      if (cs.textAlign === 'center') headingStyle = 'editorial-center';
      else if (parseFloat(cs.borderLeftWidth) >= 2) headingStyle = 'left-bar';
      else if (parseFloat(cs.borderBottomWidth) >= 1) headingStyle = 'underline';
    }
  }

  if (maxInset > 0) {
    settings.sidePadding = maxInset;
    detectedFields.push(`侧边距 ${maxInset}px`);
  }
  if (bodyColor) {
    settings.textColor = bodyColor;
    detectedFields.push(`正文墨色 ${bodyColor}`);
  }
  if (accentColor) {
    settings.accentColor = accentColor;
    detectedFields.push(`强调色 ${accentColor}`);
  }
  if (paperBg) {
    settings.paperBg = paperBg;
    detectedFields.push(`底色 ${paperBg}`);
  }
  if (fontSize) {
    settings.fontSize = Math.max(14, Math.min(17, fontSize));
    detectedFields.push(`字号 ${settings.fontSize}px`);
  }
  if (lineHeight) {
    settings.lineHeight = lineHeight;
    detectedFields.push(`行距 ${lineHeight}`);
  }
  if (headingStyle) {
    settings.headingStyle = headingStyle;
  }
  if (isSerif) {
    settings.fontFamily = 'serif';
    detectedFields.push('衬线字体');
  }

  return {
    ok: detectedFields.length > 0,
    reason: detectedFields.length > 0 ? undefined : 'no-styles',
    detectedFields,
    settings,
  };
}

export function CloneStyleModal({
  open,
  existingCount,
  currentSettings,
  onClose,
  onSaveAndApply,
}: CloneStyleModalProps) {
  const [mode, setMode] = useState<CloneMode>('paste');
  const [capturedHtml, setCapturedHtml] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState(`参考公众号样式 ${existingCount + 1}`);
  const [extracted, setExtracted] = useState<ExtractedWeChatStyle | null>(null);
  const [error, setError] = useState('');
  const pasteBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setTemplateName(`参考公众号样式 ${existingCount + 1}`);
      setError('');
    }
  }, [open, existingCount]);

  if (!open) return null;

  const applyExtractionResult = (res: ExtractedWeChatStyle) => {
    if (!res.ok) {
      setExtracted(null);
      if (res.reason === 'url-pasted') {
        setError(
          '检测到你粘贴了微信文章链接。由于微信限制直接抓取链接，请在浏览器/微信中打开该文章后复制 2–3 段正文粘贴到这里，或切换到上方「上传文章截图」直接提取配色与边距。'
        );
      } else {
        setError(
          '未识别到富文本样式。请直接从微信/浏览器中选中文章正文并按 Ctrl+C / ⌘+C 复制后粘贴至此（不要先转成纯文本），或使用「上传文章截图」提取。'
        );
      }
      return;
    }
    setExtracted(res);
    setError('');
  };

  const analyzeImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请选择有效的文章截图（PNG、JPG、WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setScreenshotPreview(dataUrl);

      const img = new window.Image();
      img.onload = () => {
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(30, Math.round(img.width * scale));
        const h = Math.max(30, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const res = extractStyleFromImagePixels(imageData.data, w, h);
        applyExtractionResult(res);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRichPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    // If user pasted an image screenshot directly from clipboard, analyze it automatically
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageItem = items.find((it) => it.type.startsWith('image/'));
    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        e.preventDefault();
        setMode('screenshot');
        analyzeImageFile(file);
        return;
      }
    }

    const htmlData = e.clipboardData?.getData('text/html') ?? '';
    const plainData = e.clipboardData?.getData('text/plain') ?? '';

    if (htmlData) {
      setCapturedHtml(htmlData);
      const parsed = extractStyleFromWeChatHtml(htmlData);
      if (parsed.ok) {
        applyExtractionResult(parsed);
        return;
      }
      // Fallback: inspect rendered DOM after browser inserts rich clipboard into contentEditable
      requestAnimationFrame(() => {
        if (pasteBoxRef.current) {
          const domRes = extractFromRenderedDom(pasteBoxRef.current);
          applyExtractionResult(domRes);
        }
      });
      return;
    }

    if (plainData) {
      setCapturedHtml(plainData);
      const parsed = extractStyleFromWeChatHtml(plainData);
      applyExtractionResult(parsed);
    }
  };

  const handleEditableInput = () => {
    const el = pasteBoxRef.current;
    if (!el) return;
    const rawText = el.innerText.trim();
    const rawHtml = el.innerHTML;
    // Allow users who manually paste raw HTML text (<section style="...">...) into the box
    const candidate = rawText.includes('<') && rawText.includes('style') ? rawText : rawHtml;
    setCapturedHtml(candidate);
    if (!rawText) {
      setExtracted(null);
      setError('');
      return;
    }
    const parsed = extractStyleFromWeChatHtml(candidate);
    if (parsed.ok) {
      applyExtractionResult(parsed);
    } else if (parsed.reason === 'url-pasted') {
      applyExtractionResult(parsed);
    } else {
      const domRes = extractFromRenderedDom(el);
      if (domRes.ok) applyExtractionResult(domRes);
    }
  };

  const handleManualReanalyze = () => {
    const source = capturedHtml || pasteBoxRef.current?.innerHTML || '';
    if (!source.trim()) {
      setError('请先粘贴参考公众号的段落或上传文章截图');
      return;
    }
    const parsed = extractStyleFromWeChatHtml(source);
    if (parsed.ok) {
      applyExtractionResult(parsed);
    } else if (pasteBoxRef.current) {
      applyExtractionResult(extractFromRenderedDom(pasteBoxRef.current));
    } else {
      applyExtractionResult(parsed);
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extracted?.ok) {
      setError('请先粘贴带排版的公众号段落或上传截图完成识别');
      return;
    }
    const cleanName = templateName.trim() || `参考公众号样式 ${existingCount + 1}`;
    const mergedSettings: TypographySettings = {
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      ...currentSettings,
      // Reset previous cloned overrides before applying newly extracted ones
      paperBg: undefined,
      quoteBg: undefined,
      quoteBorder: undefined,
      headingStyle: undefined,
      ...extracted.settings,
    };

    onSaveAndApply({
      id: `custom-${Date.now()}`,
      name: cleanName,
      settings: mergedSettings,
    });
    setCapturedHtml('');
    setScreenshotPreview(null);
    setExtracted(null);
    setError('');
    if (pasteBoxRef.current) pasteBoxRef.current.innerHTML = '';
    onClose();
  };

  const previewSettings = extracted?.settings;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clone-style-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/45 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden pb-safe">
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300" />
        </div>
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="clone-style-title" className="text-base font-bold text-zinc-900">
              克隆公众号排版样式
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              支持直接粘贴微信文章段落，或上传文章截图自动提取侧边距与文字配色
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭克隆样式窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-4 overflow-y-auto studio-scroll">
          {/* Mode Switcher: Rich Paste vs Screenshot */}
          <div role="tablist" aria-label="提取方式" className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'paste'}
              onClick={() => {
                setMode('paste');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'paste' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
              <span>粘贴公众号正文</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'screenshot'}
              onClick={() => {
                setMode('screenshot');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'screenshot' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>上传文章截图</span>
            </button>
          </div>

          {mode === 'paste' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-zinc-700">
                  点击下方虚线框，直接按 Ctrl+V / ⌘+V 粘贴目标文章段落（也支持粘贴 HTML 或截图）
                </span>
                <button
                  type="button"
                  onClick={handleManualReanalyze}
                  className="text-xs font-medium text-[#07C160] hover:text-emerald-700 cursor-pointer shrink-0 ml-2"
                >
                  重新解析
                </button>
              </div>
              <div
                ref={pasteBoxRef}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label="粘贴公众号富文本区域"
                data-testid="clone-paste-area"
                onPaste={handleRichPaste}
                onInput={handleEditableInput}
                data-placeholder="在这里按 Ctrl+V / ⌘+V 粘贴从微信公众号复制的标题与正文……"
                className="min-h-[112px] max-h-[168px] overflow-y-auto studio-scroll w-full px-3.5 py-3 text-xs leading-relaxed text-zinc-800 bg-zinc-50 border border-dashed border-zinc-300 rounded-lg focus:outline-none focus:border-[#07C160] focus:bg-white empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-400"
              />
            </div>
          ) : (
            <div>
              <label className="flex flex-col items-center justify-center gap-2 py-6 px-4 border border-dashed border-zinc-300 rounded-xl bg-zinc-50 hover:border-zinc-500 transition-colors cursor-pointer text-center">
                {screenshotPreview ? (
                  <img
                    src={screenshotPreview}
                    alt="参考公众号文章截图预览"
                    className="max-h-36 rounded-lg border border-zinc-200 object-contain"
                  />
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-zinc-400" aria-hidden="true" />
                    <span className="text-xs font-medium text-zinc-700">
                      点击上传目标公众号文章截图
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      自动分析截图中的背景纸色、正文墨色、标题强调色与左右侧边距
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) analyzeImageFile(file);
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {/* Extracted style summary + live mini preview */}
          {extracted?.ok && previewSettings && (
            <div
              data-testid="extracted-style-preview"
              className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                  <Sparkles className="w-3.5 h-3.5 text-[#07C160]" aria-hidden="true" />
                  <span>已识别 {extracted.detectedFields.length} 项排版参数</span>
                </span>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-code">
                  {previewSettings.paperBg && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full border border-zinc-300"
                        style={{ backgroundColor: previewSettings.paperBg }}
                      />
                      底色
                    </span>
                  )}
                  {previewSettings.textColor && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full border border-zinc-300"
                        style={{ backgroundColor: previewSettings.textColor }}
                      />
                      {previewSettings.textColor}
                    </span>
                  )}
                  {previewSettings.accentColor && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full border border-zinc-300"
                        style={{ backgroundColor: previewSettings.accentColor }}
                      />
                      {previewSettings.accentColor}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs text-zinc-600 leading-relaxed">
                {extracted.detectedFields.join(' · ')}
              </p>

              {/* Miniature visual proof of the cloned template */}
              <div
                className="rounded-lg border border-zinc-200 py-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: previewSettings.paperBg || '#FFFFFF',
                  paddingLeft: `${Math.min(28, previewSettings.sidePadding ?? 12)}px`,
                  paddingRight: `${Math.min(28, previewSettings.sidePadding ?? 12)}px`,
                  color: previewSettings.textColor || '#2B2B2B',
                }}
              >
                <div
                  className="font-bold mb-1.5"
                  style={{
                    color: previewSettings.accentColor || currentSettings.accentColor,
                  }}
                >
                  克隆样式实时缩略效果
                </div>
                <p style={{ lineHeight: previewSettings.lineHeight ?? 1.8 }}>
                  正文侧边距 {previewSettings.sidePadding ?? currentSettings.sidePadding}px，文字颜色与强调色将完整同步到右侧预览区与复制结果中。
                </p>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-600 leading-relaxed">
              {error}
            </p>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1.5">
              保存为我的专属模板名称
            </span>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="例如：极简宽边距蓝灰模板"
              className="w-full px-3 py-2 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#07C160] focus:bg-white"
            />
          </label>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-[11px] text-zinc-400">保存后可在右侧「我的专属克隆模板」随时切换</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#07C160] hover:bg-[#06AD56] rounded-lg transition-colors cursor-pointer"
              >
                应用并保存为专属模板
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
