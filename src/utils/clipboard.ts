/**
 * Copies text to the clipboard using the modern Clipboard API in secure contexts,
 * with a reliable textarea + execCommand('copy') fallback for HTTP/non-secure contexts
 * and MUI Dialog focus traps.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy fallback (e.g. non-secure HTTP context or denied permission)
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';

    const container =
      (document.activeElement instanceof HTMLElement
        ? document.activeElement.closest('[role="dialog"]')
        : null) ?? document.body;

    container.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    const ok = document.execCommand('copy');
    container.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
