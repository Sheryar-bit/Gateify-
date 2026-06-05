import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateTenant } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateApiKey, hashApiKey } from '@/lib/api-key';

export async function POST(req: NextRequest) {
  try {
    const tenant = await getOrCreateTenant();
    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const label = (body.label || 'Default Key').trim();

    if (!label) {
      return NextResponse.json({ error: 'Label is required' }, { status: 400 });
    }

    // Generate new raw API key
    const rawKey = generateApiKey();
    // Hash before saving
    const keyHash = hashApiKey(rawKey);
    // Create a secure prefix to display: e.g., sk_live_abcd1234
    // sk_live_ is 8 chars, we add the first 8 hex characters -> 16 chars total
    const prefix = rawKey.substring(0, 16);

    // Save in Postgres via Prisma
    const apiKey = await prisma.apiKey.create({
      data: {
        tenantId: tenant.id,
        keyHash,
        prefix,
        label,
        isActive: true,
      },
    });

    // Return raw key EXACTLY ONCE to the client
    return NextResponse.json({
      id: apiKey.id,
      label: apiKey.label,
      prefix: apiKey.prefix,
      rawKey, // returned only this once
      createdAt: apiKey.createdAt,
    });
  } catch (error: any) {
    console.error('Error generating API key:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
