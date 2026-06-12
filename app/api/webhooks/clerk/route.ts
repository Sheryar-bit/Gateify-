import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import prisma from '@/lib/prisma';

// POST /api/webhooks/clerk
// Handles Clerk webhook events. Currently processes `user.created` to auto-create
// a Tenant record in Postgres for every new signup.
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('CLERK_WEBHOOK_SECRET is not set in environment variables.');
    return NextResponse.json(
      { error: 'Webhook secret not configured' },
      { status: 500 }
    );
  }

  // Read raw body and svix signature headers
  const body = await req.text();
  const svixId = req.headers.get('svix-id');
  const svixTimestamp = req.headers.get('svix-timestamp');
  const svixSignature = req.headers.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: 'Missing svix headers' },
      { status: 400 }
    );
  }

  // Verify signature using svix
  let event: {
    type: string;
    data: {
      id: string;
      email_addresses: { email_address: string }[];
      first_name: string | null;
      last_name: string | null;
    };
  };

  try {
    const wh = new Webhook(webhookSecret);
    event = wh.verify(body, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as typeof event;
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json(
      { error: 'Invalid webhook signature' },
      { status: 400 }
    );
  }

  // Handle user.created event
  if (event.type === 'user.created') {
    const { id: clerkId, email_addresses, first_name, last_name } = event.data;

    const email = email_addresses?.[0]?.email_address;
    const name =
      `${first_name ?? ''} ${last_name ?? ''}`.trim() || 'API Developer';

    if (!email) {
      console.error('No email found for new Clerk user:', clerkId);
      return NextResponse.json({ error: 'No email on user' }, { status: 400 });
    }

    try {
      // Upsert: only create if Tenant doesn't already exist for this clerkId
      const existingTenant = await prisma.tenant.findUnique({
        where: { clerkId },
      });

      if (!existingTenant) {
        await prisma.tenant.create({
          data: {
            clerkId,
            email,
            name,
            plan: 'FREE',
          },
        });
        console.log(`Tenant created for clerkId: ${clerkId} (${email})`);
      } else {
        console.log(`Tenant already exists for clerkId: ${clerkId}, skipping.`);
      }
    } catch (dbErr) {
      console.error('Database error creating Tenant:', dbErr);
      return NextResponse.json(
        { error: 'Database error' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
