import type { Request } from 'express';
import {
  extractClientIp,
  extractTraceId,
  sanitizeHeaders,
  sanitizeObject,
  shouldExcludeUrl,
  shouldSample,
  truncateValue,
} from '@/core/logging/utils';

describe('Logging Utils', () => {
  describe('extractTraceId', () => {
    it('should extract x-request-id if present', () => {
      const req = {
        headers: { 'x-request-id': 'req-123' },
      } as unknown as Request;
      expect(extractTraceId(req)).toBe('req-123');
    });

    it('should fallback to x-trace-id', () => {
      const req = {
        headers: { 'x-trace-id': 'trace-456' },
      } as unknown as Request;
      expect(extractTraceId(req)).toBe('trace-456');
    });

    it('should fallback to x-correlation-id', () => {
      const req = {
        headers: { 'x-correlation-id': 'corr-789' },
      } as unknown as Request;
      expect(extractTraceId(req)).toBe('corr-789');
    });

    it('should generate UUID if no headers present', () => {
      const req = { headers: {} } as unknown as Request;
      const traceId = extractTraceId(req);
      expect(traceId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });
  });

  describe('extractClientIp', () => {
    it('should extract first IP from x-forwarded-for', () => {
      const req = {
        headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.1' },
      } as unknown as Request;
      expect(extractClientIp(req)).toBe('203.0.113.1');
    });

    it('should handle single IP in x-forwarded-for', () => {
      const req = {
        headers: { 'x-forwarded-for': '203.0.113.1' },
      } as unknown as Request;
      expect(extractClientIp(req)).toBe('203.0.113.1');
    });

    it('should fallback to x-real-ip', () => {
      const req = {
        headers: { 'x-real-ip': '198.51.100.1' },
      } as unknown as Request;
      expect(extractClientIp(req)).toBe('198.51.100.1');
    });

    it('should fallback to req.ip', () => {
      const req = {
        headers: {},
        ip: '192.0.2.1',
      } as unknown as Request;
      expect(extractClientIp(req)).toBe('192.0.2.1');
    });

    it('should return null if no IP found', () => {
      const req = { headers: {} } as unknown as Request;
      expect(extractClientIp(req)).toBeNull();
    });
  });

  describe('sanitizeObject', () => {
    it('should mask password fields', () => {
      const input = {
        email: 'test@example.com',
        password: 'secret123',
        newPassword: 'newsecret',
      };
      const result = sanitizeObject(input);
      expect(result).toEqual({
        email: 'test@example.com',
        password: '[REDACTED]',
        newPassword: '[REDACTED]',
      });
    });

    it('should mask token fields', () => {
      const input = {
        accessToken: 'abc123',
        refreshToken: 'xyz789',
      };
      const result = sanitizeObject(input);
      expect(result).toEqual({
        accessToken: '[REDACTED]',
        refreshToken: '[REDACTED]',
      });
    });

    it('should handle nested objects', () => {
      const input = {
        user: {
          email: 'test@example.com',
          password: 'secret',
        },
      };
      const result = sanitizeObject(input);
      expect(result).toEqual({
        user: {
          email: 'test@example.com',
          password: '[REDACTED]',
        },
      });
    });

    it('should handle arrays', () => {
      const input = {
        users: [
          { email: 'a@test.com', password: '123' },
          { email: 'b@test.com', token: 'xyz' },
        ],
      };
      const result = sanitizeObject(input);
      expect(result).toEqual({
        users: [
          { email: 'a@test.com', password: '[REDACTED]' },
          { email: 'b@test.com', token: '[REDACTED]' },
        ],
      });
    });

    it('should stop at max depth', () => {
      const input = { a: { b: { c: { d: { e: 'deep' } } } } };
      const result = sanitizeObject(input, 3);
      expect(result).toEqual({
        a: { b: { c: '[Max depth reached]' } },
      });
    });

    it('should handle null and undefined', () => {
      expect(sanitizeObject(null)).toBeNull();
      expect(sanitizeObject(undefined)).toBeUndefined();
    });

    it('should pass through primitives', () => {
      expect(sanitizeObject('string')).toBe('string');
      expect(sanitizeObject(123)).toBe(123);
      expect(sanitizeObject(true)).toBe(true);
    });
  });

  describe('truncateValue', () => {
    it('should not truncate small values', () => {
      const input = { message: 'hello' };
      expect(truncateValue(input, 100)).toEqual(input);
    });

    it('should truncate large values', () => {
      const input = { data: 'x'.repeat(1000) };
      const result = truncateValue(input, 50);
      expect(typeof result).toBe('string');
      expect((result as string).includes('[Truncated:')).toBe(true);
    });

    it('should handle null and undefined', () => {
      expect(truncateValue(null, 100)).toBeNull();
      expect(truncateValue(undefined, 100)).toBeUndefined();
    });
  });

  describe('sanitizeHeaders', () => {
    it('should mask authorization header', () => {
      const headers = {
        'content-type': 'application/json',
        authorization: 'Bearer token123',
      };
      const result = sanitizeHeaders(headers);
      expect(result).toEqual({
        'content-type': 'application/json',
        authorization: '[REDACTED]',
      });
    });

    it('should mask cookie header', () => {
      const headers = {
        cookie: 'session=abc123',
      };
      const result = sanitizeHeaders(headers);
      expect(result).toEqual({
        cookie: '[REDACTED]',
      });
    });

    it('should keep safe headers', () => {
      const headers = {
        'content-type': 'application/json',
        'user-agent': 'Mozilla/5.0',
      };
      const result = sanitizeHeaders(headers);
      expect(result).toEqual(headers);
    });

    it('should handle array values', () => {
      const headers = {
        accept: ['application/json', 'text/html'],
      };
      const result = sanitizeHeaders(headers);
      expect(result).toEqual({
        accept: 'application/json, text/html',
      });
    });
  });

  describe('shouldExcludeUrl', () => {
    it('should match exact paths', () => {
      expect(shouldExcludeUrl('/health', ['/health', '/metrics'])).toBe(true);
      expect(shouldExcludeUrl('/api/users', ['/health', '/metrics'])).toBe(
        false,
      );
    });

    it('should match glob patterns', () => {
      expect(shouldExcludeUrl('/health/live', ['/health*'])).toBe(true);
      expect(shouldExcludeUrl('/healthcheck', ['/health*'])).toBe(true);
      expect(shouldExcludeUrl('/api/health', ['/health*'])).toBe(false);
    });

    it('should match paths with query strings', () => {
      expect(shouldExcludeUrl('/health?check=true', ['/health'])).toBe(true);
    });
  });

  describe('shouldSample', () => {
    it('should always log errors when alwaysLogErrors is true', () => {
      expect(shouldSample(500, 0.1, true)).toBe(true);
      expect(shouldSample(404, 0.1, true)).toBe(true);
      expect(shouldSample(400, 0.1, true)).toBe(true);
    });

    it('should respect sampling rate for success', () => {
      // 100% sampling
      expect(shouldSample(200, 1.0, true)).toBe(true);

      // 0% sampling
      expect(shouldSample(200, 0.0, true)).toBe(false);
    });

    it('should not force log errors when alwaysLogErrors is false', () => {
      // This will be random, but we can test that it respects the flag
      const results = [];
      for (let i = 0; i < 10; i++) {
        results.push(shouldSample(500, 0.0, false));
      }
      expect(results.some((r) => r === false)).toBe(true);
    });
  });
});
