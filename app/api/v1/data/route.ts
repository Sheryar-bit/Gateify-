import { NextResponse } from 'next/server';
import { AuthenticatedRequest } from '@/middleware/withApiAuth';
import { withProtection } from '@/middleware/compose';

async function getHandler(req: AuthenticatedRequest) {
  const tenant = req.tenant;

  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const count = req.rateLimitCount ?? 1;

  return NextResponse.json({
    success: true,
    message: 'API request successful',
    tenant: tenant.tenantId,
    timestamp: new Date().toISOString(),
    data: { 
      sample: 'This is your API response',
      requestNumber: count,
    },
  });
}

export const GET = withProtection(getHandler);
