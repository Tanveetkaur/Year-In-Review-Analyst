import { ParseError } from "@/lib/errors";
import { normalizeText } from "./text";

/** Validates JSON and pretty-prints it so citations can use stable line numbers. */
export function parseJsonToLines(raw: string): string[] {
  const text = normalizeText(raw);
  if (text.trim() === "") throw new ParseError("empty", "JSON file is empty");
  try {
    return JSON.stringify(JSON.parse(text), null, 2).split("\n");
  } catch (err) {
    throw new ParseError("invalid_json", `Invalid JSON: ${(err as Error).message}`);
  }
}
