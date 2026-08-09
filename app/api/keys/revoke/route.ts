import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import redis from '@/lib/redis';
import { getRequiredTenant } from '@/lib/auth';

export async function DELETE(req: NextRequest) {
  try {
    const tenant = await getRequiredTenant();

    const payload = await req.json().catch(() => ({}));
    const keyId = typeof payload?.keyId === 'string' ? payload.keyId : undefined;

    if (!keyId) {
      return NextResponse.json({ error: 'keyId is required' }, { status: 400 });
    }

    const key = await prisma.apiKey.findFirst({
      where: {
        id: keyId,
        tenantId: tenant.id,
      },
    });

    if (!key) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    await prisma.apiKey.update({
      where: { id: keyId },
      data: { isActive: false },
    });

    const cacheKey = `apikey:${key.keyHash}`;
    await redis.del(cacheKey);

    return NextResponse.json({
      success: true,
      message: 'API key revoked successfully',
    });
  } catch (error: unknown) {
    console.error('Error revoking API key:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    const status = message === 'Unauthorized: Tenant profile not found' ? 401 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
