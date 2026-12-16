import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { SENSITIVE_FIELDS, SENSITIVE_HEADERS } from './types';

/**
 * Extract or generate a trace ID for correlation.
 * Priority: x-request-id → x-trace-id → x-correlation-id → generate new UUID
 */
export function extractTraceId(req: Request): string {
  const headers = req.headers;
  return (
    (headers['x-request-id'] as string) ||
    (headers['x-trace-id'] as string) ||
    (headers['x-correlation-id'] as string) ||
    randomUUID()
  );
}

/**
 * Extract real client IP, prioritizing proxy headers.
 * Trusts X-Forwarded-For when behind reverse proxy/load balancer.
 */
export function extractClientIp(req: Request): string | null {
  // X-Forwarded-For format: "client, proxy1, proxy2"
  // Take the first (leftmost) IP = original client
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = Array.isArray(forwarded)
      ? forwarded[0]?.split(',')
      : forwarded.split(',');
    const clientIp = ips[0]?.trim();
    if (clientIp) return clientIp;
  }

  // Fallback to X-Real-IP (some proxies use this)
  const realIp = req.headers['x-real-ip'];
  if (realIp && typeof realIp === 'string') {
    return realIp.trim();
  }

  // Last resort: Express req.ip (respects trust proxy setting)
  return req.ip ?? req.socket?.remoteAddress ?? null;
}

/**
 * Sanitize an object by masking sensitive fields recursively.
 * Returns a new object; does not mutate the original.
 */
export function sanitizeObject(
  obj: unknown,
  maxDepth = 5,
  currentDepth = 0,
): unknown {
  if (obj === null || obj === undefined) return obj;
  if (currentDepth >= maxDepth) return '[Max depth reached]';

  // Primitive types
  if (typeof obj !== 'object') return obj;

  // Arrays
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item, maxDepth, currentDepth + 1));
  }

  // Objects
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase();
    const isSensitive = SENSITIVE_FIELDS.some((field) =>
      lowerKey.includes(field.toLowerCase()),
    );

    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value, maxDepth, currentDepth + 1);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Truncate a value to a maximum byte size.
 * If truncated, appends a marker.
 */
export function truncateValue(
  value: Record<string, unknown>,
  maxBytes: number,
): Record<string, unknown> | string;
export function truncateValue(value: null, maxBytes: number): null;
export function truncateValue(value: undefined, maxBytes: number): undefined;
export function truncateValue(
  value: Record<string, unknown> | null | undefined,
  maxBytes: number,
): Record<string, unknown> | string | null | undefined {
  if (value === null || value === undefined) return value;

  const json = JSON.stringify(value);
  const byteLength = Buffer.byteLength(json, 'utf8');

  if (byteLength <= maxBytes) return value;

  // Truncate and add marker
  const truncated = json.substring(0, maxBytes);
  return `${truncated}... [Truncated: ${byteLength} bytes, max ${maxBytes}]`;
}

/**
 * Filter headers to exclude sensitive ones.
 */
export function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();
    const isSensitive = SENSITIVE_HEADERS.some((header) =>
      lowerKey.includes(header.toLowerCase()),
    );

    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
    } else if (Array.isArray(value)) {
      sanitized[key] = value.join(', ');
    } else if (value !== undefined) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Check if a URL should be excluded from logging.
 */
export function shouldExcludeUrl(url: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    // Simple glob support: /health* matches /health, /health/live, etc.
    if (pattern.endsWith('*')) {
      const prefix = pattern.slice(0, -1);
      return url.startsWith(prefix);
    }
    return url === pattern || url.startsWith(`${pattern}?`);
  });
}

/**
 * Sampling decision: should we log this request?
 * Always log errors (status >= 400) regardless of sampling rate.
 */
export function shouldSample(
  statusCode: number | null,
  samplingRate: number,
  alwaysLogErrors: boolean,
): boolean {
  // Always log errors
  if (alwaysLogErrors && statusCode !== null && statusCode >= 400) {
    return true;
  }

  // Random sampling for normal requests
  return Math.random() < samplingRate;
}
