import type { ApiErrorCode } from "@/types/api";

/** Typed application error that maps cleanly onto an HTTP response. */
export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status: number = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** Thrown by parsers; `detail` carries a machine-readable reason + position. */
export class ParseError extends Error {
  constructor(
    public readonly reason: "invalid_csv" | "invalid_ics" | "invalid_json" | "empty" | "no_text",
    message: string,
    public readonly position?: number,
  ) {
    super(message);
    this.name = "ParseError";
  }
}
