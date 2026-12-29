import React from 'react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { getStoreSettingCached } from '@/lib/storeCache';
import { getQuarterlyLeaderboardCached } from '@/lib/rankingData';
import { getMyBadgesAndQuestsAction } from '@/lib/actions/badgeActions';
import {
  getMyOpenedGiftsAction,
  getMyRankRewardStatusAction,
} from '@/lib/actions/giftActions';
import { Navbar } from '@/components/Navbar';
import { RankingClient } from './RankingClient';

export default async function RankingPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const [user, storeSetting, leaderboard, resolvedSearch] = await Promise.all([
    getCurrentUser(),
    getStoreSettingCached(),
    getQuarterlyLeaderboardCached(),
    searchParams ? searchParams : Promise.resolve({} as { tab?: string }),
  ]);

  if (!user) {
    redirect('/login?redirect=/ranking');
  }

  const isAdmin = user.role === 'ADMIN';
  const myEntry = !isAdmin
    ? leaderboard.entries.find((entry) => entry.userId === user.id) || null
    : null;

  const topEntries = leaderboard.entries.slice(0, leaderboard.top10Limit);
  const myIsInTop10 = myEntry ? myEntry.rank <= leaderboard.top10Limit : false;

  const topUserIds = topEntries.map((e) => e.userId);

  const [myShelfData, badgeCountGroups, myOpenedGifts, rankRewardStatus] = await Promise.all([
    getMyBadgesAndQuestsAction().catch(() => ({
      success: true as const,
      badges: [],
      quests: [],
    })),
    topUserIds.length > 0
      ? prisma.userBadge
          .groupBy({
            by: ['userId'],
            where: { userId: { in: topUserIds } },
            _count: { id: true },
          })
          .catch(() => [])
      : Promise.resolve([]),
    getMyOpenedGiftsAction().catch(() => []),
    getMyRankRewardStatusAction().catch(() => ({
      quarterLabel: leaderboard.quarter.label,
      isProgramActive: false,
      startsAtLabel: '1 ม.ค. 2570',
      claimedLevels: [] as number[],
    })),
  ]);

  const badgeCounts: Record<string, number> = {};
  for (const row of badgeCountGroups) {
    badgeCounts[row.userId] = row._count.id;
  }

  const tabParam = resolvedSearch?.tab;
  const initialStep: 'ranks' | 'leaderboard' | 'shelf' =
    tabParam === 'shelf'
      ? 'shelf'
      : tabParam === 'leaderboard'
        ? 'leaderboard'
        : 'ranks';

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col">
      <Navbar initialUser={user} storeSetting={storeSetting} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <RankingClient
          initialStep={initialStep}
          quarter={leaderboard.quarter}
          totalAgents={leaderboard.totalAgents}
          activeAgentsCount={leaderboard.activeAgentsCount}
          top10Limit={leaderboard.top10Limit}
          topEntries={topEntries}
          badgeCounts={badgeCounts}
          initialMyBadges={myShelfData.badges}
          initialMyQuests={myShelfData.quests}
          initialMyOpenedGifts={myOpenedGifts}
          initialRankRewardStatus={rankRewardStatus}
          currentUser={{
            id: user.id,
            profileName: user.profileName || user.username,
            username: user.username,
            avatarUrl: user.avatarUrl || null,
            role: user.role,
          }}
          myRank={myEntry?.rank ?? null}
          myOrderCount={myEntry?.orderCount ?? 0}
          myIsInTop10={myIsInTop10}
        />
      </main>
    </div>
  );
}
