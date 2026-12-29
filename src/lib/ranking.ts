export interface RankTier {
  level: number;
  id: string;
  name: string;
  shortName: string;
  minOrders: number;
  maxOrders: number | null; // null = no upper limit
  rangeLabel: string;
  imagePath: string;
  description: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  ringClass: string;
  barGradientClass: string;
  badgeClass: string;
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
    imagePath: '/ranks/rank-1.png',
    description: 'จุดเริ่มต้นของทุกตัวแทนเมื่อเปิดไตรมาสใหม่',
    bgClass: 'bg-[#FFFDF5]',
    textClass: 'text-[#8D6E63]',
    borderClass: 'border-[#E8DCCF]',
    ringClass: 'ring-[#E8DCCF]',
    barGradientClass: 'from-[#D7CCC8] to-[#BCAAA4]',
    badgeClass: 'bg-[#F5EBE1] text-[#6D4C41] border-[#E8DCCF]',
  },
  {
    level: 2,
    id: 'kneader',
    name: 'ระดับแมวฝึกหัดนวดแป้ง',
    shortName: 'แมวฝึกหัดนวดแป้ง',
    minOrders: 10,
    maxOrders: 29,
    rangeLabel: '10–29 ออเดอร์',
    imagePath: '/ranks/rank-2.png',
    description: 'เริ่มปั้นออเดอร์ได้สม่ำเสมอ',
    bgClass: 'bg-[#FAF3EC]',
    textClass: 'text-[#795548]',
    borderClass: 'border-[#D7BFA8]',
    ringClass: 'ring-[#D7BFA8]',
    barGradientClass: 'from-[#D7BFA8] to-[#B08968]',
    badgeClass: 'bg-[#F3E5D8] text-[#6D4C41] border-[#D7BFA8]',
  },
  {
    level: 3,
    id: 'sous_chef',
    name: 'ระดับแมวผู้ช่วยเชฟ',
    shortName: 'แมวผู้ช่วยเชฟ',
    minOrders: 30,
    maxOrders: 59,
    rangeLabel: '30–59 ออเดอร์',
    imagePath: '/ranks/rank-3.png',
    description: 'มือขวาประจำร้าน ช่วยปั้นยอดขายอย่างต่อเนื่อง',
    bgClass: 'bg-[#FFF4EE]',
    textClass: 'text-[#C97B63]',
    borderClass: 'border-[#F7C5B4]',
    ringClass: 'ring-[#F7C5B4]',
    barGradientClass: 'from-[#FFD9CE] to-[#FFB4A2]',
    badgeClass: 'bg-[#FFF0EB] text-[#B5654D] border-[#FFD9CE]',
  },
  {
    level: 4,
    id: 'baker',
    name: 'ระดับแมวเชฟขนมปัง',
    shortName: 'แมวเชฟขนมปัง',
    minOrders: 60,
    maxOrders: 99,
    rangeLabel: '60–99 ออเดอร์',
    imagePath: '/ranks/rank-4.png',
    description: 'ตัวแทนสายขยัน ออกออเดอร์คล่องมือ',
    bgClass: 'bg-[#FFF6E9]',
    textClass: 'text-[#B45309]',
    borderClass: 'border-[#F6CFA0]',
    ringClass: 'ring-[#F6CFA0]',
    barGradientClass: 'from-[#FCD34D] to-[#F59E0B]',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  },
  {
    level: 5,
    id: 'oven_head',
    name: 'ระดับหัวหน้าเตาอบ',
    shortName: 'หัวหน้าเตาอบ',
    minOrders: 100,
    maxOrders: 199,
    rangeLabel: '100–199 ออเดอร์',
    imagePath: '/ranks/rank-5.png',
    description: 'ตัวท็อปประจำเตาอบ ยอดขายแรงสม่ำเสมอ',
    bgClass: 'bg-[#FFF0F3]',
    textClass: 'text-[#BE4B66]',
    borderClass: 'border-[#F2B6C4]',
    ringClass: 'ring-[#F2B6C4]',
    barGradientClass: 'from-[#F4ACB7] to-[#E5989B]',
    badgeClass: 'bg-[#FCE7EC] text-[#A43D56] border-[#F5C2CE]',
  },
  {
    level: 6,
    id: 'golden_master',
    name: 'ระดับมาสเตอร์เชฟแมวทอง',
    shortName: 'มาสเตอร์เชฟแมวทอง',
    minOrders: 200,
    maxOrders: null,
    rangeLabel: '200+ ออเดอร์',
    imagePath: '/ranks/rank-6.png',
    description: 'ระดับสูงสุดประจำไตรมาส ตำนานแห่งร้าน Miki',
    bgClass: 'bg-[#FFFBEB]',
    textClass: 'text-[#9A6B00]',
    borderClass: 'border-[#F2CF66]',
    ringClass: 'ring-[#F2CF66]',
    barGradientClass: 'from-[#FDE047] via-[#F59E0B] to-[#D97706]',
    badgeClass: 'bg-[#FEF3C7] text-[#854D0E] border-[#F2CF66]',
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
