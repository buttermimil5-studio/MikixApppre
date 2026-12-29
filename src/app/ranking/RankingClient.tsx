'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  RANK_TIERS,
  RankTier,
  getRankProgress,
} from '@/lib/ranking';
import type { RankedAgentEntry } from '@/lib/rankingData';
import {
  WheatStalkIcon,
  BaguetteIcon,
  CoffeeCupIcon,
  CroissantIcon,
  PeachTartIcon,
  ShokupanIcon,
} from '@/components/BakeryLineIcons';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Users,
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

function BakeryRankIcon({ level, className }: { level: number; className?: string }) {
  switch (level) {
    case 1:
      return <WheatStalkIcon className={className} />;
    case 2:
      return <BaguetteIcon className={className} />;
    case 3:
      return <CoffeeCupIcon className={className} />;
    case 4:
      return <CroissantIcon className={className} />;
    case 5:
      return <PeachTartIcon className={className} />;
    case 6:
      return <ShokupanIcon className={className} />;
    default:
      return <ShokupanIcon className={className} />;
  }
}

function RankBadgeImage({
  tier,
  sizeClass = 'w-16 h-16',
  iconClass = 'w-9 h-9',
  isCurrent = false,
}: {
  tier: RankTier;
  sizeClass?: string;
  iconClass?: string;
  isCurrent?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border ${tier.bgClass} ${
        isCurrent ? `${tier.ringClass} border-2` : tier.borderClass
      } ${sizeClass}`}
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
        <BakeryRankIcon level={tier.level} className={iconClass} />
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
        <BakeryRankIcon level={currentTier.level} className="w-3.5 h-3.5 flex-shrink-0" />
      )}
      <span>{currentTier.shortName}</span>
    </span>
  );
}

function SoftAvatar({
  src,
  name,
  sizeClass,
  bgClass = 'bg-[#FFF5EE]',
  textClass = 'text-[#8D6E63]',
  initialSizeClass = 'text-sm',
}: {
  src: string | null;
  name: string;
  sizeClass: string;
  bgClass?: string;
  textClass?: string;
  initialSizeClass?: string;
}) {
  return (
    <div
      className={`rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 ${bgClass} ${sizeClass}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className={`font-bold select-none ${textClass} ${initialSizeClass}`}>
          {(name || 'M').trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function DaintyRibbonCrown({ className = 'w-6 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 19 L3 7 L11.5 13 L18 4 L24.5 13 L33 7 L31 19 Z"
        fill="#F7E5C4"
        stroke="#B6915E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="3" cy="6.5" r="1.6" fill="#F7E5C4" stroke="#B6915E" strokeWidth="1.2" />
      <circle cx="18" cy="3.5" r="1.8" fill="#FFD9CE" stroke="#B6915E" strokeWidth="1.2" />
      <circle cx="33" cy="6.5" r="1.6" fill="#F7E5C4" stroke="#B6915E" strokeWidth="1.2" />
    </svg>
  );
}

function TinyCatEars({
  fill = '#F7E7DF',
  stroke = '#C59B8C',
  className = 'w-14 h-5',
}: {
  fill?: string;
  stroke?: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 19 L14 3 L26 14"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M56 19 L50 3 L38 14"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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

  const renderPodiumSpot = (
    entry: RankedAgentEntry | null,
    position: 1 | 2 | 3
  ) => {
    const isFirst = position === 1;
    const isSecond = position === 2;
    const isMe = entry?.userId === currentUser.id;

    // Soft matte cafe palette — zero glow, zero neon, zero heavy shadow
    const circleSize = isFirst
      ? 'w-22 h-22 sm:w-28 sm:h-28'
      : 'w-18 h-18 sm:w-22 sm:h-22';

    const outerFrame = isFirst
      ? 'p-1.5 bg-white border border-[#E6CDA3]'
      : isSecond
        ? 'p-1.5 bg-white border border-[#DDD4CA]'
        : 'p-1.5 bg-white border border-[#EBD2C5]';

    const avatarBg = isFirst
      ? 'bg-[#FCF3E3]'
      : isSecond
        ? 'bg-[#F5F1EC]'
        : 'bg-[#FFF0EB]';

    const avatarText = isFirst
      ? 'text-[#9B7A4B]'
      : isSecond
        ? 'text-[#84786E]'
        : 'text-[#B27B69]';

    const pedestalStyle = isFirst
      ? 'bg-[#FFF7EA] border-[#EEDBB8] pt-10 sm:pt-12 pb-5 min-h-[128px] sm:min-h-[144px]'
      : isSecond
        ? 'bg-[#FAF7F3] border-[#E8E0D7] pt-9 sm:pt-10 pb-4 min-h-[108px] sm:min-h-[120px]'
        : 'bg-[#FFF4EE] border-[#F2D9CC] pt-9 sm:pt-10 pb-4 min-h-[98px] sm:min-h-[110px]';

    const badgePillStyle = isFirst
      ? 'bg-[#F7E8CA] text-[#846233] border-[#E6CDA3]'
      : isSecond
        ? 'bg-[#EFEAE4] text-[#6E6259] border-[#DDD4CA]'
        : 'bg-[#FBE5DA] text-[#9A6652] border-[#ECC8B7]';

    const orderTextStyle = isFirst ? 'text-[#8F6B3A]' : 'text-[#8D6E63]';

    return (
      <div className="flex flex-col items-center flex-1 min-w-0 justify-end">
        {/* Subtle ornament above circle */}
        <div className="h-6 flex items-end justify-center mb-0.5">
          {isFirst ? (
            <DaintyRibbonCrown className="w-7 h-5" />
          ) : (
            <TinyCatEars
              className="w-12 h-4"
              fill={isSecond ? '#F4F0EB' : '#FCECE5'}
              stroke={isSecond ? '#C8BEB4' : '#DCB8A8'}
            />
          )}
        </div>

        {/* Clean matte circular avatar overlapping the soft pedestal */}
        <div className="relative z-10 -mb-7 sm:-mb-8">
          <div className={`rounded-full ${outerFrame}`}>
            {entry ? (
              <SoftAvatar
                src={entry.avatarUrl}
                name={entry.profileName}
                sizeClass={circleSize}
                bgClass={avatarBg}
                textClass={avatarText}
                initialSizeClass={isFirst ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}
              />
            ) : (
              <div
                className={`rounded-full border border-dashed border-[#E2D6CA] bg-[#FFFDF9] flex items-center justify-center text-[#BCAAA4] text-[11px] font-medium ${circleSize}`}
              >
                ว่างอยู่
              </div>
            )}
          </div>

          {/* Cute soft rounded rank pill */}
          <span
            className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${badgePillStyle}`}
          >
            No.{position}
          </span>
        </div>

        {/* Soft matte cafe arch pedestal */}
        <div
          className={`w-full rounded-t-[1.75rem] rounded-b-2xl border px-2 sm:px-3 text-center flex flex-col items-center justify-start gap-1 ${pedestalStyle}`}
        >
          {entry ? (
            <>
              <div className="flex items-center justify-center gap-1 max-w-full">
                <p
                  className={`font-bold text-[#5D4037] truncate ${
                    isFirst ? 'text-xs sm:text-sm' : 'text-[11px] sm:text-xs'
                  }`}
                >
                  {entry.profileName}
                </p>
                {isMe && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFE8DF] text-[#9A5B47] border border-[#F3CBC0] text-[9px] font-bold flex-shrink-0">
                    คุณ
                  </span>
                )}
              </div>

              <div className="flex justify-center max-w-full overflow-hidden">
                <CompactRankPill orderCount={entry.orderCount} />
              </div>

              <p className={`text-[11px] sm:text-xs font-bold pt-0.5 ${orderTextStyle}`}>
                {entry.orderCount.toLocaleString()} ออเดอร์
              </p>
            </>
          ) : (
            <p className="text-[11px] text-[#A1887F] font-medium pt-1">รอตัวแทน</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Cozy Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-1">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFDF8] border border-[#E8DCCF] text-[#8D6E63] text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E5989B]" />
            <span>
              {quarter.label} • {quarter.thaiRangeLabel}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#5D4037] tracking-tight">
            {step === 'ranks' ? 'เส้นทางแรงค์ตัวแทน' : 'จัดอันดับตัวแทน Top 10%'}
          </h1>
          <p className="text-xs text-[#8D6E63] font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#BCAAA4] flex-shrink-0" />
            <span>
              รีแรงค์รอบถัดไป {quarter.nextResetLabel} (อีก {quarter.daysRemaining} วัน{' '}
              {quarter.hoursRemaining} ชม.)
            </span>
          </p>
        </div>

        {/* Soft Minimal Segmented Switch */}
        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setStep('ranks')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              step === 'ranks'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            แรงค์ของฉัน
          </button>
          <button
            type="button"
            onClick={() => setStep('leaderboard')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              step === 'leaderboard'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            อันดับ Top 10%
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* STEP 1: COZY LEFT-TO-RIGHT RANK LADDER + PROGRESS BAR            */}
      {/* ================================================================ */}
      {step === 'ranks' && (
        <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-8 relative overflow-hidden">
          {/* Very subtle cafe line-art watermark */}
          <div className="absolute -right-6 -top-4 opacity-[0.1] pointer-events-none">
            <WheatStalkIcon className="w-28 h-28" />
          </div>

          {/* Personal Summary Row */}
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F2E9DF]">
            <div className="flex items-center gap-3.5">
              <div className="p-1 rounded-full bg-white border border-[#E8DCCF]">
                <SoftAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.profileName}
                  sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  initialSizeClass="text-lg"
                />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold text-[#E5989B]">
                  แรงค์ปัจจุบันของคุณ
                </p>
                <h2 className="text-base sm:text-lg font-black text-[#5D4037] truncate">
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

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] border border-[#E8DCCF] text-xs font-medium text-[#8D6E63] self-start sm:self-center whitespace-nowrap">
              <Users className="w-3.5 h-3.5 text-[#BCAAA4]" />
              <span>ตัวแทนทั้งหมด {totalAgents.toLocaleString()} คน</span>
            </span>
          </div>

          {/* Left-to-Right Rank Track */}
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto pb-2 -mx-2 px-2"
          >
            <div className="relative min-w-[680px] sm:min-w-0 pt-2 pb-2">
              {/* Soft thin connecting line centered through circles */}
              <div className="absolute left-[8.33%] right-[8.33%] top-[92px] sm:top-[100px] h-1 rounded-full bg-[#F2E9DF] z-0">
                <div
                  className="h-full rounded-full bg-[#EBB4A3] transition-all duration-500"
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
                      className="flex flex-col items-center text-center"
                    >
                      {/* Cute soft speech-bubble "You are here" marker */}
                      <div className="h-10 flex flex-col items-center justify-end mb-1.5">
                        {isCurrent && (
                          <div className="relative flex flex-col items-center">
                            <span className="px-2.5 py-1 rounded-full bg-[#FFF0EB] text-[#9A5B47] border border-[#F3CBC0] text-[10px] font-bold whitespace-nowrap">
                              You are here
                            </span>
                            <span className="w-2 h-2 bg-[#FFF0EB] border-r border-b border-[#F3CBC0] rotate-45 -mt-1" />
                          </div>
                        )}
                      </div>

                      {/* Fixed-height circle slot keeps connecting line centered */}
                      <div className="h-20 sm:h-24 flex items-center justify-center">
                        <div className="relative">
                          <div
                            className={`rounded-full p-1 transition-all duration-200 bg-white ${
                              isCurrent
                                ? 'border border-[#F0CFC4]'
                                : isAchieved
                                  ? 'border border-[#EFE6DC]'
                                  : 'border border-transparent opacity-60'
                            }`}
                          >
                            <RankBadgeImage
                              tier={tier}
                              isCurrent={isCurrent}
                              sizeClass={
                                isCurrent
                                  ? 'w-16 h-16 sm:w-20 sm:h-20'
                                  : 'w-14 h-14 sm:w-18 sm:h-18'
                              }
                              iconClass={
                                isCurrent
                                  ? 'w-10 h-10 sm:w-12 sm:h-12'
                                  : 'w-8 h-8 sm:w-10 sm:h-10'
                              }
                            />
                          </div>

                          {/* Soft muted sage checkmark for completed ranks */}
                          {isAchieved && (
                            <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#D9E7DC] border-2 border-white flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#557A5E] stroke-[2.5]" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Rank Name & Range */}
                      <div className="mt-2.5 px-1 space-y-0.5">
                        <p
                          className={`text-[11px] sm:text-xs leading-snug ${
                            isCurrent
                              ? 'font-bold text-[#5D4037]'
                              : isAchieved
                                ? 'font-semibold text-[#7A5E52]'
                                : 'font-medium text-[#A69288]'
                          }`}
                        >
                          {tier.name}
                        </p>
                        <p className="text-[10px] font-medium text-[#9A8479]">
                          {tier.rangeLabel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Minimal Cafe Progress Bar */}
          <div className="p-5 sm:p-6 rounded-[1.5rem] bg-[#FFFDF8] border border-[#E8DCCF] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold text-[#9A8479]">
                  {progress.isMaxRank
                    ? 'ระดับสูงสุดประจำไตรมาส'
                    : `ก้าวต่อไป: ${progress.nextTier?.name}`}
                </p>
                <p className="text-sm sm:text-base font-bold text-[#5D4037]">
                  {progress.isMaxRank
                    ? `สะสมครบ ${myOrderCount.toLocaleString()} ออเดอร์แล้ว เก่งมากเลย`
                    : `อีก ${progress.ordersToNext.toLocaleString()} ออเดอร์ จะเลื่อนเป็นแรงค์ถัดไป`}
                </p>
              </div>

              <div className="flex items-baseline gap-1.5 self-start sm:self-end">
                <span className="text-2xl font-black text-[#D98B7C] leading-none">
                  {progress.progressPercent}%
                </span>
                {!progress.isMaxRank && progress.nextTier && (
                  <span className="text-xs font-medium text-[#9A8479]">
                    ({myOrderCount}/{progress.nextTier.minOrders})
                  </span>
                )}
              </div>
            </div>

            {/* Slender flat matte bar */}
            <div className="w-full h-3 rounded-full bg-[#F2E9DF] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  progress.isMaxRank ? 'bg-[#D9BA84]' : 'bg-[#F2B5A5]'
                }`}
                style={{ width: `${Math.max(progress.progressPercent, myOrderCount > 0 ? 3 : 0)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium text-[#9A8479]">
              <span>{progress.currentTier.shortName}</span>
              <span>
                {progress.isMaxRank
                  ? 'สูงสุดแล้ว'
                  : progress.nextTier?.shortName}
              </span>
            </div>
          </div>

          {/* Soft Minimal Next Button */}
          <div className="flex flex-col items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('leaderboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-8 py-3 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] text-[#4E342E] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Next — ดูจัดอันดับ Top 10%</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-[11px] text-[#A69288]">
              กด Next เพื่อดู Top 3 และรายชื่อตัวแทน Top 10% ของร้าน
            </p>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* STEP 2: CUTE MINIMAL CAFE TOP 3 + SOFT ROW LIST                  */}
      {/* ================================================================ */}
      {step === 'leaderboard' && (
        <div className="space-y-5">
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <button
              type="button"
              onClick={() => {
                setStep('ranks');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#FFF8F3] border border-[#E8DCCF] text-xs font-bold text-[#6D4C41] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ย้อนกลับ</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] border border-[#E8DCCF] text-xs font-medium text-[#8D6E63]">
              <Users className="w-3.5 h-3.5 text-[#BCAAA4]" />
              <span>
                แสดงสูงสุด {top10Limit} อันดับแรก (Top 10% จาก {totalAgents} คน)
              </span>
            </span>
          </div>

          {/* Cute Cozy Top 3 Arch Podium Card */}
          <div className="relative bg-white border border-[#E8DCCF] rounded-[2rem] px-3 sm:px-8 pt-6 pb-6 overflow-hidden">
            {/* Delicate line-art bakery corner watermarks */}
            <div className="absolute left-3 top-2 opacity-[0.14] pointer-events-none">
              <WheatStalkIcon className="w-16 h-16 sm:w-20 sm:h-20" />
            </div>
            <div className="absolute right-3 top-3 opacity-[0.14] pointer-events-none">
              <CroissantIcon className="w-14 h-14 sm:w-18 sm:h-18" />
            </div>

            <div className="relative text-center mb-5 space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF6F1] border border-[#F5DDD3] text-[11px] font-bold text-[#9A6652]">
                <span>Top 3 ประจำไตรมาส {quarter.label}</span>
              </span>
            </div>

            <div className="relative flex items-end justify-center gap-2 sm:gap-5 max-w-2xl mx-auto">
              {renderPodiumSpot(secondPlace, 2)}
              {renderPodiumSpot(firstPlace, 1)}
              {renderPodiumSpot(thirdPlace, 3)}
            </div>
          </div>

          {/* Ranks 4..Top 10% Soft Cafe List */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-[#F2E9DF]">
              <h2 className="text-sm font-bold text-[#5D4037]">
                อันดับถัดมา (Top 10%)
              </h2>
              <span className="text-[11px] font-medium text-[#9A8479]">
                {restEntries.length > 0
                  ? `อันดับ 4–${restEntries[restEntries.length - 1].rank}`
                  : 'ยังไม่มีรายการเพิ่มเติม'}
              </span>
            </div>

            {restEntries.length > 0 ? (
              <div className="space-y-2">
                {restEntries.map((entry) => {
                  const isMe = entry.userId === currentUser.id;
                  return (
                    <div
                      key={entry.userId}
                      className={`flex items-center gap-3 sm:gap-4 px-3.5 py-3 rounded-2xl border transition-colors ${
                        isMe
                          ? 'bg-[#FFF5F0] border-[#F0C8BC]'
                          : 'bg-[#FFFDF9] border-[#EFE6DC] hover:bg-[#FAF6F0]'
                      }`}
                    >
                      {/* Clean flat rank number */}
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 border ${
                          isMe
                            ? 'bg-[#FFE8DF] text-[#9A5B47] border-[#F0C8BC]'
                            : 'bg-white text-[#8D6E63] border-[#E8DCCF]'
                        }`}
                      >
                        {entry.rank}
                      </div>

                      <SoftAvatar
                        src={entry.avatarUrl}
                        name={entry.profileName}
                        sizeClass="w-10 h-10 border border-[#E8DCCF]"
                        initialSizeClass="text-sm"
                      />

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#5D4037] truncate">
                            {entry.profileName}
                          </p>
                          {isMe && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#FFE8DF] text-[#9A5B47] border border-[#F3CBC0] text-[9px] font-bold flex-shrink-0">
                              คุณ
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono text-[#A69288]">
                            @{entry.maskedUsername}
                          </span>
                          <CompactRankPill orderCount={entry.orderCount} />
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-[#5D4037] leading-tight">
                          {entry.orderCount.toLocaleString()}
                        </p>
                        <p className="text-[10px] font-medium text-[#9A8479]">ออเดอร์</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-6 text-center text-xs text-[#9A8479] font-medium">
                {topEntries.length <= 3
                  ? `ตอนนี้มีตัวแทนติดอันดับ Top 10% อยู่ ${topEntries.length} คน มาปั้นยอดเพื่อขึ้นอันดับต่อไปกันเลย`
                  : 'ยังไม่มีข้อมูลอันดับเพิ่มเติมในไตรมาสนี้'}
              </div>
            )}

            {/* Current User Summary Row (only when outside Top 10% and not Admin) */}
            {!isAdmin && !myIsInTop10 && (
              <div className="pt-4 border-t border-[#F2E9DF] space-y-2">
                <p className="text-[11px] font-bold text-[#9A8479] px-1">
                  ตำแหน่งของคุณตอนนี้
                </p>
                <div className="flex items-center gap-3 sm:gap-4 px-3.5 py-3 rounded-2xl border border-[#F0C8BC] bg-[#FFF5F0]">
                  <div className="px-2.5 h-8 rounded-full bg-[#FFE8DF] border border-[#F0C8BC] text-[#9A5B47] flex items-center justify-center font-bold text-xs flex-shrink-0">
                    {myRank ? `#${myRank}` : '-'}
                  </div>
                  <SoftAvatar
                    src={currentUser.avatarUrl}
                    name={currentUser.profileName}
                    sizeClass="w-10 h-10 border border-[#E8DCCF]"
                    initialSizeClass="text-sm"
                  />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-bold text-[#5D4037] truncate">
                        {currentUser.profileName}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-full bg-white text-[#9A5B47] border border-[#F0C8BC] text-[9px] font-bold flex-shrink-0">
                        คุณ
                      </span>
                    </div>
                    <CompactRankPill orderCount={myOrderCount} />
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-[#5D4037] leading-tight">
                      {myOrderCount.toLocaleString()}
                    </p>
                    <p className="text-[10px] font-medium text-[#9A8479]">ออเดอร์</p>
                  </div>
                </div>
              </div>
            )}

            <p className="text-center text-[11px] text-[#A69288] font-medium pt-3 border-t border-[#F2E9DF]">
              นับเฉพาะออเดอร์ที่สำเร็จภายในไตรมาส (Q1: ม.ค.–มี.ค., Q2: เม.ย.–มิ.ย., Q3: ก.ค.–ก.ย., Q4: ต.ค.–ธ.ค.) ตามเวลาประเทศไทย และรีแรงค์อัตโนมัติทุกต้นไตรมาส
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
