import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { LogLevel } from '@prisma/client';
import type { Request, Response } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';
import type { AuthUser } from '@/core/types';
import { EventLoggerService } from '@/modules/logs/event-logger.service';
import { RequestLoggingConfigService } from './request-logging.config';
import type { RequestLogEntry } from './types';
import {
  extractClientIp,
  extractTraceId,
  sanitizeHeaders,
  sanitizeObject,
  shouldExcludeUrl,
  shouldSample,
  truncateValue,
} from './utils';

/**
 * Production-grade request/response logging interceptor.
 *
 * Features:
 * - Trace ID (x-request-id or generated)
 * - Client IP extraction (x-forwarded-for aware)
 * - Request/response body logging (sanitized + truncated)
 * - Exclude patterns (/health, /metrics, etc.)
 * - Sampling (configurable % of normal requests, 100% errors)
 * - JSON stdout output (for ELK/Loki)
 * - Batch DB insert (for admin UI)
 * - Fire-and-forget (never blocks request)
 */
@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  constructor(
    private readonly config: RequestLoggingConfigService,
    private readonly events: EventLoggerService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const cfg = this.config.getConfig();
    if (!cfg.enabled) return next.handle();

    const http = context.switchToHttp();
    const req = http.getRequest<Request & { user?: AuthUser }>();
    const res = http.getResponse<Response>();

    // Check exclusion first (before any processing)
    if (shouldExcludeUrl(req.originalUrl || req.url, cfg.excludePatterns)) {
      return next.handle();
    }

    const startTime = Date.now();
    const traceId = extractTraceId(req);

    // Attach traceId to request for downstream use (e.g., error handlers)
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    (req as any).traceId = traceId;

    return next.handle().pipe(
      tap((responseBody) => {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;

        // Sampling decision
        if (!shouldSample(statusCode, cfg.samplingRate, cfg.alwaysLogErrors)) {
          return;
        }

        this.logRequest({
          req,
          res,
          traceId,
          statusCode,
          duration,
          responseBody: cfg.logResponseBody
            ? (responseBody as Record<string, unknown>)
            : null,
          isError: false,
        });
      }),
      catchError((error: Error & { status?: number }) => {
        const duration = Date.now() - startTime;

        const statusCode = error.status ?? 500;

        // Always log errors (ignore sampling)
        this.logRequest({
          req,
          res,
          traceId,
          statusCode,
          duration,
          responseBody: null,
          isError: true,
          error,
        });

        return throwError(() => error as Error);
      }),
    );
  }

  private logRequest(params: {
    req: Request & { user?: AuthUser };
    res?: Response;
    traceId: string;
    statusCode: number;
    duration: number;
    responseBody: Record<string, unknown> | null;
    isError: boolean;
    error?: Error;
  }): void {
    try {
      const {
        req,
        traceId,
        statusCode,
        duration,
        responseBody,
        isError,
        error,
      } = params;
      const cfg = this.config.getConfig();
      const user = req.user;

      // Extract query params
      const query =
        Object.keys(req.query).length > 0
          ? (req.query as Record<string, unknown>)
          : null;

      // Sanitize request body
      let sanitizedReqBody: Record<string, unknown> | string | null = null;
      if (cfg.logRequestBody && req.body && Object.keys(req.body).length > 0) {
        const sanitized = sanitizeObject(req.body) as Record<string, unknown>;
        sanitizedReqBody = truncateValue(sanitized, cfg.maxRequestBodySize);
      }

      // Sanitize response body
      let sanitizedResBody: Record<string, unknown> | string | null = null;
      if (cfg.logResponseBody && responseBody) {
        const sanitized = sanitizeObject(responseBody) as Record<
          string,
          unknown
        >;
        sanitizedResBody = truncateValue(sanitized, cfg.maxResponseBodySize);
      }

      // Sanitize headers (exclude sensitive ones)
      const sanitizedHeaders = sanitizeHeaders(
        req.headers as Record<string, string>,
      );

      // Build log entry
      const logEntry: RequestLogEntry = {
        traceId,
        event: isError ? 'http.request.error' : 'http.request.success',
        level: this.determineLevel(statusCode),
        source: 'backend',
        method: req.method,
        url: req.originalUrl || req.url,
        route: (req.route as { path?: string } | undefined)?.path ?? null,
        query,
        statusCode,
        durationMs: duration,
        ip: extractClientIp(req),
        userAgent: req.headers['user-agent'] ?? null,
        userId: user?.id ?? null,
        userEmail: user?.email ?? null,
        requestBody: sanitizedReqBody,
        requestHeaders: sanitizedHeaders,
        responseBody: sanitizedResBody,
        errorMessage: error?.message ?? null,
        errorStack: error?.stack ?? null,
        sentryEventId: null, // Set by AllExceptionsFilter if Sentry is enabled
        metadata: null,
        timestamp: new Date(),
      };

      // Output to stdout (JSON for ELK/Loki)
      if (cfg.outputStdout) {
        this.logToStdout(logEntry);
      }

      // Output to database (batch insert via EventLoggerService)
      if (cfg.outputDatabase) {
        this.logToDatabase(logEntry);
      }
    } catch (err) {
      // Logging must never crash the request
      this.logger.error(
        `Failed to log request: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private determineLevel(statusCode: number): LogLevel {
    if (statusCode >= 500) return LogLevel.ERROR;
    if (statusCode >= 400) return LogLevel.WARN;
    return LogLevel.INFO;
  }

  private logToStdout(entry: RequestLogEntry): void {
    // Structured JSON log for ELK/Loki/CloudWatch
    const json = {
      timestamp: entry.timestamp.toISOString(),
      traceId: entry.traceId,
      level: entry.level,
      event: entry.event,
      http: {
        method: entry.method,
        url: entry.url,
        route: entry.route,
        query: entry.query,
        statusCode: entry.statusCode,
        durationMs: entry.durationMs,
      },
      client: {
        ip: entry.ip,
        userAgent: entry.userAgent,
      },
      user: {
        id: entry.userId,
        email: entry.userEmail,
      },
      request: {
        body: entry.requestBody,
        headers: entry.requestHeaders,
      },
      response: {
        body: entry.responseBody,
      },
      error: entry.errorMessage
        ? {
            message: entry.errorMessage,
            stack: entry.errorStack,
            sentryEventId: entry.sentryEventId,
          }
        : undefined,
      metadata: entry.metadata,
    };

    // Use console.log for structured JSON (captured by Docker/K8s)
    console.log(JSON.stringify(json));
  }

  private logToDatabase(entry: RequestLogEntry): void {
    // Delegate to EventLoggerService which batches writes
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    this.events.log(entry.event as any, {
      level: entry.level,
      method: entry.method,
      url: entry.url,
      route: entry.route,
      statusCode: entry.statusCode ?? undefined,
      durationMs: entry.durationMs ?? undefined,
      userId: entry.userId,
      userEmail: entry.userEmail,
      ip: entry.ip,
      userAgent: entry.userAgent,
      metadata: {
        traceId: entry.traceId,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        query: entry.query as any,
      },
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      requestBody: entry.requestBody as any,
      errorMessage: entry.errorMessage,
      errorStack: entry.errorStack,
      sentryEventId: entry.sentryEventId,
    });
  }
}
