import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateTenant } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const tenant = await getOrCreateTenant();
    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all keys for the logged-in tenant
    const keys = await prisma.apiKey.findMany({
      where: {
        tenantId: tenant.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        label: true,
        prefix: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(keys);
  } catch (error: any) {
    console.error('Error listing API keys:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
