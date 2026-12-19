/** Shape of every JSON error returned by the API routes. */
export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}

export type ApiErrorCode =
  | "bad_request"
  | "payload_too_large"
  | "unsupported_file"
  | "parse_failed"
  | "rate_limited"
  | "missing_api_key"
  | "ai_unavailable"
  | "ai_invalid_output"
  | "no_accepted_findings"
  | "internal";
