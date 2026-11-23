export type ThemeId =
  | 'wechat-classic'
  | 'editorial-serif'
  | 'tech-minimal'
  | 'warm-essay'
  | 'business-insight'
  | 'noir-gold';

export type FontFamilyPreset = 'sans' | 'serif' | 'mixed';
export type TextAlignPreset = 'left' | 'justify';
export type ParagraphGapPreset = 'compact' | 'normal' | 'relaxed';
export type PreviewViewportMode = 'mobile' | 'desktop';
export type MobileWorkspaceTab = 'editor' | 'preview' | 'style';

export type HeadingStylePreset =
  | 'underline'
  | 'pill-bar'
  | 'editorial-center'
  | 'numbered-block'
  | 'minimal-dot'
  | 'noir-frame'
  | 'left-bar';

export interface WeChatTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  category: string;
  defaultAccent: string;
  textColor: string;
  mutedColor: string;
  quoteBg: string;
  quoteBorder: string;
  codeBg: string;
  codeText: string;
  tableHeaderBg: string;
  headingStyle: HeadingStylePreset;
  defaultFontFamily: FontFamilyPreset;
}

export interface TypographySettings {
  themeId: ThemeId;
  accentColor: string;
  textColor: string;
  sidePadding: number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  paragraphGap: ParagraphGapPreset;
  fontFamily: FontFamilyPreset;
  textAlign: TextAlignPreset;
  firstLineIndent: boolean;
  convertLinksToFootnotes: boolean;
  macCodeHeader: boolean;
  showImageCaptions: boolean;
  stripLeadingH1: boolean;
  headingStyle?: HeadingStylePreset;
  paperBg?: string;
  quoteBg?: string;
  quoteBorder?: string;
}

export interface CustomSavedStyle {
  id: string;
  name: string;
  settings: TypographySettings;
}

export interface ArticleMeta {
  title: string;
  author: string;
  accountName: string;
  publishDate: string;
}

export interface ArticleTemplate {
  id: string;
  title: string;
  category: string;
  summary: string;
  coverImage: string;
  recommendedTheme: ThemeId;
  meta: ArticleMeta;
  markdown: string;
}

export interface ArticleStats {
  cjkChars: number;
  latinWords: number;
  totalChars: number;
  readingMinutes: number;
  imageCount: number;
  linkCount: number;
  headingCount: number;
}

export interface RenderResult {
  html: string;
  footnotes: Array<{ index: number; label: string; url: string }>;
  imageCount: number;
  linkCount: number;
}
