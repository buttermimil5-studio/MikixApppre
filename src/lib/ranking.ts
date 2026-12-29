export interface RankTier {
  level: number;
  id: string;
  name: string;
  shortName: string;
  minOrders: number;
  maxOrders: number | null; // null = no upper limit
  rangeLabel: string;
  rewardCredit: number; // Credit gift unlocked on reaching this rank within the active quarter
  imagePath: string;
  description: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  ringClass: string;
  barGradientClass: string;
  badgeClass: string;
}

/**
 * Rank-up credit rewards launch on 1 Jan 2027 00:00 Asia/Bangkok (Q1 2027).
 * Unclaimed rewards from past quarters cannot be claimed retroactively.
 */
export const RANK_REWARD_START_ISO = '2026-12-31T17:00:00.000Z';
export const RANK_REWARD_START_LABEL = '1 ม.ค. 2570';

export function isRankRewardActive(now: Date = new Date()): boolean {
  return now.getTime() >= new Date(RANK_REWARD_START_ISO).getTime();
}

export const RANK_TIERS: RankTier[] = [
  {
    level: 1,
    id: 'taster',
    name: 'ระดับลูกแมวชิมขนม',
    shortName: 'ลูกแมวชิมขนม',
    minOrders: 0,
    maxOrders: 9,
    rangeLabel: '0–9 ออเดอร์',
    rewardCredit: 0,
    imagePath: '/ranks/rank-1.png',
    description: 'จุดเริ่มต้นของทุกตัวแทนเมื่อเปิดไตรมาสใหม่',
    bgClass: 'bg-[#FAF6F0]',
    textClass: 'text-[#8D6E63]',
    borderClass: 'border-[#E8DCCF]',
    ringClass: 'border-[#D7C4B2]',
    barGradientClass: 'bg-[#D7C4B2]',
    badgeClass: 'bg-[#FAF6F0] text-[#7D6659] border-[#E8DCCF]',
  },
  {
    level: 2,
    id: 'kneader',
    name: 'ระดับแมวนวดแป้ง',
    shortName: 'แมวนวดแป้ง',
    minOrders: 10,
    maxOrders: 49,
    rangeLabel: '10–49 ออเดอร์',
    rewardCredit: 5,
    imagePath: '/ranks/rank-2.png',
    description: 'เริ่มปั้นออเดอร์ได้สม่ำเสมอ',
    bgClass: 'bg-[#F6EFE6]',
    textClass: 'text-[#7C5C49]',
    borderClass: 'border-[#DECDBB]',
    ringClass: 'border-[#CEB69E]',
    barGradientClass: 'bg-[#CEB69E]',
    badgeClass: 'bg-[#F6EFE6] text-[#735645] border-[#DECDBB]',
  },
  {
    level: 3,
    id: 'sous_chef',
    name: 'ระดับแมวผู้ช่วยเชฟ',
    shortName: 'แมวผู้ช่วยเชฟ',
    minOrders: 50,
    maxOrders: 99,
    rangeLabel: '50–99 ออเดอร์',
    rewardCredit: 10,
    imagePath: '/ranks/rank-3.png',
    description: 'มือขวาประจำร้าน ช่วยปั้นยอดขายอย่างต่อเนื่อง',
    bgClass: 'bg-[#FFF3ED]',
    textClass: 'text-[#B6715C]',
    borderClass: 'border-[#F5CFC3]',
    ringClass: 'border-[#EBB4A3]',
    barGradientClass: 'bg-[#EBB4A3]',
    badgeClass: 'bg-[#FFF3ED] text-[#A4614C] border-[#F5CFC3]',
  },
  {
    level: 4,
    id: 'baker',
    name: 'ระดับแมวเชฟขนมปัง',
    shortName: 'แมวเชฟขนมปัง',
    minOrders: 100,
    maxOrders: 199,
    rangeLabel: '100–199 ออเดอร์',
    rewardCredit: 15,
    imagePath: '/ranks/rank-4.png',
    description: 'ตัวแทนสายขยัน ออกออเดอร์คล่องมือ',
    bgClass: 'bg-[#FCF4E6]',
    textClass: 'text-[#9B7242]',
    borderClass: 'border-[#EBD6B4]',
    ringClass: 'border-[#DCC093]',
    barGradientClass: 'bg-[#DFC092]',
    badgeClass: 'bg-[#FCF4E6] text-[#8A6336] border-[#EBD6B4]',
  },
  {
    level: 5,
    id: 'oven_head',
    name: 'ระดับหัวหน้าเตาอบ',
    shortName: 'หัวหน้าเตาอบ',
    minOrders: 200,
    maxOrders: 399,
    rangeLabel: '200–399 ออเดอร์',
    rewardCredit: 20,
    imagePath: '/ranks/rank-5.png',
    description: 'ตัวท็อปประจำเตาอบ ยอดขายแรงสม่ำเสมอ',
    bgClass: 'bg-[#FDF1F2]',
    textClass: 'text-[#AC6B77]',
    borderClass: 'border-[#EED0D5]',
    ringClass: 'border-[#E3B4BC]',
    barGradientClass: 'bg-[#E4B3BB]',
    badgeClass: 'bg-[#FDF1F2] text-[#9A5B67] border-[#EED0D5]',
  },
  {
    level: 6,
    id: 'golden_master',
    name: 'ระดับมาสเตอร์เชฟเหมียว',
    shortName: 'มาสเตอร์เชฟเหมียว',
    minOrders: 400,
    maxOrders: null,
    rangeLabel: '400+ ออเดอร์',
    rewardCredit: 50,
    imagePath: '/ranks/rank-6.png',
    description: 'ระดับสูงสุดประจำไตรมาส ตำนานแห่งร้าน Miki',
    bgClass: 'bg-[#FAF2E1]',
    textClass: 'text-[#8F6E3D]',
    borderClass: 'border-[#E4CDA2]',
    ringClass: 'border-[#D5B57D]',
    barGradientClass: 'bg-[#D5B57D]',
    badgeClass: 'bg-[#FAF2E1] text-[#7D5E30] border-[#E4CDA2]',
  },
];

export interface RankProgress {
  currentTier: RankTier;
  nextTier: RankTier | null;
  orderCount: number;
  progressPercent: number; // 0..100 toward next tier
  overallTrackPercent: number; // 0..100 across the 6-node horizontal line
  ordersToNext: number;
  isMaxRank: boolean;
}

export function getRankProgress(orderCount: number): RankProgress {
  const safeCount = Math.max(0, Math.floor(orderCount));
  let currentIndex = 0;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safeCount >= RANK_TIERS[i].minOrders) {
      currentIndex = i;
    }
  }

  const currentTier = RANK_TIERS[currentIndex];
  const nextTier = currentIndex < RANK_TIERS.length - 1 ? RANK_TIERS[currentIndex + 1] : null;

  if (!nextTier) {
    return {
      currentTier,
      nextTier: null,
      orderCount: safeCount,
      progressPercent: 100,
      overallTrackPercent: 100,
      ordersToNext: 0,
      isMaxRank: true,
    };
  }

  const span = nextTier.minOrders - currentTier.minOrders;
  const doneInTier = safeCount - currentTier.minOrders;
  const rawPercent = span > 0 ? (doneInTier / span) * 100 : 100;
  const progressPercent = Math.min(100, Math.max(0, Math.round(rawPercent)));
  const ordersToNext = Math.max(0, nextTier.minOrders - safeCount);

  // Position along the 5 segments connecting 6 rank nodes
  const segmentFraction = Math.min(1, Math.max(0, doneInTier / span));
  const overallTrackPercent = ((currentIndex + segmentFraction) / (RANK_TIERS.length - 1)) * 100;

  return {
    currentTier,
    nextTier,
    orderCount: safeCount,
    progressPercent,
    overallTrackPercent: Math.min(100, Math.max(0, overallTrackPercent)),
    ordersToNext,
    isMaxRank: false,
  };
}

export interface QuarterInfo {
  year: number;
  thaiYear: number;
  quarter: number; // 1..4
  label: string; // e.g. Q4 2026
  thaiRangeLabel: string; // e.g. ต.ค. – ธ.ค. 2569
  startDate: Date;
  endDate: Date;
  nextResetDate: Date;
  nextResetLabel: string; // e.g. 1 ม.ค. 2570
  daysRemaining: number;
  hoursRemaining: number;
}

const QUARTER_THAI_RANGES: Record<number, string> = {
  1: 'ม.ค. – มี.ค.',
  2: 'เม.ย. – มิ.ย.',
  3: 'ก.ค. – ก.ย.',
  4: 'ต.ค. – ธ.ค.',
};

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function getThailandQuarterInfo(now: Date = new Date()): QuarterInfo {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [yearStr, monthStr] = formatter.format(now).split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1..12

  const quarter = Math.floor((month - 1) / 3) + 1;
  const startMonthIdx = (quarter - 1) * 3; // 0, 3, 6, 9
  const nextQuarterYear = quarter === 4 ? year + 1 : year;
  const nextQuarterStartMonthIdx = quarter === 4 ? 0 : startMonthIdx + 3;

  // UTC+7 midnight boundaries
  const startDate = new Date(Date.UTC(year, startMonthIdx, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const nextResetDate = new Date(
    Date.UTC(nextQuarterYear, nextQuarterStartMonthIdx, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000
  );
  const endDate = new Date(nextResetDate.getTime() - 1);

  const msRemaining = Math.max(0, nextResetDate.getTime() - now.getTime());
  const totalHoursRemaining = Math.floor(msRemaining / (1000 * 60 * 60));
  const daysRemaining = Math.floor(totalHoursRemaining / 24);
  const hoursRemaining = totalHoursRemaining % 24;

  const thaiYear = year + 543;
  const nextResetThaiYear = nextQuarterYear + 543;

  return {
    year,
    thaiYear,
    quarter,
    label: `Q${quarter} ${year}`,
    thaiRangeLabel: `${QUARTER_THAI_RANGES[quarter]} ${thaiYear}`,
    startDate,
    endDate,
    nextResetDate,
    nextResetLabel: `1 ${THAI_SHORT_MONTHS[nextQuarterStartMonthIdx]} ${nextResetThaiYear}`,
    daysRemaining,
    hoursRemaining,
  };
}

export function maskUsername(username: string): string {
  if (!username) return '';
  if (username.length <= 2) return `${username[0]}*`;
  if (username.length <= 4) return `${username.slice(0, 2)}${'*'.repeat(username.length - 2)}`;
  return `${username.slice(0, 2)}${'*'.repeat(Math.min(4, username.length - 3))}${username.slice(-1)}`;
}
