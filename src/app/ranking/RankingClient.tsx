'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  RANK_TIERS,
  RankTier,
  getRankProgress,
} from '@/lib/ranking';
import type { RankedAgentEntry } from '@/lib/rankingData';
import {
  getUserBadgeShelfAction,
  claimQuestBadgeAction,
  type EarnedBadgeDTO,
  type QuestProgressDTO,
} from '@/lib/actions/badgeActions';
import {
  claimRankRewardAction,
  type OpenedGiftKeepsakeDTO,
  type RankRewardStatusDTO,
} from '@/lib/actions/giftActions';
import {
  getQuestTypeLabel,
  getQuestUnit,
} from '@/lib/badges';
import { BadgeShelf, BadgeIconArtwork } from '@/components/BadgeShelf';
import { CozyGiftBoxSvg, CafeConfettiBurst } from '@/components/GiftBoxModal';
import { playGiftOpenSound } from '@/lib/soundEffects';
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
  X,
  Eye,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Gift,
} from 'lucide-react';

interface RankingClientProps {
  initialStep?: 'ranks' | 'leaderboard' | 'shelf';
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
  badgeCounts: Record<string, number>;
  initialMyBadges: EarnedBadgeDTO[];
  initialMyQuests: QuestProgressDTO[];
  initialMyOpenedGifts: OpenedGiftKeepsakeDTO[];
  initialRankRewardStatus: RankRewardStatusDTO;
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
        <img
          src={src}
          alt={name}
          draggable={false}
          className={`w-full h-full ${
            src.startsWith('/avatars/') ? 'object-contain p-0.5' : 'object-cover'
          }`}
        />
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
  initialStep = 'ranks',
  quarter,
  totalAgents,
  activeAgentsCount,
  top10Limit,
  topEntries,
  badgeCounts: initialBadgeCounts,
  initialMyBadges,
  initialMyQuests,
  initialMyOpenedGifts,
  initialRankRewardStatus,
  currentUser,
  myRank,
  myOrderCount,
  myIsInTop10,
}: RankingClientProps) {
  const router = useRouter();
  const [step, setStep] = useState<'ranks' | 'leaderboard' | 'shelf'>(initialStep);
  const [myBadges, setMyBadges] = useState<EarnedBadgeDTO[]>(initialMyBadges);
  const [myQuests, setMyQuests] = useState<QuestProgressDTO[]>(initialMyQuests);
  const [openedGifts, setOpenedGifts] = useState<OpenedGiftKeepsakeDTO[]>(initialMyOpenedGifts);
  const [claimedRankLevels, setClaimedRankLevels] = useState<number[]>(
    initialRankRewardStatus.claimedLevels
  );
  const [claimingRankLevel, setClaimingRankLevel] = useState<number | null>(null);
  const [rankRewardNotice, setRankRewardNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [badgeCounts, setBadgeCounts] = useState<Record<string, number>>(initialBadgeCounts);
  const [claimingQuestId, setClaimingQuestId] = useState<string | null>(null);
  const [questNotice, setQuestNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedGift, setSelectedGift] = useState<OpenedGiftKeepsakeDTO | null>(null);
  const [giftBurstKey, setGiftBurstKey] = useState(0);

  // Peek at another Top 10% agent's 3-tier badge shelf modal
  const [peekAgent, setPeekAgent] = useState<RankedAgentEntry | null>(null);
  const [peekLoading, setPeekLoading] = useState(false);
  const [peekBadges, setPeekBadges] = useState<EarnedBadgeDTO[]>([]);
  const [peekError, setPeekError] = useState<string | null>(null);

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

  const handleOpenPeekShelf = async (entry: RankedAgentEntry) => {
    setPeekAgent(entry);
    setPeekLoading(true);
    setPeekError(null);
    setPeekBadges([]);

    try {
      const res = await getUserBadgeShelfAction(entry.userId);
      if (res.success) {
        setPeekBadges(res.badges);
      } else {
        setPeekError(res.error || 'ไม่สามารถเปิดชั้นวางได้');
      }
    } catch {
      setPeekError('เกิดข้อผิดพลาดในการโหลดชั้นเหรียญตรา');
    } finally {
      setPeekLoading(false);
    }
  };

  const handleClaimQuest = async (questId: string) => {
    setClaimingQuestId(questId);
    setQuestNotice(null);
    try {
      const res = await claimQuestBadgeAction(questId);
      if (res.success && res.badge) {
        const newBadge = res.badge;
        setMyBadges((prev) =>
          prev.some((b) => b.badgeId === newBadge.badgeId) ? prev : [newBadge, ...prev]
        );
        setMyQuests((prev) =>
          prev.map((q) =>
            q.rewardBadge.id === newBadge.badgeId
              ? { ...q, claimed: true, canClaim: false }
              : q
          )
        );
        setBadgeCounts((prev) => ({
          ...prev,
          [currentUser.id]: (prev[currentUser.id] || 0) + 1,
        }));
        setQuestNotice({
          type: 'success',
          text: `รับเหรียญ "${newBadge.name}" ขึ้นชั้นวางเรียบร้อยแล้ว`,
        });
      } else {
        setQuestNotice({
          type: 'error',
          text: res.error || 'ไม่สามารถรับเหรียญได้ในขณะนี้',
        });
      }
    } catch {
      setQuestNotice({
        type: 'error',
        text: 'เกิดข้อผิดพลาดในการรับเหรียญ',
      });
    } finally {
      setClaimingQuestId(null);
    }
  };

  const formatThaiGiftDate = (iso: string, withTime = false) => {
    try {
      return new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const getGiftTypeMeta = (rewardType: OpenedGiftKeepsakeDTO['rewardType']) => {
    if (rewardType === 'CREDIT') {
      return {
        label: 'เครดิต',
        pillClass: 'bg-[#FAF2E1] border-[#E4CDA2] text-[#8F6E3D]',
      };
    }
    if (rewardType === 'APP_PRODUCT') {
      return {
        label: 'แอพในร้าน',
        pillClass: 'bg-[#EEF5F0] border-[#CFE0D4] text-[#4B6B58]',
      };
    }
    return {
      label: 'ของขวัญพิเศษ',
      pillClass: 'bg-[#FFF0EB] border-[#F3CBC0] text-[#9A5B47]',
    };
  };

  const getGiftSummaryLine = (gift: OpenedGiftKeepsakeDTO) => {
    if (gift.rewardType === 'CREDIT') {
      return `+${gift.creditAmount.toLocaleString()} เครดิต`;
    }
    if (gift.rewardType === 'APP_PRODUCT') {
      return gift.productName || 'สินค้าจากทางร้าน';
    }
    return gift.itemName || 'ของขวัญพิเศษจากทางร้าน';
  };

  const handleClaimRankReward = async (tier: RankTier) => {
    setClaimingRankLevel(tier.level);
    setRankRewardNotice(null);
    try {
      const res = await claimRankRewardAction(tier.level);
      if (res.success && res.gift) {
        playGiftOpenSound();
        setClaimedRankLevels((prev) =>
          prev.includes(tier.level) ? prev : [...prev, tier.level]
        );
        setOpenedGifts((prev) => [res.gift!, ...prev]);
        setSelectedGift(res.gift);
        setGiftBurstKey((prev) => prev + 1);
        setRankRewardNotice({
          type: 'success',
          text: `รับของขวัญเลื่อนแรงค์ "${tier.shortName}" +${tier.rewardCredit} เครดิตเรียบร้อยแล้ว`,
        });
        router.refresh();
      } else {
        setRankRewardNotice({
          type: 'error',
          text: res.error || 'ไม่สามารถรับของขวัญได้ในขณะนี้',
        });
      }
    } catch {
      setRankRewardNotice({
        type: 'error',
        text: 'เกิดข้อผิดพลาดในการรับของขวัญเลื่อนแรงค์',
      });
    } finally {
      setClaimingRankLevel(null);
    }
  };

  const rewardTiers = RANK_TIERS.filter((t) => t.rewardCredit > 0);
  const claimableRankCount =
    !isAdmin && initialRankRewardStatus.isProgramActive
      ? rewardTiers.filter(
          (t) => myOrderCount >= t.minOrders && !claimedRankLevels.includes(t.level)
        ).length
      : 0;

  const claimableCount = myQuests.filter((q) => q.canClaim).length;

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
    const bCount = entry ? badgeCounts[entry.userId] || 0 : 0;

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
      ? 'bg-[#FFF7EA] border-[#EEDBB8] pt-10 sm:pt-12 pb-4 min-h-[140px] sm:min-h-[158px]'
      : isSecond
        ? 'bg-[#FAF7F3] border-[#E8E0D7] pt-9 sm:pt-10 pb-4 min-h-[120px] sm:min-h-[136px]'
        : 'bg-[#FFF4EE] border-[#F2D9CC] pt-9 sm:pt-10 pb-4 min-h-[112px] sm:min-h-[126px]';

    const badgePillStyle = isFirst
      ? 'bg-[#F7E8CA] text-[#846233] border-[#E6CDA3]'
      : isSecond
        ? 'bg-[#EFEAE4] text-[#6E6259] border-[#DDD4CA]'
        : 'bg-[#FBE5DA] text-[#9A6652] border-[#ECC8B7]';

    const orderTextStyle = isFirst ? 'text-[#8F6B3A]' : 'text-[#8D6E63]';

    const content = (
      <>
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

        <div className="relative z-10 -mb-7 sm:-mb-8">
          <div className={`rounded-full transition-transform duration-150 ${entry ? 'group-hover:-translate-y-0.5' : ''} ${outerFrame}`}>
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

          <span
            className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${badgePillStyle}`}
          >
            No.{position}
          </span>
        </div>

        <div
          className={`w-full rounded-t-[1.75rem] rounded-b-2xl border px-2 sm:px-3 text-center flex flex-col items-center justify-start gap-1 transition-colors ${
            entry ? 'group-hover:border-[#DFBFA8]' : ''
          } ${pedestalStyle}`}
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

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 border border-[#E8DCCF] text-[9px] sm:text-[10px] font-medium text-[#8D6E63] mt-0.5">
                <Eye className="w-2.5 h-2.5" />
                <span>{bCount > 0 ? `${bCount} เหรียญ` : 'ส่องชั้นวาง'}</span>
              </span>
            </>
          ) : (
            <p className="text-[11px] text-[#A1887F] font-medium pt-1">รอตัวแทน</p>
          )}
        </div>
      </>
    );

    if (!entry) {
      return (
        <div className="flex flex-col items-center flex-1 min-w-0 justify-end">
          {content}
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleOpenPeekShelf(entry)}
        className="group flex flex-col items-center flex-1 min-w-0 justify-end cursor-pointer focus:outline-none text-left"
        title={`กดดูชั้นเหรียญตราของ ${entry.profileName}`}
      >
        {content}
      </button>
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
            {step === 'ranks'
              ? 'เส้นทางของมาสเตอร์เชฟเหมียว'
              : step === 'leaderboard'
                ? 'อันดับ Top 10%'
                : 'ชั้นสะสมเหรียญตรา'}
          </h1>
          <p className="text-xs text-[#8D6E63] font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#BCAAA4] flex-shrink-0" />
            <span>
              รีแรงค์รอบถัดไป {quarter.nextResetLabel} (อีก {quarter.daysRemaining} วัน{' '}
              {quarter.hoursRemaining} ชม.)
            </span>
          </p>
        </div>

        {/* Soft Minimal 3-Tab Switch */}
        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF] self-start sm:self-auto overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setStep('ranks')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              step === 'ranks'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            <span>แรงค์ของฉัน</span>
            {claimableRankCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#E5989B] text-white text-[9px] font-bold">
                {claimableRankCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setStep('leaderboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              step === 'leaderboard'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            Top 10%
          </button>
          <button
            type="button"
            onClick={() => setStep('shelf')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              step === 'shelf'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            <span>ชั้นเหรียญตรา</span>
            {claimableCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#E5989B] text-white text-[9px] font-bold">
                {claimableCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* STEP 1: COZY LEFT-TO-RIGHT RANK LADDER + PROGRESS BAR            */}
      {/* ================================================================ */}
      {step === 'ranks' && (
        <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-8 relative overflow-hidden">
          <div className="absolute -right-6 -top-4 opacity-[0.1] pointer-events-none">
            <WheatStalkIcon className="w-28 h-28" />
          </div>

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
              <div className="absolute left-[8.33%] right-[8.33%] top-[92px] sm:top-[100px] h-1 rounded-full bg-[#F2E9DF] z-0">
                <div
                  className="h-full rounded-full bg-[#EBB4A3] transition-all duration-500"
                  style={{ width: `${progress.overallTrackPercent}%` }}
                />
              </div>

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

                          {isAchieved && (
                            <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#D9E7DC] border-2 border-white flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#557A5E] stroke-[2.5]" />
                            </span>
                          )}
                        </div>
                      </div>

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
                        {tier.rewardCredit > 0 && (
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded-full border text-[9px] font-bold ${
                              claimedRankLevels.includes(tier.level)
                                ? 'bg-[#E5EFE8] border-[#CFE0D4] text-[#4B6B58]'
                                : 'bg-[#FFF3ED] border-[#F3CBC0] text-[#9A5B47]'
                            }`}
                          >
                            {claimedRankLevels.includes(tier.level)
                              ? `รับแล้ว +${tier.rewardCredit} ฿`
                              : `+${tier.rewardCredit} เครดิต`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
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
              <span>{progress.isMaxRank ? 'สูงสุดแล้ว' : progress.nextTier?.shortName}</span>
            </div>
          </div>

          {/* Rank-Up Credit Gift Rewards Card */}
          <div className="p-5 sm:p-6 rounded-[1.5rem] bg-[#FFFDF9] border border-[#E8DCCF] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#F2E9DF]">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#C98A7A] flex-shrink-0" />
                  <h3 className="text-sm sm:text-base font-bold text-[#5D4037]">
                    ของขวัญเครดิตเมื่อเลื่อนแรงค์
                  </h3>
                </div>
                <p className="text-[11px] text-[#9A8479]">
                  รับได้เฉพาะภายในไตรมาสปัจจุบัน ({quarter.label}) • ไม่สามารถกดรับย้อนหลังได้
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[10px] font-bold text-[#8F6E3D] whitespace-nowrap">
                รวมสูงสุด 100 เครดิต / ไตรมาส
              </span>
            </div>

            {!initialRankRewardStatus.isProgramActive && (
              <div className="px-4 py-2.5 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] text-xs font-medium text-[#7D6659]">
                เริ่มกดรับของขวัญเครดิตจากการเลื่อนแรงค์ได้ตั้งแต่วันที่{' '}
                <span className="font-bold text-[#5D4037]">
                  {initialRankRewardStatus.startsAtLabel} (Q1 2027)
                </span>{' '}
                เป็นต้นไป (ไม่สามารถรับย้อนหลังได้)
              </div>
            )}

            {rankRewardNotice && (
              <div
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
                  rankRewardNotice.type === 'success'
                    ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
                    : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
                }`}
              >
                {rankRewardNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{rankRewardNotice.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {rewardTiers.map((tier) => {
                const isClaimed = claimedRankLevels.includes(tier.level);
                const isUnlocked = myOrderCount >= tier.minOrders;
                const canClaim =
                  !isAdmin &&
                  initialRankRewardStatus.isProgramActive &&
                  isUnlocked &&
                  !isClaimed;
                const ordersLeft = Math.max(0, tier.minOrders - myOrderCount);

                return (
                  <div
                    key={tier.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 text-center ${
                      isClaimed
                        ? 'bg-[#F5F8F6] border-[#CFE0D4]'
                        : canClaim
                          ? 'bg-[#FFF5F0] border-[#EDC2B4]'
                          : 'bg-white border-[#EFE6DC]'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-[#9A8479]">
                        ครบ {tier.minOrders} ออเดอร์
                      </p>
                      <p className="text-xs font-bold text-[#5D4037] leading-snug">
                        {tier.shortName}
                      </p>
                      <p className="text-base font-black text-[#9A5B47]">
                        +{tier.rewardCredit} เครดิต
                      </p>
                    </div>

                    <div>
                      {isClaimed ? (
                        <span className="w-full py-1.5 px-2.5 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[10px] font-bold inline-flex items-center justify-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>รับแล้ว</span>
                        </span>
                      ) : !initialRankRewardStatus.isProgramActive ? (
                        <span className="w-full py-1.5 px-2.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[#9A8479] text-[10px] font-bold inline-flex items-center justify-center">
                          เริ่ม {initialRankRewardStatus.startsAtLabel}
                        </span>
                      ) : isAdmin ? (
                        <span className="w-full py-1.5 px-2.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[#9A8479] text-[10px] font-bold inline-flex items-center justify-center">
                          สำหรับตัวแทน
                        </span>
                      ) : canClaim ? (
                        <button
                          type="button"
                          disabled={claimingRankLevel === tier.level}
                          onClick={() => handleClaimRankReward(tier)}
                          className="w-full py-1.5 px-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#E9B5A4] text-[#8A5040] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Gift className="w-3 h-3" />
                          <span>
                            {claimingRankLevel === tier.level ? 'กำลังรับ...' : 'รับของขวัญ'}
                          </span>
                        </button>
                      ) : (
                        <span className="w-full py-1.5 px-2.5 rounded-full bg-[#FAF8F5] border border-[#EFE6DC] text-[#9A8479] text-[10px] font-medium inline-flex items-center justify-center">
                          อีก {ordersLeft.toLocaleString()} ออเดอร์
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('shelf');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 rounded-full bg-[#FFFDF8] hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>ดูชั้นเหรียญตรา ({myBadges.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('leaderboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE5DC] border border-[#EDC2B4] text-[#8A5040] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>ดูอันดับ Top 10%</span>
              <ArrowRight className="w-4 h-4 text-[#B6715C]" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* STEP 2: CUTE MINIMAL CAFE TOP 3 + SOFT ROW LIST (CLICK TO PEEK)  */}
      {/* ================================================================ */}
      {step === 'leaderboard' && (
        <div className="space-y-5">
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
              <Eye className="w-3.5 h-3.5 text-[#BCAAA4]" />
              <span>แตะที่รายชื่อเพื่อส่องชั้นวางเหรียญตราของ Top 10%</span>
            </span>
          </div>

          {/* Top 3 Arch Podium */}
          <div className="relative bg-white border border-[#E8DCCF] rounded-[2rem] px-3 sm:px-8 pt-6 pb-6 overflow-hidden">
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

          {/* Ranks 4..Top 10% */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 border-b border-[#F2E9DF]">
              <h2 className="text-sm font-bold text-[#5D4037]">
                อันดับถัดมา (Top 10% จาก {totalAgents} คน)
              </h2>
              <span className="text-[11px] font-medium text-[#9A8479]">
                {restEntries.length > 0
                  ? `อันดับ 4–${restEntries[restEntries.length - 1].rank} (สูงสุด ${top10Limit} คน)`
                  : 'ยังไม่มีรายการเพิ่มเติม'}
              </span>
            </div>

            {restEntries.length > 0 ? (
              <div className="space-y-2">
                {restEntries.map((entry) => {
                  const isMe = entry.userId === currentUser.id;
                  const bCount = badgeCounts[entry.userId] || 0;
                  return (
                    <button
                      type="button"
                      key={entry.userId}
                      onClick={() => handleOpenPeekShelf(entry)}
                      className={`w-full text-left flex items-center gap-3 sm:gap-4 px-3.5 py-3 rounded-2xl border transition-colors cursor-pointer ${
                        isMe
                          ? 'bg-[#FFF5F0] border-[#F0C8BC] hover:bg-[#FFEFE8]'
                          : 'bg-[#FFFDF9] border-[#EFE6DC] hover:bg-[#FAF6F0]'
                      }`}
                    >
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
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white border border-[#E8DCCF] text-[9px] font-medium text-[#8D6E63]">
                            <Eye className="w-2.5 h-2.5" />
                            <span>{bCount > 0 ? `${bCount} เหรียญ` : 'ดูชั้นวาง'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-[#5D4037] leading-tight">
                          {entry.orderCount.toLocaleString()}
                        </p>
                        <p className="text-[10px] font-medium text-[#9A8479]">ออเดอร์</p>
                      </div>
                    </button>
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

      {/* ================================================================ */}
      {/* STEP 3: MY 3-TIER BADGE SHELF + QUESTS                           */}
      {/* ================================================================ */}
      {step === 'shelf' && (
        <div className="space-y-5">
          {/* My 3-tier cafe display shelf */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#F2E9DF]">
              <div className="p-1 rounded-full bg-white border border-[#E8DCCF]">
                <SoftAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.profileName}
                  sizeClass="w-12 h-12"
                  initialSizeClass="text-base"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#E5989B]">ตู้โชว์ประจำตัว</p>
                <h2 className="text-base sm:text-lg font-black text-[#5D4037] truncate">
                  {currentUser.profileName}
                </h2>
              </div>
            </div>

            <BadgeShelf
              badges={myBadges}
              title="ชั้นวางเหรียญตรา"
              subtitle="แตะที่เหรียญแต่ละอันเพื่อดูรายละเอียดและวันที่ได้รับ"
              slotsPerShelf={4}
              minShelves={3}
            />
          </div>

          {/* Quests list */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2E9DF]">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#5D4037]">
                  เควสรับเหรียญตรา
                </h2>
                <p className="text-[11px] text-[#9A8479]">
                  ทำเงื่อนไขครบแล้วกดรับเหรียญขึ้นชั้นวางได้ทันที
                </p>
              </div>
              {claimableCount > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#FFF0EB] border border-[#F3CBC0] text-[11px] font-bold text-[#9A5B47]">
                  พร้อมรับ {claimableCount} เหรียญ
                </span>
              )}
            </div>

            {questNotice && (
              <div
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
                  questNotice.type === 'success'
                    ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
                    : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
                }`}
              >
                {questNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{questNotice.text}</span>
              </div>
            )}

            {myQuests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-6 text-center text-xs text-[#9A8479]">
                ยังไม่มีเควสเปิดอยู่ในขณะนี้ รอติดตามเควสใหม่จากทางร้านได้เลย
              </div>
            ) : (
              <div className="space-y-3">
                {myQuests.map((q) => {
                  const unit = getQuestUnit(q.type);
                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        q.claimed
                          ? 'bg-[#FAF8F5] border-[#E8DCCF]'
                          : q.canClaim
                            ? 'bg-[#FFF7F3] border-[#F0C8BC]'
                            : 'bg-[#FFFDF9] border-[#EFE6DC]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-full bg-white border border-[#E8DCCF] flex items-center justify-center p-1.5 flex-shrink-0">
                          <BadgeIconArtwork
                            iconKey={q.rewardBadge.iconKey}
                            imageUrl={q.rewardBadge.imageUrl}
                            alt={q.rewardBadge.name}
                            className="w-full h-full"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-xs sm:text-sm font-bold text-[#5D4037]">
                              {q.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DCCF] text-[9px] font-bold text-[#8D6E63]">
                              {q.effectiveSeasonLabel}
                            </span>
                          </div>
                          {q.description && (
                            <p className="text-[11px] text-[#8D6E63]">{q.description}</p>
                          )}
                          <p className="text-[10px] text-[#9A8479] font-medium">
                            รางวัล: {q.rewardBadge.name} • {getQuestTypeLabel(q.type)}
                          </p>
                        </div>

                        <div className="flex-shrink-0 self-center">
                          {q.claimed ? (
                            <span className="px-3 py-1.5 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                              <Check className="w-3 h-3" />
                              <span>ได้รับแล้ว</span>
                            </span>
                          ) : q.canClaim ? (
                            <button
                              type="button"
                              disabled={claimingQuestId === q.id}
                              onClick={() => handleClaimQuest(q.id)}
                              className="px-4 py-1.5 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] disabled:opacity-60 text-[#4E342E] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              {claimingQuestId === q.id ? 'กำลังรับ...' : 'รับเหรียญ'}
                            </button>
                          ) : q.type === 'MANUAL' ? (
                            <span className="px-3 py-1.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[#9A8479] text-[10px] font-bold whitespace-nowrap">
                              แอดมินแจกเอง
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-[#8D6E63] whitespace-nowrap">
                              {q.percent}%
                            </span>
                          )}
                        </div>
                      </div>

                      {q.type !== 'MANUAL' && (
                        <div className="space-y-1">
                          <div className="w-full h-2 rounded-full bg-[#F2E9DF] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                q.claimed ? 'bg-[#B9D1C0]' : 'bg-[#F2B5A5]'
                              }`}
                              style={{ width: `${Math.max(q.percent, q.currentValue > 0 ? 3 : 0)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-medium text-[#9A8479]">
                            <span>
                              {q.currentValue.toLocaleString()} / {q.targetValue.toLocaleString()} {unit}
                            </span>
                            <span>
                              {q.claimed
                                ? 'เก็บเข้าชั้นวางแล้ว'
                                : q.canClaim
                                  ? 'ครบเงื่อนไขแล้ว กดรับได้เลย'
                                  : `เหลืออีก ${Math.max(0, q.targetValue - q.currentValue).toLocaleString()} ${unit}`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Opened Gift Card Keepsake Collection */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2E9DF]">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#5D4037]">
                  การ์ดของขวัญที่สะสม
                </h2>
                <p className="text-[11px] text-[#9A8479]">
                  เก็บไว้เปิดอ่านคำอวยพรและดูของขวัญย้อนหลังได้ตลอด
                </p>
              </div>
              {openedGifts.length > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[11px] font-bold text-[#7D6659]">
                  สะสมแล้ว {openedGifts.length} ใบ
                </span>
              )}
            </div>

            {openedGifts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-6 text-center text-xs text-[#9A8479] leading-relaxed">
                ยังไม่มีการ์ดของขวัญที่เปิดแล้ว เมื่อได้รับและเปิดกล่องของขวัญจากทางร้าน การ์ดจะถูกเก็บสะสมไว้ที่นี่ให้ดูซ้ำได้เสมอ
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {openedGifts.map((gift) => {
                  const typeMeta = getGiftTypeMeta(gift.rewardType);
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => {
                        setGiftBurstKey(0);
                        setSelectedGift(gift);
                      }}
                      className="group rounded-2xl border border-[#EFE3D7] hover:border-[#E5C8B8] bg-[#FFFDF8] hover:bg-[#FFF8F2] p-4 text-left flex flex-col gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-12 h-12 rounded-full bg-white border border-[#E8DCCF] flex items-center justify-center p-1 flex-shrink-0">
                          <CozyGiftBoxSvg opened={true} className="w-10 h-10" />
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${typeMeta.pillClass}`}
                        >
                          {typeMeta.label}
                        </span>
                      </div>

                      <div className="space-y-1 flex-1 min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-[#5D4037] line-clamp-1">
                          {gift.title}
                        </h3>
                        {gift.message ? (
                          <p className="text-[11px] text-[#8D6E63] line-clamp-2 leading-relaxed">
                            {gift.message}
                          </p>
                        ) : (
                          <p className="text-[11px] text-[#B09B90]">
                            ของขวัญจากทางร้าน
                          </p>
                        )}
                        <p className="text-[11px] font-bold text-[#9A5B47] pt-0.5 truncate">
                          {getGiftSummaryLine(gift)}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#F2E9DF] flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-[#9A8479] font-medium">
                          {formatThaiGiftDate(gift.openedAt)}
                        </span>
                        <span className="text-[#8D6E63] group-hover:text-[#5D4037] font-bold inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          <span>เปิดอ่านการ์ด</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PEEK AT A TOP 10% AGENT'S 3-TIER BADGE SHELF              */}
      {/* ================================================================ */}
      {peekAgent && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs"
          onClick={() => setPeekAgent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] overflow-hidden max-h-[88vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#FAF4EC] border-b border-[#E8DCCF] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-0.5 rounded-full bg-white border border-[#E8DCCF]">
                  <SoftAvatar
                    src={peekAgent.avatarUrl}
                    name={peekAgent.profileName}
                    sizeClass="w-11 h-11"
                    initialSizeClass="text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DCCF] text-[10px] font-bold text-[#8D6E63]">
                      No.{peekAgent.rank}
                    </span>
                    <p className="text-sm font-black text-[#5D4037] truncate">
                      {peekAgent.profileName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] font-mono text-[#9A8479]">
                      @{peekAgent.maskedUsername}
                    </span>
                    <CompactRankPill orderCount={peekAgent.orderCount} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPeekAgent(null)}
                className="p-1.5 rounded-full text-[#8D6E63] hover:bg-white transition-colors cursor-pointer flex-shrink-0"
                aria-label="ปิด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto">
              {peekLoading ? (
                <div className="py-12 text-center text-xs text-[#9A8479]">
                  กำลังเปิดชั้นเหรียญตรา...
                </div>
              ) : peekError ? (
                <div className="py-10 text-center text-xs text-[#A44D3D]">
                  {peekError}
                </div>
              ) : (
                <BadgeShelf
                  badges={peekBadges}
                  title={`ชั้นสะสมเหรียญตราของ ${peekAgent.profileName}`}
                  subtitle={`${peekAgent.orderCount.toLocaleString()} ออเดอร์ในไตรมาส ${quarter.label}`}
                  emptyText="ตัวแทนคนนี้ยังไม่มีเหรียญตราบนชั้นวาง"
                  slotsPerShelf={4}
                  minShelves={3}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: RE-VIEW OPENED GIFT KEEPSAKE CARD (PORTALED TO BODY)      */}
      {/* ================================================================ */}
      {selectedGift &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs overflow-y-auto"
            onClick={() => setSelectedGift(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] p-3 relative"
            >
              <div className="relative rounded-[1.5rem] border border-[#F0E3D5] bg-[#FFFDF8] px-6 sm:px-7 py-7 text-center space-y-4 overflow-hidden">
                <CafeConfettiBurst burstKey={giftBurstKey} />
                <div className="absolute -left-3 -top-2 opacity-[0.14] pointer-events-none">
                  <WheatStalkIcon className="w-16 h-16" />
                </div>
                <div className="absolute -right-3 -bottom-2 opacity-[0.12] pointer-events-none">
                  <CroissantIcon className="w-16 h-16" />
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedGift(null)}
                  className="absolute right-3 top-3 p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] transition-colors cursor-pointer z-10"
                  aria-label="ปิด"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="relative z-10 flex flex-col items-center gap-2">
                  <CozyGiftBoxSvg opened={true} className="w-24 h-24" />
                  <span
                    className={`px-3 py-0.5 rounded-full border text-[10px] font-bold ${
                      getGiftTypeMeta(selectedGift.rewardType).pillClass
                    }`}
                  >
                    การ์ดของขวัญที่สะสม • {getGiftTypeMeta(selectedGift.rewardType).label}
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-[#5D4037] leading-snug pt-0.5">
                    {selectedGift.title}
                  </h2>
                  {selectedGift.message && (
                    <>
                      <div className="w-10 h-0.5 rounded-full bg-[#EBD9C8] my-0.5" />
                      <p className="text-xs sm:text-sm text-[#6D4C41] leading-relaxed whitespace-pre-line max-w-xs">
                        {selectedGift.message}
                      </p>
                    </>
                  )}
                </div>

                {selectedGift.rewardType === 'CREDIT' && (
                  <div className="relative z-10 p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-1">
                    <p className="text-[11px] font-bold text-[#9A8479]">ของขวัญที่ได้รับ</p>
                    <p className="text-2xl font-black text-[#5D4037]">
                      +{selectedGift.creditAmount.toLocaleString()} เครดิต
                    </p>
                    <p className="text-[11px] text-[#7D6659]">
                      เติมเข้ากระเป๋าอัตโนมัติเรียบร้อยแล้ว
                    </p>
                  </div>
                )}

                {selectedGift.rewardType === 'APP_PRODUCT' && (
                  <div className="relative z-10 p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-2.5">
                    <div>
                      <p className="text-[10px] font-bold text-[#9A8479]">ของขวัญที่ได้รับ</p>
                      <p className="text-base font-black text-[#5D4037]">
                        {selectedGift.productName || 'สินค้าจากทางร้าน'}
                      </p>
                      {selectedGift.orderNumber && (
                        <p className="text-[11px] font-mono text-[#8D6E63] mt-0.5">
                          {selectedGift.orderNumber}
                        </p>
                      )}
                    </div>
                    <Link
                      href="/orders"
                      className="w-full py-2.5 px-4 rounded-full bg-[#EEF5F0] hover:bg-[#E1ECE4] border border-[#CFE0D4] text-[#4B6B58] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>ดูข้อมูลเข้าใช้งานในประวัติการซื้อ</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}

                {selectedGift.rewardType === 'CONTACT_ITEM' && (
                  <div className="relative z-10 p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-3">
                    <div>
                      <p className="text-[10px] font-bold text-[#9A8479]">ของขวัญที่ได้รับ</p>
                      <p className="text-base font-black text-[#5D4037]">
                        {selectedGift.itemName || 'ของขวัญพิเศษจากทางร้าน'}
                      </p>
                    </div>
                    {selectedGift.contactNote && (
                      <p className="text-[11px] text-[#7D6659] leading-relaxed">
                        {selectedGift.contactNote}
                      </p>
                    )}
                    {selectedGift.contactUrl && (
                      <a
                        href={selectedGift.contactUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>กดทักมารับของขวัญ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                <div className="relative z-10 pt-1 space-y-2.5">
                  <p className="text-[10px] text-[#9A8479] font-medium">
                    เปิดกล่องเมื่อ {formatThaiGiftDate(selectedGift.openedAt, true)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedGift(null)}
                    className="w-full py-2 rounded-full border border-[#E8DCCF] bg-white hover:bg-[#FAF4EC] text-xs font-bold text-[#6D4C41] transition-colors cursor-pointer"
                  >
                    ปิดการ์ด
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
