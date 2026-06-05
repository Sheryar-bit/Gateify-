import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateTenant } from '@/lib/auth';
import prisma from '@/lib/prisma';
import redis from '@/lib/redis';

export async function DELETE(req: NextRequest) {
  try {
    const tenant = await getOrCreateTenant();
    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Accept ID from either query param or JSON body
    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');

    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) {
      return NextResponse.json({ error: 'API key ID is required' }, { status: 400 });
    }

    // Verify key belongs to the tenant
    const key = await prisma.apiKey.findFirst({
      where: {
        id,
        tenantId: tenant.id,
      },
    });

    if (!key) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 });
    }

    // Revoke by deleting it (onDelete: Cascade will remove it and associated logs,
    // or if they want soft revoke we can set isActive: false. Let's delete it as requested)
    await prisma.apiKey.delete({
      where: { id },
    });

    // CRITICAL: Evict from Redis cache so it is immediately invalidated
    const cacheKey = `apikey:${key.keyHash}`;
    await redis.del(cacheKey);

    return NextResponse.json({ success: true, message: 'API key revoked successfully' });
  } catch (error: any) {
    console.error('Error revoking API key:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
