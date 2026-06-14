import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';
import { generateApiKey } from '@/lib/api-key';

export async function POST(req: NextRequest) {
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

    const body = await req.json().catch(() => ({}));
    const label = (body.label || 'Default Key').trim();

    if (!label) {
      return NextResponse.json({ error: 'Label is required' }, { status: 400 });
    }

    const { rawKey, keyHash } = generateApiKey();
    const prefix = rawKey.substring(0, 16);

    const apiKey = await prisma.apiKey.create({
      data: {
        tenantId: tenant.id,
        keyHash,
        prefix,
        label,
        isActive: true,
      },
    });

    return NextResponse.json({
      id: apiKey.id,
      label: apiKey.label,
      rawKey,
      createdAt: apiKey.createdAt,
    });
  } catch (error: unknown) {
    console.error('Error generating API key:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
