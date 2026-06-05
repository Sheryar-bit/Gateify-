import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import redis from '@/lib/redis';
import prisma from '@/lib/prisma';

export interface AuthenticatedRequest extends NextRequest {
  tenant?: {
    id: string;
    plan: 'FREE' | 'PRO' | 'ENTERPRISE';
    keyId: string;
  };
}

type RouteHandler = (req: AuthenticatedRequest, context: any) => Promise<NextResponse> | Promise<Response>;

/**
 * Middleware Step 1: withApiAuth
 * Validates the API key from X-API-Key header, checking Redis cache first and then Postgres.
 * Attaches tenant details { id, plan, keyId } to the request.
 */
export function withApiAuth(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: any) => {
    try {
      const apiKey = req.headers.get('X-API-Key');

      if (!apiKey) {
        return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
      }

      // Hash key using SHA-256
      const hash = crypto.createHash('sha256').update(apiKey).digest('hex');
      const cacheKey = `apikey:${hash}`;

      let cachedTenant: { id: string; plan: 'FREE' | 'PRO' | 'ENTERPRISE'; keyId: string } | null = null;

      try {
        // Check Redis cache first
        const cacheData = await redis.get<string>(cacheKey);
        if (cacheData) {
          cachedTenant = typeof cacheData === 'string' ? JSON.parse(cacheData) : cacheData;
        }
      } catch (err) {
        console.error('Redis read error in withApiAuth:', err);
      }

      if (cachedTenant) {
        req.tenant = cachedTenant;
        return handler(req, context);
      }

      // If not in cache, query PostgreSQL
      const dbKey = await prisma.apiKey.findFirst({
        where: {
          keyHash: hash,
          isActive: true,
        },
        include: {
          tenant: {
            select: {
              id: true,
              plan: true,
            },
          },
        },
      });

      if (!dbKey) {
        return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
      }

      const tenantInfo = {
        id: dbKey.tenant.id,
        plan: dbKey.tenant.plan as 'FREE' | 'PRO' | 'ENTERPRISE',
        keyId: dbKey.id,
      };

      try {
        // Cache it in Redis with 5-minute TTL (300 seconds)
        await redis.set(cacheKey, JSON.stringify(tenantInfo), { ex: 300 });
      } catch (err) {
        console.error('Redis write error in withApiAuth:', err);
      }

      req.tenant = tenantInfo;
      return handler(req, context);
    } catch (error: any) {
      console.error('Error in withApiAuth middleware:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  };
}
