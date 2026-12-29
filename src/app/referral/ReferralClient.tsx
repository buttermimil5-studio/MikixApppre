'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  applyReferralCodeAction,
  claimReferralMilestoneAction,
  getReferralPageDataAction,
  type ReferralPageDataDTO,
} from '@/lib/actions/referralActions';
import { playGiftOpenSound } from '@/lib/soundEffects';
import { CafeConfettiBurst } from '@/components/GiftBoxModal';
import { WheatStalkIcon } from '@/components/BakeryLineIcons';
import {
  Copy,
  Check,
  Gift,
  Users,
  Link2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Trophy,
} from 'lucide-react';

interface ReferralClientProps {
  initialData: ReferralPageDataDTO;
  initialTab: 'enter' | 'mycode' | 'leaderboard';
  initialCode?: string;
}

function formatThaiDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function SoftAvatar({
  src,
  name,
  sizeClass = 'w-10 h-10',
}: {
  src: string | null;
  name: string;
  sizeClass?: string;
}) {
  return (
    <div
      className={`rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 bg-[#FFF5EE] border border-[#E8DCCF] ${sizeClass}`}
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
        <span className="font-bold text-xs text-[#8D6E63] select-none">
          {(name || 'M').trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function ReferralClient({
  initialData,
  initialTab,
  initialCode = '',
}: ReferralClientProps) {
  const router = useRouter();
  const [data, setData] = useState<ReferralPageDataDTO>(initialData);
  const [tab, setTab] = useState<'enter' | 'mycode' | 'leaderboard'>(initialTab);

  // New user apply code state
  const [codeInput, setCodeInput] = useState(initialCode.toUpperCase());
  const [applying, setApplying] = useState(false);
  const [applyNotice, setApplyNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Existing agent copy / milestone claim state
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const [claimingMilestone, setClaimingMilestone] = useState(false);
  const [milestoneNotice, setMilestoneNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  const refreshData = async () => {
    const fresh = await getReferralPageDataAction();
    if (fresh) setData(fresh);
  };

  const handleApplyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    setApplyNotice(null);

    const res = await applyReferralCodeAction(codeInput);
    setApplying(false);

    if (res.success) {
      setApplyNotice({
        type: 'success',
        text: `บันทึกรหัสเชิญของ "${res.referrerName}" เรียบร้อยแล้ว เมื่อสั่งซื้อสินค้าครั้งแรกสำเร็จ ระบบจะมอบ +${data.newUserBonusCredit} เครดิตให้อัตโนมัติค่ะ`,
      });
      await refreshData();
      router.refresh();
    } else {
      setApplyNotice({
        type: 'error',
        text: res.error || 'ไม่สามารถบันทึกรหัสเชิญได้',
      });
    }
  };

  const handleCopy = (value: string, field: 'code' | 'link') => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const handleCopyInviteLink = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${origin}/referral?code=${encodeURIComponent(data.myReferralCode)}`;
    handleCopy(link, 'link');
  };

  const handleClaimMilestone = async () => {
    if (claimingMilestone) return;
    setClaimingMilestone(true);
    setMilestoneNotice(null);

    const res = await claimReferralMilestoneAction();
    setClaimingMilestone(false);

    if (res.success) {
      playGiftOpenSound();
      setBurstKey((prev) => prev + 1);
      setMilestoneNotice({
        type: 'success',
        text: `รับรางวัลแนะนำเพื่อน +${(res.creditAmount || 0).toLocaleString()} เครดิตเรียบร้อยแล้ว เก็บการ์ดไว้ดูซ้ำได้ที่หน้าชั้นเหรียญตรา`,
      });
      await refreshData();
      router.refresh();
    } else {
      setMilestoneNotice({
        type: 'error',
        text: res.error || 'ไม่สามารถรับรางวัลได้ในขณะนี้',
      });
    }
  };

  const myInTopList = data.myLeaderboardEntry
    ? data.leaderboard.some((item) => item.userId === data.myLeaderboardEntry?.userId)
    : false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-1">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFDF8] border border-[#E8DCCF] text-[#8D6E63] text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E5989B]" />
            <span>กิจกรรมแนะนำตัวแทนใหม่</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#5D4037] tracking-tight">
            {tab === 'enter'
              ? 'กรอกรหัสเชิญเพื่อน'
              : tab === 'mycode'
                ? 'รหัสเชิญของฉัน'
                : 'อันดับผู้แนะนำสมาชิก'}
          </h1>
          <p className="text-xs text-[#8D6E63] font-medium">
            ตัวแทนใหม่รับ +{data.newUserBonusCredit} เครดิตเมื่อสั่งซื้อครั้งแรก • ผู้แนะนำรับ{' '}
            {data.milestoneRewardCredit} บาททุก ๆ {data.milestoneStep} คน
          </p>
        </div>

        {/* Minimal Matte 3-Tab Switch */}
        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF] self-start sm:self-auto overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('enter')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'enter'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            กรอกรหัสเชิญ
          </button>
          <button
            type="button"
            onClick={() => setTab('mycode')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'mycode'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            <span>รหัสของฉัน</span>
            {data.claimableMilestones > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#E5989B] text-white text-[9px] font-bold">
                {data.claimableMilestones}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'leaderboard'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63] hover:text-[#5D4037] border border-transparent'
            }`}
          >
            อันดับผู้แนะนำ
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* TAB 1: ENTER REFERRAL CODE (NEW USER)                            */}
      {/* ================================================================ */}
      {tab === 'enter' && (
        <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-6 relative overflow-hidden">
          <div className="absolute -right-6 -top-4 opacity-[0.1] pointer-events-none">
            <WheatStalkIcon className="w-28 h-28" />
          </div>

          <div className="relative space-y-2 pb-4 border-b border-[#F2E9DF]">
            <div className="w-12 h-12 rounded-full bg-[#FFF3ED] border border-[#F3CBC0] flex items-center justify-center">
              <Gift className="w-5 h-5 text-[#B6715C]" />
            </div>
            <h2 className="text-lg font-black text-[#5D4037]">
              รับเครดิตต้อนรับ +{data.newUserBonusCredit} เครดิตอัตโนมัติ
            </h2>
            <p className="text-xs sm:text-sm text-[#8D6E63] leading-relaxed max-w-xl">
              สำหรับตัวแทนใหม่ที่เพิ่งสมัครสมาชิก นำรหัสเชิญจากตัวแทนเดิมมากรอกที่นี่ (1 บัญชีใช้ได้ 1 ครั้ง)
              เมื่อสั่งซื้อสินค้าครั้งแรกสำเร็จ ระบบจะเติม +{data.newUserBonusCredit} เครดิตเข้ากระเป๋าให้อัตโนมัติทันที
            </p>
          </div>

          {applyNotice && (
            <div
              className={`flex items-start gap-2 px-4 py-3 rounded-2xl text-xs font-bold border ${
                applyNotice.type === 'success'
                  ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
                  : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
              }`}
            >
              {applyNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              )}
              <span>{applyNotice.text}</span>
            </div>
          )}

          {data.myReferredBy ? (
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#E8DCCF] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold text-[#9A8479]">คุณใช้รหัสเชิญแล้ว</p>
                  <p className="text-sm sm:text-base font-black text-[#5D4037]">
                    ผู้แนะนำ: {data.myReferredBy.profileName}{' '}
                    <span className="text-xs font-mono font-medium text-[#8D6E63]">
                      (@{data.myReferredBy.displayUsername})
                    </span>
                  </p>
                  <p className="text-[11px] text-[#9A8479]">
                    บันทึกเมื่อ {formatThaiDate(data.myReferredBy.usedAt)}
                  </p>
                </div>

                {data.myReferredBy.rewardGranted ? (
                  <span className="px-3.5 py-1.5 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-xs font-bold inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>ได้รับ +{data.newUserBonusCredit} เครดิตแล้ว</span>
                  </span>
                ) : (
                  <span className="px-3.5 py-1.5 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-xs font-bold">
                    รอสั่งซื้อครั้งแรกเพื่อรับ +{data.newUserBonusCredit} เครดิต
                  </span>
                )}
              </div>

              {!data.myReferredBy.rewardGranted && (
                <div className="pt-3 border-t border-[#F2E9DF] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#7D6659]">
                    เพียงสั่งซื้อสินค้าใดก็ได้ในร้านครั้งแรก เครดิตจะเข้ากระเป๋าอัตโนมัติเลยค่ะ
                  </p>
                  <Link
                    href="/"
                    className="px-5 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>ไปเลือกซื้อสินค้า</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          ) : data.canApplyCode ? (
            <form onSubmit={handleApplyCode} className="space-y-4 max-w-md">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#5D4037]">
                  รหัสเชิญเพื่อน (Referral Code)
                </label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="เช่น MIKI-AB12CD"
                  className="w-full miki-input text-sm font-mono font-bold tracking-wider uppercase"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={applying || !codeInput.trim()}
                className="px-7 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Gift className="w-4 h-4 text-[#B6715C]" />
                <span>{applying ? 'กำลังตรวจสอบ...' : 'ยืนยันรหัสเชิญเพื่อน'}</span>
              </button>
            </form>
          ) : (
            <div className="rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] p-5 space-y-2">
              <p className="text-xs sm:text-sm font-bold text-[#5D4037]">
                {data.cannotApplyReason}
              </p>
              <p className="text-xs text-[#8D6E63]">
                คุณสามารถนำรหัสเชิญส่วนตัวของคุณไปแจกให้ตัวแทนใหม่ เพื่อสะสมยอดและรับรางวัลได้ในแท็บ &quot;รหัสของฉัน&quot; ค่ะ
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setTab('mycode')}
                  className="px-5 py-2 rounded-full bg-white hover:bg-[#FFFDF8] border border-[#E8DCCF] text-[#5D4037] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>ดูรหัสเชิญของฉัน</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Simple 3-step guide */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4 space-y-1">
              <span className="text-[10px] font-bold text-[#C98A7A]">ขั้นตอนที่ 1</span>
              <p className="text-xs font-bold text-[#5D4037]">กรอกรหัสเชิญเพื่อน</p>
              <p className="text-[11px] text-[#8D6E63]">
                ใช้รหัสจากตัวแทนเดิมได้ 1 ครั้ง ก่อนสั่งซื้อครั้งแรก
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4 space-y-1">
              <span className="text-[10px] font-bold text-[#C98A7A]">ขั้นตอนที่ 2</span>
              <p className="text-xs font-bold text-[#5D4037]">สั่งซื้อสินค้าครั้งแรก</p>
              <p className="text-[11px] text-[#8D6E63]">
                เลือกซื้อแอพพรีเมียมรายการใดก็ได้ในร้านตามปกติ
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4 space-y-1">
              <span className="text-[10px] font-bold text-[#C98A7A]">ขั้นตอนที่ 3</span>
              <p className="text-xs font-bold text-[#5D4037]">
                รับ +{data.newUserBonusCredit} เครดิตอัตโนมัติ
              </p>
              <p className="text-[11px] text-[#8D6E63]">
                เครดิตเข้ากระเป๋าทันทีหลังคำสั่งซื้อแรกสำเร็จ
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: MY REFERRAL CODE & MILESTONE REWARDS (EXISTING AGENT)     */}
      {/* ================================================================ */}
      {tab === 'mycode' && (
        <div className="space-y-5 relative">
          <CafeConfettiBurst burstKey={burstKey} />

          {/* Personal Code Card */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F2E9DF]">
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#E5989B]">รหัสเชิญเฉพาะของคุณ</p>
                <p className="text-2xl sm:text-3xl font-black font-mono text-[#5D4037] tracking-wider">
                  {data.myReferralCode}
                </p>
                <p className="text-xs text-[#8D6E63]">
                  ส่งรหัสหรือลิงก์นี้ให้ตัวแทนใหม่กรอก เพื่อนับยอดแนะนำสะสมอัตโนมัติ
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(data.myReferralCode, 'code')}
                  className="px-5 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedField === 'code' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>คัดลอกรหัสแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>คัดลอกรหัส</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="px-5 py-2.5 rounded-full bg-[#FFFDF8] hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedField === 'link' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>คัดลอกลิงก์เชิญ</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4">
                <p className="text-[11px] font-bold text-[#9A8479]">ผู้กรอกรหัสเชิญของคุณ</p>
                <p className="text-2xl font-black text-[#5D4037] mt-1">
                  {data.myReferralCount.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-[#9A8479]">คน</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F8F6] border border-[#DCE7DF] p-4">
                <p className="text-[11px] font-bold text-[#6E8B78]">สั่งซื้อครั้งแรกสำเร็จแล้ว</p>
                <p className="text-2xl font-black text-[#4B6B58] mt-1">
                  {data.myConvertedCount.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-[#6E8B78]">คน</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF5F0] border border-[#F3D8CC] p-4">
                <p className="text-[11px] font-bold text-[#9A5B47]">อันดับผู้แนะนำตอนนี้</p>
                <p className="text-2xl font-black text-[#8A5040] mt-1">
                  {data.myLeaderboardEntry ? `#${data.myLeaderboardEntry.rank}` : '-'}
                </p>
              </div>
            </div>

            {/* 100 Referrals = 50 Baht Milestone Box */}
            <div className="rounded-[1.5rem] bg-[#FFFDF8] border border-[#E8DCCF] p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold text-[#9A8479]">
                    รางวัลสะสมทุก ๆ {data.milestoneStep} คน รับ {data.milestoneRewardCredit} บาท
                  </p>
                  <p className="text-sm sm:text-base font-bold text-[#5D4037]">
                    {data.claimableMilestones > 0
                      ? `พร้อมกดรับรางวัล +${(
                          data.claimableMilestones * data.milestoneRewardCredit
                        ).toLocaleString()} เครดิต`
                      : `อีก ${(
                          data.nextMilestoneTarget - data.myReferralCount
                        ).toLocaleString()} คน จะครบ ${data.nextMilestoneTarget.toLocaleString()} คน`}
                  </p>
                </div>

                {data.claimableMilestones > 0 ? (
                  <button
                    type="button"
                    disabled={claimingMilestone}
                    onClick={handleClaimMilestone}
                    className="px-5 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#E9B5A4] text-[#8A5040] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Gift className="w-4 h-4 text-[#B6715C]" />
                    <span>
                      {claimingMilestone
                        ? 'กำลังรับรางวัล...'
                        : `กดรับ +${data.claimableMilestones * data.milestoneRewardCredit} เครดิต`}
                    </span>
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[11px] font-bold self-start sm:self-center">
                    รับแล้ว {data.claimedMilestones * data.milestoneRewardCredit} เครดิต
                  </span>
                )}
              </div>

              <div className="w-full h-3 rounded-full bg-[#F2E9DF] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    data.claimableMilestones > 0 ? 'bg-[#9FC0AA]' : 'bg-[#F2B5A5]'
                  }`}
                  style={{
                    width: `${Math.max(
                      data.progressToNextMilestone,
                      data.myReferralCount > 0 ? 3 : 0
                    )}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-medium text-[#9A8479]">
                <span>
                  สะสม {data.myReferralCount.toLocaleString()} /{' '}
                  {data.nextMilestoneTarget.toLocaleString()} คน
                </span>
                <span>{data.progressToNextMilestone}%</span>
              </div>

              {milestoneNotice && (
                <div
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
                    milestoneNotice.type === 'success'
                      ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
                      : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
                  }`}
                >
                  {milestoneNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  )}
                  <span>{milestoneNotice.text}</span>
                </div>
              )}
            </div>
          </div>

          {/* Referred Friends List */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F2E9DF]">
              <h2 className="text-sm sm:text-base font-bold text-[#5D4037] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#C98A7A]" />
                <span>รายชื่อผู้ที่ใช้รหัสเชิญของคุณ (ล่าสุด 50 คน)</span>
              </h2>
            </div>

            {data.myReferredFriends.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-6 text-center text-xs text-[#9A8479]">
                ยังไม่มีตัวแทนใหม่ใช้รหัสเชิญของคุณ ลองคัดลอกรหัสไปชวนเพื่อน ๆ ได้เลยค่ะ
              </div>
            ) : (
              <div className="space-y-2">
                {data.myReferredFriends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-[#EFE6DC] bg-[#FFFDF9]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-sm font-bold text-[#5D4037] truncate">
                        {friend.profileName}
                      </p>
                      <p className="text-[10px] font-mono text-[#9A8479]">
                        @{friend.displayUsername} • {formatThaiDate(friend.usedAt)}
                      </p>
                    </div>
                    {friend.firstOrderCompleted ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[10px] font-bold whitespace-nowrap">
                        สั่งซื้อครั้งแรกแล้ว
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[#9A8479] text-[10px] font-medium whitespace-nowrap">
                        รอสั่งซื้อครั้งแรก
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: TOP REFERRER LEADERBOARD                                  */}
      {/* ================================================================ */}
      {tab === 'leaderboard' && (
        <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F2E9DF]">
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-black text-[#5D4037] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#C98A7A]" />
                <span>จัดอันดับผู้แนะนำสมาชิกสูงสุด</span>
              </h2>
              <p className="text-xs text-[#8D6E63]">
                ผู้ที่มีจำนวนผู้สมัครใช้รหัสเชิญสูงที่สุดในรอบกิจกรรมจะได้รับเงินรางวัลตามเงื่อนไขที่ร้านกำหนด
                {data.isAdmin ? ' (โหมดแอดมิน: แสดงชื่อผู้ใช้เต็มเพื่อใช้มอบรางวัล)' : ''}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold whitespace-nowrap">
              ครบทุก {data.milestoneStep} คน รับ {data.milestoneRewardCredit} บาท
            </span>
          </div>

          {data.leaderboard.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-8 text-center text-xs text-[#9A8479]">
              ยังไม่มีข้อมูลการใช้รหัสเชิญเพื่อนในขณะนี้ มาเป็นคนแรกที่ติดอันดับกันเลยค่ะ
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.leaderboard.map((entry) => {
                const isMe = data.myLeaderboardEntry?.userId === entry.userId;
                const badgeClass =
                  entry.rank === 1
                    ? 'bg-[#F7E8CA] text-[#846233] border-[#E6CDA3]'
                    : entry.rank === 2
                      ? 'bg-[#EFEAE4] text-[#6E6259] border-[#DDD4CA]'
                      : entry.rank === 3
                        ? 'bg-[#FBE5DA] text-[#9A6652] border-[#ECC8B7]'
                        : 'bg-white text-[#8D6E63] border-[#E8DCCF]';

                return (
                  <div
                    key={entry.userId}
                    className={`flex items-center gap-3 sm:gap-4 px-3.5 sm:px-4 py-3 rounded-2xl border ${
                      isMe
                        ? 'bg-[#FFF5F0] border-[#F0C8BC]'
                        : 'bg-[#FFFDF9] border-[#EFE6DC]'
                    }`}
                  >
                    <div
                      className={`px-2.5 h-8 rounded-full border flex items-center justify-center font-bold text-xs flex-shrink-0 ${badgeClass}`}
                    >
                      #{entry.rank}
                    </div>

                    <SoftAvatar src={entry.avatarUrl} name={entry.profileName} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs sm:text-sm font-bold text-[#5D4037] truncate">
                          {entry.profileName}
                        </p>
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded-full bg-white text-[#9A5B47] border border-[#F0C8BC] text-[9px] font-bold flex-shrink-0">
                            คุณ
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-[#9A8479] truncate">
                        @{entry.displayUsername} • สั่งซื้อครั้งแรกแล้ว{' '}
                        {entry.convertedCount.toLocaleString()} คน
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-sm sm:text-base font-black text-[#5D4037] leading-tight">
                        {entry.referralCount.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-medium text-[#9A8479]">คน</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {data.myLeaderboardEntry && !myInTopList && (
            <div className="pt-4 border-t border-[#F2E9DF] space-y-2">
              <p className="text-[11px] font-bold text-[#9A8479] px-1">ตำแหน่งของคุณตอนนี้</p>
              <div className="flex items-center gap-3 sm:gap-4 px-4 py-3 rounded-2xl border border-[#F0C8BC] bg-[#FFF5F0]">
                <div className="px-2.5 h-8 rounded-full bg-[#FFE8DF] border border-[#F0C8BC] text-[#9A5B47] flex items-center justify-center font-bold text-xs flex-shrink-0">
                  #{data.myLeaderboardEntry.rank}
                </div>
                <SoftAvatar
                  src={data.myLeaderboardEntry.avatarUrl}
                  name={data.myLeaderboardEntry.profileName}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#5D4037] truncate">
                    {data.myLeaderboardEntry.profileName}
                  </p>
                  <p className="text-[10px] font-mono text-[#9A8479]">
                    สั่งซื้อครั้งแรกแล้ว {data.myLeaderboardEntry.convertedCount.toLocaleString()} คน
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-black text-[#5D4037]">
                    {data.myLeaderboardEntry.referralCount.toLocaleString()}
                  </p>
                  <p className="text-[10px] text-[#9A8479]">คน</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
