import { AuthenticatedRequest, withApiAuth } from './withApiAuth';
import { withRateLimit } from './withRateLimit';
import { withUsageLogger } from './withUsageLogger';
import { NextResponse } from 'next/server';

type RouteHandler = (
  req: AuthenticatedRequest,
  context: unknown
) => Promise<NextResponse> | Promise<Response>;

/**
 * Composes the full protection chain for /api/v1/* routes.
 * Order: withApiAuth → withRateLimit → withUsageLogger → handler
 */
export function withProtection(handler: RouteHandler) {
  return withApiAuth(withRateLimit(withUsageLogger(handler)));
}
