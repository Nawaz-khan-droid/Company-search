/** Copies text using the Clipboard API with a textarea fallback. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    console.error('[FileSure] Clipboard API write failed, trying fallback:', error);
  }

  let textarea: HTMLTextAreaElement | null = null;
  try {
    if (typeof document === 'undefined') return false;
    textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand('copy');
    return copied;
  } catch (error) {
    console.error('[FileSure] Fallback clipboard copy failed:', error);
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}
