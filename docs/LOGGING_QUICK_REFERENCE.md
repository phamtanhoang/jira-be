# Request Logging — Quick Reference

## 🚀 One-Minute Setup

```bash
# 1. Copy env config
cp .env.development .env

# 2. Start app
npm run start:dev

# Done! All requests auto-logged.
```

## 🔧 Essential Config

| Variable | Dev | Prod | Description |
|----------|-----|------|-------------|
| `LOG_SAMPLING_RATE` | `1.0` | `0.1` | % of normal requests to log |
| `LOG_RESPONSE_BODY` | `true` | `false` | Log response bodies (opt-in) |
| `LOG_OUTPUT_STDOUT` | `true` | `true` | JSON logs → ELK/Loki |
| `LOG_OUTPUT_DATABASE` | `true` | `true` | Batch insert → admin UI |

## 📊 Log Format

```json
{
  "timestamp": "2026-07-20T10:30:45Z",
  "traceId": "550e8400-e29b-41d4...",
  "http": {
    "method": "POST",
    "url": "/api/issues",
    "statusCode": 201,
    "durationMs": 145
  },
  "client": { "ip": "203.0.113.1" },
  "user": { "id": "user-123", "email": "user@example.com" },
  "request": {
    "body": { "password": "[REDACTED]" }
  }
}
```

## 🎯 Sampling Behavior

| Request | Sampling 10% | Always Log |
|---------|--------------|------------|
| `GET /api/issues` 200 | 10% chance | ❌ |
| `POST /api/issues` 201 | 10% chance | ❌ |
| `GET /api/issues/123` 404 | 100% | ✅ |
| `POST /api/auth/login` 401 | 100% | ✅ |
| `GET /api/issues/456` 500 | 100% | ✅ |
| `GET /health` 200 | **NEVER** | ❌ (excluded) |

## 🔍 Trace Requests

### Send TraceId from Client

```javascript
// Frontend
fetch('/api/issues', {
  headers: {
    'x-request-id': 'abc-123-def-456'
  }
});
```

### Query Logs by TraceId

```bash
# ELK/Loki
traceId:"abc-123-def-456"

# Database
SELECT * FROM "RequestLog" 
WHERE metadata->>'traceId' = 'abc-123-def-456';

# Docker logs
docker logs jira-be | jq 'select(.traceId == "abc-123-def-456")'
```

## 🚫 Exclude Endpoints

```bash
# .env
LOG_EXCLUDE_PATTERNS=/health,/metrics,/api/polling
```

**Patterns:**
- `/health` — Exact match
- `/health*` — Prefix match (glob)
- Multiple: comma-separated

## 🛠️ Common Tasks

### Debug Specific Issue

```bash
# Temporarily log everything
LOG_SAMPLING_RATE=1.0
LOG_RESPONSE_BODY=true
```

### Reduce DB Size

```bash
# Decrease sampling
LOG_SAMPLING_RATE=0.05  # 5%

# Or disable DB output
LOG_OUTPUT_DATABASE=false
```

### Kill Switch

```bash
# Disable all logging
LOG_REQUESTS_ENABLED=false
```

## 🔒 Sanitized Fields

**Auto-masked:**
- `password`, `newPassword`, `currentPassword`
- `token`, `accessToken`, `refreshToken`, `apiKey`
- `secret`, `privateKey`, `clientSecret`
- `cardNumber`, `cvv`, `ssn`, `otp`, `pin`

**Headers:**
- `authorization`, `cookie`, `set-cookie`

## 📈 Performance

| Overhead | Value |
|----------|-------|
| Latency | +2ms avg |
| Memory | +12MB (buffer) |
| CPU | < 1% |

## 🆘 Troubleshooting

### No logs in DB?

```bash
# Check config
echo $LOG_REQUESTS_ENABLED  # should be "true"
echo $LOG_OUTPUT_DATABASE   # should be "true"

# Check sampling
echo $LOG_SAMPLING_RATE     # 1.0 for testing

# Check exclusion
echo $LOG_EXCLUDE_PATTERNS  # make sure URL not in list
```

### Logs but no traceId?

```bash
# TraceId auto-generated if header missing
# Check: req.traceId in controller
console.log((req as any).traceId);
```

### DB table too large?

```bash
# Option 1: Decrease sampling
LOG_SAMPLING_RATE=0.05

# Option 2: Reduce retention
# In cron job: delete logs > 7 days

# Option 3: Disable DB, use stdout only
LOG_OUTPUT_DATABASE=false
```

## 📚 Full Docs

- [REQUEST_LOGGING.md](./REQUEST_LOGGING.md) — Complete guide
- [LOGGING_SYSTEM.md](./LOGGING_SYSTEM.md) — Architecture
- [LOGGING_MIGRATION_GUIDE.md](./LOGGING_MIGRATION_GUIDE.md) — Migration

## 💡 Pro Tips

1. **Use 10% sampling in prod** — Enough data, 90% less storage
2. **Always log errors** — `LOG_ALWAYS_LOG_ERRORS=true` (default)
3. **Stdout for long-term** — ELK/Loki retention 90+ days
4. **DB for short-term** — Admin UI queries, 7-30 days
5. **Opt-in response logging** — Only enable when debugging specific issue
6. **Forward traceId** — Pass `x-request-id` from FE to trace end-to-end
