import { auth, currentUser } from '@clerk/nextjs/server';
import type { Tenant } from '@prisma/client';
import prisma from './prisma';

async function getClerkUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId;
}

async function getTenantByClerkId(clerkId: string): Promise<Tenant | null> {
  return prisma.tenant.findUnique({ where: { clerkId } });
}

/**
 * Syncs the current logged-in Clerk user with our Postgres database Tenant.
 * If the tenant doesn't exist, it creates one with the FREE plan.
 */
export async function getOrCreateTenant(): Promise<Tenant | null> {
  const userId = await getClerkUserId();
  if (!userId) {
    return null;
  }

  const existingTenant = await getTenantByClerkId(userId);
  if (existingTenant) {
    return existingTenant;
  }

  const user = await currentUser();
  if (!user) {
    return null;
  }

  const email =
    user.emailAddresses.find((address) => address.id === user.primaryEmailAddressId)?.emailAddress ??
    user.emailAddresses[0]?.emailAddress;
  const name = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || 'API Developer';

  if (!email) {
    throw new Error('User email not found in Clerk');
  }

  return prisma.tenant.create({
    data: {
      clerkId: userId,
      email,
      name,
      plan: 'FREE',
    },
  });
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
 */
export async function getCurrentTenant(): Promise<Tenant | null> {
  const userId = await getClerkUserId();
  if (!userId) {
    return null;
  }

  return getTenantByClerkId(userId);
}

