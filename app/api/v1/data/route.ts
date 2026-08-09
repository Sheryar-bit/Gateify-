import { NextResponse } from 'next/server';
import type { AuthenticatedRequest } from '@/middleware/withApiAuth';
import { withProtection } from '@/middleware/compose';

async function getHandler(req: AuthenticatedRequest) {
  const tenant = req.tenant;

  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requestNumber = req.rateLimitCount ?? 1;

  return NextResponse.json({
    success: true,
    message: 'API request successful',
    tenant: tenant.tenantId,
    timestamp: new Date().toISOString(),
    data: {
      sample: 'This is your API response',
      requestNumber,
    },
  });
}

export const GET = withProtection(getHandler);
