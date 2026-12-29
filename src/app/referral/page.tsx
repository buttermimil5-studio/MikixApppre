import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getStoreSettingCached } from '@/lib/storeCache';
import { getReferralPageDataAction } from '@/lib/actions/referralActions';
import { Navbar } from '@/components/Navbar';
import { ReferralClient } from './ReferralClient';

export default async function ReferralPage({
  searchParams,
}: {
  searchParams?: Promise<{ code?: string; tab?: string }>;
}) {
  const [user, storeSetting, resolvedSearch] = await Promise.all([
    getCurrentUser(),
    getStoreSettingCached(),
    searchParams ? searchParams : Promise.resolve({} as { code?: string; tab?: string }),
  ]);

  if (!user) {
    const codeSuffix = resolvedSearch?.code
      ? `?code=${encodeURIComponent(resolvedSearch.code)}`
      : '';
    redirect(`/login?redirect=${encodeURIComponent(`/referral${codeSuffix}`)}`);
  }

  const data = await getReferralPageDataAction();
  if (!data) {
    redirect('/login?redirect=/referral');
  }

  const initialTab: 'enter' | 'mycode' | 'leaderboard' =
    resolvedSearch?.tab === 'leaderboard'
      ? 'leaderboard'
      : resolvedSearch?.tab === 'mycode'
        ? 'mycode'
        : resolvedSearch?.code
          ? 'enter'
          : data.canApplyCode
            ? 'enter'
            : 'mycode';

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col">
      <Navbar initialUser={user} storeSetting={storeSetting} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <ReferralClient
          initialData={data}
          initialTab={initialTab}
          initialCode={resolvedSearch?.code || ''}
        />
      </main>
    </div>
  );
}
