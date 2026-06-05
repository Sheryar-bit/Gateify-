import { Resend } from 'resend';
import prisma from './prisma';
import redis from './redis';
import { startOfMonth, format } from 'date-fns';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const PLAN_QUOTAS = {
  FREE: 10000,
  PRO: 100000,
  ENTERPRISE: Infinity,
};

/**
 * Checks a tenant's current month's usage against their plan limits.
 * Triggers 80% or 100% email alerts exactly once per billing month.
 */
export async function checkAndTriggerQuotaAlert(tenantId: string) {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) return;
    
    const quota = PLAN_QUOTAS[tenant.plan];
    
    // Skip check for ENTERPRISE (unlimited) plan
    if (quota === Infinity) return;

    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthKey = format(now, 'yyyy-MM'); // e.g. "2026-06"

    // Count usage logs since the start of the current month
    const currentUsage = await prisma.usageLog.count({
      where: {
        tenantId,
        createdAt: {
          gte: monthStart,
        },
      },
    });

    const percentUsed = (currentUsage / quota) * 100;

    // Check and send 100% hard limit alert
    if (percentUsed >= 100) {
      const redisAlertKey = `quota-alert:100:${tenantId}:${monthKey}`;
      const alreadySent = await redis.get(redisAlertKey);

      if (!alreadySent) {
        await sendEmailAlert({
          email: tenant.email,
          name: tenant.name,
          plan: tenant.plan,
          currentUsage,
          limit: quota,
          percentage: 100,
        });
        
        // Cache alert flag in Redis for 30 days to prevent duplicate emails
        await redis.set(redisAlertKey, 'true', { ex: 30 * 24 * 60 * 60 });
      }
    } 
    // Check and send 80% warning alert
    else if (percentUsed >= 80) {
      const redisAlertKey = `quota-alert:80:${tenantId}:${monthKey}`;
      const alreadySent = await redis.get(redisAlertKey);

      if (!alreadySent) {
        await sendEmailAlert({
          email: tenant.email,
          name: tenant.name,
          plan: tenant.plan,
          currentUsage,
          limit: quota,
          percentage: 80,
        });

        // Cache alert flag in Redis for 30 days to prevent duplicate emails
        await redis.set(redisAlertKey, 'true', { ex: 30 * 24 * 60 * 60 });
      }
    }
  } catch (error) {
    console.error('Error checking quota limits:', error);
  }
}

interface EmailAlertPayload {
  email: string;
  name: string;
  plan: string;
  currentUsage: number;
  limit: number;
  percentage: 80 | 100;
}

/**
 * Sends a stylized HTML email using Resend.
 */
async function sendEmailAlert(payload: EmailAlertPayload) {
  const { email, name, plan, currentUsage, limit, percentage } = payload;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  const subject = percentage === 100 
    ? `⚠️ Action Required: Quota Limit Exceeded for ${name}`
    : `⚠️ Warning: You've used ${percentage}% of your monthly API Quota`;

  const isHardLimit = percentage === 100;
  const progressBg = isHardLimit ? '#ef4444' : '#f59e0b';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${subject}</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #020617; color: #f8fafc; padding: 40px 20px; margin: 0;">
        <div style="max-width: 550px; margin: 0 auto; background-color: #090b16; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);">
          
          <!-- Header Banner -->
          <div style="background-color: #1e1b4b; padding: 32px; text-align: center; border-bottom: 1px solid #1e293b;">
            <div style="display: inline-block; padding: 12px; background-color: #4f46e5; border-radius: 12px; margin-bottom: 16px;">
              <span style="font-size: 24px; line-height: 1;">⚠️</span>
            </div>
            <h1 style="font-size: 20px; font-weight: 800; color: #ffffff; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;">
              Quota Alert
            </h1>
          </div>

          <!-- Body Content -->
          <div style="padding: 32px; line-height: 1.6;">
            <p style="font-size: 15px; color: #e2e8f0; margin-top: 0;">Hi <strong>${name}</strong>,</p>
            
            <p style="font-size: 14px; color: #94a3b8;">
              ${isHardLimit 
                ? `You have reached <strong>100%</strong> of your monthly limit. All API queries using your keys will fail with <code>429 Rate Limit Exceeded</code> until the next billing cycle resets or you upgrade.` 
                : `We are writing to notify you that your current month's usage has crossed <strong>80%</strong> of your plan allocation.`
              }
            </p>

            <!-- Usage Progress Display -->
            <div style="background-color: #020617; border: 1px solid #0f172a; border-radius: 12px; padding: 20px; margin: 24px 0;">
              <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #94a3b8; margin-bottom: 8px;">
                <span>MONTHLY API VOLUME</span>
                <span style="color: ${progressBg};">${currentUsage.toLocaleString()} / ${limit.toLocaleString()}</span>
              </div>
              <div style="width: 100%; height: 8px; background-color: #0f172a; border-radius: 999px; overflow: hidden;">
                <div style="width: ${Math.min(100, Math.round((currentUsage/limit)*100))}%; height: 100%; background-color: ${progressBg}; border-radius: 999px;"></div>
              </div>
              <div style="margin-top: 12px; font-size: 12px; color: #64748b;">
                Current Plan: <strong style="color: #cbd5e1;">${plan}</strong>
              </div>
            </div>

            <!-- Action Button -->
            <div style="text-align: center; margin: 32px 0 16px 0;">
              <a href="${appUrl}/dashboard" style="display: inline-block; background-color: #4f46e5; hover: background-color: #4338ca; color: #ffffff; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 12px; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">
                Manage Account & Upgrade
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #04060d; padding: 20px 32px; border-t: 1px solid #1e293b; text-align: center; font-size: 11px; color: #475569;">
            ApexAPI Portal &copy; ${new Date().getFullYear()} &bull; San Francisco, CA.
          </div>
        </div>
      </body>
    </html>
  `;

  if (!resend) {
    console.warn(`[Quota Alert Mock Email Send] to=${email} subject=${subject}`);
    console.warn(`[Content] Plan=${plan}, Usage=${currentUsage}/${limit} (${percentage}%)`);
    return;
  }

  try {
    await resend.emails.send({
      from: 'ApexAPI Alert <alerts@yourdomain.com>', // Set your actual domain when verifying in production
      to: email,
      subject,
      html: htmlContent,
    });
  } catch (error) {
    console.error('Failed to send email via Resend:', error);
  }
}
