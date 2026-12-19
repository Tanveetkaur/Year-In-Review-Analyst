/**
 * Deterministic PII redaction used when Privacy Shield is enabled.
 * Order matters: URLs and emails run before @handles and phone numbers so
 * user@domain.com is redacted as a single email rather than an @handle.
 */

const URL_RE = /\bhttps?:\/\/[^\s<>)"']+/gi;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const HANDLE_RE = /(?<![A-Za-z0-9._%+-])@[A-Za-z][A-Za-z0-9_.-]{1,31}\b/g;

/**
 * Matches common phone formats (+1 (415) 555-0198, 415-555-0198, +91 98765 43210)
 * while explicitly excluding ISO dates like 2025-10-14.
 */
const PHONE_CANDIDATE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3,5}[\s.-])\d{3,5}[\s.-]\d{4}\b/g;
const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

export interface RedactResult {
  text: string;
  count: number;
}

export function redactPii(input: string): RedactResult {
  let count = 0;
  let text = input.replace(URL_RE, () => {
    count++;
    return "[redacted-url]";
  });
  text = text.replace(EMAIL_RE, () => {
    count++;
    return "[redacted-email]";
  });
  text = text.replace(HANDLE_RE, () => {
    count++;
    return "[redacted-handle]";
  });
  text = text.replace(PHONE_CANDIDATE_RE, (match) => {
    const trimmed = match.trim();
    if (ISO_DATE_PREFIX.test(trimmed)) return match;
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) return match;
    count++;
    return "[redacted-phone]";
  });
  return { text, count };
}

export function redactLines(lines: string[]): { lines: string[]; count: number } {
  let total = 0;
  const out = lines.map((line) => {
    const res = redactPii(line);
    total += res.count;
    return res.text;
  });
  return { lines: out, count: total };
}
