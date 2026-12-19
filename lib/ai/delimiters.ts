import type { CondensedSource } from "@/lib/summarize/budget";

/**
 * Neutralizes delimiter look-alikes inside user-supplied filenames or text so
 * untrusted content cannot break out of its `<<<UNTRUSTED_DATA>>>` envelope.
 */
export function escapeDelimiters(value: string): string {
  return value.replace(/<<</g, "‹‹‹").replace(/>>>/g, "›››");
}

function escapeAttr(value: string): string {
  return escapeDelimiters(value).replace(/["\\\r\n]/g, " ").trim();
}

export function wrapUntrustedSource(src: Pick<CondensedSource, "id" | "fileName" | "kind" | "locator" | "summary">): string {
  const id = escapeAttr(src.id);
  const file = escapeAttr(src.fileName);
  const body = escapeDelimiters(src.summary);
  return [
    `<<<UNTRUSTED_DATA id="${id}" file="${file}" kind="${src.kind}" locator="${src.locator}">>>`,
    body,
    `<<<END_UNTRUSTED_DATA>>>`,
  ].join("\n");
}

export function wrapUntrustedInput(label: string, text: string): string {
  const safeLabel = escapeAttr(label);
  const body = escapeDelimiters(text.trim());
  return [`<<<UNTRUSTED_USER_INPUT label="${safeLabel}">>>`, body, `<<<END_UNTRUSTED_USER_INPUT>>>`].join("\n");
}
