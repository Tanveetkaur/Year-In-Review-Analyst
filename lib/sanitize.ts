/**
 * Strips ASCII control characters and raw HTML tags from untrusted or
 * model-generated text so values are safe as plain text and Markdown exports.
 */
const CONTROL_SINGLE_LINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG = /<\/?[a-zA-Z!/?][^>]*>/g;

export function sanitizeText(input: string): string {
  return input
    .replace(/\r\n?/g, " ")
    .replace(/\n/g, " ")
    .replace(CONTROL_SINGLE_LINE, "")
    .replace(HTML_TAG, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeMultiline(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_SINGLE_LINE, "")
    .replace(HTML_TAG, "")
    .trim();
}
