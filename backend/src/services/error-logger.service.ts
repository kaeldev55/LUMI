
import { randomUUID } from "node:crypto";

import { classifyError } from "./error-classifier.service.js";

export interface ErrorLogEntry {
  requestId?: string;
  code: string;
  statusCode: number;
  message: string;
  error?: unknown;
}

function normalizeError(error: unknown): {
  name: string;
  message: string;
  stack?: string;
} {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      ...(error.stack ? { stack: error.stack } : {}),
    };
  }

  return {
    name: "UnknownError",
    message: String(error),
  };
}

export function logError(entry: ErrorLogEntry): void {
  const classification = classifyError(entry.code);

  const normalized =
    entry.error !== undefined
      ? normalizeError(entry.error)
      : undefined;

  const record = {
    level: "error",
    type: "application_error",
    eventId: randomUUID(),
    requestId: entry.requestId ?? "unknown",
    code: entry.code,
    category: classification.category,
    severity: classification.severity,
    retryable: classification.retryable,
    statusCode: entry.statusCode,
    message: entry.message,
    ...(normalized ? { error: normalized } : {}),
    timestamp: new Date().toISOString(),
  };

  console.error(JSON.stringify(record));
}
