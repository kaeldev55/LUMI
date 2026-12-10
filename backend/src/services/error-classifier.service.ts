
export type ErrorCategory =
  | "VALIDATION"
  | "AUTHENTICATION"
  | "AUTHORIZATION"
  | "RATE_LIMIT"
  | "PROVIDER"
  | "NETWORK"
  | "INTERNAL";

export interface ClassifiedError {
  category: ErrorCategory;
  retryable: boolean;
  severity: "LOW" | "MEDIUM" | "HIGH";
}

export function classifyError(
  code: string,
): ClassifiedError {
  switch (code) {
    case "INVALID_JSON":
    case "INVALID_CLIENT_ID":
    case "INVALID_SESSION_ID":
    case "UNSUPPORTED_MEDIA_TYPE":
      return {
        category: "VALIDATION",
        retryable: false,
        severity: "LOW",
      };

    case "UNAUTHORIZED":
      return {
        category: "AUTHENTICATION",
        retryable: false,
        severity: "MEDIUM",
      };

    case "FORBIDDEN":
    case "CORS_ORIGIN_DENIED":
      return {
        category: "AUTHORIZATION",
        retryable: false,
        severity: "MEDIUM",
      };

    case "RATE_LIMIT_EXCEEDED":
    case "DAILY_QUOTA_EXCEEDED":
      return {
        category: "RATE_LIMIT",
        retryable: true,
        severity: "LOW",
      };

    case "AI_PROVIDER_ERROR":
    case "AI_PROVIDER_UNAVAILABLE":
      return {
        category: "PROVIDER",
        retryable: true,
        severity: "HIGH",
      };

    case "NETWORK_ERROR":
    case "REQUEST_TIMEOUT":
      return {
        category: "NETWORK",
        retryable: true,
        severity: "MEDIUM",
      };

    default:
      return {
        category: "INTERNAL",
        retryable: false,
        severity: "HIGH",
      };
  }
}
