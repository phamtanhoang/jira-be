import { Injectable } from '@nestjs/common';
import { ENV } from '@/core/constants';
import type { RequestLoggingConfig } from './types';

/**
 * Configuration service for request logging behavior.
 * Reads from environment variables + provides defaults.
 */
@Injectable()
export class RequestLoggingConfigService {
  private readonly config: RequestLoggingConfig;

  constructor() {
    this.config = {
      enabled: ENV.LOG_REQUESTS_ENABLED !== 'false', // default: true
      logRequestBody: ENV.LOG_REQUEST_BODY !== 'false', // default: true
      logResponseBody: ENV.LOG_RESPONSE_BODY === 'true', // default: false (opt-in)
      maxRequestBodySize: this.parseNumber(
        ENV.LOG_MAX_REQUEST_BODY_SIZE,
        10_000,
      ), // 10KB
      maxResponseBodySize: this.parseNumber(
        ENV.LOG_MAX_RESPONSE_BODY_SIZE,
        50_000,
      ), // 50KB
      samplingRate: this.parseFloat(ENV.LOG_SAMPLING_RATE, 1.0), // default: 100%
      alwaysLogErrors: ENV.LOG_ALWAYS_LOG_ERRORS !== 'false', // default: true
      excludePatterns: this.parseArray(ENV.LOG_EXCLUDE_PATTERNS, [
        '/health',
        '/health/*',
        '/metrics',
        '/favicon.ico',
      ]),
      outputStdout: ENV.LOG_OUTPUT_STDOUT !== 'false', // default: true
      outputDatabase: ENV.LOG_OUTPUT_DATABASE !== 'false', // default: true
    };
  }

  getConfig(): Readonly<RequestLoggingConfig> {
    return this.config;
  }

  private parseNumber(value: string | undefined, defaultValue: number): number {
    if (!value) return defaultValue;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  }

  private parseFloat(value: string | undefined, defaultValue: number): number {
    if (!value) return defaultValue;
    const parsed = parseFloat(value);
    return isNaN(parsed) || parsed < 0 || parsed > 1 ? defaultValue : parsed;
  }

  private parseArray(
    value: string | undefined,
    defaultValue: string[],
  ): string[] {
    if (!value) return defaultValue;
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}
