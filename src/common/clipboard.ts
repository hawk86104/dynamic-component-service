export async function writeTextToClipboard(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    }
    catch {
      // Some embedded pages still allow the selection-based copy command.
    }
  }

  if (typeof document === 'undefined') {
    throw new TypeError('Clipboard API is unavailable.')
  }

  const previousFocus = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.readOnly = true
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  textarea.style.top = '0'
  document.body.appendChild(textarea)

  try {
    textarea.select()
    if (!document.execCommand('copy')) {
      throw new Error('Fallback copy command failed.')
    }
  }
  finally {
    textarea.remove()
    if (previousFocus instanceof HTMLElement) { previousFocus.focus({ preventScroll: true }) }
  }
}
