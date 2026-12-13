import { BookmarkPlus, ClipboardPaste, RotateCcw, X } from 'lucide-react';
import { ACCENT_SWATCHES, BODY_TEXT_COLOR_SWATCHES, WECHAT_THEMES } from '../data/themes';
import {
  CustomSavedStyle,
  FontFamilyPreset,
  ParagraphGapPreset,
  TextAlignPreset,
  ThemeId,
  TypographySettings,
} from '../types/editor';

interface StyleInspectorProps {
  settings: TypographySettings;
  savedStyles: CustomSavedStyle[];
  activeSavedStyleId: string | null;
  onChange: (next: TypographySettings) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onApplySavedStyle: (style: CustomSavedStyle) => void;
  onDeleteSavedStyle: (id: string) => void;
  onSaveCurrentStyle: () => void;
  onOpenCloneStyle: () => void;
  onReset: () => void;
  onClose?: () => void;
}

export function StyleInspector({
  settings,
  savedStyles,
  activeSavedStyleId,
  onChange,
  onSelectTheme,
  onApplySavedStyle,
  onDeleteSavedStyle,
  onSaveCurrentStyle,
  onOpenCloneStyle,
  onReset,
  onClose,
}: StyleInspectorProps) {
  const update = <K extends keyof TypographySettings>(key: K, value: TypographySettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <aside
      aria-label="排版样式配置"
      className="flex flex-col h-full bg-white border-l border-zinc-200/90 min-w-0"
    >
      <div className="h-11 px-4 border-b border-zinc-200/80 flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-sm font-semibold text-zinc-900">排版样式</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer py-1 px-1.5 rounded whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>恢复默认</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭排版样式抽屉"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-4 space-y-6">
        {/* 1. Theme Selector */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs font-semibold text-zinc-700">刊物主题</p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onSaveCurrentStyle}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
                title="将当前边距、字号与配色保存为专属模板"
              >
                <BookmarkPlus className="w-3 h-3" aria-hidden="true" />
                <span>存为模板</span>
              </button>
              <button
                type="button"
                onClick={onOpenCloneStyle}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#07C160] hover:text-emerald-700 cursor-pointer"
              >
                <ClipboardPaste className="w-3 h-3" aria-hidden="true" />
                <span>从文章克隆</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {WECHAT_THEMES.map((theme) => {
              const active = !activeSavedStyleId && settings.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  aria-pressed={active}
                  className={`text-left p-2.5 rounded-lg border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    active
                      ? 'border-zinc-900 bg-zinc-50'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-zinc-900 truncate">
                      {theme.name}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: theme.defaultAccent }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate">{theme.subtitle}</p>
                </button>
              );
            })}
          </div>

          {savedStyles.length > 0 && (
            <div className="mt-3 pt-3 border-t border-zinc-100 space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500">我的专属克隆模板</p>
              {savedStyles.map((saved) => {
                const isActive = activeSavedStyleId === saved.id;
                return (
                  <div
                    key={saved.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
                      isActive
                        ? 'border-zinc-900 bg-zinc-50'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onApplySavedStyle(saved)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: saved.settings.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-zinc-900 truncate">
                        {saved.name}
                      </span>
                      <span className="text-[11px] font-code text-zinc-400 shrink-0 tabular-nums">
                        {saved.settings.sidePadding}px
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedStyle(saved.id)}
                      aria-label={`删除专属模板 ${saved.name}`}
                      className="w-5 h-5 inline-flex items-center justify-center rounded text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Accent Color & Body Text Ink Color */}
        <div className="pt-5 border-t border-zinc-100 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-zinc-700">主题强调色</p>
              <span className="text-[11px] font-code tabular-nums text-zinc-400">
                {settings.accentColor.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              {ACCENT_SWATCHES.map((swatch) => {
                const selected =
                  settings.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`选择强调色：${swatch.name}`}
                    title={swatch.name}
                    onClick={() => update('accentColor', swatch.hex)}
                    className={`w-8 h-8 lg:w-6 lg:h-6 rounded-full cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-900 ${
                      selected ? 'ring-2 ring-offset-2 ring-zinc-900 scale-105' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label
                title="自定义强调色"
                className="relative inline-flex items-center justify-center w-8 h-8 lg:w-6 lg:h-6 rounded-full border border-dashed border-zinc-400 text-xs lg:text-[11px] text-zinc-500 hover:border-zinc-700 cursor-pointer overflow-hidden"
              >
                <span aria-hidden="true">+</span>
                <input
                  type="color"
                  aria-label="自定义强调色"
                  value={settings.accentColor}
                  onChange={(e) => update('accentColor', e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-zinc-700">正文墨色</p>
              <span className="text-[11px] font-code tabular-nums text-zinc-400">
                {settings.textColor.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              {BODY_TEXT_COLOR_SWATCHES.map((swatch) => {
                const selected =
                  settings.textColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`选择正文墨色：${swatch.name}`}
                    title={swatch.name}
                    onClick={() => update('textColor', swatch.hex)}
                    className={`w-8 h-8 lg:w-6 lg:h-6 rounded-full cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-900 ${
                      selected ? 'ring-2 ring-offset-2 ring-zinc-900 scale-105' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label
                title="自定义正文颜色"
                className="relative inline-flex items-center justify-center w-8 h-8 lg:w-6 lg:h-6 rounded-full border border-dashed border-zinc-400 text-xs lg:text-[11px] text-zinc-500 hover:border-zinc-700 cursor-pointer overflow-hidden"
              >
                <span aria-hidden="true">+</span>
                <input
                  type="color"
                  aria-label="自定义正文颜色"
                  value={settings.textColor}
                  onChange={(e) => update('textColor', e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* 3. Typography & Layout Rhythm */}
        <div className="pt-5 border-t border-zinc-100 space-y-4">
          <p className="text-xs font-semibold text-zinc-700">版面留白与行文节奏</p>

          {/* Side Padding (Horizontal Breathing Space) */}
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
              <span>正文侧边距</span>
              <span className="font-code tabular-nums text-zinc-400">{settings.sidePadding}px</span>
            </div>
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-zinc-100 rounded-lg mb-2">
              {[
                { label: '0px', value: 0 },
                { label: '12px', value: 12 },
                { label: '20px', value: 20 },
                { label: '28px', value: 28 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('sidePadding', opt.value)}
                  aria-pressed={settings.sidePadding === opt.value}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    settings.sidePadding === opt.value
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={36}
              step={2}
              aria-label="微调正文侧边距"
              value={settings.sidePadding}
              onChange={(e) => update('sidePadding', Number(e.target.value))}
              className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-[#07C160]"
            />
          </div>

          {/* Font Size */}
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
              <span>正文字号</span>
              <span className="font-code tabular-nums text-zinc-400">{settings.fontSize}px</span>
            </div>
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {[14, 15, 16, 17].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => update('fontSize', size)}
                  aria-pressed={settings.fontSize === size}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    settings.fontSize === size
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>
          </div>

          {/* Line Height */}
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
              <span>行距倍率</span>
              <span className="font-code tabular-nums text-zinc-400">
                {settings.lineHeight.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {[1.6, 1.8, 1.95, 2.1].map((lh) => (
                <button
                  key={lh}
                  type="button"
                  onClick={() => update('lineHeight', lh)}
                  aria-pressed={settings.lineHeight === lh}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    settings.lineHeight === lh
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {lh}
                </button>
              ))}
            </div>
          </div>

          {/* Letter Spacing */}
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
              <span>字间距</span>
              <span className="font-code tabular-nums text-zinc-400">
                {settings.letterSpacing}px
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {[
                { label: '紧凑', value: 0 },
                { label: '舒展', value: 0.6 },
                { label: '宽松', value: 1.2 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('letterSpacing', opt.value)}
                  aria-pressed={settings.letterSpacing === opt.value}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    settings.letterSpacing === opt.value
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Paragraph Gap */}
          <div>
            <span className="block text-xs text-zinc-600 mb-1.5">段落间距</span>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {(
                [
                  { label: '紧凑', value: 'compact' },
                  { label: '适中', value: 'normal' },
                  { label: '宽松', value: 'relaxed' },
                ] as Array<{ label: string; value: ParagraphGapPreset }>
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('paragraphGap', opt.value)}
                  aria-pressed={settings.paragraphGap === opt.value}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    settings.paragraphGap === opt.value
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Family */}
          <div>
            <span className="block text-xs text-zinc-600 mb-1.5">字体风格</span>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {(
                [
                  { label: '无衬线', value: 'sans' },
                  { label: '雅致衬线', value: 'serif' },
                  { label: '标题衬线', value: 'mixed' },
                ] as Array<{ label: string; value: FontFamilyPreset }>
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('fontFamily', opt.value)}
                  aria-pressed={settings.fontFamily === opt.value}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.fontFamily === opt.value
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alignment */}
          <div>
            <span className="block text-xs text-zinc-600 mb-1.5">段落对齐</span>
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-zinc-100 rounded-lg">
              {(
                [
                  { label: '两端对齐', value: 'justify' },
                  { label: '左对齐', value: 'left' },
                ] as Array<{ label: string; value: TextAlignPreset }>
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('textAlign', opt.value)}
                  aria-pressed={settings.textAlign === opt.value}
                  className={`py-2 lg:py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    settings.textAlign === opt.value
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. WeChat Specific Switches */}
        <div className="pt-5 border-t border-zinc-100 space-y-3">
          <p className="text-xs font-semibold text-zinc-700">公众号专属增强</p>

          {[
            {
              key: 'autoNumberHeadings' as const,
              title: 'H2 章节自动编号 (01, 02)',
              desc: '为二级章节自动生成等宽序号，已有序号不重复叠加',
            },
            {
              key: 'autoNormalizePunctuation' as const,
              title: '渲染时自动规范全角标点',
              desc: '自动修正中文附近的半角逗号与句号，保护代码与链接',
            },
            {
              key: 'convertLinksToFootnotes' as const,
              title: '外链转文末脚注',
              desc: '将不可点击的外链自动转为上标与参考列表',
            },
            {
              key: 'stripLeadingH1' as const,
              title: '隐藏首行一级标题',
              desc: '避免与微信公众平台顶部标题栏重复显示',
            },
            {
              key: 'firstLineIndent' as const,
              title: '首行缩进 2 字符',
              desc: '正文段落自动添加中文传统缩进',
            },
            {
              key: 'macCodeHeader' as const,
              title: '代码 Mac 窗口装饰',
              desc: '代码块顶部显示三色圆点与语言标识',
            },
            {
              key: 'showImageCaptions' as const,
              title: '显示图片居中图注',
              desc: '自动把图片描述文字排在图片正下方',
            },
          ].map((item) => {
            const checked = settings[item.key];
            return (
              <div
                key={item.key}
                className="flex items-start justify-between gap-3 py-2 lg:py-1"
              >
                <div className="min-w-0">
                  <span className="block text-xs font-medium text-zinc-800">{item.title}</span>
                  <span className="block text-[11px] text-zinc-500 leading-snug mt-0.5">
                    {item.desc}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.title}
                  onClick={() => update(item.key, !checked)}
                  className={`mt-0.5 relative inline-flex h-6 w-11 lg:h-5 lg:w-9 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 ${
                    checked ? 'bg-[#07C160]' : 'bg-zinc-200'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-5 w-5 lg:h-4 lg:w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                      checked ? 'translate-x-5 lg:translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* 5. Extended Syntax Cheatsheet */}
        <div className="pt-5 border-t border-zinc-100">
          <p className="text-xs font-semibold text-zinc-700 mb-2">扩展排版语法速查</p>
          <div className="bg-zinc-50/90 border border-zinc-200/80 rounded-lg p-2.5 space-y-1.5 font-code text-[11px] text-zinc-500">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">==关键词==</span>
              <span>主题下划线高亮</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">:::intro</span>
              <span>TL;DR 导语摘要卡</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">:::quote</span>
              <span>居中衬线金句卡</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">:::tip</span>
              <span>排坑 / 提示卡</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">:::prompt</span>
              <span>可滑动提示词盒</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-900 font-medium">![[图.jpg]]</span>
              <span>Obsidian 配图占位</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
