'use server';

import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { getThailandQuarterInfo, maskUsername } from '@/lib/ranking';
import { parseQuarterLabelRange } from '@/lib/badges';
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

export interface EarnedBadgeDTO {
  id: string; // userBadge id
  badgeId: string;
  name: string;
  description: string;
  imageUrl: string | null;
  iconKey: string;
  category: string;
  seasonLabel: string | null;
  source: string;
  note: string | null;
  earnedAt: string;
}

export interface QuestProgressDTO {
  id: string;
  title: string;
  description: string;
  type: string;
  targetValue: number;
  seasonLabel: string | null;
  effectiveSeasonLabel: string;
  rewardBadge: {
    id: string;
    name: string;
    description: string;
    imageUrl: string | null;
    iconKey: string;
    category: string;
    seasonLabel: string | null;
  };
  currentValue: number;
  percent: number;
  claimed: boolean;
  canClaim: boolean;
}

async function computeQuestCurrentValue(
  userId: string,
  quest: { type: string; seasonLabel: string | null }
): Promise<{ value: number; effectiveSeasonLabel: string }> {
  const currentQuarter = getThailandQuarterInfo();

  if (quest.type === 'ORDER_COUNT_TOTAL') {
    const count = await prisma.order.count({
      where: {
        userId,
        status: { in: ['ACTIVE', 'EXPIRED'] },
      },
    });
    return { value: count, effectiveSeasonLabel: 'สะสมทั้งหมด' };
  }

  if (quest.type === 'TOPUP_TOTAL') {
    const agg = await prisma.topupTransaction.aggregate({
      where: {
        userId,
        status: 'SUCCESS',
      },
      _sum: { amount: true },
    });
    return {
      value: Math.floor(agg._sum.amount || 0),
      effectiveSeasonLabel: 'สะสมทั้งหมด',
    };
  }

  if (quest.type === 'ORDER_COUNT_QUARTER') {
    const parsed = parseQuarterLabelRange(quest.seasonLabel);
    const range = parsed || {
      startDate: currentQuarter.startDate,
      endDate: currentQuarter.endDate,
      label: currentQuarter.label,
    };
    const count = await prisma.order.count({
      where: {
        userId,
        status: { in: ['ACTIVE', 'EXPIRED'] },
        purchasedAt: {
          gte: range.startDate,
          lte: range.endDate,
        },
      },
    });
    return { value: count, effectiveSeasonLabel: range.label };
  }

  return {
    value: 0,
    effectiveSeasonLabel: quest.seasonLabel || currentQuarter.label,
  };
}

/**
 * Public-to-logged-in-users: peek at another agent's 3-tier badge shelf.
 */
export async function getUserBadgeShelfAction(targetUserId: string) {
  await requireUser();

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      username: true,
      profileName: true,
      avatarUrl: true,
      userBadges: {
        include: {
          badge: true,
        },
        orderBy: [{ badge: { sortOrder: 'asc' } }, { earnedAt: 'desc' }],
      },
    },
  });

  if (!targetUser) {
    return { success: false as const, error: 'ไม่พบข้อมูลตัวแทนนี้' };
  }

  const badges: EarnedBadgeDTO[] = targetUser.userBadges.map((ub) => ({
    id: ub.id,
    badgeId: ub.badgeId,
    name: ub.badge.name,
    description: ub.badge.description,
    imageUrl: ub.badge.imageUrl || null,
    iconKey: ub.badge.iconKey,
    category: ub.badge.category,
    seasonLabel: ub.badge.seasonLabel || null,
    source: ub.source,
    note: ub.note || null,
    earnedAt: ub.earnedAt.toISOString(),
  }));

  return {
    success: true as const,
    owner: {
      id: targetUser.id,
      profileName: targetUser.profileName || 'ตัวแทนพรีเมียม',
      maskedUsername: maskUsername(targetUser.username),
      avatarUrl: targetUser.avatarUrl || null,
    },
    badges,
  };
}

/**
 * Current user's earned badges + active quests with live progress.
 */
export async function getMyBadgesAndQuestsAction() {
  const user = await requireUser();

  const [earnedRows, activeQuests, quarterOrdersCount, totalOrdersCount, topupAgg] =
    await Promise.all([
      prisma.userBadge.findMany({
        where: { userId: user.id },
        include: { badge: true },
        orderBy: [{ badge: { sortOrder: 'asc' } }, { earnedAt: 'desc' }],
      }),
      prisma.quest.findMany({
        where: { isActive: true, rewardBadge: { isActive: true } },
        include: { rewardBadge: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.order.count({
        where: {
          userId: user.id,
          status: { in: ['ACTIVE', 'EXPIRED'] },
          purchasedAt: {
            gte: getThailandQuarterInfo().startDate,
            lte: getThailandQuarterInfo().endDate,
          },
        },
      }),
      prisma.order.count({
        where: {
          userId: user.id,
          status: { in: ['ACTIVE', 'EXPIRED'] },
        },
      }),
      prisma.topupTransaction.aggregate({
        where: { userId: user.id, status: 'SUCCESS' },
        _sum: { amount: true },
      }),
    ]);

  const currentQuarter = getThailandQuarterInfo();
  const earnedBadgeIds = new Set(earnedRows.map((r) => r.badgeId));

  const badges: EarnedBadgeDTO[] = earnedRows.map((ub) => ({
    id: ub.id,
    badgeId: ub.badgeId,
    name: ub.badge.name,
    description: ub.badge.description,
    imageUrl: ub.badge.imageUrl || null,
    iconKey: ub.badge.iconKey,
    category: ub.badge.category,
    seasonLabel: ub.badge.seasonLabel || null,
    source: ub.source,
    note: ub.note || null,
    earnedAt: ub.earnedAt.toISOString(),
  }));

  const customQuarterCache = new Map<string, number>();

  const quests: QuestProgressDTO[] = [];
  for (const q of activeQuests) {
    let currentValue = 0;
    let effectiveSeasonLabel = currentQuarter.label;

    if (q.type === 'ORDER_COUNT_TOTAL') {
      currentValue = totalOrdersCount;
      effectiveSeasonLabel = 'สะสมทั้งหมด';
    } else if (q.type === 'TOPUP_TOTAL') {
      currentValue = Math.floor(topupAgg._sum.amount || 0);
      effectiveSeasonLabel = 'สะสมทั้งหมด';
    } else if (q.type === 'ORDER_COUNT_QUARTER') {
      const parsed = parseQuarterLabelRange(q.seasonLabel);
      if (!parsed || parsed.label === currentQuarter.label) {
        currentValue = quarterOrdersCount;
        effectiveSeasonLabel = currentQuarter.label;
      } else {
        effectiveSeasonLabel = parsed.label;
        if (customQuarterCache.has(parsed.label)) {
          currentValue = customQuarterCache.get(parsed.label)!;
        } else {
          const cnt = await prisma.order.count({
            where: {
              userId: user.id,
              status: { in: ['ACTIVE', 'EXPIRED'] },
              purchasedAt: {
                gte: parsed.startDate,
                lte: parsed.endDate,
              },
            },
          });
          customQuarterCache.set(parsed.label, cnt);
          currentValue = cnt;
        }
      }
    } else {
      // MANUAL quest
      currentValue = earnedBadgeIds.has(q.rewardBadgeId) ? q.targetValue : 0;
      effectiveSeasonLabel = q.seasonLabel || 'แอดมินแจกเอง';
    }

    const safeTarget = Math.max(1, q.targetValue);
    const percent = Math.min(100, Math.round((currentValue / safeTarget) * 100));
    const claimed = earnedBadgeIds.has(q.rewardBadgeId);
    const canClaim = !claimed && q.type !== 'MANUAL' && currentValue >= safeTarget;

    quests.push({
      id: q.id,
      title: q.title,
      description: q.description,
      type: q.type,
      targetValue: safeTarget,
      seasonLabel: q.seasonLabel || null,
      effectiveSeasonLabel,
      rewardBadge: {
        id: q.rewardBadge.id,
        name: q.rewardBadge.name,
        description: q.rewardBadge.description,
        imageUrl: q.rewardBadge.imageUrl || null,
        iconKey: q.rewardBadge.iconKey,
        category: q.rewardBadge.category,
        seasonLabel: q.rewardBadge.seasonLabel || null,
      },
      currentValue,
      percent,
      claimed,
      canClaim,
    });
  }

  return { success: true as const, badges, quests };
}

/**
 * Claim a completed quest's reward badge (re-verified server-side).
 */
export async function claimQuestBadgeAction(questId: string) {
  const user = await requireUser();

  const quest = await prisma.quest.findUnique({
    where: { id: questId },
    include: { rewardBadge: true },
  });

  if (!quest || !quest.isActive || !quest.rewardBadge.isActive) {
    return { success: false, error: 'ไม่พบเควสนี้หรือเควสปิดใช้งานแล้ว' };
  }

  if (quest.type === 'MANUAL') {
    return { success: false, error: 'เควสนี้แอดมินจะเป็นผู้ตรวจสอบและแจกเหรียญให้เอง' };
  }

  const existing = await prisma.userBadge.findUnique({
    where: {
      userId_badgeId: {
        userId: user.id,
        badgeId: quest.rewardBadgeId,
      },
    },
  });

  if (existing) {
    return { success: false, error: 'คุณได้รับเหรียญตรานี้แล้ว' };
  }

  const { value, effectiveSeasonLabel } = await computeQuestCurrentValue(user.id, quest);
  if (value < quest.targetValue) {
    return {
      success: false,
      error: `ยังทำเควสไม่ครบ (ตอนนี้ ${value.toLocaleString()}/${quest.targetValue.toLocaleString()})`,
    };
  }

  const created = await prisma.userBadge.create({
    data: {
      userId: user.id,
      badgeId: quest.rewardBadgeId,
      source: 'QUEST',
      note: `สำเร็จเควส: ${quest.title} (${effectiveSeasonLabel})`,
    },
    include: { badge: true },
  });

  revalidatePath('/ranking');
  return {
    success: true,
    badge: {
      id: created.id,
      badgeId: created.badgeId,
      name: created.badge.name,
      description: created.badge.description,
      imageUrl: created.badge.imageUrl || null,
      iconKey: created.badge.iconKey,
      category: created.badge.category,
      seasonLabel: created.badge.seasonLabel || null,
      source: created.source,
      note: created.note || null,
      earnedAt: created.earnedAt.toISOString(),
    } satisfies EarnedBadgeDTO,
  };
}

// =========================================================================
// ADMIN ACTIONS
// =========================================================================

export async function getAdminBadgesDataAction() {
  await requireAdmin();

  const [badges, quests, users] = await Promise.all([
    prisma.badge.findMany({
      include: {
        _count: {
          select: { userBadges: true, quests: true },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.quest.findMany({
      include: {
        rewardBadge: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.user.findMany({
      where: {
        username: { not: 'guest_retail' },
      },
      select: {
        id: true,
        username: true,
        profileName: true,
        role: true,
      },
      orderBy: { profileName: 'asc' },
    }),
  ]);

  return {
    badges: badges.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      imageUrl: b.imageUrl || '',
      iconKey: b.iconKey,
      category: b.category,
      seasonLabel: b.seasonLabel || '',
      isActive: b.isActive,
      sortOrder: b.sortOrder,
      holdersCount: b._count.userBadges,
      questsCount: b._count.quests,
    })),
    quests: quests.map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
      type: q.type,
      targetValue: q.targetValue,
      seasonLabel: q.seasonLabel || '',
      rewardBadgeId: q.rewardBadgeId,
      rewardBadgeName: q.rewardBadge.name,
      rewardBadgeIconKey: q.rewardBadge.iconKey,
      rewardBadgeImageUrl: q.rewardBadge.imageUrl || '',
      isActive: q.isActive,
      sortOrder: q.sortOrder,
    })),
    users,
    currentQuarterLabel: getThailandQuarterInfo().label,
  };
}

export async function saveBadgeAction(data: {
  id?: string;
  name: string;
  description?: string;
  imageUrl?: string;
  iconKey?: string;
  category?: string;
  seasonLabel?: string;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();

  if (!data.name || !data.name.trim()) {
    return { success: false, error: 'กรุณาระบุชื่อเหรียญตรา' };
  }

  const payload = {
    name: data.name.trim(),
    description: (data.description || '').trim(),
    imageUrl: data.imageUrl?.trim() || null,
    iconKey: data.iconKey || 'shokupan',
    category: data.category || 'SEASON',
    seasonLabel: data.seasonLabel?.trim() || null,
    isActive: data.isActive !== undefined ? data.isActive : true,
    sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
  };

  if (data.id) {
    await prisma.badge.update({ where: { id: data.id }, data: payload });
  } else {
    await prisma.badge.create({ data: payload });
  }

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: data.id ? 'UPDATE_BADGE' : 'CREATE_BADGE',
      details: `แอดมิน ${admin.username} ${data.id ? 'แก้ไข' : 'เพิ่ม'}เหรียญตรา: ${payload.name}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true };
}

export async function deleteBadgeAction(badgeId: string) {
  const admin = await requireAdmin();

  const existing = await prisma.badge.findUnique({ where: { id: badgeId } });
  if (!existing) {
    return { success: false, error: 'ไม่พบเหรียญตรานี้' };
  }

  await prisma.badge.delete({ where: { id: badgeId } });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'DELETE_BADGE',
      details: `แอดมิน ${admin.username} ลบเหรียญตรา: ${existing.name}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true };
}

export async function saveQuestAction(data: {
  id?: string;
  title: string;
  description?: string;
  type: string;
  targetValue: number;
  seasonLabel?: string;
  rewardBadgeId: string;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const admin = await requireAdmin();

  if (!data.title || !data.title.trim()) {
    return { success: false, error: 'กรุณาระบุชื่อเควส' };
  }
  if (!data.rewardBadgeId) {
    return { success: false, error: 'กรุณาเลือกเหรียญรางวัลของเควส' };
  }

  const targetVal = Math.max(1, Math.floor(Number(data.targetValue) || 1));

  const payload = {
    title: data.title.trim(),
    description: (data.description || '').trim(),
    type: data.type || 'ORDER_COUNT_QUARTER',
    targetValue: targetVal,
    seasonLabel: data.seasonLabel?.trim() || null,
    rewardBadgeId: data.rewardBadgeId,
    isActive: data.isActive !== undefined ? data.isActive : true,
    sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
  };

  if (data.id) {
    await prisma.quest.update({ where: { id: data.id }, data: payload });
  } else {
    await prisma.quest.create({ data: payload });
  }

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: data.id ? 'UPDATE_QUEST' : 'CREATE_QUEST',
      details: `แอดมิน ${admin.username} ${data.id ? 'แก้ไข' : 'เพิ่ม'}เควส: ${payload.title}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true };
}

export async function deleteQuestAction(questId: string) {
  const admin = await requireAdmin();

  const existing = await prisma.quest.findUnique({ where: { id: questId } });
  if (!existing) {
    return { success: false, error: 'ไม่พบเควสนี้' };
  }

  await prisma.quest.delete({ where: { id: questId } });
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'DELETE_QUEST',
      details: `แอดมิน ${admin.username} ลบเควส: ${existing.title}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true };
}

export async function grantBadgeToUserAction(
  userId: string,
  badgeId: string,
  note?: string
) {
  const admin = await requireAdmin();

  const [targetUser, badge] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, username: true } }),
    prisma.badge.findUnique({ where: { id: badgeId }, select: { id: true, name: true, category: true } }),
  ]);

  if (!targetUser || !badge) {
    return { success: false, error: 'ไม่พบผู้ใช้หรือเหรียญตราที่เลือก' };
  }

  const existing = await prisma.userBadge.findUnique({
    where: { userId_badgeId: { userId, badgeId } },
  });
  if (existing) {
    return { success: false, error: `@${targetUser.username} มีเหรียญ "${badge.name}" อยู่แล้ว` };
  }

  await prisma.userBadge.create({
    data: {
      userId,
      badgeId,
      source: badge.category === 'SEASON' ? 'SEASON' : 'ADMIN',
      note: note?.trim() || `แอดมิน ${admin.username} มอบให้`,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'GRANT_BADGE',
      details: `แอดมิน ${admin.username} แจกเหรียญ "${badge.name}" ให้ @${targetUser.username}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true, message: `แจกเหรียญ "${badge.name}" ให้ @${targetUser.username} สำเร็จ` };
}

export async function revokeUserBadgeAction(userId: string, badgeId: string) {
  const admin = await requireAdmin();

  const [targetUser, badge] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { username: true } }),
    prisma.badge.findUnique({ where: { id: badgeId }, select: { name: true } }),
  ]);

  await prisma.userBadge.deleteMany({
    where: { userId, badgeId },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'REVOKE_BADGE',
      details: `แอดมิน ${admin.username} ถอดเหรียญ "${badge?.name || badgeId}" จาก @${targetUser?.username || userId}`,
    },
  });

  revalidatePath('/ranking');
  return { success: true };
}

export async function getBadgeHoldersAction(badgeId: string) {
  await requireAdmin();

  const holders = await prisma.userBadge.findMany({
    where: { badgeId },
    include: {
      user: {
        select: { id: true, username: true, profileName: true },
      },
    },
    orderBy: { earnedAt: 'desc' },
  });

  return holders.map((h) => ({
    userId: h.userId,
    username: h.user.username,
    profileName: h.user.profileName,
    source: h.source,
    note: h.note || '',
    earnedAt: h.earnedAt.toISOString(),
  }));
}

export async function grantSeasonalBadgeAction(
  badgeId: string,
  targetGroup: 'TOP_3' | 'TOP_10_PERCENT' | 'ALL_ACTIVE',
  seasonLabel?: string
) {
  const admin = await requireAdmin();

  const badge = await prisma.badge.findUnique({ where: { id: badgeId } });
  if (!badge) {
    return { success: false, error: 'ไม่พบเหรียญตรานี้' };
  }

  const parsed = parseQuarterLabelRange(seasonLabel || badge.seasonLabel);
  const currentQuarter = getThailandQuarterInfo();
  const range = parsed || {
    startDate: currentQuarter.startDate,
    endDate: currentQuarter.endDate,
    label: currentQuarter.label,
  };

  const [totalAgents, rawGroups] = await Promise.all([
    prisma.user.count({
      where: {
        role: { not: 'ADMIN' },
        username: { not: 'guest_retail' },
      },
    }),
    prisma.order.groupBy({
      by: ['userId'],
      where: {
        purchasedAt: {
          gte: range.startDate,
          lte: range.endDate,
        },
        status: { in: ['ACTIVE', 'EXPIRED'] },
        user: {
          role: { not: 'ADMIN' },
          username: { not: 'guest_retail' },
        },
      },
      _count: { id: true },
      _sum: { amountPaid: true },
      orderBy: [{ _count: { id: 'desc' } }, { _sum: { amountPaid: 'desc' } }],
    }),
  ]);

  if (rawGroups.length === 0) {
    return { success: false, error: `ไม่พบตัวแทนที่มีออเดอร์ในไตรมาส ${range.label}` };
  }

  let winners = rawGroups;
  let groupLabel = 'ตัวแทนที่มีออเดอร์ทุกคน';
  if (targetGroup === 'TOP_3') {
    winners = rawGroups.slice(0, 3);
    groupLabel = 'Top 3';
  } else if (targetGroup === 'TOP_10_PERCENT') {
    const limit = Math.max(3, Math.ceil(totalAgents * 0.1));
    winners = rawGroups.slice(0, limit);
    groupLabel = `Top 10% (${limit} อันดับแรก)`;
  }

  const result = await prisma.userBadge.createMany({
    data: winners.map((w, idx) => ({
      userId: w.userId,
      badgeId: badge.id,
      source: 'SEASON',
      note: `${groupLabel} ประจำไตรมาส ${range.label} (อันดับ ${idx + 1})`,
    })),
    skipDuplicates: true,
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'GRANT_SEASONAL_BADGE',
      details: `แอดมิน ${admin.username} แจกเหรียญ "${badge.name}" ให้ ${groupLabel} ไตรมาส ${range.label} (เพิ่มใหม่ ${result.count} คน)`,
    },
  });

  revalidatePath('/ranking');
  return {
    success: true,
    message: `แจกเหรียญ "${badge.name}" ให้ ${groupLabel} (${range.label}) เรียบร้อยแล้ว เพิ่มใหม่ ${result.count} คน`,
  };
}
