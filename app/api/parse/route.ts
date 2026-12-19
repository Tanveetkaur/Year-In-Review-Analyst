import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, handleApiError } from "@/lib/apiServer";
import { AppError, ParseError } from "@/lib/errors";
import { parseContent } from "@/lib/parsers";
import { LIMITS, validateFileBytes, validateFileMeta } from "@/lib/validation/files";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, "parse", 60);

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      throw new AppError("bad_request", "Expected multipart/form-data upload.", 400);
    }

    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      throw new AppError("bad_request", "Missing 'file' field in upload.", 400);
    }

    if (entry.size > LIMITS.maxFileBytes) {
      throw new AppError("payload_too_large", "File exceeds the 5 MB per-file limit.", 413);
    }

    const metaCheck = validateFileMeta({ name: entry.name, size: entry.size, type: entry.type });
    if (!metaCheck.ok) {
      const code = metaCheck.code === "too_large" ? "payload_too_large" : "unsupported_file";
      const status = metaCheck.code === "too_large" ? 413 : 415;
      throw new AppError(code, `File validation failed (${metaCheck.code}).`, status);
    }

    const { ext } = metaCheck;
    if (ext !== "pdf" && ext !== "docx") {
      throw new AppError("unsupported_file", "Only PDF and DOCX files use server extraction.", 415);
    }

    const bytes = new Uint8Array(await entry.arrayBuffer());
    const sigCheck = validateFileBytes(ext, bytes);
    if (!sigCheck.ok) {
      throw new AppError("unsupported_file", `File header does not match a valid .${ext.toUpperCase()} document.`, 415);
    }

    let extractedText = "";
    if (ext === "pdf") {
      try {
        const { extractText } = await import("unpdf");
        const res = await extractText(new Uint8Array(bytes), { mergePages: true });
        extractedText = Array.isArray(res.text) ? res.text.join("\n") : String(res.text ?? "");
      } catch (err) {
        throw new ParseError("no_text", `Could not extract text from PDF: ${(err as Error).message}`);
      }
    } else {
      try {
        const mammoth = await import("mammoth");
        const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
        extractedText = res.value ?? "";
      } catch (err) {
        throw new ParseError("empty", `Could not read DOCX document: ${(err as Error).message}`);
      }
    }

    if (extractedText.trim() === "") {
      throw new ParseError(
        ext === "pdf" ? "no_text" : "empty",
        ext === "pdf"
          ? "PDF contains no extractable text (it may be a scanned image)."
          : "DOCX document contains no readable text.",
      );
    }

    const parsed = parseContent(ext, extractedText);
    return NextResponse.json({
      kind: parsed.kind,
      locator: parsed.locator,
      lines: parsed.lines,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
