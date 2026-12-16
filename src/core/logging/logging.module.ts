import { Module } from '@nestjs/common';
import { LogsModule } from '@/modules/logs/logs.module';
import { RequestLoggingConfigService } from './request-logging.config';
import { RequestLoggingInterceptor } from './request-logging.interceptor';

/**
 * Centralized logging module providing production-grade request/response logging.
 *
 * Features:
 * - Trace ID correlation
 * - Sensitive data sanitization
 * - Configurable sampling
 * - Multi-output (stdout JSON + batch DB)
 * - Exclude patterns for health checks
 */
@Module({
  imports: [LogsModule],
  providers: [RequestLoggingConfigService, RequestLoggingInterceptor],
  exports: [RequestLoggingConfigService, RequestLoggingInterceptor],
})
export class LoggingModule {}
