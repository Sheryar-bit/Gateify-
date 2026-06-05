import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateTenant } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { startOfDay, startOfMonth, subDays, format, parseISO, endOfDay } from 'date-fns';

const PLAN_QUOTAS = {
  FREE: 10000,
  PRO: 100000,
  ENTERPRISE: Infinity,
};

export async function GET(req: NextRequest) {
  try {
    const tenant = await getOrCreateTenant();
    if (!tenant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const getLogs = searchParams.get('logs') === 'true';

    // ─────────────────────────────────────────────────────────────────────────
    // OPTION A: Fetch Filtered Logs (Last 100)
    // ─────────────────────────────────────────────────────────────────────────
    if (getLogs) {
      const endpoint = searchParams.get('endpoint') || undefined;
      const statusStr = searchParams.get('statusCode');
      const statusCode = statusStr ? parseInt(statusStr, 10) : undefined;
      const startDateStr = searchParams.get('startDate');
      const endDateStr = searchParams.get('endDate');

      const whereClause: any = {
        tenantId: tenant.id,
      };

      if (endpoint) {
        whereClause.endpoint = {
          contains: endpoint,
          mode: 'insensitive',
        };
      }

      if (statusCode !== undefined && !isNaN(statusCode)) {
        whereClause.statusCode = statusCode;
      }

      if (startDateStr || endDateStr) {
        whereClause.createdAt = {};
        if (startDateStr) {
          whereClause.createdAt.gte = startOfDay(parseISO(startDateStr));
        }
        if (endDateStr) {
          whereClause.createdAt.lte = endOfDay(parseISO(endDateStr));
        }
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

    // ─────────────────────────────────────────────────────────────────────────
    // OPTION B: Fetch Overview Dashboard Summary & Chart Data
    // ─────────────────────────────────────────────────────────────────────────
    const now = new Date();
    const todayStart = startOfDay(now);
    const monthStart = startOfMonth(now);
    const thirtyDaysAgo = startOfDay(subDays(now, 30));

    // 1. Total requests today
    const requestsToday = await prisma.usageLog.count({
      where: {
        tenantId: tenant.id,
        createdAt: {
          gte: todayStart,
        },
      },
    });

    // 2. Requests this month
    const requestsThisMonth = await prisma.usageLog.count({
      where: {
        tenantId: tenant.id,
        createdAt: {
          gte: monthStart,
        },
      },
    });

    // 3. Active API keys count
    const activeKeysCount = await prisma.apiKey.count({
      where: {
        tenantId: tenant.id,
        isActive: true,
      },
    });

    // 4. Quota and quota percentage
    const quotaLimit = PLAN_QUOTAS[tenant.plan] || PLAN_QUOTAS.FREE;
    const quotaUsedPercent = quotaLimit === Infinity 
      ? 0 
      : Math.min(100, Math.round((requestsThisMonth / quotaLimit) * 100));

    // 5. Daily requests for the last 30 days
    const last30DaysLogs = await prisma.usageLog.findMany({
      where: {
        tenantId: tenant.id,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
      select: {
        createdAt: true,
      },
    });

    // Group logs by day in JavaScript for database engine safety
    const dailyDataMap = new Map<string, number>();
    
    // Initialize map with all 30 days set to 0 to prevent empty days in chart
    for (let i = 29; i >= 0; i--) {
      const dateStr = format(subDays(now, i), 'MMM dd');
      dailyDataMap.set(dateStr, 0);
    }

    // Populate counts
    last30DaysLogs.forEach(log => {
      const dateStr = format(log.createdAt, 'MMM dd');
      if (dailyDataMap.has(dateStr)) {
        dailyDataMap.set(dateStr, (dailyDataMap.get(dateStr) || 0) + 1);
      }
    });

    // Convert map to array for Recharts
    const chartData = Array.from(dailyDataMap.entries()).map(([date, count]) => ({
      date,
      requests: count,
    }));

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
  } catch (error: any) {
    console.error('Error fetching usage stats:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
