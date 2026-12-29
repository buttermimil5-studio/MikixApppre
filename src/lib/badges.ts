export const BADGE_ICON_OPTIONS = [
  { key: 'shokupan', label: 'ขนมปังโชคุปัง' },
  { key: 'croissant', label: 'ครัวซองต์' },
  { key: 'coffee', label: 'ถ้วยลาเต้' },
  { key: 'peach_tart', label: 'ทาร์ตพีช' },
  { key: 'canele', label: 'คานาเล่' },
  { key: 'wheat', label: 'รวงข้าวสาลี' },
  { key: 'baguette', label: 'บาแก็ต' },
] as const;

export type BadgeIconKey = (typeof BADGE_ICON_OPTIONS)[number]['key'];

export const BADGE_CATEGORY_OPTIONS = [
  { value: 'SEASON', label: 'ประจำซีซัน' },
  { value: 'QUEST', label: 'จากเควส' },
  { value: 'SPECIAL', label: 'รางวัลพิเศษ' },
] as const;

export const QUEST_TYPE_OPTIONS = [
  { value: 'ORDER_COUNT_QUARTER', label: 'จำนวนออเดอร์ในไตรมาส' },
  { value: 'ORDER_COUNT_TOTAL', label: 'จำนวนออเดอร์สะสมทั้งหมด' },
  { value: 'TOPUP_TOTAL', label: 'ยอดเติมเงินสะสม (บาท)' },
  { value: 'MANUAL', label: 'แอดมินตรวจสอบและแจกเอง' },
] as const;

export function getBadgeCategoryLabel(category: string): string {
  switch (category) {
    case 'SEASON':
      return 'ประจำซีซัน';
    case 'QUEST':
      return 'จากเควส';
    case 'SPECIAL':
      return 'รางวัลพิเศษ';
    default:
      return 'เหรียญตรา';
  }
}

export function getBadgeCategoryStyle(category: string): string {
  switch (category) {
    case 'SEASON':
      return 'bg-[#FAF2E1] text-[#8F6E3D] border-[#E4CDA2]';
    case 'QUEST':
      return 'bg-[#FFF3ED] text-[#A4614C] border-[#F5CFC3]';
    case 'SPECIAL':
      return 'bg-[#FDF1F2] text-[#9A5B67] border-[#EED0D5]';
    default:
      return 'bg-[#FAF6F0] text-[#7D6659] border-[#E8DCCF]';
  }
}

export function getQuestTypeLabel(type: string): string {
  const found = QUEST_TYPE_OPTIONS.find((q) => q.value === type);
  return found ? found.label : type;
}

export function getQuestUnit(type: string): string {
  if (type === 'TOPUP_TOTAL') return 'บาท';
  if (type === 'MANUAL') return 'ครั้ง';
  return 'ออเดอร์';
}

/**
 * Parses a quarter label like "Q4 2026" into Thailand (UTC+7) start & end Date boundaries.
 * Returns null if invalid format.
 */
export function parseQuarterLabelRange(
  seasonLabel?: string | null
): { startDate: Date; endDate: Date; label: string } | null {
  if (!seasonLabel) return null;
  const match = seasonLabel.trim().match(/^Q([1-4])\s+(\d{4})$/i);
  if (!match) return null;

  const quarter = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);
  const startMonthIdx = (quarter - 1) * 3;
  const nextQuarterYear = quarter === 4 ? year + 1 : year;
  const nextQuarterStartMonthIdx = quarter === 4 ? 0 : startMonthIdx + 3;

  const startDate = new Date(Date.UTC(year, startMonthIdx, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const nextResetDate = new Date(
    Date.UTC(nextQuarterYear, nextQuarterStartMonthIdx, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000
  );
  const endDate = new Date(nextResetDate.getTime() - 1);

  return {
    startDate,
    endDate,
    label: `Q${quarter} ${year}`,
  };
}
