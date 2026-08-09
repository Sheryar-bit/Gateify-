import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateTenant } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { startOfDay, startOfMonth, subDays, format, parseISO, endOfDay } from 'date-fns';
import type { Prisma } from '@prisma/client';

const PLAN_QUOTAS = {
  FREE: 10000,
  PRO: 100000,
  ENTERPRISE: Infinity,
} as const;

export async function GET(req: NextRequest) {
  try {
    const tenant = await getOrCreateTenant();
    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const getLogs = searchParams.get('logs') === 'true';

    if (getLogs) {
      const endpoint = searchParams.get('endpoint') || undefined;
      const statusStr = searchParams.get('statusCode');
      const statusCode = statusStr ? Number.parseInt(statusStr, 10) : undefined;
      const startDateStr = searchParams.get('startDate');
      const endDateStr = searchParams.get('endDate');

      const whereClause: Prisma.UsageLogWhereInput = {
        tenantId: tenant.id,
      };

      if (endpoint) {
        whereClause.endpoint = {
          contains: endpoint,
          mode: 'insensitive',
        };
      }

      if (statusCode !== undefined && Number.isFinite(statusCode)) {
        whereClause.statusCode = statusCode;
      }

      if (startDateStr || endDateStr) {
        const createdAt: Prisma.DateTimeFilter = {};
        if (startDateStr) {
          createdAt.gte = startOfDay(parseISO(startDateStr));
        }
        if (endDateStr) {
          createdAt.lte = endOfDay(parseISO(endDateStr));
        }
        whereClause.createdAt = createdAt;
      }

      const logs = await prisma.usageLog.findMany({
        where: whereClause,
        orderBy: {
          createdAt: 'desc',
        },
        take: 100,
        include: {
          apiKey: {
            select: {
              label: true,
              prefix: true,
            },
          },
        },
      });

      return NextResponse.json(logs);
    }

    const now = new Date();
    const todayStart = startOfDay(now);
    const monthStart = startOfMonth(now);
    const thirtyDaysAgo = startOfDay(subDays(now, 30));

    const [requestsToday, requestsThisMonth, activeKeysCount, last30DaysLogs] = await Promise.all([
      prisma.usageLog.count({
        where: {
          tenantId: tenant.id,
          createdAt: {
            gte: todayStart,
          },
        },
      }),
      prisma.usageLog.count({
        where: {
          tenantId: tenant.id,
          createdAt: {
            gte: monthStart,
          },
        },
      }),
      prisma.apiKey.count({
        where: {
          tenantId: tenant.id,
          isActive: true,
        },
      }),
      prisma.usageLog.findMany({
        where: {
          tenantId: tenant.id,
          createdAt: {
            gte: thirtyDaysAgo,
          },
        },
        select: {
          createdAt: true,
        },
      }),
    ]);

    const quotaLimit = PLAN_QUOTAS[tenant.plan] ?? PLAN_QUOTAS.FREE;
    const quotaUsedPercent =
      quotaLimit === Infinity ? 0 : Math.min(100, Math.round((requestsThisMonth / quotaLimit) * 100));

    const chartData = Array.from({ length: 30 }, (_, index) => ({
      date: format(subDays(now, 29 - index), 'MMM dd'),
      requests: 0,
    }));

    const chartLookup = new Map(chartData.map((entry) => [entry.date, entry]));

    for (const log of last30DaysLogs) {
      const entry = chartLookup.get(format(log.createdAt, 'MMM dd'));
      if (entry) {
        entry.requests += 1;
      }
    }

    return NextResponse.json({
      summary: {
        requestsToday,
        requestsThisMonth,
        quotaLimit,
        quotaUsedPercent,
        activeKeys: activeKeysCount,
        plan: tenant.plan,
      },
      chartData,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error fetching usage stats:', error);

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
