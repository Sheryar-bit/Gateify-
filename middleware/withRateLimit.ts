import { NextResponse } from 'next/server';
import redis from '@/lib/redis';
import { AuthenticatedRequest, TenantPlan } from './withApiAuth';

const LIMITS: Record<TenantPlan, number> = {
  FREE: 60,
  PRO: 500,
  ENTERPRISE: Infinity,
};

type RouteHandler = (
  req: AuthenticatedRequest,
  context: unknown
) => Promise<NextResponse> | Promise<Response>;

function applyRateLimitHeaders(
  response: Response,
  limit: number,
  remaining: number,
  reset: number
) {
  response.headers.set(
    'X-RateLimit-Limit',
    limit === Infinity ? 'unlimited' : String(limit)
  );
  response.headers.set(
    'X-RateLimit-Remaining',
    limit === Infinity ? 'unlimited' : String(Math.max(0, remaining))
  );
  response.headers.set('X-RateLimit-Reset', String(reset));
}

/**
 * Middleware Step 2: withRateLimit
 * Per-tenant per-minute rate limiting using Redis.
 */
export function withRateLimit(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: unknown) => {
    const tenant = req.tenant;

    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { tenantId, plan } = tenant;
    const limit = LIMITS[plan] ?? LIMITS.FREE;
    const minute = Math.floor(Date.now() / 60000);
    const reset = (minute + 1) * 60;
    const key = `ratelimit:${tenantId}:${minute}`;

    try {
      const count = await redis.incr(key);

      if (count === 1) {
        await redis.expire(key, 60);
      }

      req.rateLimitCount = count;
      const remaining = limit === Infinity ? Infinity : limit - count;

      if (count > limit && plan !== 'ENTERPRISE') {
        const errorResponse = NextResponse.json(
          {
            error: 'Rate limit exceeded',
            limit,
            remaining: 0,
            reset,
          },
          { status: 429 }
        );

        applyRateLimitHeaders(errorResponse, limit, 0, reset);
        return errorResponse;
      }

      const response = await handler(req, context);
      applyRateLimitHeaders(
        response,
        limit,
        limit === Infinity ? Infinity : remaining,
        reset
      );

      return response;
    } catch (error) {
      console.error('Redis error in withRateLimit middleware:', error);
      return handler(req, context);
    }
  };
}
