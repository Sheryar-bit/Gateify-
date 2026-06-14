import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import redis from '@/lib/redis';
import prisma from '@/lib/prisma';

export type TenantPlan = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface TenantContext {
  tenantId: string;
  plan: TenantPlan;
  keyId: string;
}

export interface AuthenticatedRequest extends NextRequest {
  tenant?: TenantContext;
  rateLimitCount?: number;
}

type RouteHandler = (
  req: AuthenticatedRequest,
  context: unknown
) => Promise<NextResponse> | Promise<Response>;

/**
 * Middleware Step 1: withApiAuth
 * Validates X-API-Key, resolves tenant via Redis cache or Postgres,
 * and attaches tenant context to the request.
 */
export function withApiAuth(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: unknown) => {
    try {
      const apiKey = req.headers.get('X-API-Key');

      if (!apiKey) {
        return NextResponse.json({ error: 'API key required' }, { status: 401 });
      }

      const hash = crypto.createHash('sha256').update(apiKey).digest('hex');
      const cacheKey = `apikey:${hash}`;

      try {
        const cached = await redis.get<string>(cacheKey);
        if (cached) {
          const parsed =
            typeof cached === 'string'
              ? (JSON.parse(cached) as Partial<TenantContext> & { id?: string })
              : cached;

          req.tenant = {
            tenantId: parsed.tenantId ?? parsed.id ?? '',
            plan: parsed.plan as TenantPlan,
            keyId: parsed.keyId ?? '',
          };

          if (req.tenant.tenantId && req.tenant.keyId) {
            return handler(req, context);
          }
        }
      } catch (err) {
        console.error('Redis read error in withApiAuth:', err);
      }

      const dbKey = await prisma.apiKey.findFirst({
        where: {
          keyHash: hash,
          isActive: true,
        },
        include: {
          tenant: true,
        },
      });

      if (!dbKey) {
        return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
      }

      const tenantInfo: TenantContext = {
        tenantId: dbKey.tenant.id,
        plan: dbKey.tenant.plan as TenantPlan,
        keyId: dbKey.id,
      };

      try {
        await redis.set(cacheKey, JSON.stringify(tenantInfo), { ex: 300 });
      } catch (err) {
        console.error('Redis write error in withApiAuth:', err);
      }

      req.tenant = tenantInfo;
      return handler(req, context);
    } catch (error) {
      console.error('Error in withApiAuth middleware:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  };
}
