import { describe, expect, it } from "vitest";
import {
  LIMITS,
  validateBatch,
  validateFileBytes,
  validateFileMeta,
} from "@/lib/validation/files";

describe("file upload validation", () => {
  it("accepts all 7 allowed extensions with valid MIME types (including empty browser MIME for .md/.ics)", () => {
    expect(validateFileMeta({ name: "notes.txt", size: 120, type: "text/plain" })).toEqual({
      ok: true,
      ext: "txt",
    });
    expect(validateFileMeta({ name: "journal.md", size: 512, type: "" })).toEqual({
      ok: true,
      ext: "md",
    });
    expect(validateFileMeta({ name: "cal.ics", size: 800, type: "text/calendar; charset=utf-8" })).toEqual({
      ok: true,
      ext: "ics",
    });
    expect(validateFileMeta({ name: "report.pdf", size: 4096, type: "application/pdf" })).toEqual({
      ok: true,
      ext: "pdf",
    });
  });

  it("rejects disallowed extensions, MIME mismatches, empty files, and oversized files", () => {
    expect(validateFileMeta({ name: "payload.exe", size: 100, type: "application/octet-stream" })).toMatchObject({
      ok: false,
      code: "unsupported_type",
    });
    expect(validateFileMeta({ name: "report.pdf", size: 400, type: "image/png" })).toMatchObject({
      ok: false,
      code: "mime_mismatch",
    });
    expect(validateFileMeta({ name: "empty.txt", size: 0, type: "text/plain" })).toMatchObject({
      ok: false,
      code: "empty",
    });
    expect(
      validateFileMeta({ name: "huge.csv", size: LIMITS.maxFileBytes + 1, type: "text/csv" }),
    ).toMatchObject({
      ok: false,
      code: "too_large",
    });
  });

  it("enforces batch limits (15 files max, 20 MB total max)", () => {
    expect(validateBatch({ count: LIMITS.maxFiles, bytes: 1000 }, { size: 100 })).toMatchObject({
      ok: false,
      code: "too_many",
    });
    expect(
      validateBatch({ count: 4, bytes: LIMITS.maxTotalBytes - 50 }, { size: 100 }),
    ).toMatchObject({
      ok: false,
      code: "total_too_large",
    });
    expect(validateBatch({ count: 4, bytes: 1024 }, { size: 2048 })).toBeNull();
  });

  it("checks magic bytes for PDF (%PDF-) and DOCX (PK\\x03\\x04) and rejects binary disguised as text", () => {
    const validPdf = new TextEncoder().encode("%PDF-1.7\n...");
    const fakePdf = new TextEncoder().encode("not really a pdf");
    expect(validateFileBytes("pdf", validPdf)).toEqual({ ok: true, ext: "pdf" });
    expect(validateFileBytes("pdf", fakePdf)).toEqual({ ok: false, code: "bad_signature" });

    const validDocx = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    expect(validateFileBytes("docx", validDocx)).toEqual({ ok: true, ext: "docx" });
    expect(validateFileBytes("docx", fakePdf)).toEqual({ ok: false, code: "bad_signature" });

    const disguisedBinary = new Uint8Array([0x48, 0x65, 0x00, 0x6c]);
    expect(validateFileBytes("txt", disguisedBinary)).toEqual({ ok: false, code: "binary_text" });
  });
});
