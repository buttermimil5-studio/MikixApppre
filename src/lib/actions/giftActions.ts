'use server';

import prisma from '@/lib/prisma';
import { getCurrentUser, invalidateUserCache } from '@/lib/auth';
import { decryptStockCredentials } from '@/lib/crypto';
import { calculateSlotExpiry } from '@/lib/cutoff';
import { getThailandQuarterInfo } from '@/lib/ranking';
import { parseQuarterLabelRange } from '@/lib/badges';
import { invalidateStoreCache } from '@/lib/storeCache';
import { revalidatePath } from 'next/cache';

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED: กรุณาเข้าสู่ระบบก่อน');
  }
  return user;
}

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== 'ADMIN') {
    throw new Error('UNAUTHORIZED: สิทธิ์สำหรับผู้ดูแลระบบเท่านั้น');
  }
  return user;
}

function resolveLineUrl(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const val = raw.trim();
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  return `https://line.me/R/ti/p/${encodeURIComponent(val)}`;
}

export interface PendingGiftDTO {
  id: string;
  title: string;
  createdAt: string;
}

export interface OpenedGiftKeepsakeDTO {
  id: string;
  title: string;
  message: string;
  rewardType: 'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM';
  creditAmount: number;
  productName: string | null;
  orderNumber: string | null;
  itemName: string | null;
  contactUrl: string | null;
  contactNote: string | null;
  openedAt: string;
  createdAt: string;
}

export interface OpenedGiftResultDTO {
  id: string;
  title: string;
  message: string;
  rewardType: 'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM';
  creditAmount?: number;
  newBalance?: number;
  productName?: string;
  orderNumber?: string;
  email?: string;
  password?: string;
  slotName?: string;
  slotPin?: string | null;
  expiresAt?: string;
  itemName?: string;
  contactUrl?: string | null;
  contactNote?: string | null;
}

/**
 * Lightweight lookup for sealed (unopened) gift boxes belonging to the current user.
 * Intentionally hides reward details until opened for a genuine surprise.
 */
export async function getMyPendingGiftsAction(): Promise<PendingGiftDTO[]> {
  const user = await getCurrentUser();
  if (!user) return [];

  const gifts = await prisma.giftReward.findMany({
    where: {
      userId: user.id,
      status: 'PENDING',
    },
    select: {
      id: true,
      title: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  return gifts.map((g) => ({
    id: g.id,
    title: g.title,
    createdAt: g.createdAt.toISOString(),
  }));
}

/**
 * Fetches opened gift boxes belonging to the current user so they can be re-viewed
 * as keepsake cards in the badge shelf tab.
 */
export async function getMyOpenedGiftsAction(): Promise<OpenedGiftKeepsakeDTO[]> {
  const user = await getCurrentUser();
  if (!user) return [];

  const gifts = await prisma.giftReward.findMany({
    where: {
      userId: user.id,
      status: 'OPENED',
    },
    include: {
      product: { select: { name: true } },
    },
    orderBy: [{ openedAt: 'desc' }, { createdAt: 'desc' }],
    take: 50,
  });

  if (gifts.length === 0) return [];

  const needsFallbackLine = gifts.some(
    (g) => g.rewardType === 'CONTACT_ITEM' && !resolveLineUrl(g.contactUrl)
  );
  let fallbackUrl: string | null = null;
  if (needsFallbackLine) {
    const storeSetting = await prisma.storeSetting.findUnique({
      where: { id: 'default' },
      select: { contactLine: true },
    });
    fallbackUrl = resolveLineUrl(storeSetting?.contactLine);
  }

  return gifts.map((g) => {
    const rewardType: 'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM' =
      g.rewardType === 'CREDIT' || g.rewardType === 'APP_PRODUCT'
        ? g.rewardType
        : 'CONTACT_ITEM';

    return {
      id: g.id,
      title: g.title,
      message: g.message || '',
      rewardType,
      creditAmount: Number(g.creditAmount) || 0,
      productName: g.product?.name || null,
      orderNumber: g.orderNumber || null,
      itemName: g.itemName || null,
      contactUrl:
        rewardType === 'CONTACT_ITEM'
          ? resolveLineUrl(g.contactUrl) || fallbackUrl
          : null,
      contactNote:
        rewardType === 'CONTACT_ITEM'
          ? g.contactNote || 'แคปหน้าจอนี้แล้วกดปุ่มด้านล่างเพื่อทักมารับของขวัญได้เลย'
          : null,
      openedAt: (g.openedAt || g.createdAt).toISOString(),
      createdAt: g.createdAt.toISOString(),
    };
  });
}

/**
 * Atomically opens a gift box and grants its reward.
 */
export async function openGiftBoxAction(
  giftId: string
): Promise<{ success: boolean; error?: string; reward?: OpenedGiftResultDTO }> {
  const user = await requireUser();

  try {
    const existing = await prisma.giftReward.findUnique({
      where: { id: giftId },
      include: { product: true },
    });

    if (!existing || existing.userId !== user.id) {
      return { success: false, error: 'ไม่พบกล่องของขวัญนี้' };
    }

    if (existing.status === 'OPENED') {
      return { success: false, error: 'กล่องของขวัญนี้ถูกเปิดไปแล้ว' };
    }

    const storeSetting = await prisma.storeSetting.findUnique({
      where: { id: 'default' },
      select: { contactLine: true },
    });

    if (existing.rewardType === 'CREDIT') {
      const amount = Math.max(0, Number(existing.creditAmount) || 0);

      const txResult = await prisma.$transaction(async (tx) => {
        const claimed = await tx.giftReward.updateMany({
          where: { id: giftId, userId: user.id, status: 'PENDING' },
          data: { status: 'OPENED', openedAt: new Date() },
        });
        if (claimed.count === 0) {
          throw new Error('ALREADY_OPENED');
        }

        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: { creditBalance: { increment: amount } },
          select: { creditBalance: true },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: 'GIFT_OPEN_CREDIT',
            details: `@${user.username} เปิดกล่องของขวัญ "${existing.title}" ได้รับ +${amount} เครดิต`,
          },
        });

        return { newBalance: updatedUser.creditBalance };
      });

      invalidateUserCache(user.id);
      revalidatePath('/');
      revalidatePath('/profile');

      return {
        success: true,
        reward: {
          id: existing.id,
          title: existing.title,
          message: existing.message,
          rewardType: 'CREDIT',
          creditAmount: amount,
          newBalance: txResult.newBalance,
        },
      };
    }

    if (existing.rewardType === 'APP_PRODUCT') {
      if (!existing.productId || !existing.product) {
        return { success: false, error: 'ไม่พบข้อมูลสินค้าของขวัญ กรุณาติดต่อแอดมิน' };
      }

      const product = existing.product;

      const txResult = await prisma.$transaction(async (tx) => {
        const claimed = await tx.giftReward.updateMany({
          where: { id: giftId, userId: user.id, status: 'PENDING' },
          data: { status: 'OPENED', openedAt: new Date() },
        });
        if (claimed.count === 0) {
          throw new Error('ALREADY_OPENED');
        }

        const availableSlot = await tx.accountProfileSlot.findFirst({
          where: {
            status: 'AVAILABLE',
            OR: [
              { productId: product.id },
              {
                productId: null,
                accountStock: { productId: product.id },
              },
            ],
            accountStock: { status: { in: ['ACTIVE', 'FULL'] } },
          },
          include: { accountStock: true },
          orderBy: [
            { accountStock: { createdAt: 'asc' } },
            { createdAt: 'asc' },
          ],
        });

        if (!availableSlot) {
          throw new Error('OUT_OF_STOCK');
        }

        await tx.accountProfileSlot.update({
          where: { id: availableSlot.id },
          data: { status: 'ASSIGNED' },
        });

        const remainingSlots = await tx.accountProfileSlot.count({
          where: {
            accountStockId: availableSlot.accountStockId,
            status: 'AVAILABLE',
          },
        });

        if (remainingSlots === 0) {
          await tx.accountStock.update({
            where: { id: availableSlot.accountStockId },
            data: { status: 'FULL' },
          });
        }

        const purchasedAt = new Date();
        const expiresAt = calculateSlotExpiry(
          purchasedAt,
          product.durationDays,
          product.cutoffType || 'ROUND_UP_HOUR'
        );

        const datePart = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Bangkok',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
          .format(purchasedAt)
          .replace(/-/g, '');
        const randPart = Math.floor(1000 + Math.random() * 9000);
        const orderNumber = `GIFT-${datePart}-${randPart}`;

        const order = await tx.order.create({
          data: {
            orderNumber,
            userId: user.id,
            productId: product.id,
            profileSlotId: availableSlot.id,
            amountPaid: 0,
            purchasedAt,
            expiresAt,
            status: 'ACTIVE',
          },
        });

        await tx.giftReward.update({
          where: { id: existing.id },
          data: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: 'GIFT_OPEN_APP',
            details: `@${user.username} เปิดกล่องของขวัญ "${existing.title}" ได้รับสินค้า ${product.name} (${order.orderNumber})`,
          },
        });

        const creds = decryptStockCredentials(availableSlot.accountStock);
        return {
          orderNumber: order.orderNumber,
          email: creds.email,
          password: creds.password,
          slotName: availableSlot.slotName,
          slotPin: availableSlot.slotPin,
          expiresAt: order.expiresAt.toISOString(),
        };
      });

      invalidateStoreCache();
      revalidatePath('/');
      revalidatePath('/orders');

      return {
        success: true,
        reward: {
          id: existing.id,
          title: existing.title,
          message: existing.message,
          rewardType: 'APP_PRODUCT',
          productName: product.name,
          orderNumber: txResult.orderNumber,
          email: txResult.email,
          password: txResult.password,
          slotName: txResult.slotName,
          slotPin: txResult.slotPin,
          expiresAt: txResult.expiresAt,
        },
      };
    }

    // CONTACT_ITEM (stickers, themes, emojis, etc.)
    const claimed = await prisma.giftReward.updateMany({
      where: { id: giftId, userId: user.id, status: 'PENDING' },
      data: { status: 'OPENED', openedAt: new Date() },
    });
    if (claimed.count === 0) {
      return { success: false, error: 'กล่องของขวัญนี้ถูกเปิดไปแล้ว' };
    }

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'GIFT_OPEN_CONTACT',
        details: `@${user.username} เปิดกล่องของขวัญ "${existing.title}" (${existing.itemName || 'ของขวัญพิเศษ'})`,
      },
    });

    const fallbackUrl = resolveLineUrl(storeSetting?.contactLine);
    const contactUrl = resolveLineUrl(existing.contactUrl) || fallbackUrl;

    return {
      success: true,
      reward: {
        id: existing.id,
        title: existing.title,
        message: existing.message,
        rewardType: 'CONTACT_ITEM',
        itemName: existing.itemName || 'ของขวัญพิเศษจากทางร้าน',
        contactUrl,
        contactNote:
          existing.contactNote ||
          'แคปหน้าจอนี้แล้วกดปุ่มด้านล่างเพื่อทักมารับของขวัญได้เลย',
      },
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'ALREADY_OPENED') {
      return { success: false, error: 'กล่องของขวัญนี้ถูกเปิดไปแล้ว' };
    }
    if (err instanceof Error && err.message === 'OUT_OF_STOCK') {
      return {
        success: false,
        error: 'ขออภัย สต็อกของขวัญรายการนี้หมดชั่วคราว กรุณาทักแอดมินเพื่อเติมสต็อกแล้วลองเปิดใหม่อีกครั้ง',
      };
    }
    console.error('openGiftBoxAction error:', err);
    return { success: false, error: 'เกิดข้อผิดพลาดในการเปิดกล่องของขวัญ' };
  }
}

// =========================================================================
// ADMIN ACTIONS
// =========================================================================

export async function getAdminGiftsDataAction() {
  await requireAdmin();

  const [gifts, products, users, storeSetting] = await Promise.all([
    prisma.giftReward.findMany({
      include: {
        user: { select: { username: true, profileName: true } },
        product: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true, price: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { username: { not: 'guest_retail' } },
      select: { id: true, username: true, profileName: true, role: true },
      orderBy: { profileName: 'asc' },
    }),
    prisma.storeSetting.findUnique({
      where: { id: 'default' },
      select: { contactLine: true },
    }),
  ]);

  return {
    gifts: gifts.map((g) => ({
      id: g.id,
      userId: g.userId,
      username: g.user.username,
      profileName: g.user.profileName,
      title: g.title,
      message: g.message,
      rewardType: g.rewardType,
      creditAmount: g.creditAmount,
      productName: g.product?.name || null,
      itemName: g.itemName || null,
      orderNumber: g.orderNumber || null,
      status: g.status,
      createdAt: g.createdAt.toISOString(),
      openedAt: g.openedAt ? g.openedAt.toISOString() : null,
    })),
    products,
    users,
    defaultContactLine: storeSetting?.contactLine || '',
    currentQuarterLabel: getThailandQuarterInfo().label,
  };
}

export async function sendGiftAction(data: {
  targetGroup: 'SINGLE' | 'TOP_1' | 'TOP_3' | 'TOP_10_PERCENT' | 'ALL_ACTIVE';
  userId?: string;
  seasonLabel?: string;
  title: string;
  message?: string;
  rewardType: 'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM';
  creditAmount?: number;
  productId?: string;
  itemName?: string;
  contactUrl?: string;
  contactNote?: string;
}) {
  const admin = await requireAdmin();

  if (!data.title || !data.title.trim()) {
    return { success: false, error: 'กรุณาระบุหัวข้อกล่องของขวัญ' };
  }

  if (data.rewardType === 'CREDIT' && (!data.creditAmount || Number(data.creditAmount) <= 0)) {
    return { success: false, error: 'กรุณาระบุจำนวนเครดิตที่มากกว่า 0' };
  }
  if (data.rewardType === 'APP_PRODUCT' && !data.productId) {
    return { success: false, error: 'กรุณาเลือกสินค้าในร้านที่จะแจก' };
  }
  if (data.rewardType === 'CONTACT_ITEM' && !data.itemName?.trim()) {
    return { success: false, error: 'กรุณาระบุชื่อของขวัญ (เช่น สติ๊กเกอร์ LINE / ธีม / อิโมจิ)' };
  }

  let recipientIds: string[] = [];
  let groupDesc = '';

  if (data.targetGroup === 'SINGLE') {
    if (!data.userId) {
      return { success: false, error: 'กรุณาเลือกผู้รับของขวัญ' };
    }
    const target = await prisma.user.findUnique({
      where: { id: data.userId },
      select: { id: true, username: true },
    });
    if (!target) {
      return { success: false, error: 'ไม่พบผู้รับที่เลือก' };
    }
    recipientIds = [target.id];
    groupDesc = `@${target.username}`;
  } else {
    const parsed = parseQuarterLabelRange(data.seasonLabel);
    const currentQuarter = getThailandQuarterInfo();
    const range = parsed || {
      startDate: currentQuarter.startDate,
      endDate: currentQuarter.endDate,
      label: currentQuarter.label,
    };

    const [totalAgents, rawGroups] = await Promise.all([
      prisma.user.count({
        where: { role: { not: 'ADMIN' }, username: { not: 'guest_retail' } },
      }),
      prisma.order.groupBy({
        by: ['userId'],
        where: {
          purchasedAt: { gte: range.startDate, lte: range.endDate },
          status: { in: ['ACTIVE', 'EXPIRED'] },
          user: { role: { not: 'ADMIN' }, username: { not: 'guest_retail' } },
        },
        _count: { id: true },
        _sum: { amountPaid: true },
        orderBy: [{ _count: { id: 'desc' } }, { _sum: { amountPaid: 'desc' } }],
      }),
    ]);

    if (rawGroups.length === 0) {
      return { success: false, error: `ไม่พบตัวแทนที่มีออเดอร์ในไตรมาส ${range.label}` };
    }

    if (data.targetGroup === 'TOP_1') {
      recipientIds = rawGroups.slice(0, 1).map((g) => g.userId);
      groupDesc = `อันดับ 1 (${range.label})`;
    } else if (data.targetGroup === 'TOP_3') {
      recipientIds = rawGroups.slice(0, 3).map((g) => g.userId);
      groupDesc = `Top 3 (${range.label})`;
    } else if (data.targetGroup === 'TOP_10_PERCENT') {
      const limit = Math.max(3, Math.ceil(totalAgents * 0.1));
      recipientIds = rawGroups.slice(0, limit).map((g) => g.userId);
      groupDesc = `Top 10% (${limit} คน, ${range.label})`;
    } else {
      recipientIds = rawGroups.map((g) => g.userId);
      groupDesc = `ตัวแทนที่มีออเดอร์ทุกคน (${recipientIds.length} คน, ${range.label})`;
    }
  }

  await prisma.giftReward.createMany({
    data: recipientIds.map((uid) => ({
      userId: uid,
      title: data.title.trim(),
      message: (data.message || '').trim(),
      rewardType: data.rewardType,
      creditAmount: data.rewardType === 'CREDIT' ? Number(data.creditAmount) || 0 : 0,
      productId: data.rewardType === 'APP_PRODUCT' ? data.productId || null : null,
      itemName: data.rewardType === 'CONTACT_ITEM' ? data.itemName?.trim() || null : null,
      contactUrl: data.rewardType === 'CONTACT_ITEM' ? data.contactUrl?.trim() || null : null,
      contactNote: data.rewardType === 'CONTACT_ITEM' ? data.contactNote?.trim() || null : null,
      status: 'PENDING',
      createdBy: admin.username,
    })),
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'SEND_GIFT',
      details: `แอดมิน ${admin.username} ส่งกล่องของขวัญ "${data.title.trim()}" ให้ ${groupDesc} (ประเภท: ${data.rewardType})`,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin');
  return {
    success: true,
    message: `ส่งกล่องของขวัญ "${data.title.trim()}" ให้ ${groupDesc} เรียบร้อยแล้ว (${recipientIds.length} กล่อง)`,
  };
}

export async function deleteGiftAction(giftId: string) {
  const admin = await requireAdmin();

  const existing = await prisma.giftReward.findUnique({
    where: { id: giftId },
    select: { title: true, status: true },
  });
  if (!existing) {
    return { success: false, error: 'ไม่พบกล่องของขวัญนี้' };
  }

  await prisma.giftReward.delete({ where: { id: giftId } });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'DELETE_GIFT',
      details: `แอดมิน ${admin.username} ลบกล่องของขวัญ "${existing.title}" (${existing.status})`,
    },
  });

  revalidatePath('/admin');
  return { success: true };
}

export async function getAdminGreetingCardAction() {
  await requireAdmin();

  const setting = await prisma.storeSetting.findUnique({
    where: { id: 'default' },
    select: {
      storeName: true,
      greetingEnabled: true,
      greetingDate: true,
      greetingTitle: true,
      greetingMessage: true,
      greetingButtonText: true,
    },
  });

  return {
    storeName: setting?.storeName || 'Miki App Store',
    greetingEnabled: setting?.greetingEnabled ?? false,
    greetingDate: setting?.greetingDate ?? '2027-01-01',
    greetingTitle: setting?.greetingTitle || 'สวัสดีปีใหม่ 2570',
    greetingMessage:
      setting?.greetingMessage ||
      'ขอบคุณที่อยู่ด้วยกันตลอดปีที่ผ่านมานะคะ ขอให้ปีใหม่นี้เต็มไปด้วยความสุขและขายดีทุกวันเลย',
    greetingButtonText: setting?.greetingButtonText || 'รับพรและเปิดของขวัญ',
  };
}

export async function updateGreetingCardAction(data: {
  greetingEnabled: boolean;
  greetingDate: string;
  greetingTitle: string;
  greetingMessage: string;
  greetingButtonText: string;
}) {
  const admin = await requireAdmin();

  const cleanTitle = data.greetingTitle.trim() || 'สวัสดีปีใหม่ 2570';
  const cleanMessage =
    data.greetingMessage.trim() ||
    'ขอบคุณที่อยู่ด้วยกันตลอดปีที่ผ่านมานะคะ ขอให้ปีใหม่นี้เต็มไปด้วยความสุขและขายดีทุกวันเลย';
  const cleanButton = data.greetingButtonText.trim() || 'รับพรและเปิดของขวัญ';
  const cleanDate = data.greetingDate.trim() || null;

  await prisma.storeSetting.upsert({
    where: { id: 'default' },
    update: {
      greetingEnabled: Boolean(data.greetingEnabled),
      greetingDate: cleanDate,
      greetingTitle: cleanTitle,
      greetingMessage: cleanMessage,
      greetingButtonText: cleanButton,
    },
    create: {
      id: 'default',
      greetingEnabled: Boolean(data.greetingEnabled),
      greetingDate: cleanDate,
      greetingTitle: cleanTitle,
      greetingMessage: cleanMessage,
      greetingButtonText: cleanButton,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'UPDATE_GREETING_CARD',
      details: `แอดมิน ${admin.username} ${data.greetingEnabled ? 'เปิด' : 'ปิด'}การ์ดอวยพร "${cleanTitle}" (วันที่: ${cleanDate || 'ทุกวัน'})`,
    },
  });

  invalidateStoreCache();
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}
