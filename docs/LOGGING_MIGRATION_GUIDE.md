# Migration Guide: Legacy → Production Logging

## 📋 Tổng Quan

Hướng dẫn migrate từ hệ thống logging cũ sang production-grade logging mới.

## 🔄 So Sánh Trước/Sau

### Trước (Legacy)

```typescript
// auth.controller.ts
@Post('login')
async login(@Body() dto: LoginDto, @Req() req: Request) {
  const tokens = await this.authService.login(dto);
  
  // Manual logging ở mọi endpoint
  this.events.log(EVENTS.AUTH_LOGIN_SUCCESS, {
    userEmail: dto.email,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });
  
  return tokens;
}
```

**Vấn đề:**
- ❌ Phải log thủ công mọi endpoint
- ❌ Không có trace ID
- ❌ IP không chính xác (không xử lý x-forwarded-for)
- ❌ Không sanitize sensitive data
- ❌ Không có sampling
- ❌ Log thiếu response body

### Sau (Production-Grade)

```typescript
// auth.controller.ts
@Post('login')
async login(@Body() dto: LoginDto) {
  // Interceptor tự động log:
  // - traceId (from header or generated)
  // - real client IP (x-forwarded-for aware)
  // - sanitized request body (password → [REDACTED])
  // - response body (nếu enabled)
  // - duration, status code, user context
  return this.authService.login(dto);
}
```

**Cải thiện:**
- ✅ Tự động log mọi endpoint
- ✅ Trace ID correlation
- ✅ Real client IP extraction
- ✅ Auto-sanitize passwords, tokens
- ✅ Configurable sampling
- ✅ Multi-output (stdout JSON + DB)

## 📝 Checklist Migration

### Bước 1: Cập Nhật Environment Variables

```bash
# .env
# Thêm các biến mới (xem .env.example)
LOG_REQUESTS_ENABLED=true
LOG_REQUEST_BODY=true
LOG_RESPONSE_BODY=false
LOG_SAMPLING_RATE=1.0           # Dev: 100%, Prod: 0.1
LOG_ALWAYS_LOG_ERRORS=true
LOG_EXCLUDE_PATTERNS=/health,/metrics
LOG_OUTPUT_STDOUT=true
LOG_OUTPUT_DATABASE=true
```

### Bước 2: Xóa Manual Logging Calls (Optional)

**Quy tắc:**
- ✅ **Xóa** logging calls cho CRUD endpoints đơn giản
- ⚠️ **Giữ lại** logging cho security events (login failed, OAuth linked)
- ⚠️ **Giữ lại** logging cho business events quan trọng

**Ví dụ: Có thể xóa**

```typescript
// ❌ Xóa (redundant, interceptor tự log)
@Get()
async findAll(@Query() query: QueryDto, @Req() req: Request) {
  const result = await this.service.findAll(query);
  this.events.log(EVENTS.API_REQUEST, { /* ... */ });
  return result;
}

// ✅ Sau khi xóa
@Get()
async findAll(@Query() query: QueryDto) {
  return this.service.findAll(query);
}
```

**Ví dụ: Giữ lại**

```typescript
// ✅ Giữ (security event, cần log chi tiết)
@Post('login')
async login(@Body() dto: LoginDto, @Req() req: Request) {
  try {
    return await this.authService.login(dto);
  } catch (err) {
    // Log failed attempt với lý do cụ thể
    this.events.log(EVENTS.AUTH_LOGIN_FAILED, {
      ip: req.ip,
      metadata: { 
        email: dto.email, 
        reason: err.message 
      },
    });
    throw err;
  }
}
```

### Bước 3: Update Existing Event Logging (Optional)

Nếu bạn muốn include traceId trong custom event logs:

```typescript
// Trước
this.events.log(EVENTS.AUTH_OAUTH_LINKED, {
  userId: user.id,
  metadata: { provider: 'google' },
});

// Sau (với traceId)
this.events.log(EVENTS.AUTH_OAUTH_LINKED, {
  userId: user.id,
  metadata: { 
    provider: 'google',
    traceId: (req as any).traceId, // Extract từ request
  },
});
```

### Bước 4: Test Locally

```bash
# 1. Start app
npm run start:dev

# 2. Test normal request
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -H "x-request-id: test-123" \
  -d '{"email":"test@example.com","password":"secret"}'

# 3. Check stdout (should see JSON log)
# Look for: traceId, sanitized password

# 4. Check DB
psql $DATABASE_URL -c "SELECT event, metadata FROM \"RequestLog\" ORDER BY \"createdAt\" DESC LIMIT 5;"
```

### Bước 5: Deploy to Staging

```bash
# 1. Set production-like config
LOG_SAMPLING_RATE=0.1           # 10% sampling
LOG_RESPONSE_BODY=false         # Opt-out (large payloads)
LOG_OUTPUT_STDOUT=true          # → log aggregator
LOG_OUTPUT_DATABASE=true        # → admin UI

# 2. Deploy
git push origin staging

# 3. Monitor for 24h
# - Check ELK/Loki for JSON logs
# - Check DB table size (should be ~10% of before)
# - Check Sentry for any logging-related errors
```

### Bước 6: Deploy to Production

```bash
# 1. Final config review
LOG_SAMPLING_RATE=0.1
LOG_ALWAYS_LOG_ERRORS=true
LOG_EXCLUDE_PATTERNS=/health,/metrics,/api/polling

# 2. Deploy
git push origin main

# 3. Post-deploy checks
# - Verify logs appear in ELK/CloudWatch
# - Verify admin UI can query recent logs
# - Verify traceId shows up in Sentry errors
```

## 🧹 Cleanup (After Stable)

### 1. Xóa Legacy Interceptor (Already Done)

~~`ApiLoggerInterceptor`~~ → Đã xóa, replaced by `RequestLoggingInterceptor`

### 2. Xóa Redundant Logging Calls

Duyệt qua các controller và xóa các dòng log thủ công cho generic CRUD:

```bash
# Find potential candidates
grep -r "this.events.log" src/modules/*/\*.controller.ts
```

### 3. Archive Old Docs

Move `docs/API_LOGGING.md` → `docs/archive/` (nếu có)

## 🚨 Rollback Plan

Nếu gặp vấn đề, rollback nhanh:

```bash
# 1. Revert environment variables
LOG_REQUESTS_ENABLED=false      # Kill switch

# 2. Redeploy previous version
git revert <commit-hash>
git push origin main

# 3. Monitor
# - Legacy logging vẫn hoạt động (RequestLoggerInterceptor)
# - Không mất dữ liệu
```

## 📊 Success Metrics

Sau khi migrate thành công:

| Metric | Before | After | Target |
|--------|--------|-------|--------|
| DB rows/day | 1.44M | 144K | < 200K |
| Avg latency overhead | N/A | +2ms | < 5ms |
| Logs với traceId | 0% | 100% | 100% |
| Sanitized passwords | No | Yes | 100% |
| Error trace coverage | ~60% | 100% | 100% |

## ❓ FAQ

### Q: Có mất log cũ không?

**A:** Không. Logs cũ trong `RequestLog` table vẫn giữ nguyên. Chỉ log mới mới có format mới.

### Q: Tôi có thể tắt logging tạm thời không?

**A:** Có, set `LOG_REQUESTS_ENABLED=false` hoặc tắt qua admin UI (LoggingConfig).

### Q: Sampling 10% có đủ để debug không?

**A:** Có. 10% cho traffic thường, nhưng **100% cho errors** (status >= 400). Mọi lỗi đều được log.

### Q: Làm sao trace request qua nhiều service?

**A:** FE gửi `x-request-id` header. Mọi service downstream forward header này. Trace bằng cách search traceId trong ELK/Loki.

### Q: Chi phí storage tăng bao nhiêu với stdout logging?

**A:** Minimal. JSON logs được Docker/K8s rotate tự động. ELK/Loki compress tốt (5-10x). Chi phí chủ yếu là network transfer (nếu dùng managed service).

### Q: Response body logging có risk bảo mật không?

**A:** Có sanitization, nhưng vẫn nên **opt-in only** (`LOG_RESPONSE_BODY=false` by default). Chỉ enable khi cần debug specific issue.

## 📚 Tài Liệu Liên Quan

- [REQUEST_LOGGING.md](./REQUEST_LOGGING.md) — Docs chi tiết về hệ thống mới
- [.env.example](../.env.example) — Environment variables
- [Logging Module](../src/core/logging/) — Source code
