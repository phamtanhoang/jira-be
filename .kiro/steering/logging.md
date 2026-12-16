---
title: Logging Guidelines
category: backend
tags: [logging, observability, monitoring]
---

# Logging Guidelines — Backend

## 🎯 Philosophy

**Logs are for operators, not users.**

- Logs help debug production issues
- Logs feed monitoring/alerting systems
- Logs != user-facing error messages

## 📏 Rules

### 1. Use Structured Logging

**DO:**
```typescript
logger.log('User created', { userId: user.id, email: user.email });
```

**DON'T:**
```typescript
logger.log(`User ${user.email} created with ID ${user.id}`);
```

### 2. Never Log Sensitive Data

**Auto-sanitized by interceptor:**
- Passwords, tokens, secrets
- Card numbers, CVV, SSN
- Authorization headers, cookies

**Manual logging — double-check:**
```typescript
// BAD
logger.log('Login attempt', { password: dto.password });

// GOOD
logger.log('Login attempt', { email: dto.email });
```

### 3. Choose Appropriate Log Levels

| Level | When to Use | Example |
|-------|-------------|---------|
| `ERROR` | Something broke | 500 errors, uncaught exceptions |
| `WARN` | Something suspicious | Rate limit hit, deprecated API used |
| `INFO` | Normal operations | Server started, job completed |
| `DEBUG` | Development only | Variable values, control flow |

### 4. HTTP Logging is Automatic

**DON'T manually log HTTP requests:**
```typescript
// ❌ BAD — interceptor already does this
@Get()
async findAll() {
  this.logger.log('GET /api/users called');
  return this.service.findAll();
}
```

**DO use traceId for correlation:**
```typescript
// ✅ GOOD
@Get()
async findAll(@Req() req: Request) {
  const traceId = (req as any).traceId;
  this.logger.log('Complex operation', { traceId });
  return this.service.findAll();
}
```

### 5. Log Business Events, Not HTTP Events

**DO log important business events:**
```typescript
// ✅ GOOD
this.events.log(EVENTS.AUTH_LOGIN_FAILED, {
  ip: req.ip,
  metadata: { email: dto.email, reason: 'wrong_password' },
});
```

**DON'T log generic CRUD:**
```typescript
// ❌ BAD — interceptor handles this
@Post()
async create(@Body() dto: CreateDto) {
  const result = await this.service.create(dto);
  this.events.log(EVENTS.API_REQUEST, { /* ... */ }); // Redundant!
  return result;
}
```

### 6. Use TraceId for Correlation

```typescript
@Post('complex-operation')
async complexOp(@Req() req: Request, @Body() dto: Dto) {
  const traceId = (req as any).traceId;
  
  // Step 1
  this.logger.log('Starting step 1', { traceId });
  await this.step1();
  
  // Step 2
  this.logger.log('Starting step 2', { traceId });
  await this.step2();
  
  // All logs searchable by same traceId
}
```

### 7. Log Errors with Context

```typescript
try {
  await this.externalService.call();
} catch (err) {
  // ✅ GOOD — includes context
  this.logger.error('External service failed', {
    service: 'payment-gateway',
    traceId: (req as any).traceId,
    error: err.message,
  });
  throw new ServiceUnavailableException();
}
```

## 📊 When to Log

### Always Log
- ✅ Server startup/shutdown
- ✅ Authentication events (login, logout, failed attempts)
- ✅ Authorization failures (403)
- ✅ Rate limit hits (429)
- ✅ Slow requests (> 2s)
- ✅ 5xx errors
- ✅ Business-critical events (payment, user creation)

### Never Log
- ❌ Every HTTP request (use sampling instead)
- ❌ Passwords, tokens, secrets
- ❌ Sensitive PII (unless sanitized)
- ❌ Health check calls (`/health`, `/metrics`)

### Conditionally Log (Use Sampling)
- ⚠️ Normal CRUD operations (10% sampling)
- ⚠️ High-frequency polling endpoints (exclude or 1% sampling)

## 🔧 Configuration

### Development
```bash
LOG_SAMPLING_RATE=1.0    # Log everything
LOG_RESPONSE_BODY=true   # Debug responses
```

### Production
```bash
LOG_SAMPLING_RATE=0.1    # 10% normal, 100% errors
LOG_RESPONSE_BODY=false  # Opt-out (bandwidth)
```

## 🎯 Examples

### Good Logging Practices

```typescript
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  async processPayment(orderId: string, amount: number) {
    const traceId = randomUUID();
    
    this.logger.log('Payment processing started', {
      orderId,
      amount,
      traceId,
    });

    try {
      const result = await this.paymentGateway.charge(amount);
      
      this.logger.log('Payment successful', {
        orderId,
        transactionId: result.id,
        traceId,
      });
      
      return result;
    } catch (err) {
      this.logger.error('Payment failed', {
        orderId,
        amount,
        error: err.message,
        traceId,
      });
      throw new PaymentFailedException();
    }
  }
}
```

### Bad Logging Practices

```typescript
// ❌ BAD — multiple issues
@Injectable()
export class BadService {
  async doSomething(password: string) {
    console.log('Starting'); // Use logger, not console
    console.log(`Password: ${password}`); // Never log passwords!
    
    try {
      const result = await this.call();
      console.log('Done'); // No context
      return result;
    } catch (err) {
      console.log(err); // No context, no structure
      throw err;
    }
  }
}
```

## 📚 Related

- [REQUEST_LOGGING.md](../../docs/REQUEST_LOGGING.md) — HTTP logging details
- [Event Logger Service](../../src/modules/logs/event-logger.service.ts) — Event API
- [EVENTS constants](../../src/modules/logs/event-logger.service.ts) — Event vocabulary
