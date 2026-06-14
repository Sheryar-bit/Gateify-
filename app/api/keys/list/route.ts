import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { clerkId: userId },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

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
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
