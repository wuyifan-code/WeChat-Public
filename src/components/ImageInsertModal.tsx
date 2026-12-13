import { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { EDITORIAL_GALLERY_IMAGES } from '../data/templates';

interface ImageInsertModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (markdownImage: string) => void;
}

export function ImageInsertModal({ open, onClose, onInsert }: ImageInsertModalProps) {
  const [url, setUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('请填写图片链接，或选择本地图片上传');
      return;
    }
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('/') &&
      !trimmed.startsWith('data:image/')
    ) {
      setError('仅支持 http(s):// 图片链接、站内路径或本地上传图片');
      return;
    }

    onInsert(`\n![${caption.trim()}](${trimmed})\n`);
    setUrl('');
    setCaption('');
    setError('');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('请选择有效的图片文件（JPG、PNG、WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrl(reader.result);
        if (!caption) {
          setCaption(file.name.replace(/\.[^.]+$/, ''));
        }
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-modal-title"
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
          <h2 id="image-modal-title" className="text-base font-bold text-zinc-900">
            插入文章配图
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭插图窗口"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1.5">图片地址 (URL)</span>
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError('');
              }}
              placeholder="https://example.com/photo.jpg"
              className="w-full px-3 py-2 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1.5">
              图片图注（可选，自动居中显示在图片下方）
            </span>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="例如：午后美术馆东厅的自然采光"
              className="w-full px-3 py-2 text-sm text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
          </label>

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>从本地上传图片</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {url.startsWith('data:image/') && (
              <span className="text-xs text-emerald-700">已载入本地图片预览</span>
            )}
          </div>

          {/* Built-in editorial photos for quick testing */}
          <div className="pt-3 border-t border-zinc-100">
            <p className="text-xs text-zinc-500 mb-2">或选用内置刊物配图：</p>
            <div className="grid grid-cols-3 gap-2">
              {EDITORIAL_GALLERY_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => {
                    setUrl(img.url);
                    setCaption(img.label);
                    setError('');
                  }}
                  className={`rounded-lg overflow-hidden border text-left cursor-pointer transition-colors ${
                    url === img.url ? 'border-zinc-900 ring-1 ring-zinc-900' : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.label}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-16/9 object-cover"
                  />
                  <span className="block px-2 py-1 text-[11px] text-zinc-600 truncate">
                    {img.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}

          <div className="pt-2 flex justify-end gap-2">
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
              插入到正文
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
