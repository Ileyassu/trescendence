/**
 * Escape HTML special characters to prevent XSS attacks
 * @param text - The text to escape
 * @returns The escaped text safe for insertion into HTML
 */
export function escapeHtml(text: string): string {
  if (!text) return "";

  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };

  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Escape HTML attributes to prevent XSS in attributes
 * @param text - The text to escape for use in HTML attributes
 * @returns The escaped text safe for use in HTML attributes
 */
export function escapeAttribute(text: string): string {
  if (!text) return "";

  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
