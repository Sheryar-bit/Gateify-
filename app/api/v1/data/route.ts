import { NextResponse } from 'next/server';
import { withApiAuth, AuthenticatedRequest } from '@/middleware/withApiAuth';
import { withRateLimit } from '@/middleware/withRateLimit';
import { withUsageLogger } from '@/middleware/withUsageLogger';

/**
 * The actual API route developers call.
 * This route is fully protected by:
 * 1. withApiAuth (Verifies API key in header & retrieves tenant)
 * 2. withRateLimit (Restricts calls based on tenant plan)
 * 3. withUsageLogger (Logs requests asynchronously after response is sent)
 */
async function getHandler(req: AuthenticatedRequest) {
  const tenant = req.tenant;

  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Simulated premium payload
  const mockData = {
    message: "Success! You have authenticated with a valid API key.",
    timestamp: new Date().toISOString(),
    connectionDetails: {
      tenantId: tenant.id,
      plan: tenant.plan,
      keyId: tenant.keyId,
    },
    data: [
      { id: 'usr_100', name: 'Alishba Khan', role: 'Tenant Admin', status: 'active' },
      { id: 'usr_101', name: 'Sheryar Bit', role: 'Developer', status: 'active' },
      { id: 'usr_102', name: 'Adil Mahmood', role: 'Support Agent', status: 'inactive' }
    ]
  };

  return NextResponse.json(mockData);
}

// Chain the middlewares: auth -> rate limit -> usage logging
export const GET = withUsageLogger(withRateLimit(withApiAuth(getHandler)));
