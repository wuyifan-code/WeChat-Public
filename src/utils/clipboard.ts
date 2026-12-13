export interface CopyOutcome {
  ok: boolean;
  method: 'copy-event' | 'clipboard-item' | 'exec-command' | 'failed';
}

/**
 * Copies rich inline-styled HTML to the system clipboard so pasting into
 * WeChat Official Account Editor (mp.weixin.qq.com) retains exact formatting.
 */
export async function copyHtmlToWeChat(html: string, plainText: string): Promise<CopyOutcome> {
  // Strategy 1: Native copy-event interception (most reliable in iframes & WeChat MP editor)
  if (typeof document !== 'undefined') {
    let intercepted = false;
    const onCopy = (e: ClipboardEvent) => {
      if (e.clipboardData) {
        e.preventDefault();
        e.clipboardData.setData('text/html', html);
        e.clipboardData.setData('text/plain', plainText);
        intercepted = true;
      }
    };
    try {
      document.addEventListener('copy', onCopy);
      const ok = document.execCommand('copy');
      document.removeEventListener('copy', onCopy);
      if (ok && intercepted) {
        return { ok: true, method: 'copy-event' };
      }
    } catch {
      document.removeEventListener('copy', onCopy);
    }
  }

  // Strategy 2: Modern Async Clipboard API with both text/html and text/plain MIME types
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const htmlBlob = new Blob([html], { type: 'text/html' });
      const textBlob = new Blob([plainText], { type: 'text/plain' });
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': htmlBlob,
          'text/plain': textBlob,
        }),
      ]);
      return { ok: true, method: 'clipboard-item' };
    } catch {
      // Fall through to offscreen DOM selection fallback
    }
  }

  // Strategy 3: Offscreen rich-text DOM container + document.execCommand('copy')
  try {
    const container = document.createElement('div');
    container.setAttribute('contenteditable', 'true');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.opacity = '0';
    container.innerHTML = html;
    document.body.appendChild(container);

    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(container);
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }

    const copied = document.execCommand('copy');
    if (selection) {
      selection.removeAllRanges();
    }
    document.body.removeChild(container);

    return copied ? { ok: true, method: 'exec-command' } : { ok: false, method: 'failed' };
  } catch {
    return { ok: false, method: 'failed' };
  }
}

export async function copyPlainText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
