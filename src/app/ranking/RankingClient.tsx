'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  RANK_TIERS,
  RankTier,
  getRankProgress,
} from '@/lib/ranking';
import type { RankedAgentEntry } from '@/lib/rankingData';
import { AvatarWithFrame } from '@/components/AvatarWithFrame';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Clock,
  Cookie,
  Croissant,
  ChefHat,
  Crown,
  Flame,
  Trophy,
  Users,
  Wheat,
  Check,
  Sparkles,
} from 'lucide-react';

interface RankingClientProps {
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
  topEntries: RankedAgentEntry[];
  currentUser: {
    id: string;
    profileName: string;
    username: string;
    avatarUrl: string | null;
    role: string;
  };
  myRank: number | null;
  myOrderCount: number;
  myIsInTop10: boolean;
}

function FallbackRankIcon({ level, className }: { level: number; className?: string }) {
  switch (level) {
    case 1:
      return <Cookie className={className} />;
    case 2:
      return <Wheat className={className} />;
    case 3:
      return <ChefHat className={className} />;
    case 4:
      return <Croissant className={className} />;
    case 5:
      return <Flame className={className} />;
    case 6:
      return <Crown className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

function RankBadgeImage({
  tier,
  sizeClass = 'w-16 h-16',
  iconClass = 'w-7 h-7',
}: {
  tier: RankTier;
  sizeClass?: string;
  iconClass?: string;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border-2 ${tier.bgClass} ${tier.borderClass} ${tier.textClass} ${sizeClass}`}
    >
      {!imgError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tier.imagePath}
          alt={tier.name}
          className="w-full h-full object-contain p-1.5 select-none"
          onError={() => setImgError(true)}
        />
      ) : (
        <FallbackRankIcon level={tier.level} className={iconClass} />
      )}
    </div>
  );
}

function CompactRankPill({ orderCount }: { orderCount: number }) {
  const { currentTier } = getRankProgress(orderCount);
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${currentTier.badgeClass}`}
    >
      {!imgError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentTier.imagePath}
          alt=""
          className="w-3.5 h-3.5 object-contain flex-shrink-0"
          onError={() => setImgError(true)}
        />
      ) : (
        <FallbackRankIcon level={currentTier.level} className="w-3 h-3 flex-shrink-0" />
      )}
      <span>{currentTier.shortName}</span>
    </span>
  );
}

export function RankingClient({
  quarter,
  totalAgents,
  activeAgentsCount,
  top10Limit,
  topEntries,
  currentUser,
  myRank,
  myOrderCount,
  myIsInTop10,
}: RankingClientProps) {
  const [step, setStep] = useState<'ranks' | 'leaderboard'>('ranks');
  const activeNodeRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = currentUser.role === 'ADMIN';
  const progress = getRankProgress(myOrderCount);

  // Auto-scroll current rank into view on mobile
  useEffect(() => {
    if (step === 'ranks' && activeNodeRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const node = activeNodeRef.current;
      if (container.scrollWidth > container.clientWidth) {
        const targetLeft = node.offsetLeft - container.clientWidth / 2 + node.clientWidth / 2;
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  }, [step]);

  const firstPlace = topEntries.find((e) => e.rank === 1) || null;
  const secondPlace = topEntries.find((e) => e.rank === 2) || null;
  const thirdPlace = topEntries.find((e) => e.rank === 3) || null;
  const restEntries = topEntries.filter((e) => e.rank >= 4);

  const renderPodiumCircle = (
    entry: RankedAgentEntry | null,
    position: 1 | 2 | 3
  ) => {
    const isFirst = position === 1;
    const isSecond = position === 2;
    const isMe = entry?.userId === currentUser.id;

    const sizeClass = isFirst
      ? 'w-28 h-28 sm:w-36 sm:h-36'
      : 'w-22 h-22 sm:w-28 sm:h-28';

    const borderStyle = isFirst
      ? 'border-[4px] border-[#F2CF66] shadow-[0_10px_28px_rgba(245,158,11,0.28)]'
      : isSecond
        ? 'border-[3.5px] border-[#CBD5E1] shadow-[0_8px_22px_rgba(148,163,184,0.25)]'
        : 'border-[3.5px] border-[#E0A98A] shadow-[0_8px_22px_rgba(197,134,100,0.25)]';

    const badgeColor = isFirst
      ? 'bg-gradient-to-br from-[#FDE047] to-[#D97706] text-[#4E342E] border-white'
      : isSecond
        ? 'bg-gradient-to-br from-[#F1F5F9] to-[#94A3B8] text-[#334155] border-white'
        : 'bg-gradient-to-br from-[#FAD3BE] to-[#C27B57] text-white border-white';

    const wrapperLift = isFirst ? 'mb-4 sm:mb-8' : 'mt-6 sm:mt-10';

    return (
      <div
        className={`flex flex-col items-center text-center flex-1 min-w-0 ${wrapperLift}`}
      >
        {/* Top crown for 1st place */}
        <div className="h-7 flex items-end justify-center mb-1">
          {isFirst && (
            <Crown className="w-6 h-6 sm:w-7 sm:h-7 text-[#D97706] drop-shadow-xs" />
          )}
        </div>

        {/* Large circular avatar */}
        <div className="relative">
          {entry ? (
            <div className={`rounded-full overflow-hidden bg-white ${sizeClass} ${borderStyle}`}>
              {entry.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.avatarUrl}
                  alt={entry.profileName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#FFF8F3] text-[#8D6E63] font-black text-2xl sm:text-3xl">
                  {entry.profileName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          ) : (
            <div
              className={`rounded-full border-2 border-dashed border-[#E8DCCF] bg-[#FFFDF5] flex items-center justify-center text-[#BCAAA4] text-xs font-bold ${sizeClass}`}
            >
              ว่างอยู่
            </div>
          )}

          {/* Rank Number Badge */}
          <span
            className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center font-black text-xs sm:text-sm shadow-sm ${badgeColor}`}
          >
            {position}
          </span>
        </div>

        {/* Name, Rank Pill & Orders */}
        <div className="mt-5 w-full px-1 space-y-1">
          {entry ? (
            <>
              <div className="flex items-center justify-center gap-1 min-w-0">
                <p
                  className={`font-black text-[#5D4037] truncate ${
                    isFirst ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                  }`}
                >
                  {entry.profileName}
                </p>
                {isMe && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFB4A2] text-[#4E342E] text-[9px] font-black flex-shrink-0">
                    คุณ
                  </span>
                )}
              </div>
              <div className="flex justify-center">
                <CompactRankPill orderCount={entry.orderCount} />
              </div>
              <p
                className={`font-black ${
                  isFirst ? 'text-[#D97706] text-xs sm:text-sm' : 'text-[#8D6E63] text-[11px] sm:text-xs'
                }`}
              >
                {entry.orderCount.toLocaleString()} ออเดอร์
              </p>
            </>
          ) : (
            <p className="text-[11px] text-[#A1887F] font-medium">รอผู้ท้าชิง</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0EB] border border-[#FFD9CE] text-[#B5654D] text-[11px] font-bold">
            <Trophy className="w-3.5 h-3.5 text-[#E5989B]" />
            <span>
              {quarter.label} • {quarter.thaiRangeLabel}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#5D4037] tracking-tight">
            {step === 'ranks' ? 'เส้นทางแรงค์ตัวแทน' : 'จัดอันดับตัวแทน Top 10%'}
          </h1>
          <p className="text-xs sm:text-sm text-[#8D6E63] font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#E5989B] flex-shrink-0" />
            <span>
              รีแรงค์รอบถัดไป {quarter.nextResetLabel} (เหลืออีก {quarter.daysRemaining} วัน{' '}
              {quarter.hoursRemaining} ชม.)
            </span>
          </p>
        </div>

        {/* Step Indicator Pills */}
        <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#E8DCCF] shadow-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setStep('ranks')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              step === 'ranks'
                ? 'bg-[#FFB4A2] text-[#4E342E] shadow-xs'
                : 'text-[#8D6E63] hover:text-[#5D4037]'
            }`}
          >
            1. แรงค์ของฉัน
          </button>
          <button
            type="button"
            onClick={() => setStep('leaderboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              step === 'leaderboard'
                ? 'bg-[#FFB4A2] text-[#4E342E] shadow-xs'
                : 'text-[#8D6E63] hover:text-[#5D4037]'
            }`}
          >
            2. อันดับ Top 10%
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* STEP 1: HORIZONTAL RANK LADDER + "YOU ARE HERE" + PROGRESS BAR   */}
      {/* ================================================================ */}
      {step === 'ranks' && (
        <div className="space-y-6">
          <div className="miki-card bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-8 shadow-xs">
            {/* Personal Status Summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F5EBE1]">
              <div className="flex items-center gap-3.5">
                <AvatarWithFrame
                  src={currentUser.avatarUrl}
                  alt={currentUser.profileName}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#E5989B]">
                    แรงค์ปัจจุบันของคุณ ({quarter.label})
                  </p>
                  <h2 className="text-lg sm:text-xl font-black text-[#5D4037] truncate">
                    {progress.currentTier.name}
                  </h2>
                  <p className="text-xs text-[#8D6E63] font-medium">
                    {isAdmin
                      ? 'บัญชีผู้ดูแลระบบ (ไม่ถูกนับรวมในการจัดอันดับตัวแทน)'
                      : myRank
                        ? `สะสม ${myOrderCount.toLocaleString()} ออเดอร์ • อันดับที่ ${myRank} จาก ${activeAgentsCount} คนที่มีออเดอร์`
                        : `สะสม ${myOrderCount.toLocaleString()} ออเดอร์ในไตรมาสนี้`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF8F3] border border-[#FFD9CE] text-xs font-bold text-[#5D4037]">
                  <Users className="w-3.5 h-3.5 text-[#E5989B]" />
                  <span>ตัวแทนทั้งหมด {totalAgents.toLocaleString()} คน</span>
                </span>
              </div>
            </div>

            {/* Horizontal Left-to-Right Rank Track */}
            <div
              ref={scrollContainerRef}
              className="overflow-x-auto pb-3 -mx-2 px-2"
            >
              <div className="relative min-w-[680px] sm:min-w-0 pt-2 pb-2">
                {/* Background connecting track line */}
                <div className="absolute left-[8.33%] right-[8.33%] top-[91px] sm:top-[99px] h-1.5 rounded-full bg-[#F5EBE1] z-0">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${progress.currentTier.barGradientClass} transition-all duration-500`}
                    style={{ width: `${progress.overallTrackPercent}%` }}
                  />
                </div>

                {/* 6 Ranks Left -> Right */}
                <div className="relative z-10 grid grid-cols-6 gap-2 sm:gap-3">
                  {RANK_TIERS.map((tier) => {
                    const isCurrent = tier.level === progress.currentTier.level;
                    const isAchieved = tier.level < progress.currentTier.level;

                    return (
                      <div
                        key={tier.id}
                        ref={isCurrent ? activeNodeRef : undefined}
                        className="flex flex-col items-center text-center group"
                      >
                        {/* "You are here" pointer slot */}
                        <div className="h-10 flex flex-col items-center justify-end mb-1.5">
                          {isCurrent && (
                            <div className="flex flex-col items-center">
                              <span className="px-2.5 py-1 rounded-full bg-[#5D4037] text-[#FFFDF7] text-[10px] font-black whitespace-nowrap shadow-md">
                                You are here
                              </span>
                              <ChevronDown className="w-4 h-4 text-[#5D4037] -mt-1" />
                            </div>
                          )}
                        </div>

                        {/* Circular Rank Image / Fallback Icon (fixed-height slot keeps line dead-center) */}
                        <div className="h-20 sm:h-24 flex items-center justify-center">
                          <div className="relative">
                            <div
                              className={`rounded-full p-1 transition-all duration-300 ${
                                isCurrent
                                  ? `ring-4 ${tier.ringClass} bg-white shadow-[0_8px_24px_rgba(255,180,162,0.45)] scale-105`
                                  : isAchieved
                                    ? 'bg-white shadow-xs'
                                    : 'bg-white/60 opacity-60 grayscale-[0.35]'
                              }`}
                            >
                              <RankBadgeImage
                                tier={tier}
                                sizeClass={
                                  isCurrent
                                    ? 'w-16 h-16 sm:w-20 sm:h-20'
                                    : 'w-14 h-14 sm:w-18 sm:h-18'
                                }
                                iconClass={
                                  isCurrent
                                    ? 'w-7 h-7 sm:w-8 sm:h-8'
                                    : 'w-6 h-6 sm:w-7 sm:h-7'
                                }
                              />
                            </div>

                            {/* Checkmark badge for completed tiers */}
                            {isAchieved && (
                              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#4ADE80] border-2 border-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3 text-white stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Rank Name & Order Range underneath */}
                        <div className="mt-3 px-1 space-y-0.5">
                          <p
                            className={`text-[11px] sm:text-xs leading-snug ${
                              isCurrent
                                ? 'font-black text-[#5D4037]'
                                : isAchieved
                                  ? 'font-bold text-[#6D4C41]'
                                  : 'font-semibold text-[#A1887F]'
                            }`}
                          >
                            {tier.name}
                          </p>
                          <p className="text-[10px] font-bold text-[#8D6E63]">
                            {tier.rangeLabel}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Percentage Progress Bar to Next Rank */}
            <div className="p-5 sm:p-6 rounded-3xl bg-[#FFFDF8] border border-[#E8DCCF] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#8D6E63]">
                    {progress.isMaxRank
                      ? 'ความคืบหน้าแรงค์สูงสุด'
                      : `ความคืบหน้าสู่ ${progress.nextTier?.name}`}
                  </p>
                  <p className="text-sm sm:text-base font-black text-[#5D4037]">
                    {progress.isMaxRank
                      ? `ยอดเยี่ยมมาก คุณสะสมครบ ${myOrderCount.toLocaleString()} ออเดอร์แล้ว`
                      : `อีก ${progress.ordersToNext.toLocaleString()} ออเดอร์ จะเลื่อนแรงค์ถัดไป`}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5 self-start sm:self-end">
                  <span className="text-2xl sm:text-3xl font-black text-[#E5989B] leading-none">
                    {progress.progressPercent}%
                  </span>
                  {!progress.isMaxRank && progress.nextTier && (
                    <span className="text-xs font-bold text-[#8D6E63]">
                      ({myOrderCount}/{progress.nextTier.minOrders})
                    </span>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-4 rounded-full bg-[#F5EBE1] border border-[#E8DCCF]/80 overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${progress.currentTier.barGradientClass} transition-all duration-700 ease-out`}
                  style={{ width: `${Math.max(progress.progressPercent, myOrderCount > 0 ? 3 : 0)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-[#8D6E63]">
                <span>{progress.currentTier.shortName}</span>
                <span>
                  {progress.isMaxRank
                    ? 'ระดับสูงสุดของไตรมาส'
                    : progress.nextTier?.shortName}
                </span>
              </div>
            </div>

            {/* Next Button -> Step 2 Leaderboard */}
            <div className="flex flex-col items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('leaderboard');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="miki-btn-primary px-10 py-3.5 text-sm sm:text-base inline-flex items-center gap-2.5 cursor-pointer"
              >
                <span>Next — ดูจัดอันดับ Top 10%</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <p className="text-[11px] text-[#A1887F] font-medium">
                กด Next เพื่อดูอันดับที่ 1–3 และรายชื่อตัวแทน Top 10% ของเว็บ
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* STEP 2: TOP 3 LARGE CIRCLES + TOP 10% ROW LIST                   */}
      {/* ================================================================ */}
      {step === 'leaderboard' && (
        <div className="space-y-5">
          {/* Action bar with Back button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setStep('ranks');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="miki-btn-white px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ย้อนกลับดูแรงค์ของฉัน</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8DCCF] text-xs font-bold text-[#6D4C41]">
              <Users className="w-3.5 h-3.5 text-[#E5989B]" />
              <span>
                Top 10% ของเว็บ (แสดงสูงสุด {top10Limit} อันดับ จากตัวแทน {totalAgents} คน)
              </span>
            </span>
          </div>

          {/* Main Leaderboard Card */}
          <div className="miki-card bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-8 shadow-xs">
            {/* TOP 1, 2, 3 — 3 Large Circles Podium */}
            <div className="rounded-3xl bg-gradient-to-b from-[#FFF8F3] to-[#FFFDF8] border border-[#FFD9CE]/80 px-3 sm:px-8 pt-6 pb-7">
              <div className="text-center mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#FFD9CE] text-[11px] font-black text-[#B5654D]">
                  <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Top 3 ประจำไตรมาส {quarter.label}</span>
                </span>
              </div>

              <div className="flex items-start justify-center gap-2 sm:gap-6 max-w-2xl mx-auto">
                {/* 2nd Place (Left) */}
                {renderPodiumCircle(secondPlace, 2)}
                {/* 1st Place (Center, Largest) */}
                {renderPodiumCircle(firstPlace, 1)}
                {/* 3rd Place (Right) */}
                {renderPodiumCircle(thirdPlace, 3)}
              </div>
            </div>

            {/* Ranks 4, 5, 6 ... up to Top 10% — Row List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm sm:text-base font-black text-[#5D4037]">
                  อันดับถัดมา (Top 10%)
                </h2>
                <span className="text-[11px] font-bold text-[#8D6E63]">
                  {restEntries.length > 0
                    ? `อันดับ 4–${restEntries[restEntries.length - 1].rank}`
                    : 'ยังไม่มีรายการเพิ่มเติม'}
                </span>
              </div>

              {restEntries.length > 0 ? (
                <div className="space-y-2.5">
                  {restEntries.map((entry) => {
                    const isMe = entry.userId === currentUser.id;
                    return (
                      <div
                        key={entry.userId}
                        className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl border transition-all ${
                          isMe
                            ? 'bg-[#FFF8F3] border-[#FFB4A2] shadow-[0_4px_16px_rgba(255,180,162,0.22)]'
                            : 'bg-[#FFFDF8] border-[#E8DCCF] hover:bg-[#FFF8F3]/60'
                        }`}
                      >
                        {/* Rank Number */}
                        <div
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-black text-xs sm:text-sm flex-shrink-0 border ${
                            isMe
                              ? 'bg-[#FFB4A2] text-[#4E342E] border-[#FFA28D]'
                              : 'bg-white text-[#6D4C41] border-[#E8DCCF]'
                          }`}
                        >
                          {entry.rank}
                        </div>

                        {/* Avatar */}
                        <AvatarWithFrame
                          src={entry.avatarUrl}
                          alt={entry.profileName}
                          size="sm"
                        />

                        {/* Name & Rank Pill */}
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-xs sm:text-sm font-black text-[#5D4037] truncate">
                              {entry.profileName}
                            </p>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#FFB4A2] text-[#4E342E] text-[9px] font-black flex-shrink-0">
                                คุณ
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-mono text-[#A1887F]">
                              @{entry.maskedUsername}
                            </span>
                            <CompactRankPill orderCount={entry.orderCount} />
                          </div>
                        </div>

                        {/* Order Count */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm sm:text-base font-black text-[#5D4037] leading-tight">
                            {entry.orderCount.toLocaleString()}
                          </p>
                          <p className="text-[10px] font-bold text-[#8D6E63]">ออเดอร์</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF8] p-6 text-center text-xs text-[#8D6E63] font-medium">
                  {topEntries.length <= 3
                    ? `ตอนนี้มีตัวแทนที่ติดอันดับ Top 10% อยู่ ${topEntries.length} คน มาปั้นยอดเพื่อชิงพื้นที่อันดับต่อไปกันเลย`
                    : 'ยังไม่มีข้อมูลอันดับเพิ่มเติมในไตรมาสนี้'}
                </div>
              )}
            </div>

            {/* Current User Summary Row (only when outside Top 10% and not Admin) */}
            {!isAdmin && !myIsInTop10 && (
              <div className="pt-4 border-t border-[#F5EBE1] space-y-2">
                <p className="text-[11px] font-bold text-[#8D6E63] px-1">
                  ตำแหน่งปัจจุบันของคุณ
                </p>
                <div className="flex items-center gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border border-[#FFB4A2] bg-[#FFF8F3]">
                  <div className="px-2.5 h-8 sm:h-9 rounded-full bg-[#FFB4A2] text-[#4E342E] flex items-center justify-center font-black text-xs flex-shrink-0">
                    {myRank ? `#${myRank}` : '-'}
                  </div>
                  <AvatarWithFrame
                    src={currentUser.avatarUrl}
                    alt={currentUser.profileName}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-black text-[#5D4037] truncate">
                        {currentUser.profileName}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-full bg-[#5D4037] text-white text-[9px] font-bold flex-shrink-0">
                        คุณ
                      </span>
                    </div>
                    <CompactRankPill orderCount={myOrderCount} />
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm sm:text-base font-black text-[#5D4037] leading-tight">
                      {myOrderCount.toLocaleString()}
                    </p>
                    <p className="text-[10px] font-bold text-[#8D6E63]">ออเดอร์</p>
                  </div>
                </div>
              </div>
            )}

            {/* Reset Rules Note */}
            <p className="text-center text-[11px] text-[#A1887F] font-medium pt-2 border-t border-[#F5EBE1]">
              นับเฉพาะออเดอร์ที่สำเร็จภายในไตรมาส (Q1: ม.ค.–มี.ค., Q2: เม.ย.–มิ.ย., Q3: ก.ค.–ก.ย., Q4: ต.ค.–ธ.ค.) ตามเวลาประเทศไทย และรีแรงค์อัตโนมัติทุกต้นไตรมาส
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
