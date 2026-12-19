import { ALLOWED_EXTENSIONS, type AllowedExt } from "@/types/corpus";

/** Upload limits — shared by client and server so they can never drift. */
export const LIMITS = {
  maxFileBytes: 5 * 1024 * 1024,
  maxTotalBytes: 20 * 1024 * 1024,
  maxFiles: 15,
  maxContextChars: 20_000,
  maxQuestionChars: 500,
} as const;

/**
 * MIME allow-list per extension. Browsers frequently report an empty type
 * (or octet-stream) for .md/.ics/.docx, so those are tolerated only when the
 * extension itself is allowed; content checks then do the real work.
 */
const MIME_ALLOW: Record<AllowedExt, readonly string[]> = {
  txt: ["text/plain"],
  md: ["text/markdown", "text/x-markdown", "text/plain", "application/octet-stream"],
  ics: ["text/calendar", "text/plain", "application/octet-stream"],
  csv: ["text/csv", "application/csv", "application/vnd.ms-excel", "text/plain", "text/x-csv"],
  pdf: ["application/pdf"],
  json: ["application/json", "text/json", "text/plain"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/octet-stream",
  ],
};

export type FileErrorCode = "unsupported_type" | "mime_mismatch" | "too_large" | "empty" | "bad_signature" | "binary_text" | "too_many" | "total_too_large";

export type FileCheck =
  | { ok: true; ext: AllowedExt }
  | { ok: false; code: FileErrorCode; params?: Record<string, string | number> };

export function getExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

export function isAllowedExt(ext: string): ext is AllowedExt {
  return (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
}

/** Validates name, MIME type and size (no file content needed). */
export function validateFileMeta(file: { name: string; size: number; type: string }): FileCheck {
  const ext = getExtension(file.name);
  if (!isAllowedExt(ext)) return { ok: false, code: "unsupported_type", params: { ext: ext ? `.${ext}` : "?" } };
  const mime = file.type.split(";")[0]!.trim().toLowerCase();
  if (mime !== "" && !MIME_ALLOW[ext].includes(mime)) return { ok: false, code: "mime_mismatch", params: { mime } };
  if (file.size === 0) return { ok: false, code: "empty" };
  if (file.size > LIMITS.maxFileBytes) {
    return { ok: false, code: "too_large", params: { size: formatBytes(file.size), limit: formatBytes(LIMITS.maxFileBytes) } };
  }
  return { ok: true, ext };
}

/** Validates that adding `incoming` files keeps the batch within limits. */
export function validateBatch(current: { count: number; bytes: number }, incoming: { size: number }): FileCheck | null {
  if (current.count + 1 > LIMITS.maxFiles) return { ok: false, code: "too_many", params: { limit: LIMITS.maxFiles } };
  if (current.bytes + incoming.size > LIMITS.maxTotalBytes) {
    return { ok: false, code: "total_too_large", params: { limit: formatBytes(LIMITS.maxTotalBytes) } };
  }
  return null;
}

/** Magic-byte / content sniffing. Rejects binaries disguised as text. */
export function validateFileBytes(ext: AllowedExt, bytes: Uint8Array): FileCheck {
  if (ext === "pdf") {
    return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]) ? { ok: true, ext } : { ok: false, code: "bad_signature" };
  }
  if (ext === "docx") {
    return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ? { ok: true, ext } : { ok: false, code: "bad_signature" };
  }
  const sample = bytes.subarray(0, 8192);
  for (const b of sample) if (b === 0) return { ok: false, code: "binary_text" };
  return { ok: true, ext };
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((b, i) => bytes[i] === b);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
