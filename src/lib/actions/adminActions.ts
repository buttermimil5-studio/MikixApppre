'use server';

import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { getCurrentUser, invalidateUserCache } from '@/lib/auth';
import {
  encryptCredentials,
  decryptCredentials,
  encryptStockCredentials,
  decryptStockCredentials,
} from '@/lib/crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { invalidateStoreCache } from '@/lib/storeCache';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    throw new Error('UNAUTHORIZED: สิทธิ์สำหรับผู้ดูแลระบบเท่านั้น');
  }
  return user;
}

/**
 * Automatically syncs expired orders and account stocks across the entire store:
 * 1. Finds all ACTIVE orders that have passed their expiresAt timestamp
 * 2. Sets Order.status = 'EXPIRED' and AccountProfileSlot.status = 'EXPIRED'
 * 3. Checks affected AccountStocks: if there are 0 remaining ACTIVE orders,
 *    moves AccountStock.status to 'SERVICING' (queue waiting for password change & recycle)
 * 4. Checks any orphan stocks with status IN ('ACTIVE', 'FULL') that have 0 active orders
 *    and at least one expired slot -> transitions them to 'SERVICING'
 */
export async function syncExpiredOrdersAndStocks() {
  try {
    const now = new Date();

    // 1. Find all active orders where expiresAt <= now
    const expiredOrders = await prisma.order.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
      select: {
        id: true,
        profileSlotId: true,
        profileSlot: {
          select: { accountStockId: true },
        },
      },
    });

    if (expiredOrders.length === 0) {
      return;
    }

    const expiredOrderIds = expiredOrders.map((exp) => exp.id);
    const expiredSlotIds = expiredOrders
      .map((exp) => exp.profileSlotId)
      .filter(Boolean) as string[];

    // Batch update expired orders and slots
    await prisma.$transaction([
      prisma.order.updateMany({
        where: { id: { in: expiredOrderIds } },
        data: { status: 'EXPIRED' },
      }),
      prisma.accountProfileSlot.updateMany({
        where: { id: { in: expiredSlotIds } },
        data: { status: 'EXPIRED' },
      }),
    ]);

    const affectedStockIds = Array.from(
      new Set(
        expiredOrders
          .map((exp) => exp.profileSlot?.accountStockId)
          .filter(Boolean) as string[]
      )
    );

    if (affectedStockIds.length > 0) {
      // Find which affected stocks still have other active orders
      const stillActiveOrders = await prisma.order.findMany({
        where: {
          profileSlot: { accountStockId: { in: affectedStockIds } },
          status: 'ACTIVE',
        },
        select: {
          profileSlot: {
            select: { accountStockId: true },
          },
        },
      });

      const stillActiveStockIdSet = new Set(
        stillActiveOrders.map((o) => o.profileSlot?.accountStockId).filter(Boolean)
      );

      const stocksToServicing = affectedStockIds.filter((id) => !stillActiveStockIdSet.has(id));
      if (stocksToServicing.length > 0) {
        await prisma.accountStock.updateMany({
          where: { id: { in: stocksToServicing } },
          data: { status: 'SERVICING' },
        });
      }
    }

    // 2. Also check any stock currently ACTIVE/FULL that has 0 active orders
    // but has slots that were EXPIRED (i.e. finished rentals waiting for password change)
    const finishedStocks = await prisma.accountStock.findMany({
      where: {
        status: { in: ['ACTIVE', 'FULL'] },
        profileSlots: {
          some: {
            status: 'EXPIRED',
          },
        },
      },
      select: {
        id: true,
        profileSlots: {
          select: {
            orders: {
              where: { status: 'ACTIVE' },
              select: { id: true },
            },
          },
        },
      },
    });

    const finishedStockIds = finishedStocks
      .filter((s) => s.profileSlots.every((slot) => slot.orders.length === 0))
      .map((s) => s.id);

    if (finishedStockIds.length > 0) {
      await prisma.accountStock.updateMany({
        where: { id: { in: finishedStockIds } },
        data: { status: 'SERVICING' },
      });
    }
  } catch (error) {
    console.error('Error syncing expired orders and stocks:', error);
  }
}

/**
 * Helper to calculate Thailand (Asia/Bangkok, UTC+7) date boundaries
 */
export async function getThailandDateBoundaries() {
  const now = new Date();

  // Convert current time to Thailand calendar date
  const thaiDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const [yearStr, monthStr, dayStr] = thaiDateFormatter.format(now).split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  // Thailand start of day (00:00:00.000 in UTC+7 => 17:00:00.000 UTC of previous day)
  const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);

  // Thailand start of month (Day 1, 00:00:00.000 in UTC+7)
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);

  // Thailand start of year (Jan 1, 00:00:00.000 in UTC+7)
  const startOfYear = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);

  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  return {
    now,
    startOfDay,
    startOfMonth,
    startOfYear,
    in24Hours,
  };
}

interface AdminDashboardStatsCache {
  data: any;
  timestamp: number;
}

const globalAdminStatsCache = global as unknown as {
  __mikiAdminStatsCache?: AdminDashboardStatsCache;
};

const STATS_CACHE_TTL_MS = 60 * 1000;

export async function invalidateAdminStatsCache() {
  delete globalAdminStatsCache.__mikiAdminStatsCache;
}

let lastSyncTimestamp = 0;
const SYNC_THROTTLE_MS = 3 * 60 * 1000; // 3 minutes

export async function syncExpiredOrdersAndStocksThrottled() {
  const now = Date.now();
  if (now - lastSyncTimestamp < SYNC_THROTTLE_MS) return;
  lastSyncTimestamp = now;
  // Run asynchronously in background without blocking callers
  syncExpiredOrdersAndStocks().catch((err) => console.error('Background sync error:', err));
}

let isFetchingStats = false;

async function fetchFreshStats(): Promise<any> {
  const { now, startOfDay, startOfMonth, startOfYear, in24Hours } = await getThailandDateBoundaries();

  const [metrics, bestsellers] = await Promise.all([
    prisma.$queryRaw<any[]>`
      SELECT 
        COALESCE(SUM(CASE WHEN "purchasedAt" >= ${startOfDay} THEN "amountPaid" ELSE 0 END), 0)::float as daily_amount,
        COUNT(CASE WHEN "purchasedAt" >= ${startOfDay} THEN 1 END)::int as daily_count,
        COALESCE(SUM(CASE WHEN "purchasedAt" >= ${startOfMonth} THEN "amountPaid" ELSE 0 END), 0)::float as monthly_amount,
        COUNT(CASE WHEN "purchasedAt" >= ${startOfMonth} THEN 1 END)::int as monthly_count,
        COALESCE(SUM(CASE WHEN "purchasedAt" >= ${startOfYear} THEN "amountPaid" ELSE 0 END), 0)::float as yearly_amount,
        COUNT(CASE WHEN "purchasedAt" >= ${startOfYear} THEN 1 END)::int as yearly_count,
        COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END)::int as active_orders,
        COUNT(CASE WHEN status = 'ACTIVE' AND "expiresAt" <= ${in24Hours} AND "expiresAt" >= ${now} THEN 1 END)::int as expiring_soon,
        COUNT(CASE WHEN status = 'EXPIRED' THEN 1 END)::int as expired_orders,
        (SELECT COALESCE(SUM(amount), 0)::float FROM "TopupTransaction" WHERE status = 'SUCCESS') as total_topup,
        (SELECT COUNT(*)::int FROM "AccountStock" WHERE status = 'SERVICING') as servicing_queue
      FROM "Order";
    `,
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        price: true,
        _count: {
          select: { orders: true },
        },
      },
      orderBy: {
        orders: {
          _count: 'desc',
        },
      },
      take: 5,
    }),
  ]);

  const o = metrics[0] || {};
  const stats = {
    sales: {
      daily: { amount: Number(o.daily_amount) || 0, count: Number(o.daily_count) || 0 },
      monthly: { amount: Number(o.monthly_amount) || 0, count: Number(o.monthly_count) || 0 },
      yearly: { amount: Number(o.yearly_amount) || 0, count: Number(o.yearly_count) || 0 },
      totalTopup: Number(o.total_topup) || 0,
    },
    subscriptions: {
      active: Number(o.active_orders) || 0,
      expiringSoon: Number(o.expiring_soon) || 0,
      expired: Number(o.expired_orders) || 0,
      servicingQueue: Number(o.servicing_queue) || 0,
    },
    bestsellers: bestsellers.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      orderCount: p._count.orders,
    })),
  };

  globalAdminStatsCache.__mikiAdminStatsCache = {
    data: stats,
    timestamp: Date.now(),
  };

  return stats;
}

// 1. Dashboard Metrics (Daily, Monthly, Yearly Sales & Bestsellers)
export async function getAdminDashboardStats(forceRefresh = false) {
  await requireAdmin();

  // Background sync throttled (0ms wait, completely non-blocking)
  syncExpiredOrdersAndStocksThrottled();

  const cached = globalAdminStatsCache.__mikiAdminStatsCache;
  const nowMs = Date.now();

  // If cached and fresh (< 60s), return immediately (0ms)
  if (!forceRefresh && cached && nowMs - cached.timestamp < STATS_CACHE_TTL_MS) {
    return cached.data;
  }

  // Stale-While-Revalidate: If stale cache exists, return immediately (0ms) and revalidate in background
  if (!forceRefresh && cached) {
    if (!isFetchingStats) {
      isFetchingStats = true;
      fetchFreshStats().catch((err) => console.error('Background revalidate stats error:', err)).finally(() => {
        isFetchingStats = false;
      });
    }
    return cached.data;
  }

  // Cold start (no cache yet): fetch fresh
  return await fetchFreshStats();
}

// 2. User & Credit Management with Audit Logs
export async function getAdminUsers() {
  await requireAdmin();
  const { startOfMonth } = await getThailandDateBoundaries();
  const users = await prisma.user.findMany({
    include: {
      _count: {
        select: { orders: true, topups: true },
      },
      orders: {
        where: {
          purchasedAt: { gte: startOfMonth },
          status: { in: ['ACTIVE', 'EXPIRED'] },
        },
        select: { id: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return users.map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    profileName: u.profileName,
    salesChannel: u.salesChannel,
    creditBalance: u.creditBalance,
    avatarUrl: u.avatarUrl,
    frameTheme: u.frameTheme,
    frameAccessory: u.frameAccessory,
    isVerified: u.isVerified,
    verifiedAt: u.verifiedAt ? u.verifiedAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
    _count: u._count,
    monthlyOrdersCount: u.orders.length,
  }));
}

export async function setUserVerificationAction(userId: string, verified: boolean) {
  const admin = await requireAdmin();

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, role: true },
  });
  if (!target) {
    return { success: false, error: 'ไม่พบผู้ใช้นี้ในระบบ' };
  }
  if (target.role === 'ADMIN') {
    return { success: false, error: 'ไม่สามารถเปลี่ยนสถานะยืนยันของบัญชีผู้ดูแลระบบได้' };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      isVerified: Boolean(verified),
      verifiedAt: verified ? new Date() : null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: verified ? 'VERIFY_USER' : 'UNVERIFY_USER',
      details: `แอดมิน ${admin.username} ${verified ? 'ยืนยันตัวแทน' : 'ยกเลิกการยืนยันตัวแทน'} @${target.username}`,
    },
  });

  invalidateUserCache(userId);
  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath('/profile');
  return { success: true };
}

export async function adminResetUserPasswordAction(userId: string, newPassword: string) {
  const admin = await requireAdmin();
  if (!newPassword || newPassword.trim().length < 4) {
    return { success: false, error: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร' };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, error: 'ไม่พบผู้ใช้นี้ในระบบ' };
  }

  const passwordHash = await bcrypt.hash(newPassword.trim(), 10);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
  invalidateUserCache(userId);

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'USER_PASSWORD_RESET',
      details: `แอดมิน ${admin.username} รีเซ็ตรหัสผ่านให้กับผู้ใช้ @${user.username}`,
    },
  });

  return { success: true, message: `รีเซ็ตรหัสผ่านของ @${user.username} สำเร็จเรียบร้อย` };
}

export async function adjustUserCreditAction(userId: string, delta: number, reason: string) {
  const admin = await requireAdmin();

  if (!reason || reason.trim().length === 0) {
    return { success: false, error: 'จำเป็นต้องระบุเหตุผลในการปรับเครดิตทุกครั้ง' };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { success: false, error: 'ไม่พบผู้ใช้นี้ในระบบ' };

  if (user.creditBalance + delta < 0) {
    return { success: false, error: 'ไม่สามารถหักเครดิตจนติดลบได้' };
  }

  const updatedUser = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      data: { creditBalance: { increment: delta } },
    });

    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: 'CREDIT_ADJUST',
        details: `แอดมิน ${admin.username} ปรับเครดิตให้ ${user.username} (${user.profileName}) จำนวน ${
          delta >= 0 ? '+' : ''
        }${delta} บาท (ยอดเดิม: ${user.creditBalance} -> ใหม่: ${updated.creditBalance}) เหตุผล: ${reason}`,
      },
    });

    return updated;
  });

  invalidateUserCache(userId);

  return { success: true, user: updatedUser };
}

// 3. Stock Management & Servicing Queue (Recycle expired accounts)
export async function getAdminStocks() {
  await requireAdmin();
  syncExpiredOrdersAndStocksThrottled();

  const stocks = await prisma.accountStock.findMany({
    include: {
      product: true,
      profileSlots: {
        include: {
          orders: {
            where: { status: { in: ['ACTIVE', 'EXPIRED'] } },
            include: { user: true },
            take: 1,
            orderBy: { purchasedAt: 'desc' },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });

  return stocks.map((s) => {
    const creds = decryptStockCredentials(s);

    // Calculate whole-account latest cutoff time (when the last active slot expires)
    const activeSlotsWithOrder = s.profileSlots.filter(
      (slot) => slot.orders && slot.orders.length > 0 && slot.orders[0].status === 'ACTIVE' && slot.orders[0].expiresAt
    );
    let accountCutoffTime: string | null = null;
    if (activeSlotsWithOrder.length > 0) {
      const timestamps = activeSlotsWithOrder.map((slot) => new Date(slot.orders[0].expiresAt).getTime());
      accountCutoffTime = new Date(Math.max(...timestamps)).toISOString();
    }

    return {
      id: s.id,
      productName: s.product.name,
      productId: s.productId,
      email: creds.email,
      password: creds.password,
      notes: s.notes,
      totalSlots: s.totalSlots,
      cost: s.cost || 0,
      status: s.status,
      archiveReason: s.archiveReason || null,
      archivedAt: s.archivedAt ? s.archivedAt.toISOString() : null,
      registeredAt: s.registeredAt ? s.registeredAt.toISOString() : null,
      billingDate: s.billingDate ? s.billingDate.toISOString() : null,
      paymentMethod: s.paymentMethod || null,
      autoRenew: s.autoRenew,
      accountCutoffTime,
      createdAt: s.createdAt.toISOString(),
      slots: s.profileSlots.map((slot) => {
        const activeOrder = slot.orders?.[0];
        return {
          id: slot.id,
          slotName: slot.slotName,
          slotPin: slot.slotPin,
          deviceType: slot.deviceType || 'MOBILE',
          productId: slot.productId || null,
          status: slot.status,
          assignedUser: activeOrder?.user?.username || null,
          orderNumber: activeOrder?.orderNumber || null,
          purchasedAt: activeOrder?.purchasedAt ? activeOrder.purchasedAt.toISOString() : null,
          expiresAt: activeOrder?.expiresAt ? activeOrder.expiresAt.toISOString() : null,
          orderStatus: activeOrder?.status || null,
        };
      }),
    };
  });
}

export async function addStockAccountAction(data: {
  productId: string;
  email: string;
  password: string;
  notes?: string;
  registeredAt?: string | null;
  billingDate?: string | null;
  paymentMethod?: string | null;
  autoRenew?: boolean;
  cost?: number;
  slots: { slotName: string; slotPin?: string; deviceType?: string; productId?: string | null; status?: string }[];
}) {
  try {
    const admin = await requireAdmin();

    if (!data.productId || data.productId.trim().length === 0) {
      return { success: false, error: 'กรุณาเลือกสินค้าที่ต้องการลงสต็อก' };
    }
    if (!data.email || data.email.trim().length === 0) {
      return { success: false, error: 'กรุณากรอกอีเมลหรือเบอร์โทรศัพท์บัญชี' };
    }
    if (!data.password || data.password.trim().length === 0) {
      return { success: false, error: 'กรุณากรอกรหัสผ่านบัญชี' };
    }

    const productExists = await prisma.product.findUnique({
      where: { id: data.productId.trim() },
      select: { id: true, name: true },
    });
    if (!productExists) {
      return { success: false, error: 'ไม่พบสินค้าที่เลือกในระบบ กรุณาเลือกสินค้าใหม่อีกครั้ง' };
    }

    const enc = encryptStockCredentials(data.email.trim(), data.password.trim());

    const stock = await prisma.accountStock.create({
      data: {
        productId: data.productId.trim(),
        encryptedEmail: enc.encryptedEmail,
        encryptedPassword: enc.encryptedPassword,
        iv: enc.iv,
        tag: enc.tag,
        passwordIv: enc.passwordIv,
        passwordTag: enc.passwordTag,
        notes: data.notes || '',
        totalSlots: data.slots.length,
        cost: Number.isFinite(Number(data.cost)) ? Math.max(0, Number(data.cost)) : 0,
        status: 'ACTIVE',
        registeredAt: data.registeredAt ? new Date(data.registeredAt) : null,
        billingDate: data.billingDate ? new Date(data.billingDate) : null,
        paymentMethod: data.paymentMethod ? data.paymentMethod.trim() : null,
        autoRenew: data.autoRenew !== undefined ? data.autoRenew : true,
        profileSlots: {
          create: data.slots.map((s) => ({
            slotName: s.slotName || 'จอ 1',
            slotPin: s.slotPin && s.slotPin.trim().length > 0 ? s.slotPin.trim() : null,
            deviceType: s.deviceType || 'MOBILE',
            productId: s.productId || null,
            status: s.status || 'AVAILABLE',
          })),
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'STOCK_ADD',
        details: `แอดมิน ${admin.username} เพิ่มสต็อกบัญชีใหม่สำหรับสินค้า ${productExists.name} (รหัส ${data.productId}) จำนวน ${data.slots.length} สิทธิ์ (ตัดเงินผ่าน: ${data.paymentMethod || 'ไม่ระบุ'})`,
      },
    });

    invalidateStoreCache();
    revalidatePath('/');
    revalidatePath('/admin');


    return { success: true, stockId: stock.id };
  } catch (err: any) {
    console.error('addStockAccountAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการเพิ่มสต็อก' };
  }
}

export async function updateStockAccountAction(data: {
  id: string;
  notes?: string;
  registeredAt?: string | null;
  billingDate?: string | null;
  paymentMethod?: string | null;
  autoRenew?: boolean;
  cost?: number;
}) {
  const admin = await requireAdmin();

  const updated = await prisma.accountStock.update({
    where: { id: data.id },
    data: {
      notes: data.notes !== undefined ? data.notes : undefined,
      registeredAt: data.registeredAt ? new Date(data.registeredAt) : data.registeredAt === null ? null : undefined,
      billingDate: data.billingDate ? new Date(data.billingDate) : data.billingDate === null ? null : undefined,
      paymentMethod: data.paymentMethod !== undefined ? data.paymentMethod : undefined,
      autoRenew: data.autoRenew !== undefined ? data.autoRenew : undefined,
      cost: data.cost !== undefined && Number.isFinite(Number(data.cost)) ? Math.max(0, Number(data.cost)) : undefined,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'STOCK_UPDATE',
      details: `แอดมิน ${admin.username} อัปเดตข้อมูลรอบบิลและสต็อก ${data.id}`,
    },
  });

  return { success: true, stock: updated };
}

export async function updateStockSlotsAction(
  stockId: string,
  slots: { id: string; slotName: string; slotPin?: string | null; deviceType?: string; productId?: string | null; status?: string }[]
) {
  const admin = await requireAdmin();

  await prisma.$transaction(async (tx) => {
    for (const s of slots) {
      await tx.accountProfileSlot.update({
        where: { id: s.id },
        data: {
          slotName: s.slotName.trim(),
          slotPin: s.slotPin && s.slotPin.trim().length > 0 ? s.slotPin.trim() : null,
          deviceType: s.deviceType || 'MOBILE',
          productId: s.productId || null,
          status: s.status || undefined,
        },
      });
    }

    // Synchronize AccountStock status with available slots
    const availableSlots = await tx.accountProfileSlot.count({
      where: {
        accountStockId: stockId,
        status: 'AVAILABLE',
      },
    });

    const currentStock = await tx.accountStock.findUnique({
      where: { id: stockId },
      select: { status: true },
    });

    if (currentStock && currentStock.status !== 'SERVICING') {
      if (availableSlots > 0 && currentStock.status === 'FULL') {
        await tx.accountStock.update({
          where: { id: stockId },
          data: { status: 'ACTIVE' },
        });
      } else if (availableSlots === 0 && currentStock.status === 'ACTIVE') {
        await tx.accountStock.update({
          where: { id: stockId },
          data: { status: 'FULL' },
        });
      }
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'STOCK_SLOTS_UPDATE',
      details: `แอดมิน ${admin.username} อัปเดตชื่อจอ, PIN, และประเภทอุปกรณ์ของสต็อก ${stockId}`,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin');


  return { success: true };
}

/**
 * RECYCLE ACCOUNT: When an account expires, the admin changes the password in the app (e.g. Netflix)
 * and inputs the new password here. The account is reset to AVAILABLE and back to stock!
 */
export async function recycleStockAccountAction(stockId: string, newPassword: string) {
  const admin = await requireAdmin();

  if (!newPassword || newPassword.trim().length === 0) {
    return { success: false, error: 'กรุณาระบุรหัสผ่านใหม่ที่เปลี่ยนในแอปแล้ว' };
  }

  const passEnc = encryptCredentials(newPassword.trim());

  await prisma.$transaction(async (tx) => {
    // 1. Update account password and set status to ACTIVE
    await tx.accountStock.update({
      where: { id: stockId },
      data: {
        encryptedPassword: passEnc.encrypted,
        passwordIv: passEnc.iv,
        passwordTag: passEnc.tag,
        status: 'ACTIVE',
      },
    });

    // 2. Reset expired/assigned profile slots back to AVAILABLE
    await tx.accountProfileSlot.updateMany({
      where: { accountStockId: stockId },
      data: { status: 'AVAILABLE' },
    });

    // 3. Log audit
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: 'STOCK_RECYCLE',
        details: `แอดมิน ${admin.username} เปลี่ยนรหัสผ่านใหม่และนำบัญชีสต็อก ${stockId} กลับเข้าสู่สต็อก (พร้อมขาย)`,
      },
    });
  });

  revalidatePath('/');
  revalidatePath('/admin');


  return { success: true };
}

export async function archiveStockAccountAction(
  stockId: string,
  archived: boolean,
  reason: 'BANNED' | 'EXPIRED' = 'EXPIRED'
): Promise<{
  success: boolean;
  error?: string;
  status?: string;
  archiveReason?: string | null;
  archivedAt?: string | null;
}> {
  try {
    const admin = await requireAdmin();

    const stock = await prisma.accountStock.findUnique({
      where: { id: stockId },
      select: { id: true, status: true },
    });
    if (!stock) {
      return { success: false, error: 'ไม่พบสต็อกบัญชีนี้' };
    }

    const nextStatus = archived ? 'ARCHIVED' : 'ACTIVE';
    const nextReason = archived ? reason : null;
    const nextArchivedAt = archived ? new Date() : null;
    const reasonLabel = reason === 'BANNED' ? 'โดนปิด' : 'หมดอายุ';

    await prisma.$transaction(async (tx) => {
      await tx.accountStock.update({
        where: { id: stockId },
        data: {
          status: nextStatus,
          archiveReason: nextReason,
          archivedAt: nextArchivedAt,
        },
      });

      if (archived) {
        // Lock only unsold slots so past orders remain completely untouched
        await tx.accountProfileSlot.updateMany({
          where: { accountStockId: stockId, status: 'AVAILABLE' },
          data: { status: 'LOCKED' },
        });
      } else {
        await tx.accountProfileSlot.updateMany({
          where: { accountStockId: stockId, status: 'LOCKED' },
          data: { status: 'AVAILABLE' },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: archived ? 'ARCHIVE_STOCK' : 'UNARCHIVE_STOCK',
          details: archived
            ? `แอดมิน ${admin.username} จัดเก็บถาวรบัญชีสต็อก ID: ${stockId} (สาเหตุ: ${reasonLabel}, คิดต้นทุนเต็มเดือน)`
            : `แอดมิน ${admin.username} กู้คืนบัญชีสต็อก ID: ${stockId}`,
        },
      });
    });

    invalidateStoreCache();
    revalidatePath('/');
    revalidatePath('/admin');
    return {
      success: true,
      status: nextStatus,
      archiveReason: nextReason,
      archivedAt: nextArchivedAt ? nextArchivedAt.toISOString() : null,
    };
  } catch (err: unknown) {
    console.error('archiveStockAccountAction error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการอัปเดตสถานะสต็อก',
    };
  }
}

export async function renewStockBillingAction(
  stockId: string,
  days: number = 30
): Promise<{ success: boolean; error?: string; billingDate?: string }> {
  try {
    const admin = await requireAdmin();

    const stock = await prisma.accountStock.findUnique({
      where: { id: stockId },
      select: { id: true, billingDate: true },
    });
    if (!stock) {
      return { success: false, error: 'ไม่พบสต็อกบัญชีนี้' };
    }

    const baseDate =
      stock.billingDate && stock.billingDate.getTime() > Date.now()
        ? stock.billingDate
        : new Date();
    const nextBillingDate = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

    await prisma.accountStock.update({
      where: { id: stockId },
      data: { billingDate: nextBillingDate },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'RENEW_STOCK_BILLING',
        details: `แอดมิน ${admin.username} ต่อรอบบิลสต็อก ${stockId} +${days} วัน (เป็น ${nextBillingDate.toISOString().slice(0, 10)})`,
      },
    });

    revalidatePath('/admin');
    return { success: true, billingDate: nextBillingDate.toISOString() };
  } catch (err: unknown) {
    console.error('renewStockBillingAction error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการต่อรอบบิล',
    };
  }
}

export async function getAdminMonthlyReportAction(yearMonth?: string) {
  await requireAdmin();

  const now = new Date();
  const thaiFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
  });
  const currentYm = thaiFormatter.format(now).slice(0, 7); // YYYY-MM

  const targetYm =
    yearMonth && /^\d{4}-\d{2}$/.test(yearMonth) ? yearMonth : currentYm;
  const [yearStr, monthStr] = targetYm.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1..12

  // Thailand UTC+7 start/end of month
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const nextMonthYear = month === 12 ? year + 1 : year;
  const nextMonthIdx = month === 12 ? 0 : month;
  const endOfMonth = new Date(Date.UTC(nextMonthYear, nextMonthIdx, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const DAY_MS = 24 * 60 * 60 * 1000;
  const toBangkokStartOfDayMs = (date: Date): number => {
    const [yStr, mStr, dStr] = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .format(date)
      .split('-');
    return (
      Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10), 0, 0, 0, 0) -
      7 * 60 * 60 * 1000
    );
  };
  const startOfTomorrowMs = toBangkokStartOfDayMs(now) + DAY_MS;
  const effectiveMonthEndMs = Math.min(endOfMonth.getTime(), startOfTomorrowMs);

  const [dailyRows, productRows, stockRows] = await Promise.all([
    prisma.$queryRaw<{ day: number; amount: number; orders: number }[]>`
      SELECT
        EXTRACT(DAY FROM ("purchasedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Bangkok'))::int as day,
        COALESCE(SUM("amountPaid"), 0)::float as amount,
        COUNT(*)::int as orders
      FROM "Order"
      WHERE "purchasedAt" >= ${startOfMonth}
        AND "purchasedAt" < ${endOfMonth}
        AND "status" IN ('ACTIVE', 'EXPIRED')
      GROUP BY 1
      ORDER BY 1 ASC;
    `,
    prisma.$queryRaw<{ product_id: string; product_name: string; amount: number; orders: number }[]>`
      SELECT
        o."productId" as product_id,
        p."name" as product_name,
        COALESCE(SUM(o."amountPaid"), 0)::float as amount,
        COUNT(*)::int as orders
      FROM "Order" o
      JOIN "Product" p ON p."id" = o."productId"
      WHERE o."purchasedAt" >= ${startOfMonth}
        AND o."purchasedAt" < ${endOfMonth}
        AND o."status" IN ('ACTIVE', 'EXPIRED')
      GROUP BY o."productId", p."name"
      ORDER BY amount DESC, orders DESC;
    `,
    prisma.accountStock.findMany({
      where: {
        OR: [
          { cost: { gt: 0 } },
          {
            status: 'ARCHIVED',
            archivedAt: {
              gte: startOfMonth,
              lt: endOfMonth,
            },
          },
        ],
      },
      select: {
        cost: true,
        status: true,
        archiveReason: true,
        archivedAt: true,
        registeredAt: true,
        billingDate: true,
        createdAt: true,
      },
    }),
  ]);

  const dailyMap = new Map(dailyRows.map((r) => [Number(r.day), r]));
  const thaiMonthsShort = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const shortThaiYear = String(year + 543).slice(-2);

  const daily = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const hit = dailyMap.get(day);
    return {
      day,
      dateLabel: `${day} ${thaiMonthsShort[month - 1]} ${shortThaiYear}`,
      amount: Number(hit?.amount || 0),
      orders: Number(hit?.orders || 0),
    };
  });

  const revenue = daily.reduce((sum, d) => sum + d.amount, 0);
  const orders = daily.reduce((sum, d) => sum + d.orders, 0);

  // Prorated actual cost: charge only the days each account was active inside this month
  // (up to today if viewing the ongoing month). Full 30-day usage => full cost.
  let proratedCostRaw = 0;
  let fullCycleCostRaw = 0;
  let activeCostStocksCount = 0;
  let bannedCount = 0;
  let expiredCount = 0;

  for (const s of stockRows) {
    // Count closed / expired accounts archived within this month
    if (s.status === 'ARCHIVED' && s.archivedAt) {
      const archivedMs = s.archivedAt.getTime();
      if (archivedMs >= startOfMonth.getTime() && archivedMs < endOfMonth.getTime()) {
        if (s.archiveReason === 'BANNED') {
          bannedCount += 1;
        } else {
          expiredCount += 1;
        }
      }
    }

    const cost = Number(s.cost) || 0;
    if (cost <= 0) continue;

    const startDayMs = toBangkokStartOfDayMs(s.registeredAt || s.createdAt);
    const rawEndMs = s.billingDate ? toBangkokStartOfDayMs(s.billingDate) : startDayMs + 30 * DAY_MS;
    const endDayMs = rawEndMs > startDayMs ? rawEndMs : startDayMs + 30 * DAY_MS;

    const cycleDays = Math.max(1, Math.round((endDayMs - startDayMs) / DAY_MS));
    const dailyCost = cost / cycleDays;

    if (startDayMs >= startOfMonth.getTime() && startDayMs < endOfMonth.getTime()) {
      fullCycleCostRaw += cost;
    }

    // Closed / archived accounts are charged the FULL monthly cost in the month they started
    if (s.status === 'ARCHIVED') {
      if (startDayMs >= startOfMonth.getTime() && startDayMs < endOfMonth.getTime()) {
        proratedCostRaw += cost;
        activeCostStocksCount += 1;
      }
      continue;
    }

    const overlapStart = Math.max(startDayMs, startOfMonth.getTime());
    const overlapEnd = Math.min(endDayMs, effectiveMonthEndMs);
    const usedDays = Math.max(0, Math.round((overlapEnd - overlapStart) / DAY_MS));

    if (usedDays > 0) {
      proratedCostRaw += usedDays * dailyCost;
      activeCostStocksCount += 1;
    }
  }

  const stockCost = Math.round(proratedCostRaw * 100) / 100;
  const fullCycleCost = Math.round(fullCycleCostRaw * 100) / 100;
  const stockCount = activeCostStocksCount;

  // Generate last 12 months options in Thailand timezone
  const [curYStr, curMStr] = currentYm.split('-');
  const curY = parseInt(curYStr, 10);
  const curM = parseInt(curMStr, 10);
  const availableMonths = Array.from({ length: 12 }, (_, i) => {
    const totalMonths = curY * 12 + (curM - 1) - i;
    const y = Math.floor(totalMonths / 12);
    const m = (totalMonths % 12) + 1;
    const value = `${y}-${String(m).padStart(2, '0')}`;
    const label = `${thaiMonthsShort[m - 1]} ${y + 543}`;
    return { value, label };
  });

  return {
    yearMonth: targetYm,
    monthLabel: `${thaiMonthsShort[month - 1]} ${year + 543}`,
    availableMonths,
    daily,
    products: productRows.map((p) => ({
      productId: p.product_id,
      productName: p.product_name,
      amount: Number(p.amount || 0),
      orders: Number(p.orders || 0),
    })),
    totals: {
      revenue,
      orders,
      stockCost,
      fullCycleCost,
      stockCount,
      estimatedProfit: Math.round((revenue - stockCost) * 100) / 100,
      bannedCount,
      expiredCount,
    },
  };
}

export async function deleteStockAccountAction(stockId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin();

    // Find all slots of this stock
    const slots = await prisma.accountProfileSlot.findMany({
      where: { accountStockId: stockId },
      select: { id: true },
    });
    const slotIds = slots.map((s) => s.id);

    await prisma.$transaction(async (tx) => {
      if (slotIds.length > 0) {
        // 1. Delete orders linked to slots
        await tx.order.deleteMany({
          where: { profileSlotId: { in: slotIds } },
        });
        // 2. Delete slots
        await tx.accountProfileSlot.deleteMany({
          where: { id: { in: slotIds } },
        });
      }

      // 3. Delete stock
      await tx.accountStock.delete({
        where: { id: stockId },
      });

      // 4. Log audit
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: 'DELETE_STOCK',
          details: `แอดมิน ${admin.username} ลบบัญชีสต็อก ID: ${stockId}`,
        },
      });
    });

    revalidatePath('/admin');
    invalidateStoreCache();
    revalidatePath('/');

    return { success: true };
  } catch (err: any) {
    console.error('deleteStockAccountAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการลบสต็อก' };
  }
}

// 4. Products & Categories Management
export async function getAdminProducts() {
  await requireAdmin();
  return prisma.product.findMany({
    include: {
      category: true,
      _count: {
        select: {
          orders: true,
          accountStocks: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function toggleProductActiveAction(productId: string, isActive: boolean) {
  const admin = await requireAdmin();
  await prisma.product.update({
    where: { id: productId },
    data: { isActive },
  });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'PRODUCT_STATUS_TOGGLE',
      details: `แอดมิน ${admin.username} ${isActive ? 'เปิด' : 'ปิด'} การขายสินค้า ${productId}`,
    },
  });
  revalidatePath('/admin');
  revalidatePath('/');
  return { success: true };
}

export async function toggleProductBestsellerAction(productId: string, isBestseller: boolean) {
  const admin = await requireAdmin();
  const updated = await prisma.product.update({
    where: { id: productId },
    data: { isBestseller },
  });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'PRODUCT_BESTSELLER_TOGGLE',
      details: `แอดมิน ${admin.username} ${isBestseller ? 'ปักหมุด' : 'ถอนหมุด'} สินค้าขายดี ${updated.name}`,
    },
  });
  revalidatePath('/admin');
  revalidatePath('/');
  return { success: true, isBestseller: updated.isBestseller };
}

export async function saveProductAction(data: {
  id?: string;
  categoryId: string;
  name: string;
  imageUrl: string;
  price: number;
  retailPrice?: number | null;
  durationDays: number;
  rules: string;
  usageGuide: string;
  otpEnabled: boolean;
  lineOaUrl?: string;
  cutoffType?: string;
  hasProfilePin?: boolean;
  defaultSlotCount?: number;
  sharingTypeNote?: string | null;
  addonEnabled?: boolean;
  addonName?: string;
  addonPrice?: number;
  isBestseller?: boolean;
  isActive: boolean;
}) {
  const admin = await requireAdmin();

  const productData = {
    categoryId: data.categoryId,
    name: data.name,
    imageUrl: data.imageUrl,
    price: data.price,
    retailPrice: data.retailPrice !== undefined ? data.retailPrice : null,
    durationDays: data.durationDays,
    rules: data.rules,
    usageGuide: data.usageGuide,
    otpEnabled: data.otpEnabled,
    lineOaUrl: data.lineOaUrl,
    cutoffType: data.cutoffType || 'ROUND_UP_HOUR',
    hasProfilePin: data.hasProfilePin ?? false,
    defaultSlotCount: data.defaultSlotCount ?? 1,
    sharingTypeNote: data.sharingTypeNote?.trim() || null,
    addonEnabled: data.addonEnabled ?? false,
    addonName: data.addonName?.trim() || 'รับประกันเคลม',
    addonPrice: data.addonPrice !== undefined ? data.addonPrice : 5.0,
    isBestseller: data.isBestseller ?? false,
    isActive: data.isActive,
  };

  if (data.id) {
    const updated = await prisma.product.update({
      where: { id: data.id },
      data: productData,
    });
    revalidatePath('/admin');
    invalidateStoreCache();
    revalidatePath('/');

    return { success: true, product: updated };
  } else {
    const created = await prisma.product.create({
      data: productData,
    });
    revalidatePath('/admin');
    invalidateStoreCache();
    revalidatePath('/');

    return { success: true, product: created };
  }
}

export async function deleteProductAction(productId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin();

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true },
    });

    if (!product) {
      return { success: false, error: 'ไม่พบสินค้านี้' };
    }

    await prisma.$transaction(async (tx) => {
      // 1. Delete orders directly linked to this product
      await tx.order.deleteMany({
        where: { productId },
      });

      // 2. Unlink any slots having this product as targetProduct
      await tx.accountProfileSlot.updateMany({
        where: { productId },
        data: { productId: null },
      });

      // 3. Find and delete account stocks for this product
      const stocks = await tx.accountStock.findMany({
        where: { productId },
        select: { id: true },
      });
      const stockIds = stocks.map((s) => s.id);

      if (stockIds.length > 0) {
        const slots = await tx.accountProfileSlot.findMany({
          where: { accountStockId: { in: stockIds } },
          select: { id: true },
        });
        const slotIds = slots.map((s) => s.id);

        if (slotIds.length > 0) {
          await tx.order.deleteMany({
            where: { profileSlotId: { in: slotIds } },
          });
          await tx.accountProfileSlot.deleteMany({
            where: { id: { in: slotIds } },
          });
        }

        await tx.accountStock.deleteMany({
          where: { id: { in: stockIds } },
        });
      }

      // 4. Delete product
      await tx.product.delete({
        where: { id: productId },
      });

      // 5. Log audit
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: 'DELETE_PRODUCT',
          details: `แอดมิน ${admin.username} ลบสินค้า ${product.name} (ID: ${productId})`,
        },
      });
    });

    revalidatePath('/admin');
    invalidateStoreCache();
    revalidatePath('/');

    return { success: true };
  } catch (err: any) {
    console.error('deleteProductAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการลบสินค้า' };
  }
}

// 4.1 Category Management
export async function createCategoryAction(data: { name: string; iconName?: string; sortOrder?: number }) {
  try {
    const admin = await requireAdmin();
    if (!data.name || data.name.trim().length === 0) {
      return { success: false, error: 'กรุณาระบุชื่อหมวดหมู่' };
    }

    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        iconName: data.iconName || 'Folder',
        sortOrder: Number(data.sortOrder) || 0,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'CATEGORY_CREATE',
        details: `แอดมิน ${admin.username} สร้างหมวดหมู่ใหม่: ${category.name}`,
      },
    });

    invalidateStoreCache();
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true, category };
  } catch (err: any) {
    console.error('createCategoryAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการสร้างหมวดหมู่' };
  }
}

export async function updateCategoryAction(
  id: string,
  data: { name: string; iconName?: string; sortOrder?: number }
) {
  try {
    const admin = await requireAdmin();
    if (!data.name || data.name.trim().length === 0) {
      return { success: false, error: 'กรุณาระบุชื่อหมวดหมู่' };
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        name: data.name.trim(),
        iconName: data.iconName || 'Folder',
        sortOrder: Number(data.sortOrder) || 0,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'CATEGORY_UPDATE',
        details: `แอดมิน ${admin.username} แก้ไขหมวดหมู่: ${category.name}`,
      },
    });

    invalidateStoreCache();
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true, category };
  } catch (err: any) {
    console.error('updateCategoryAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการแก้ไขหมวดหมู่' };
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const admin = await requireAdmin();

    const productCount = await prisma.product.count({
      where: { categoryId: id },
    });

    if (productCount > 0) {
      return {
        success: false,
        error: `ไม่สามารถลบหมวดหมู่นี้ได้เนื่องจากมีสินค้าผูกอยู่ ${productCount} รายการ กรุณาย้ายหรือลบสินค้าก่อน`,
      };
    }

    const category = await prisma.category.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'CATEGORY_DELETE',
        details: `แอดมิน ${admin.username} ลบหมวดหมู่: ${category.name}`,
      },
    });

    invalidateStoreCache();
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true };
  } catch (err: any) {
    console.error('deleteCategoryAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการลบหมวดหมู่' };
  }
}

// 5. Store Settings Management
export async function getStoreSettings() {
  return prisma.storeSetting.findUnique({
    where: { id: 'default' },
  });
}

export async function updateStoreSettingsAction(data: Partial<{
  storeName: string;
  storeTag: string;
  storeSubtitle: string;
  bannerUrl: string;
  logoUrl: string;
  mascotUrl: string;
  mascotGreeting: string;
  announcementNote: string;
  contactLine: string;
  contactFacebook: string;
  contactInstagram: string;
  isOpen: boolean;
  closedNotice: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  promptPayNumber: string;
  bankQrUrl: string;
  slip2goApiKey: string;
  slip2goSecretKey: string;
  referralInviteMessage: string;
  referralQrUrl: string;
}>) {
  const admin = await requireAdmin();

  const updated = await prisma.storeSetting.upsert({
    where: { id: 'default' },
    update: data,
    create: {
      id: 'default',
      ...data,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'STORE_SETTINGS_UPDATE',
      details: `แอดมิน ${admin.username} อัปเดตการตั้งค่าร้านค้า`,
    },
  });

  return { success: true, settings: updated };
}

// 6. Orders & Stock Cut Management (Who bought what account/email/pass/screen)
export async function getAdminOrders() {
  await requireAdmin();
  syncExpiredOrdersAndStocksThrottled();
  const orders = await prisma.order.findMany({
    include: {
      user: true,
      product: true,
      profileSlot: {
        include: {
          accountStock: true,
        },
      },
    },
    orderBy: { purchasedAt: 'desc' },
    take: 100,
  });

  return orders.map((o) => {
    const creds = decryptStockCredentials(o.profileSlot.accountStock);
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      productId: o.productId,
      productName: o.product.name,
      amountPaid: o.amountPaid,
      purchasedAt: o.purchasedAt.toISOString(),
      expiresAt: o.expiresAt.toISOString(),
      status: o.status,
      buyerUsername: o.user.username,
      buyerProfileName: o.user.profileName,
      slotName: o.profileSlot.slotName,
      slotPin: o.profileSlot.slotPin,
      email: creds.email,
      password: creds.password,
      hasAddon: o.hasAddon,
      addonName: o.addonName,
      addonPrice: o.addonPrice,
    };
  });
}

export async function deleteAdminOrderAction(
  orderId: string,
  refundCredit: boolean = false
): Promise<{
  success: boolean;
  error?: string;
  amountPaid?: number;
  slotId?: string;
  userId?: string;
}> {
  try {
    const admin = await requireAdmin();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        profileSlot: true,
        user: true,
        product: true,
      },
    });

    if (!order) {
      return { success: false, error: 'ไม่พบรายการคำสั่งซื้อนี้' };
    }

    await prisma.$transaction(async (tx) => {
      // 1. Release slot back to AVAILABLE if slot exists
      if (order.profileSlotId) {
        await tx.accountProfileSlot.update({
          where: { id: order.profileSlotId },
          data: { status: 'AVAILABLE' },
        });

        // Update parent stock status to ACTIVE if it was FULL
        if (order.profileSlot?.accountStockId) {
          await tx.accountStock.update({
            where: { id: order.profileSlot.accountStockId },
            data: { status: 'ACTIVE' },
          });
        }
      }

      // 2. Refund credit to user if requested
      if (refundCredit && order.userId && order.amountPaid > 0) {
        await tx.user.update({
          where: { id: order.userId },
          data: {
            creditBalance: { increment: order.amountPaid },
          },
        });
      }

      // 3. Delete order (reduces sales immediately because sales is aggregated from Order)
      await tx.order.delete({
        where: { id: orderId },
      });

      // 4. Log audit
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: 'DELETE_ORDER',
          details: `แอดมิน ${admin.username} ลบออเดอร์ ${order.orderNumber} ยอดขายหักออก -${order.amountPaid} ฿ (ผู้ซื้อ: @${order.user.username}, คืนเครดิต: ${refundCredit ? 'ใช่' : 'ไม่'})`,
        },
      });
    });

    revalidatePath('/admin');
    revalidatePath('/orders');
    invalidateStoreCache();
    revalidatePath('/');
    return { success: true, amountPaid: order.amountPaid, slotId: order.profileSlotId, userId: order.userId };
  } catch (err: any) {
    console.error('deleteAdminOrderAction error:', err);
    return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการลบคำสั่งซื้อ' };
  }
}

// 6. Slip Verification Management
export async function getAdminTopupTransactions() {
  await requireAdmin();
  return prisma.topupTransaction.findMany({
    include: { user: true },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });
}

export async function approveManualTopupAction(txId: string, approved: boolean, note?: string) {
  const admin = await requireAdmin();

  const txRecord = await prisma.topupTransaction.findUnique({
    where: { id: txId },
    include: { user: true },
  });

  if (!txRecord || txRecord.status !== 'PENDING') {
    return { success: false, error: 'รายการนี้ได้รับการตรวจสอบแล้วหรือไม่พบในระบบ' };
  }

  await prisma.$transaction(async (tx) => {
    if (approved) {
      await tx.topupTransaction.update({
        where: { id: txId },
        data: {
          status: 'SUCCESS',
          verifiedBy: 'ADMIN_MANUAL',
          adminNote: note || 'แอดมินอนุมัติสลิปด้วยตนเอง',
          verifiedAt: new Date(),
        },
      });

      await tx.user.update({
        where: { id: txRecord.userId },
        data: { creditBalance: { increment: txRecord.amount } },
      });
    } else {
      await tx.topupTransaction.update({
        where: { id: txId },
        data: {
          status: 'REJECTED',
          verifiedBy: 'ADMIN_MANUAL',
          adminNote: note || 'แอดมินปฏิเสธสลิปนี้',
          verifiedAt: new Date(),
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: approved ? 'SLIP_APPROVE' : 'SLIP_REJECT',
        details: `แอดมิน ${admin.username} ${approved ? 'อนุมัติ' : 'ปฏิเสธ'} สลิป ${txRecord.txNumber} ยอด ${txRecord.amount} บาท ของ ${txRecord.user.username}`,
      },
    });
  });

  revalidatePath('/');
  revalidatePath('/admin');


  return { success: true };
}

// 7. Audit Logs
export async function getAdminAuditLogs() {
  await requireAdmin();
  return prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });
}

// 8. Dynamic Store Contacts Management
export async function getStoreContacts() {
  return prisma.storeContact.findMany({
    orderBy: { sortOrder: 'asc' },
  });
}

export async function saveStoreContactAction(data: {
  id?: string;
  title: string;
  url: string;
  handle: string;
  iconName?: string;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();

  if (data.id) {
    const updated = await prisma.storeContact.update({
      where: { id: data.id },
      data: {
        title: data.title,
        url: data.url,
        handle: data.handle,
        iconName: data.iconName || 'MessageCircle',
        sortOrder: data.sortOrder !== undefined ? data.sortOrder : 0,
      },
    });
    return { success: true, contact: updated };
  } else {
    const created = await prisma.storeContact.create({
      data: {
        title: data.title,
        url: data.url,
        handle: data.handle,
        iconName: data.iconName || 'MessageCircle',
        sortOrder: data.sortOrder !== undefined ? data.sortOrder : 0,
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'STORE_CONTACT_ADD',
        details: `แอดมิน ${admin.username} เพิ่มช่องทางติดต่อ: ${data.title} (${data.handle})`,
      },
    });
    return { success: true, contact: created };
  }
}

export async function deleteStoreContactAction(id: string) {
  const admin = await requireAdmin();
  await prisma.storeContact.delete({
    where: { id },
  });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'STORE_CONTACT_DELETE',
      details: `แอดมิน ${admin.username} ลบช่องทางติดต่อรหัส ${id}`,
    },
  });
  return { success: true };
}

// 9. Bank Accounts Management
export async function getBankAccounts(onlyActive: boolean = false) {
  return prisma.bankAccount.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    orderBy: { sortOrder: 'asc' },
  });
}

export async function saveBankAccountAction(data: {
  id?: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  promptPayNumber?: string | null;
  qrCodeUrl?: string | null;
  isPromptPay?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();

  if (data.id) {
    const updated = await prisma.bankAccount.update({
      where: { id: data.id },
      data: {
        bankName: data.bankName,
        accountName: data.accountName,
        accountNumber: data.accountNumber,
        promptPayNumber: data.promptPayNumber || null,
        qrCodeUrl: data.qrCodeUrl || null,
        isPromptPay: data.isPromptPay !== undefined ? data.isPromptPay : false,
        isActive: data.isActive !== undefined ? data.isActive : true,
        sortOrder: data.sortOrder !== undefined ? data.sortOrder : 0,
      },
    });
    return { success: true, account: updated };
  } else {
    const created = await prisma.bankAccount.create({
      data: {
        bankName: data.bankName,
        accountName: data.accountName,
        accountNumber: data.accountNumber,
        promptPayNumber: data.promptPayNumber || null,
        qrCodeUrl: data.qrCodeUrl || null,
        isPromptPay: data.isPromptPay !== undefined ? data.isPromptPay : false,
        isActive: data.isActive !== undefined ? data.isActive : true,
        sortOrder: data.sortOrder !== undefined ? data.sortOrder : 0,
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'BANK_ACCOUNT_ADD',
        details: `แอดมิน ${admin.username} เพิ่มบัญชีธนาคาร: ${data.bankName} เลขที่ ${data.accountNumber}`,
      },
    });
    return { success: true, account: created };
  }
}

export async function deleteBankAccountAction(id: string) {
  const admin = await requireAdmin();
  await prisma.bankAccount.delete({
    where: { id },
  });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'BANK_ACCOUNT_DELETE',
      details: `แอดมิน ${admin.username} ลบบัญชีธนาคารรหัส ${id}`,
    },
  });
  return { success: true };
}

export async function toggleBankAccountAction(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  await prisma.bankAccount.update({
    where: { id },
    data: { isActive },
  });
  return { success: true };
}

const DEFAULT_MUSIC_TRACKS = [
  {
    id: 'default-1',
    title: 'Warm Cinnamon Bakery Lo-fi',
    artist: 'Miki Cafe Studio',
    url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
    isActive: true,
    sortOrder: 0,
  },
  {
    id: 'default-2',
    title: 'Cozy Morning Coffee',
    artist: 'Miki Cafe Studio',
    url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=cozy-lounge-10284.mp3',
    isActive: true,
    sortOrder: 1,
  },
];

let cachedMusicTracks: { data: any[]; timestamp: number } | null = null;

export async function getActiveMusicTracks() {
  const now = Date.now();
  if (cachedMusicTracks && now - cachedMusicTracks.timestamp < 5 * 60 * 1000) {
    return cachedMusicTracks.data;
  }

  try {
    const tracks = await prisma.musicTrack.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    const result = tracks.length === 0 ? DEFAULT_MUSIC_TRACKS : tracks;
    cachedMusicTracks = { data: result, timestamp: now };
    return result;
  } catch (error) {
    console.error('Failed to get active music tracks:', error);
    return DEFAULT_MUSIC_TRACKS;
  }
}

export async function getAdminMusicTracks() {
  await requireAdmin();
  const tracks = await prisma.musicTrack.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
  if (tracks.length === 0) {
    try {
      await prisma.musicTrack.createMany({
        data: [
          {
            title: 'Warm Cinnamon Bakery Lo-fi',
            artist: 'Miki Cafe Studio',
            url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
            isActive: true,
            sortOrder: 0,
          },
          {
            title: 'Cozy Morning Coffee',
            artist: 'Miki Cafe Studio',
            url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=cozy-lounge-10284.mp3',
            isActive: true,
            sortOrder: 1,
          },
        ],
      });
      return await prisma.musicTrack.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      });
    } catch (e) {
      console.error('Error seeding music tracks:', e);
      return DEFAULT_MUSIC_TRACKS;
    }
  }
  return tracks;
}

export async function saveMusicTrackAction(data: {
  id?: string;
  title: string;
  artist?: string;
  url: string;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();
  try {
    if (data.id) {
      await prisma.musicTrack.update({
        where: { id: data.id },
        data: {
          title: data.title,
          artist: data.artist || 'Miki Cafe Studio',
          url: data.url,
          isActive: data.isActive !== undefined ? data.isActive : true,
          sortOrder: data.sortOrder || 0,
        },
      });
    } else {
      await prisma.musicTrack.create({
        data: {
          title: data.title,
          artist: data.artist || 'Miki Cafe Studio',
          url: data.url,
          isActive: data.isActive !== undefined ? data.isActive : true,
          sortOrder: data.sortOrder || 0,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: data.id ? 'UPDATE_MUSIC_TRACK' : 'CREATE_MUSIC_TRACK',
        details: `บันทึกเพลง: ${data.title}`,
      },
    });

    cachedMusicTracks = null;
    return { success: true };
  } catch (error: any) {
    console.error('Error saving music track:', error);
    return { success: false, error: 'ไม่สามารถบันทึกเพลงได้: ' + (error.message || '') };
  }
}

export async function deleteMusicTrackAction(trackId: string) {
  const admin = await requireAdmin();
  try {
    const track = await prisma.musicTrack.findUnique({ where: { id: trackId } });
    await prisma.musicTrack.delete({
      where: { id: trackId },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'DELETE_MUSIC_TRACK',
        details: `ลบเพลง: ${track?.title || trackId}`,
      },
    });

    cachedMusicTracks = null;
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting music track:', error);
    return { success: false, error: 'ไม่สามารถลบเพลงได้' };
  }
}

export async function toggleMusicTrackAction(trackId: string, isActive: boolean) {
  await requireAdmin();
  try {
    await prisma.musicTrack.update({
      where: { id: trackId },
      data: { isActive },
    });
    cachedMusicTracks = null;
    return { success: true };
  } catch (error: any) {
    console.error('Error toggling music track:', error);
    return { success: false, error: 'ไม่สามารถเปลี่ยนสถานะเพลงได้' };
  }
}


