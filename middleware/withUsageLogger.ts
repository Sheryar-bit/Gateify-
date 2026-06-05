import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AuthenticatedRequest } from './withApiAuth';

type RouteHandler = (req: AuthenticatedRequest, context: any) => Promise<NextResponse> | Promise<Response>;

/**
 * Middleware Step 3: withUsageLogger
 * Logs API usage details (endpoint, status code, duration, etc.) to the database
 * asynchronously using setImmediate, ensuring the client receives the response immediately.
 */
export function withUsageLogger(handler: RouteHandler) {
  return async (req: AuthenticatedRequest, context: any) => {
    const startTime = Date.now();
    
    // We let the handler run first
    let response: Response;
    try {
      response = await handler(req, context);
    } catch (error) {
      // In case the handler itself crashed, construct a 500 response to log it
      response = NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }

    const durationMs = Date.now() - startTime;
    const statusCode = response.status;
    const endpoint = req.nextUrl.pathname;
    
    const tenant = req.tenant;

    if (tenant) {
      const { id: tenantId, keyId } = tenant;

      // Use setImmediate to defer database write, keeping response non-blocking
      setImmediate(async () => {
        try {
          // 1. Write the log to the database
          await prisma.usageLog.create({
            data: {
              tenantId,
              keyId,
              endpoint,
              statusCode,
              durationMs,
            },
          });

          // 2. Perform Quota Check (Step 9) after logging usage
          // We can import checkAndTriggerQuotaAlert dynamically to avoid circular dependencies
          const { checkAndTriggerQuotaAlert } = await import('@/lib/email');
          await checkAndTriggerQuotaAlert(tenantId);

        } catch (error) {
          console.error('Async logging or quota check error in withUsageLogger:', error);
        }
      });
    }

    return response;
  };
}
