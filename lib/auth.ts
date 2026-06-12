import { auth, currentUser } from '@clerk/nextjs/server';
import prisma from './prisma';
import { Tenant } from '@prisma/client';

/**
 * Syncs the current logged-in Clerk user with our Postgres database Tenant.
 * If the tenant doesn't exist, it creates one with the FREE plan.
 * Used as a fallback in the dashboard layout (webhook is the primary path).
 */
export async function getOrCreateTenant(): Promise<Tenant | null> {
  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  // Check if tenant exists
  const existingTenant = await prisma.tenant.findUnique({
    where: { clerkId: userId },
  });

  if (existingTenant) {
    return existingTenant;
  }

  // Get full Clerk user details to create the tenant
  const user = await currentUser();
  if (!user) {
    return null;
  }

  const email = user.emailAddresses[0]?.emailAddress;
  const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'API Developer';

  if (!email) {
    throw new Error('User email not found in Clerk');
  }

  // Create new Tenant record in database
  const newTenant = await prisma.tenant.create({
    data: {
      clerkId: userId,
      email,
      name,
      plan: 'FREE',
    },
  });

  return newTenant;
}

/**
 * Returns the currently authenticated Tenant or throws if unauthorized.
 */
export async function getRequiredTenant(): Promise<Tenant> {
  const tenant = await getOrCreateTenant();
  if (!tenant) {
    throw new Error('Unauthorized: Tenant profile not found');
  }
  return tenant;
}

/**
 * Returns the current Tenant by looking up the clerkId in the database.
 * Does NOT auto-create — returns null if no Tenant row exists yet.
 * The webhook handler (user.created) is responsible for creating Tenant rows.
 */
export async function getCurrentTenant(): Promise<Tenant | null> {
  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  const tenant = await prisma.tenant.findUnique({
    where: { clerkId: userId },
  });

  return tenant ?? null;
}

