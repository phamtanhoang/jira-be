# Logging System Overview

## 📚 Tài Liệu

Hệ thống logging của backend được tổ chức thành 3 phần chính:

### 1. [Request/Response Logging](./REQUEST_LOGGING.md) 🔥 **MỚI**

**Production-grade HTTP request/response logging interceptor.**

**Features:**
- ✅ Trace ID correlation (x-request-id)
- ✅ Real client IP extraction (x-forwarded-for aware)
- ✅ Automatic sensitive data sanitization
- ✅ Configurable sampling (10% normal, 100% errors)
- ✅ Multi-output: JSON stdout (ELK/Loki) + batch DB
- ✅ Exclude patterns (/health, /metrics)
- ✅ Request/response body logging (truncated)

**Khi nào dùng:** Tự động cho mọi HTTP request (không cần code gì thêm)

**Read more:** [REQUEST_LOGGING.md](./REQUEST_LOGGING.md)

---

### 2. [Event Logger](../src/modules/logs/event-logger.service.ts)

**Business event logging service.**

**Features:**
- Named events (auth.login.success, error.5xx, perf.slow_request)
- Structured metadata
- Batch insert (fire-and-forget)
- Admin kill switch (LoggingConfig)

**Khi nào dùng:** 
- Security events (login failed, permission denied)
- Business events (OAuth linked, payment completed)
- Performance issues (slow queries, rate limits)

**Example:**
```typescript
this.events.log(EVENTS.AUTH_LOGIN_FAILED, {
  ip: req.ip,
  metadata: { email: dto.email, reason: 'wrong_password' },
});
```

---

### 3. [Exception Filter](../src/core/filters/http-exception.filter.ts)

**Global error handler + logging.**

**Features:**
- Logs 5xx → Sentry + DB
- Logs 403 → DB (security audit)
- Logs 429 → DB (rate limit signal)
- Skips 404/401/400 (normal protocol noise)
- TraceId integration

**Khi nào dùng:** Tự động cho mọi uncaught exception

---

## 🏗️ Kiến Trúc Tổng Thể

```
┌─────────────────────────────────────────────────────────────┐
│                      HTTP Request                           │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        v                                 v
┌───────────────────┐           ┌──────────────────┐
│ JwtAuthGuard      │           │ ThrottlerGuard   │
│ (authentication)  │           │ (rate limiting)  │
└────────┬──────────┘           └────────┬─────────┘
         │                               │
         └───────────────┬───────────────┘
                         │
                         v
         ┌───────────────────────────────┐
         │ RequestLoggingInterceptor     │ ← NEW
         │ - Generate traceId            │
         │ - Extract client IP           │
         │ - Sanitize sensitive data     │
         └───────────────┬───────────────┘
                         │
                         v
         ┌───────────────────────────────┐
         │ Controller → Service          │
         └───────────────┬───────────────┘
                         │
                         v
         ┌───────────────────────────────┐
         │ Response or Exception         │
         └───────┬───────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
        v                 v
┌──────────────┐  ┌──────────────────┐
│ Success      │  │ AllExceptions    │
│ - Log to     │  │ Filter           │
│   stdout     │  │ - Log 5xx/403/429│
│ - Log to DB  │  │ - Send to Sentry │
│   (sampling) │  │ - Return JSON    │
└──────────────┘  └──────────────────┘
```

## 🎯 Logging Decision Tree

```
Request arrives
│
├─ Is excluded? (/health, /metrics)
│  └─ Yes → Skip logging ✋
│
├─ Normal response (200-399)
│  ├─ Pass sampling? (e.g., 10%)
│  │  ├─ Yes → Log to stdout + DB 📝
│  │  └─ No → Skip DB, only stdout (if enabled) 📝
│  └─ ...
│
├─ Client error (400-499)
│  ├─ 403 Forbidden → Log (security) 🔒
│  ├─ 429 Too Many → Log (rate limit) 🚦
│  └─ Others (401/404/422) → Skip DB, only stdout
│
└─ Server error (500-599)
   └─ Always log DB + Sentry 🚨
```

## 📊 Log Output Targets

| Target | Purpose | Retention | Volume |
|--------|---------|-----------|--------|
| **JSON Stdout** | ELK/Loki/CloudWatch for long-term, full-text search | 90+ days | 100% (all requests) |
| **Database** | Admin UI for quick lookup | 7-30 days | 10% (sampled) + 100% errors |
| **Sentry** | Error monitoring, alerting, stack traces | 30 days | 5xx only |

## 🚀 Quick Start

### Development

```bash
# 1. Copy example config
cp .env.development .env

# 2. Start app
npm run start:dev

# 3. Test logging
curl -X POST http://localhost:4000/api/auth/register \
  -H "x-request-id: test-123" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret"}'

# 4. Check logs
# Stdout:
docker logs jira-be --tail 20 | jq '.traceId'

# Database:
psql $DATABASE_URL -c "SELECT event, \"metadata\"->>'traceId' FROM \"RequestLog\" LIMIT 10;"
```

### Production

```bash
# 1. Use production config
cp .env.production .env

# 2. Set sampling rate
LOG_SAMPLING_RATE=0.1    # 10% normal, 100% errors

# 3. Configure log aggregator (ELK/Loki/CloudWatch)
# Point to Docker logs JSON output

# 4. Deploy
npm run build
npm run start:prod
```

## 📝 Configuration Cheat Sheet

| Scenario | Config |
|----------|--------|
| **Debug specific issue** | `LOG_SAMPLING_RATE=1.0` (100%) |
| **Reduce DB size** | `LOG_SAMPLING_RATE=0.05` (5%) |
| **Disable logging** | `LOG_REQUESTS_ENABLED=false` |
| **Log response bodies** | `LOG_RESPONSE_BODY=true` |
| **Exclude polling endpoint** | `LOG_EXCLUDE_PATTERNS=/health,/api/polling` |
| **Stdout only (no DB)** | `LOG_OUTPUT_DATABASE=false` |
| **DB only (no stdout)** | `LOG_OUTPUT_STDOUT=false` |

## 🔒 Security Best Practices

1. **Never log raw passwords** ✅ Auto-sanitized
2. **Never log auth tokens** ✅ Auto-sanitized
3. **Limit response body logging** ✅ Opt-in via `LOG_RESPONSE_BODY`
4. **Rotate logs** ✅ Docker log rotation + DB retention policy
5. **Restrict admin UI access** ✅ Role-based guards
6. **Include traceId in Sentry** ✅ Auto-included in error context

## 📖 Related Documentation

- [REQUEST_LOGGING.md](./REQUEST_LOGGING.md) — Chi tiết về request logging
- [LOGGING_MIGRATION_GUIDE.md](./LOGGING_MIGRATION_GUIDE.md) — Migrate từ hệ thống cũ
- [EventLoggerService](../src/modules/logs/event-logger.service.ts) — Event logging API
- [AllExceptionsFilter](../src/core/filters/http-exception.filter.ts) — Error handling
- [LoggingModule](../src/core/logging/) — Source code

## 🆘 Troubleshooting

See [REQUEST_LOGGING.md § Troubleshooting](./REQUEST_LOGGING.md#-troubleshooting)
