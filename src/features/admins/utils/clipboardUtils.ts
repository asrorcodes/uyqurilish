/**
 * Clipboard API orqali matnni nusxalash (fallback bilan)
 */
export const copyToClipboard = async (
  text: string
): Promise<boolean> => {
  try {
    // Modern clipboard API (HTTPS va secure context kerak)
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (clipboardErr) {
        console.warn("Clipboard API failed, trying fallback:", clipboardErr);
        // Fall through to fallback method
      }
    }

    // Fallback method: Create temporary textarea
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-999999px";
    textarea.style.top = "-999999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    
    try {
      const successful = document.execCommand("copy");
      document.body.removeChild(textarea);
      return successful;
    } catch (fallbackErr) {
      document.body.removeChild(textarea);
      throw fallbackErr;
    }
  } catch (err) {
    console.error("Copy failed:", err);
    return false;
  }
};

