'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  claimReferralMilestoneAction,
  getReferralPageDataAction,
  type ReferralPageDataDTO,
} from '@/lib/actions/referralActions';
import { playGiftOpenSound } from '@/lib/soundEffects';
import { CafeConfettiBurst } from '@/components/GiftBoxModal';
import {
  Copy,
  Check,
  Gift,
  Users,
  MessageSquare,
  Download,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Trophy,
} from 'lucide-react';

interface ReferralClientProps {
  initialData: ReferralPageDataDTO;
  initialTab: 'mycode' | 'leaderboard';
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
}: ReferralClientProps) {
  const router = useRouter();
  const [data, setData] = useState<ReferralPageDataDTO>(initialData);
  const [tab, setTab] = useState<'mycode' | 'leaderboard'>(initialTab);

  const [copiedField, setCopiedField] = useState<'code' | 'message' | null>(null);
  const [downloadingQr, setDownloadingQr] = useState(false);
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

  const formattedInviteMessage = (() => {
    const raw = (data.inviteMessageTemplate || '').trim();
    if (!raw) return `รหัสเชิญเพื่อนของฉัน: ${data.myReferralCode}`;
    if (raw.includes('{CODE}')) {
      return raw.replaceAll('{CODE}', data.myReferralCode);
    }
    return `${raw}\nรหัสเชิญเพื่อน: ${data.myReferralCode}`;
  })();

  const handleCopy = (value: string, field: 'code' | 'message') => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const handleCopyInviteMessage = () => {
    handleCopy(formattedInviteMessage, 'message');
  };

  const handleDownloadQr = async () => {
    if (!data.inviteQrUrl || downloadingQr) return;
    setDownloadingQr(true);
    try {
      const res = await fetch('/api/referral-qr', { cache: 'no-store' });
      if (!res.ok) throw new Error('download_failed');
      const blob = await res.blob();
      const contentType = res.headers.get('content-type') || '';
      const ext = contentType.includes('jpeg') || contentType.includes('jpg')
        ? 'jpg'
        : contentType.includes('webp')
          ? 'webp'
          : 'png';
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `miki-invite-qr.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      const fallbackLink = document.createElement('a');
      fallbackLink.href = '/api/referral-qr';
      fallbackLink.download = 'miki-invite-qr.png';
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      fallbackLink.remove();
    } finally {
      setDownloadingQr(false);
    }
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
            {tab === 'mycode' ? 'รหัสเชิญของฉัน' : 'อันดับผู้แนะนำสมาชิก'}
          </h1>
          <p className="text-xs text-[#8D6E63] font-medium">
            ตัวแทนใหม่กรอกรหัสตอนสมัครรับ +{data.newUserBonusCredit} เครดิตเมื่อสั่งซื้อครั้งแรก • ผู้แนะนำรับ{' '}
            {data.milestoneRewardCredit} บาททุก ๆ {data.milestoneStep} คน
          </p>
        </div>

        {/* Minimal Matte 2-Tab Switch */}
        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF] self-start sm:self-auto overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('mycode')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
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
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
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
      {/* TAB 1: MY REFERRAL CODE & MILESTONE REWARDS                      */}
      {/* ================================================================ */}
      {tab === 'mycode' && (
        <div className="space-y-5 relative">
          <CafeConfettiBurst burstKey={burstKey} />

          {/* Status for users who entered a code during signup */}
          {data.myReferredBy && (
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#E8DCCF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold text-[#9A8479]">รหัสเชิญที่คุณใช้ตอนสมัครสมาชิก</p>
                <p className="text-xs sm:text-sm font-bold text-[#5D4037]">
                  ผู้แนะนำ: {data.myReferredBy.profileName}{' '}
                  <span className="font-mono font-medium text-[#8D6E63]">
                    (@{data.myReferredBy.displayUsername})
                  </span>
                </p>
              </div>
              {data.myReferredBy.rewardGranted ? (
                <span className="px-3 py-1 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[11px] font-bold inline-flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  <span>ได้รับ +{data.newUserBonusCredit} เครดิตแล้ว</span>
                </span>
              ) : (
                <Link
                  href="/"
                  className="px-3.5 py-1.5 rounded-full bg-[#FFF0EB] border border-[#EDC2B4] text-[#8A5040] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <span>สั่งซื้อครั้งแรกเพื่อรับ +{data.newUserBonusCredit} เครดิต</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          )}

          {/* Personal Code Card */}
          <div className="bg-white border border-[#E8DCCF] rounded-[2rem] p-5 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F2E9DF]">
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#E5989B]">รหัสเชิญเฉพาะของคุณ</p>
                <p className="text-2xl sm:text-3xl font-black font-mono text-[#5D4037] tracking-wider">
                  {data.myReferralCode}
                </p>
                <p className="text-xs text-[#8D6E63]">
                  ส่งรหัสหรือข้อความเชิญเพื่อนนี้ให้ตัวแทนใหม่กรอกตอนสมัครสมาชิกเท่านั้น (บัญชีที่มีอยู่แล้วกรอกย้อนหลังไม่ได้)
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
                  onClick={handleCopyInviteMessage}
                  className="px-5 py-2.5 rounded-full bg-[#FFFDF8] hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedField === 'message' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>คัดลอกข้อความแล้ว</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>คัดลอกข้อความเชิญเพื่อน</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Invite Message Preview & QR Code Save Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div
                className={`${
                  data.inviteQrUrl ? 'md:col-span-2' : 'md:col-span-3'
                } rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4 sm:p-5 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#9A8479]">
                    ตัวอย่างข้อความเชิญเพื่อน (ใส่รหัสของคุณให้อัตโนมัติ)
                  </p>
                  <p className="text-xs sm:text-sm text-[#5D4037] leading-relaxed whitespace-pre-line">
                    {formattedInviteMessage}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyInviteMessage}
                    className="px-4 py-1.5 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'message' ? (
                      <>
                        <Check className="w-3 h-3 text-[#4B6B58]" />
                        <span>คัดลอกข้อความแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>คัดลอกข้อความนี้</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {data.inviteQrUrl && (
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-4 flex flex-col items-center justify-between gap-3 text-center">
                  <p className="text-[11px] font-bold text-[#9A8479]">
                    คิวอาร์โค้ดสำหรับชวนเพื่อน
                  </p>
                  <div className="p-2 rounded-2xl bg-white border border-[#E8DCCF]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={data.inviteQrUrl}
                      alt="คิวอาร์โค้ดเชิญเพื่อน"
                      data-allow-save="true"
                      className="w-36 h-36 object-contain rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={downloadingQr}
                    onClick={handleDownloadQr}
                    className="w-full py-2 px-4 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingQr ? 'กำลังบันทึก...' : 'บันทึกรูปคิวอาร์'}</span>
                  </button>
                </div>
              )}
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
                ยังไม่มีตัวแทนใหม่ใช้รหัสเชิญของคุณ ลองคัดลอกลิงก์สมัครไปชวนเพื่อน ๆ ได้เลยค่ะ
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
      {/* TAB 2: TOP REFERRER LEADERBOARD                                  */}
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
