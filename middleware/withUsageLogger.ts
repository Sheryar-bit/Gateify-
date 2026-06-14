import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AuthenticatedRequest } from './withApiAuth';

type RouteHandler = (
  req: AuthenticatedRequest,
  context: unknown
) => Promise<NextResponse> | Promise<Response>;

/**
 * Middleware Step 3: withUsageLogger
 * Logs API usage asynchronously after the response is ready.
 * Never blocks the client on the database write.
 */
export function withUsageLogger(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: unknown) => {
    const start = Date.now();

    let response: Response;
    try {
      response = await handler(req, context);
    } catch (error) {
      console.error('Handler error in withUsageLogger:', error);
      response = NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }

    const tenant = req.tenant;

    if (tenant) {
      const durationMs = Date.now() - start;
      const statusCode = response.status;
      const endpoint = req.url;

      setImmediate(() => {
        prisma.usageLog
          .create({
            data: {
              tenantId: tenant.tenantId,
              keyId: tenant.keyId,
              endpoint,
              statusCode,
              durationMs,
            },
          })
          .catch((error) => {
            console.error('Async usage log write error:', error);
          });
      });
    }

    return response;
  };
}
