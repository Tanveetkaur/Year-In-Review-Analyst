export interface LineRange {
  /** 0-based inclusive start index. */
  start: number;
  /** 0-based exclusive end index. */
  end: number;
}

/** Splits lines into contiguous chunks of at most `maxChars` characters each. */
export function chunkLines(lines: string[], maxChars: number): LineRange[] {
  const chunks: LineRange[] = [];
  let start = 0;
  let size = 0;
  lines.forEach((line, i) => {
    const len = line.length + 1;
    if (size + len > maxChars && i > start) {
      chunks.push({ start, end: i });
      start = i;
      size = 0;
    }
    size += len;
  });
  if (start < lines.length) chunks.push({ start, end: lines.length });
  return chunks;
}
