/** Normalizes raw text: strips a UTF-8 BOM and unifies line endings. */
export function normalizeText(raw: string): string {
  return raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

/** Splits text into lines, trimming trailing whitespace and trailing empty lines. */
export function toLines(raw: string): string[] {
  const lines = normalizeText(raw)
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""));
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}
