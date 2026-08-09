import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { generateApiKey } from '@/lib/api-key';
import { getRequiredTenant } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const tenant = await getRequiredTenant();

    const payload = await req.json().catch(() => ({}));
    const label = typeof payload?.label === 'string' ? payload.label.trim() : 'Default Key';

    if (!label) {
      return NextResponse.json({ error: 'Label is required' }, { status: 400 });
    }

    const { rawKey, keyHash } = generateApiKey();
    const prefix = rawKey.slice(0, 16);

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
    const status = message === 'Unauthorized: Tenant profile not found' ? 401 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
