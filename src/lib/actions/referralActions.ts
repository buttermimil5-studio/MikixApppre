'use server';

import prisma from '@/lib/prisma';
import { getCurrentUser, invalidateUserCache } from '@/lib/auth';
import { maskUsername } from '@/lib/ranking';
import { revalidatePath } from 'next/cache';

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MILESTONE_STEP = 100;
const MILESTONE_REWARD_CREDIT = 50;
const NEW_USER_BONUS_CREDIT = 5;

function generateCandidateCode(): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
  }
  return `MIKI-${suffix}`;
}

async function ensureUserReferralCode(userId: string, existingCode: string | null): Promise<string> {
  if (existingCode) return existingCode;

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateCandidateCode();
    try {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { referralCode: candidate },
        select: { referralCode: true },
      });
      if (updated.referralCode) return updated.referralCode;
    } catch {
      // Unique collision — retry with a fresh candidate
    }
  }

  // Deterministic fallback with userId tail
  const fallback = `MIKI-${userId.slice(-6).toUpperCase()}`;
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { referralCode: fallback },
    select: { referralCode: true },
  });
  return updated.referralCode || fallback;
}

export interface ReferredFriendDTO {
  id: string;
  profileName: string;
  displayUsername: string;
  usedAt: string;
  firstOrderCompleted: boolean;
}

export interface ReferralLeaderboardEntryDTO {
  userId: string;
  rank: number;
  profileName: string;
  displayUsername: string;
  avatarUrl: string | null;
  referralCount: number;
  convertedCount: number;
}

export interface ReferralPageDataDTO {
  myReferralCode: string;
  myReferralCount: number;
  myConvertedCount: number;
  milestoneStep: number;
  milestoneRewardCredit: number;
  newUserBonusCredit: number;
  earnedMilestones: number;
  claimedMilestones: number;
  claimableMilestones: number;
  nextMilestoneTarget: number;
  progressToNextMilestone: number; // 0..100
  myReferredBy: {
    profileName: string;
    displayUsername: string;
    usedAt: string;
    rewardGranted: boolean;
    rewardGrantedAt: string | null;
  } | null;
  canApplyCode: boolean;
  cannotApplyReason: string | null;
  myOrderCount: number;
  myReferredFriends: ReferredFriendDTO[];
  leaderboard: ReferralLeaderboardEntryDTO[];
  myLeaderboardEntry: ReferralLeaderboardEntryDTO | null;
  isAdmin: boolean;
}

export async function getReferralPageDataAction(): Promise<ReferralPageDataDTO | null> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return null;

  const isAdmin = sessionUser.role === 'ADMIN';

  const userRecord = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      username: true,
      profileName: true,
      avatarUrl: true,
      role: true,
      referralCode: true,
      referredById: true,
      referralCodeUsedAt: true,
      referralRewardGranted: true,
      referralRewardGrantedAt: true,
      referralMilestoneClaimed: true,
      referredBy: {
        select: {
          username: true,
          profileName: true,
        },
      },
    },
  });

  if (!userRecord) return null;

  const [myReferralCode, myOrderCount, myFriends, groupedAll, groupedConverted] = await Promise.all([
    ensureUserReferralCode(userRecord.id, userRecord.referralCode),
    prisma.order.count({ where: { userId: userRecord.id } }),
    prisma.user.findMany({
      where: { referredById: userRecord.id },
      select: {
        id: true,
        username: true,
        profileName: true,
        referralCodeUsedAt: true,
        createdAt: true,
        referralRewardGranted: true,
      },
      orderBy: [{ referralCodeUsedAt: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    }),
    prisma.user.groupBy({
      by: ['referredById'],
      where: {
        referredById: { not: null },
      },
      _count: { id: true },
      orderBy: [{ _count: { id: 'desc' } }],
    }),
    prisma.user.groupBy({
      by: ['referredById'],
      where: {
        referredById: { not: null },
        referralRewardGranted: true,
      },
      _count: { id: true },
    }),
  ]);

  const convertedMap = new Map<string, number>();
  for (const row of groupedConverted) {
    if (row.referredById) {
      convertedMap.set(row.referredById, row._count.id);
    }
  }

  const referrerIds = groupedAll
    .map((g) => g.referredById)
    .filter((id): id is string => Boolean(id));

  const referrerUsers =
    referrerIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: referrerIds } },
          select: {
            id: true,
            username: true,
            profileName: true,
            avatarUrl: true,
          },
        })
      : [];

  const referrerMap = new Map(referrerUsers.map((u) => [u.id, u]));

  const fullLeaderboard: ReferralLeaderboardEntryDTO[] = groupedAll
    .map((g) => {
      if (!g.referredById) return null;
      const u = referrerMap.get(g.referredById);
      if (!u) return null;
      return {
        userId: u.id,
        rank: 0,
        profileName: u.profileName || 'ตัวแทนพรีเมียม',
        displayUsername: isAdmin ? u.username : maskUsername(u.username),
        avatarUrl: u.avatarUrl || null,
        referralCount: g._count.id,
        convertedCount: convertedMap.get(u.id) || 0,
      };
    })
    .filter((item): item is ReferralLeaderboardEntryDTO => item !== null)
    .sort((a, b) => {
      if (b.referralCount !== a.referralCount) return b.referralCount - a.referralCount;
      return b.convertedCount - a.convertedCount;
    })
    .map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));

  const myLeaderboardEntry =
    fullLeaderboard.find((entry) => entry.userId === userRecord.id) || null;
  const myReferralCount = myLeaderboardEntry?.referralCount || 0;
  const myConvertedCount = myLeaderboardEntry?.convertedCount || 0;

  const earnedMilestones = Math.floor(myReferralCount / MILESTONE_STEP);
  const claimedMilestones = userRecord.referralMilestoneClaimed || 0;
  const claimableMilestones = Math.max(0, earnedMilestones - claimedMilestones);
  const nextMilestoneTarget = (earnedMilestones + 1) * MILESTONE_STEP;
  const currentBucket = myReferralCount % MILESTONE_STEP;
  const progressToNextMilestone =
    claimableMilestones > 0 ? 100 : Math.min(100, Math.round((currentBucket / MILESTONE_STEP) * 100));

  let canApplyCode = true;
  let cannotApplyReason: string | null = null;
  if (isAdmin) {
    canApplyCode = false;
    cannotApplyReason = 'บัญชีผู้ดูแลระบบไม่สามารถกรอกรหัสเชิญเพื่อนได้';
  } else if (userRecord.referredById) {
    canApplyCode = false;
    cannotApplyReason = 'บัญชีนี้ใช้รหัสเชิญเพื่อนไปแล้ว (ใช้ได้ 1 ครั้งต่อบัญชี)';
  } else if (myOrderCount > 0) {
    canApplyCode = false;
    cannotApplyReason = 'สิทธิ์นี้จำกัดเฉพาะสมาชิกใหม่ที่ยังไม่เคยสั่งซื้อสินค้าเท่านั้น';
  }

  return {
    myReferralCode,
    myReferralCount,
    myConvertedCount,
    milestoneStep: MILESTONE_STEP,
    milestoneRewardCredit: MILESTONE_REWARD_CREDIT,
    newUserBonusCredit: NEW_USER_BONUS_CREDIT,
    earnedMilestones,
    claimedMilestones,
    claimableMilestones,
    nextMilestoneTarget,
    progressToNextMilestone,
    myReferredBy: userRecord.referredBy
      ? {
          profileName: userRecord.referredBy.profileName || 'ตัวแทนพรีเมียม',
          displayUsername: isAdmin
            ? userRecord.referredBy.username
            : maskUsername(userRecord.referredBy.username),
          usedAt: (userRecord.referralCodeUsedAt || new Date()).toISOString(),
          rewardGranted: userRecord.referralRewardGranted,
          rewardGrantedAt: userRecord.referralRewardGrantedAt
            ? userRecord.referralRewardGrantedAt.toISOString()
            : null,
        }
      : null,
    canApplyCode,
    cannotApplyReason,
    myOrderCount,
    myReferredFriends: myFriends.map((f) => ({
      id: f.id,
      profileName: f.profileName || 'ตัวแทนใหม่',
      displayUsername: isAdmin ? f.username : maskUsername(f.username),
      usedAt: (f.referralCodeUsedAt || f.createdAt).toISOString(),
      firstOrderCompleted: f.referralRewardGranted,
    })),
    leaderboard: fullLeaderboard.slice(0, 30),
    myLeaderboardEntry,
    isAdmin,
  };
}

export async function applyReferralCodeAction(rawCode: string): Promise<{
  success: boolean;
  error?: string;
  referrerName?: string;
}> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อนกรอกรหัสเชิญเพื่อน' };
  }

  if (sessionUser.role === 'ADMIN') {
    return { success: false, error: 'บัญชีผู้ดูแลระบบไม่สามารถกรอกรหัสเชิญเพื่อนได้' };
  }

  const code = (rawCode || '').trim().toUpperCase();
  if (!code || code.length < 4) {
    return { success: false, error: 'กรุณากรอกรหัสเชิญเพื่อนให้ถูกต้อง' };
  }

  try {
    const [me, orderCount, referrer] = await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { id: true, username: true, referredById: true },
      }),
      prisma.order.count({ where: { userId: sessionUser.id } }),
      prisma.user.findUnique({
        where: { referralCode: code },
        select: { id: true, username: true, profileName: true, referredById: true },
      }),
    ]);

    if (!me) {
      return { success: false, error: 'ไม่พบข้อมูลบัญชีผู้ใช้' };
    }

    if (me.referredById) {
      return { success: false, error: 'คุณเคยใช้รหัสเชิญเพื่อนไปแล้ว (ใช้ได้ 1 ครั้งต่อบัญชี)' };
    }

    if (orderCount > 0) {
      return {
        success: false,
        error: 'สิทธิ์นี้สำหรับสมาชิกใหม่ที่ยังไม่เคยสั่งซื้อสินค้าเท่านั้น',
      };
    }

    if (!referrer) {
      return { success: false, error: 'ไม่พบรหัสเชิญเพื่อนนี้ กรุณาตรวจสอบอีกครั้ง' };
    }

    if (referrer.id === me.id) {
      return { success: false, error: 'ไม่สามารถใช้รหัสเชิญของตัวเองได้' };
    }

    if (referrer.referredById === me.id) {
      return { success: false, error: 'ไม่สามารถใช้รหัสเชิญไขว้กันได้' };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.user.updateMany({
        where: { id: me.id, referredById: null },
        data: {
          referredById: referrer.id,
          referralCodeUsedAt: new Date(),
        },
      });
      if (res.count === 0) return false;

      await tx.auditLog.create({
        data: {
          userId: me.id,
          action: 'REFERRAL_CODE_APPLY',
          details: `@${me.username} กรอกรหัสเชิญเพื่อน ${code} ของ @${referrer.username}`,
        },
      });
      return true;
    });

    if (!updated) {
      return { success: false, error: 'คุณเคยใช้รหัสเชิญเพื่อนไปแล้ว' };
    }

    invalidateUserCache(me.id);
    revalidatePath('/referral');
    return {
      success: true,
      referrerName: referrer.profileName || maskUsername(referrer.username),
    };
  } catch (err) {
    console.error('applyReferralCodeAction error:', err);
    return { success: false, error: 'เกิดข้อผิดพลาดในการบันทึกรหัสเชิญเพื่อน' };
  }
}

export async function claimReferralMilestoneAction(): Promise<{
  success: boolean;
  error?: string;
  creditAmount?: number;
  milestonesClaimed?: number;
  newBalance?: number;
}> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบก่อน' };
  }

  try {
    const lockKey = `REF_MILESTONE:${sessionUser.id}`;

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const [me, totalReferrals] = await Promise.all([
        tx.user.findUnique({
          where: { id: sessionUser.id },
          select: { id: true, username: true, referralMilestoneClaimed: true },
        }),
        tx.user.count({ where: { referredById: sessionUser.id } }),
      ]);

      if (!me) {
        throw new Error('NOT_FOUND');
      }

      const earnedMilestones = Math.floor(totalReferrals / MILESTONE_STEP);
      const claimable = earnedMilestones - (me.referralMilestoneClaimed || 0);

      if (claimable <= 0) {
        throw new Error('NONE_CLAIMABLE');
      }

      const creditAmount = claimable * MILESTONE_REWARD_CREDIT;
      const reachedCount = earnedMilestones * MILESTONE_STEP;

      const updatedUser = await tx.user.update({
        where: { id: me.id },
        data: {
          referralMilestoneClaimed: earnedMilestones,
          creditBalance: { increment: creditAmount },
        },
        select: { creditBalance: true },
      });

      await tx.giftReward.create({
        data: {
          userId: me.id,
          title: `รางวัลเชิญเพื่อนครบ ${reachedCount.toLocaleString()} คน`,
          message: `ขอบคุณที่ช่วยแนะนำตัวแทนใหม่เข้าสู่ร้าน Miki นะคะ ยอดแนะนำสะสมครบ ${reachedCount.toLocaleString()} คน รับรางวัล ${creditAmount} เครดิตเรียบร้อยแล้ว`,
          rewardType: 'CREDIT',
          creditAmount,
          status: 'OPENED',
          openedAt: new Date(),
          createdBy: `REF_MILESTONE:${earnedMilestones}`,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: me.id,
          action: 'REFERRAL_MILESTONE_CLAIM',
          details: `@${me.username} กดรับรางวัลแนะนำเพื่อนครบ ${reachedCount} คน (+${creditAmount} เครดิต)`,
        },
      });

      return {
        creditAmount,
        milestonesClaimed: claimable,
        newBalance: updatedUser.creditBalance,
      };
    });

    invalidateUserCache(sessionUser.id);
    revalidatePath('/referral');
    revalidatePath('/ranking');
    revalidatePath('/');
    revalidatePath('/profile');

    return {
      success: true,
      creditAmount: result.creditAmount,
      milestonesClaimed: result.milestonesClaimed,
      newBalance: result.newBalance,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NONE_CLAIMABLE') {
      return { success: false, error: 'ยังไม่ครบยอดรับรางวัลรอบถัดไป (ทุก ๆ 100 คน)' };
    }
    console.error('claimReferralMilestoneAction error:', err);
    return { success: false, error: 'เกิดข้อผิดพลาดในการกดรับรางวัล' };
  }
}
