'use server';

import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export interface YearWrappedDataDTO {
  year: number;
  thaiYear: number;
  profileName: string;
  username: string;
  avatarUrl: string | null;
  joinedDateLabel: string;
  daysTogether: number;
  yearOrdersCount: number;
  topProduct: {
    id: string;
    name: string;
    imageUrl: string | null;
    orderCount: number;
  } | null;
}

export async function getMyYearWrappedAction(
  yearOverride?: number
): Promise<{ success: boolean; data?: YearWrappedDataDTO; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อน' };
  }

  const now = new Date();
  const thaiYearStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
  }).format(now);
  const currentYear = parseInt(thaiYearStr, 10);
  const targetYear =
    yearOverride && yearOverride >= 2020 && yearOverride <= currentYear + 1
      ? yearOverride
      : currentYear;

  // Thailand UTC+7 year boundaries
  const startOfYear = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const endOfYear = new Date(Date.UTC(targetYear + 1, 0, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);

  const [dbUser, yearOrdersCount, topProductGroup] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        createdAt: true,
        profileName: true,
        username: true,
        avatarUrl: true,
      },
    }),
    prisma.order.count({
      where: {
        userId: user.id,
        status: { in: ['ACTIVE', 'EXPIRED'] },
        purchasedAt: {
          gte: startOfYear,
          lt: endOfYear,
        },
      },
    }),
    prisma.order.groupBy({
      by: ['productId'],
      where: {
        userId: user.id,
        status: { in: ['ACTIVE', 'EXPIRED'] },
        purchasedAt: {
          gte: startOfYear,
          lt: endOfYear,
        },
      },
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' },
      },
      take: 1,
    }),
  ]);

  if (!dbUser) {
    return { success: false, error: 'ไม่พบข้อมูลผู้ใช้' };
  }

  let topProduct: YearWrappedDataDTO['topProduct'] = null;
  if (topProductGroup.length > 0) {
    const prod = await prisma.product.findUnique({
      where: { id: topProductGroup[0].productId },
      select: { id: true, name: true, imageUrl: true },
    });
    if (prod) {
      topProduct = {
        id: prod.id,
        name: prod.name,
        imageUrl: prod.imageUrl || null,
        orderCount: topProductGroup[0]._count.id,
      };
    }
  }

  const msDiff = Math.max(0, now.getTime() - dbUser.createdAt.getTime());
  const daysTogether = Math.max(1, Math.floor(msDiff / (1000 * 60 * 60 * 24)) + 1);

  const joinedDateLabel = new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dbUser.createdAt);

  return {
    success: true,
    data: {
      year: targetYear,
      thaiYear: targetYear + 543,
      profileName: dbUser.profileName || dbUser.username,
      username: dbUser.username,
      avatarUrl: dbUser.avatarUrl || null,
      joinedDateLabel,
      daysTogether,
      yearOrdersCount,
      topProduct,
    },
  };
}
