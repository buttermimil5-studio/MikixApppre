import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getStoreSettingCached } from '@/lib/storeCache';
import { getQuarterlyLeaderboardCached } from '@/lib/rankingData';
import { Navbar } from '@/components/Navbar';
import { RankingClient } from './RankingClient';

export default async function RankingPage() {
  const [user, storeSetting, leaderboard] = await Promise.all([
    getCurrentUser(),
    getStoreSettingCached(),
    getQuarterlyLeaderboardCached(),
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

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col">
      <Navbar initialUser={user} storeSetting={storeSetting} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <RankingClient
          quarter={leaderboard.quarter}
          totalAgents={leaderboard.totalAgents}
          activeAgentsCount={leaderboard.activeAgentsCount}
          top10Limit={leaderboard.top10Limit}
          topEntries={topEntries}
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
