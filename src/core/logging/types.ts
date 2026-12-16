import type { LogLevel } from '@prisma/client';

/**
 * Structured log entry for request/response logging.
 * Fields align with RequestLog schema but include runtime-only fields.
 */
export interface RequestLogEntry {
  // Correlation
  traceId: string;

  // Event metadata
  event: string;
  level: LogLevel;
  source: 'backend';

  // HTTP context
  method: string;
  url: string;
  route: string | null;
  query: Record<string, unknown> | null;
  statusCode: number | null;
  durationMs: number | null;

  // Client context
  ip: string | null;
  userAgent: string | null;

  // User context
  userId: string | null;
  userEmail: string | null;

  // Request/Response payloads (sanitized)
  requestBody: Record<string, unknown> | string | null;
  requestHeaders: Record<string, string> | null;
  responseBody: Record<string, unknown> | string | null;

  // Error context
  errorMessage: string | null;
  errorStack: string | null;
  sentryEventId: string | null;

  // Structured metadata
  metadata: Record<string, unknown> | null;

  // Timestamp
  timestamp: Date;
}

/**
 * Config for request logging behavior.
 */
export interface RequestLoggingConfig {
  /** Master kill switch */
  enabled: boolean;

  /** Log request body (sanitized) */
  logRequestBody: boolean;

  /** Log response body (truncated) */
  logResponseBody: boolean;

  /** Max request body size to log (bytes) */
  maxRequestBodySize: number;

  /** Max response body size to log (bytes) */
  maxResponseBodySize: number;

  /** Sampling rate for normal requests (0.0 - 1.0, 1.0 = 100%) */
  samplingRate: number;

  /** Always log errors (status >= 400) regardless of sampling */
  alwaysLogErrors: boolean;

  /** Exclude patterns (URL paths to skip) */
  excludePatterns: string[];

  /** Output to JSON stdout (for ELK/Loki) */
  outputStdout: boolean;

  /** Output to database (for admin UI) */
  outputDatabase: boolean;
}

/**
 * Fields to mask in request/response bodies.
 */
export const SENSITIVE_FIELDS = [
  'password',
  'newPassword',
  'currentPassword',
  'oldPassword',
  'confirmPassword',
  'token',
  'accessToken',
  'refreshToken',
  'access_token',
  'refresh_token',
  'apiKey',
  'api_key',
  'secret',
  'clientSecret',
  'client_secret',
  'privateKey',
  'private_key',
  'cardNumber',
  'card_number',
  'cvv',
  'cvc',
  'ssn',
  'otp',
  'pin',
  'authorization',
  'cookie',
  'set-cookie',
] as const;

/**
 * Headers to exclude from logging.
 */
export const SENSITIVE_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
] as const;
