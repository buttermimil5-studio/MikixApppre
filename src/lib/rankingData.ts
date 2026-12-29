import prisma from './prisma';
import { getThailandQuarterInfo, maskUsername } from './ranking';

export interface RankedAgentEntry {
  userId: string;
  rank: number;
  profileName: string;
  maskedUsername: string;
  avatarUrl: string | null;
  orderCount: number;
}

export interface QuarterlyLeaderboardData {
  quarter: {
    label: string;
    thaiRangeLabel: string;
    nextResetLabel: string;
    daysRemaining: number;
    hoursRemaining: number;
  };
  totalAgents: number;
  activeAgentsCount: number;
  top10Limit: number;
  entries: RankedAgentEntry[]; // All ranked agents (sorted desc)
}

interface RankingCache {
  key: string; // e.g. "Q4 2026"
  data: QuarterlyLeaderboardData;
  timestamp: number;
}

const globalRankingCache = global as unknown as {
  __mikiRankingCache?: RankingCache;
};

const RANKING_CACHE_TTL_MS = 60 * 1000;

export function invalidateRankingCache() {
  delete globalRankingCache.__mikiRankingCache;
}

export async function getQuarterlyLeaderboardCached(
  forceRefresh = false
): Promise<QuarterlyLeaderboardData> {
  const quarterInfo = getThailandQuarterInfo();
  const now = Date.now();

  if (
    !forceRefresh &&
    globalRankingCache.__mikiRankingCache &&
    globalRankingCache.__mikiRankingCache.key === quarterInfo.label &&
    now - globalRankingCache.__mikiRankingCache.timestamp < RANKING_CACHE_TTL_MS
  ) {
    return globalRankingCache.__mikiRankingCache.data;
  }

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
          gte: quarterInfo.startDate,
          lte: quarterInfo.endDate,
        },
        status: { in: ['ACTIVE', 'EXPIRED'] },
        user: {
          role: { not: 'ADMIN' },
          username: { not: 'guest_retail' },
        },
      },
      _count: { id: true },
      _sum: { amountPaid: true },
      orderBy: [
        { _count: { id: 'desc' } },
        { _sum: { amountPaid: 'desc' } },
      ],
    }),
  ]);

  const userIds = rawGroups.map((g) => g.userId);
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: {
            id: true,
            username: true,
            profileName: true,
            avatarUrl: true,
          },
        })
      : [];

  const userMap = new Map(users.map((u) => [u.id, u]));

  const entries: RankedAgentEntry[] = rawGroups
    .map((group, idx) => {
      const u = userMap.get(group.userId);
      if (!u) return null;
      return {
        userId: group.userId,
        rank: idx + 1,
        profileName: u.profileName || 'ตัวแทนพรีเมียม',
        maskedUsername: maskUsername(u.username),
        avatarUrl: u.avatarUrl || null,
        orderCount: group._count.id,
      };
    })
    .filter((entry): entry is RankedAgentEntry => entry !== null);

  // Re-index ranks cleanly after filtering
  const normalizedEntries = entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));

  const top10Limit = Math.max(3, Math.ceil(totalAgents * 0.1));

  const data: QuarterlyLeaderboardData = {
    quarter: {
      label: quarterInfo.label,
      thaiRangeLabel: quarterInfo.thaiRangeLabel,
      nextResetLabel: quarterInfo.nextResetLabel,
      daysRemaining: quarterInfo.daysRemaining,
      hoursRemaining: quarterInfo.hoursRemaining,
    },
    totalAgents,
    activeAgentsCount: normalizedEntries.length,
    top10Limit,
    entries: normalizedEntries,
  };

  globalRankingCache.__mikiRankingCache = {
    key: quarterInfo.label,
    data,
    timestamp: now,
  };

  return data;
}
