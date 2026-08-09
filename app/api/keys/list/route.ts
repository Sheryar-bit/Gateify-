import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequiredTenant } from '@/lib/auth';

export async function GET() {
  try {
    const tenant = await getRequiredTenant();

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
        keyHash: true,
        isActive: true,
        createdAt: true,
      },
    });

    const safeKeys = keys.map((key) => ({
      id: key.id,
      label: key.label,
      isActive: key.isActive,
      createdAt: key.createdAt,
      preview: `${key.keyHash.slice(0, 8)}••••••••`,
    }));

    return NextResponse.json(safeKeys);
  } catch (error: unknown) {
    console.error('Error listing API keys:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    const status = message === 'Unauthorized: Tenant profile not found' ? 401 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
