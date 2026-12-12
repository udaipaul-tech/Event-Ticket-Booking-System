import type { NextFunction, Request, Response } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

/**
 * Applies defensive HTTP security headers compatible with embedded preview frames.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

/**
 * Lightweight sliding-window in-memory rate limiter keyed by client IP and route prefix.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const hitsByClient = new Map<string, number[]>();

  return function rateLimiter(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const windowStart = now - options.windowMs;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${clientIp}:${req.baseUrl}`;

    const recentHits = (hitsByClient.get(key) ?? []).filter((ts) => ts > windowStart);

    if (recentHits.length >= options.maxRequests) {
      const oldestHit = recentHits[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestHit + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Too many authentication attempts. Please wait a moment and try again.',
      });
      return;
    }

    recentHits.push(now);
    hitsByClient.set(key, recentHits);

    // Periodic cleanup to keep memory bounded
    if (hitsByClient.size > 1000) {
      for (const [entryKey, timestamps] of hitsByClient.entries()) {
        if (timestamps.every((ts) => ts <= windowStart)) {
          hitsByClient.delete(entryKey);
        }
      }
    }

    next();
  };
}
