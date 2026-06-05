import { NextResponse } from 'next/server';
import redis from '@/lib/redis';
import { AuthenticatedRequest } from './withApiAuth';

const PLAN_LIMITS = {
  FREE: 60,
  PRO: 500,
  ENTERPRISE: Infinity,
};

type RouteHandler = (req: AuthenticatedRequest, context: any) => Promise<NextResponse> | Promise<Response>;

/**
 * Middleware Step 2: withRateLimit
 * Performs per-tenant sliding window rate-limiting using Redis.
 * Injects rate-limit headers to both successful and throttled responses.
 */
export function withRateLimit(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: any) => {
    const tenant = req.tenant;

    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tenantId, plan } = tenant;
    const planLimit = PLAN_LIMITS[plan] || PLAN_LIMITS.FREE;

    // If tenant has ENTERPRISE plan, rate-limiting is skipped
    if (planLimit === Infinity) {
      const response = await handler(req, context);
      response.headers.set('X-RateLimit-Limit', 'unlimited');
      response.headers.set('X-RateLimit-Remaining', 'unlimited');
      response.headers.set('X-RateLimit-Reset', '0');
      return response;
    }

    const now = Date.now();
    const currentMinute = Math.floor(now / 60000);
    const secondsUntilNextMinute = 60 - Math.floor((now / 1000) % 60);
    const resetTimestamp = Math.floor(now / 60000) * 60 + 60; // start of next minute in seconds

    const cacheKey = `ratelimit:${tenantId}:${currentMinute}`;

    try {
      // Increment request count in Redis
      const count = await redis.incr(cacheKey);
      
      // Set expiration on first increment
      if (count === 1) {
        await redis.expire(cacheKey, 60);
      }

      const remaining = Math.max(0, planLimit - count);

      // Over limit check
      if (count > planLimit) {
        const errorResponse = NextResponse.json(
          {
            error: 'Rate limit exceeded',
            limit: planLimit,
            reset: secondsUntilNextMinute,
          },
          { status: 429 }
        );

        errorResponse.headers.set('X-RateLimit-Limit', planLimit.toString());
        errorResponse.headers.set('X-RateLimit-Remaining', '0');
        errorResponse.headers.set('X-RateLimit-Reset', resetTimestamp.toString());
        return errorResponse;
      }

      // Execute request
      const response = await handler(req, context);

      // Add rate-limiting headers to successful response
      response.headers.set('X-RateLimit-Limit', planLimit.toString());
      response.headers.set('X-RateLimit-Remaining', remaining.toString());
      response.headers.set('X-RateLimit-Reset', resetTimestamp.toString());

      return response;
    } catch (error) {
      console.error('Redis error in withRateLimit middleware:', error);
      // Fallback: If Redis is down, allow request to proceed (fail-open) to prevent downtime
      return handler(req, context);
    }
  };
}
