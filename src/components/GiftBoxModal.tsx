'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  getMyPendingGiftsAction,
  openGiftBoxAction,
  type PendingGiftDTO,
  type OpenedGiftResultDTO,
} from '@/lib/actions/giftActions';
import { ShokupanIcon, WheatStalkIcon, CroissantIcon } from './BakeryLineIcons';
import { playGiftOpenSound, playGreetingChime } from '@/lib/soundEffects';
import { Gift, X, Copy, Check, ExternalLink, AlertCircle, ArrowRight } from 'lucide-react';

interface ConfettiPiece {
  dx: number;
  dy: number;
  rot: number;
  color: string;
  w: number;
  h: number;
  round: boolean;
  delay: number;
  dur: number;
}

const CONFETTI_PIECES: ConfettiPiece[] = [
  { dx: -120, dy: -95, rot: -160, color: '#FFB4A2', w: 9, h: 5, round: false, delay: 0, dur: 1150 },
  { dx: -95, dy: -125, rot: 210, color: '#F7E5C4', w: 7, h: 7, round: true, delay: 30, dur: 1200 },
  { dx: -68, dy: -140, rot: -120, color: '#D9E7DC', w: 8, h: 4, round: false, delay: 15, dur: 1080 },
  { dx: -40, dy: -150, rot: 145, color: '#EFCAD0', w: 6, h: 6, round: true, delay: 40, dur: 1180 },
  { dx: -14, dy: -158, rot: -190, color: '#FFD9CE', w: 10, h: 4, round: false, delay: 10, dur: 1240 },
  { dx: 16, dy: -155, rot: 180, color: '#E5CAA0', w: 7, h: 7, round: true, delay: 25, dur: 1160 },
  { dx: 44, dy: -148, rot: -140, color: '#FFB4A2', w: 9, h: 5, round: false, delay: 0, dur: 1120 },
  { dx: 74, dy: -135, rot: 220, color: '#D9E7DC', w: 6, h: 6, round: true, delay: 35, dur: 1220 },
  { dx: 102, dy: -120, rot: -175, color: '#F7E5C4', w: 10, h: 4, round: false, delay: 20, dur: 1100 },
  { dx: 126, dy: -90, rot: 160, color: '#EFCAD0', w: 7, h: 7, round: true, delay: 45, dur: 1260 },
  { dx: -140, dy: -50, rot: 135, color: '#E5CAA0', w: 8, h: 5, round: false, delay: 50, dur: 1050 },
  { dx: -115, dy: -65, rot: -200, color: '#FFD9CE', w: 6, h: 6, round: true, delay: 60, dur: 1150 },
  { dx: -82, dy: -90, rot: 190, color: '#FFB4A2', w: 8, h: 4, round: false, delay: 25, dur: 1190 },
  { dx: -48, dy: -112, rot: -130, color: '#F7E5C4', w: 9, h: 5, round: false, delay: 55, dur: 1090 },
  { dx: 0, dy: -120, rot: 170, color: '#EFCAD0', w: 7, h: 7, round: true, delay: 15, dur: 1210 },
  { dx: 48, dy: -110, rot: -185, color: '#D9E7DC', w: 9, h: 4, round: false, delay: 40, dur: 1140 },
  { dx: 86, dy: -88, rot: 150, color: '#FFD9CE', w: 6, h: 6, round: true, delay: 55, dur: 1170 },
  { dx: 118, dy: -62, rot: -145, color: '#FFB4A2', w: 8, h: 5, round: false, delay: 30, dur: 1080 },
  { dx: 142, dy: -46, rot: 205, color: '#F7E5C4', w: 7, h: 7, round: true, delay: 50, dur: 1230 },
  { dx: -62, dy: -45, rot: -165, color: '#E5CAA0', w: 6, h: 6, round: true, delay: 70, dur: 1020 },
  { dx: 64, dy: -42, rot: 175, color: '#EFCAD0', w: 8, h: 4, round: false, delay: 65, dur: 1060 },
  { dx: -24, dy: -75, rot: 215, color: '#D9E7DC', w: 7, h: 4, round: false, delay: 45, dur: 1110 },
];

export function CafeConfettiBurst({ burstKey }: { burstKey: number }) {
  if (burstKey <= 0) return null;
  return (
    <div
      key={burstKey}
      className="pointer-events-none absolute left-1/2 top-24 z-20 w-0 h-0"
      aria-hidden="true"
    >
      {CONFETTI_PIECES.map((p, i) => (
        <span
          key={i}
          className="absolute animate-confetti-piece opacity-0"
          style={
            {
              width: `${p.w}px`,
              height: `${p.h}px`,
              backgroundColor: p.color,
              borderRadius: p.round ? '9999px' : '2px',
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              '--delay': `${p.delay}ms`,
              '--dur': `${p.dur}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export interface GreetingCardConfig {
  storeName?: string | null;
  greetingEnabled?: boolean;
  greetingDate?: string | null;
  greetingTitle?: string | null;
  greetingMessage?: string | null;
  greetingButtonText?: string | null;
}

export function CozyGiftBoxSvg({
  opened = false,
  className = 'w-28 h-28',
}: {
  opened?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="24"
        y="52"
        width="72"
        height="48"
        rx="10"
        fill="#FFF8F3"
        stroke="#8D6E63"
        strokeWidth="2.6"
      />
      <rect
        x="53"
        y="52"
        width="14"
        height="48"
        fill="#FFD9CE"
        stroke="#8D6E63"
        strokeWidth="2.2"
      />
      <g
        style={{
          transform: opened ? 'translateY(-14px) rotate(-8deg)' : 'translateY(0)',
          transformOrigin: '60px 44px',
          transition: 'transform 350ms ease',
        }}
      >
        <rect
          x="18"
          y="38"
          width="84"
          height="16"
          rx="6"
          fill="#FFFDF8"
          stroke="#8D6E63"
          strokeWidth="2.6"
        />
        <rect
          x="53"
          y="38"
          width="14"
          height="16"
          fill="#FFB4A2"
          stroke="#8D6E63"
          strokeWidth="2.2"
        />
        <path
          d="M60 38 C52 24 34 22 36 33 C38 39 50 38 60 38 Z"
          fill="#FFD9CE"
          stroke="#8D6E63"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M60 38 C68 24 86 22 84 33 C82 39 70 38 60 38 Z"
          fill="#FFD9CE"
          stroke="#8D6E63"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="36" r="5" fill="#FFB4A2" stroke="#8D6E63" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function CozyGreetingCardModal({
  storeName,
  title,
  message,
  buttonText,
  hasGift,
  isPreview = false,
  onContinue,
  onClose,
}: {
  storeName: string;
  title: string;
  message: string;
  buttonText: string;
  hasGift: boolean;
  isPreview?: boolean;
  onContinue: () => void;
  onClose: () => void;
}) {
  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] p-3 relative"
      >
        {/* Inner printed-stationery border frame */}
        <div className="relative rounded-[1.5rem] border border-[#F0E3D5] bg-[#FFFDF8] px-6 sm:px-8 py-8 text-center space-y-5 overflow-hidden">
          {/* Delicate cafe corner line-art watermarks */}
          <div className="absolute -left-3 -top-2 opacity-[0.16] pointer-events-none">
            <WheatStalkIcon className="w-16 h-16" />
          </div>
          <div className="absolute -right-3 -bottom-2 opacity-[0.14] pointer-events-none">
            <CroissantIcon className="w-16 h-16" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] transition-colors cursor-pointer z-10"
            aria-label="ปิด"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center gap-3">
            {isPreview && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[10px] font-bold text-[#8D6E63]">
                โหมดตัวอย่างการ์ดอวยพร
              </span>
            )}

            <div className="w-14 h-14 rounded-full bg-[#FFF4EE] border border-[#F3D8CC] flex items-center justify-center p-2">
              <ShokupanIcon className="w-full h-full" />
            </div>

            <span className="text-[11px] font-bold text-[#C98A7A] tracking-wide">
              จากร้าน {storeName || 'Miki App Store'}
            </span>

            <h2 className="text-xl sm:text-2xl font-black text-[#5D4037] leading-snug">
              {title}
            </h2>

            <div className="w-12 h-0.5 rounded-full bg-[#EBD9C8]" />

            <p className="text-xs sm:text-sm text-[#6D4C41] leading-relaxed whitespace-pre-line max-w-xs">
              {message}
            </p>
          </div>

          <div className="relative z-10 pt-2">
            <button
              type="button"
              onClick={onContinue}
              className="px-7 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{hasGift ? buttonText : 'เข้าสู่ร้านค้า'}</span>
              {hasGift && <ArrowRight className="w-4 h-4 text-[#B6715C]" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}

function getTodayBangkokDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function GiftBoxTrigger({
  isLoggedIn,
  storeSetting,
}: {
  isLoggedIn: boolean;
  storeSetting?: GreetingCardConfig | null;
}) {
  const router = useRouter();
  const [pendingGifts, setPendingGifts] = useState<PendingGiftDTO[]>([]);
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeGift, setActiveGift] = useState<PendingGiftDTO | null>(null);
  const [openedReward, setOpenedReward] = useState<OpenedGiftResultDTO | null>(null);
  const [opening, setOpening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  const greetingEnabled = Boolean(storeSetting?.greetingEnabled);
  const greetingDate = storeSetting?.greetingDate?.trim() || '';
  const greetingTitle = storeSetting?.greetingTitle || 'สวัสดีปีใหม่ 2570';
  const greetingMessage =
    storeSetting?.greetingMessage ||
    'ขอบคุณที่อยู่ด้วยกันตลอดปีที่ผ่านมานะคะ ขอให้ปีใหม่นี้เต็มไปด้วยความสุขและขายดีทุกวันเลย';
  const greetingButtonText = storeSetting?.greetingButtonText || 'รับพรและเปิดของขวัญ';
  const storeName = storeSetting?.storeName || 'Miki App Store';

  useEffect(() => {
    let cancelled = false;

    const shouldShowGreetingNow = (() => {
      if (!greetingEnabled) return false;
      const today = getTodayBangkokDate();
      if (greetingDate && today !== greetingDate) return false;
      const seenKey = `miki_greeting_seen_${greetingDate || 'always'}_${greetingTitle}`;
      try {
        return !localStorage.getItem(seenKey);
      } catch {
        return true;
      }
    })();

    if (!isLoggedIn) {
      if (shouldShowGreetingNow) {
        Promise.resolve().then(() => {
          if (!cancelled) setGreetingOpen(true);
        });
      }
      return () => {
        cancelled = true;
      };
    }

    getMyPendingGiftsAction()
      .then((gifts) => {
        if (cancelled) return;
        setPendingGifts(gifts);

        // If Greeting Card is due today, show it FIRST; Gift Box follows when button is pressed.
        if (shouldShowGreetingNow) {
          setGreetingOpen(true);
          return;
        }

        if (gifts.length > 0) {
          const firstGift = gifts[0];
          const seenKey = `miki_gift_seen_${firstGift.id}`;
          if (!sessionStorage.getItem(seenKey)) {
            sessionStorage.setItem(seenKey, '1');
            setActiveGift(firstGift);
            setOpenedReward(null);
            setErrorMsg(null);
            setModalOpen(true);
          }
        }
      })
      .catch(() => {
        if (!cancelled && shouldShowGreetingNow) {
          setGreetingOpen(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, greetingEnabled, greetingDate, greetingTitle]);

  const markGreetingSeen = () => {
    const seenKey = `miki_greeting_seen_${greetingDate || 'always'}_${greetingTitle}`;
    try {
      localStorage.setItem(seenKey, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleGreetingContinue = () => {
    markGreetingSeen();
    setGreetingOpen(false);
    playGreetingChime();

    if (pendingGifts.length > 0) {
      const firstGift = pendingGifts[0];
      try {
        sessionStorage.setItem(`miki_gift_seen_${firstGift.id}`, '1');
      } catch {
        // Ignore storage errors
      }
      setActiveGift(firstGift);
      setOpenedReward(null);
      setErrorMsg(null);
      setModalOpen(true);
    }
  };

  const handleGreetingClose = () => {
    markGreetingSeen();
    setGreetingOpen(false);
  };

  const handleOpenNextFromIcon = () => {
    if (pendingGifts.length === 0) return;
    setActiveGift(pendingGifts[0]);
    setOpenedReward(null);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleUnwrap = async () => {
    if (!activeGift || opening) return;
    setOpening(true);
    setErrorMsg(null);

    const res = await openGiftBoxAction(activeGift.id);
    setOpening(false);

    if (res.success && res.reward) {
      playGiftOpenSound();
      setBurstKey((prev) => prev + 1);
      setOpenedReward(res.reward);
      setPendingGifts((prev) => prev.filter((g) => g.id !== activeGift.id));
      router.refresh();
    } else {
      setErrorMsg(res.error || 'ไม่สามารถเปิดกล่องของขวัญได้');
    }
  };

  const handleClose = () => {
    setModalOpen(false);
    setOpenedReward(null);
    setErrorMsg(null);
  };

  const handleOpenAnother = () => {
    if (pendingGifts.length === 0) {
      handleClose();
      return;
    }
    setActiveGift(pendingGifts[0]);
    setOpenedReward(null);
    setErrorMsg(null);
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  return (
    <>
      {/* Greeting Card Modal (shows first on configured date) */}
      {greetingOpen && (
        <CozyGreetingCardModal
          storeName={storeName}
          title={greetingTitle}
          message={greetingMessage}
          buttonText={greetingButtonText}
          hasGift={pendingGifts.length > 0}
          onContinue={handleGreetingContinue}
          onClose={handleGreetingClose}
        />
      )}

      {/* Subtle Navbar Gift Icon Button when logged-in user has unopened gifts */}
      {isLoggedIn && pendingGifts.length > 0 && (
        <button
          type="button"
          onClick={handleOpenNextFromIcon}
          className="relative p-1.5 sm:p-2 rounded-full bg-[#FFF0EB] border border-[#F3CBC0] text-[#9A5B47] hover:bg-[#FFE4DA] transition-colors flex-shrink-0 cursor-pointer"
          title="คุณมีกล่องของขวัญรอเปิด"
          aria-label="เปิดกล่องของขวัญ"
        >
          <Gift className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E5989B] text-white text-[9px] font-bold flex items-center justify-center">
            {pendingGifts.length}
          </span>
        </button>
      )}

      {/* Flat Cozy Cafe Gift Box Modal (portaled to document.body so header backdrop-blur never traps it) */}
      {modalOpen &&
        activeGift &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs overflow-y-auto"
            onClick={handleClose}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] p-6 sm:p-7 text-center space-y-5 relative"
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute right-4 top-4 p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] transition-colors cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>

            {!openedReward ? (
              <>
                <div className="flex flex-col items-center gap-2 pt-2">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="px-3 py-1 rounded-full bg-[#FFF0EB] border border-[#F3CBC0] text-[#9A5B47] text-[10px] font-bold">
                      มีกล่องของขวัญสำหรับคุณ
                    </span>
                    {pendingGifts.length > 1 && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold">
                        กล่องที่ 1 จาก {pendingGifts.length}
                      </span>
                    )}
                  </div>
                  <div className="animate-gift-wiggle">
                    <CozyGiftBoxSvg opened={false} className="w-28 h-28" />
                  </div>
                  <h2 className="text-lg font-black text-[#5D4037] leading-snug">
                    {activeGift.title}
                  </h2>
                  <p className="text-xs text-[#8D6E63]">
                    กดเปิดกล่องเพื่อลุ้นดูของขวัญจากทางร้านได้เลย
                  </p>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FFF0EB] border border-[#F3CBC0] text-[#A44D3D] text-xs font-medium text-left">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={opening}
                    onClick={handleUnwrap}
                    className="w-full py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {opening ? 'กำลังเปิดกล่อง...' : 'เปิดกล่องของขวัญ'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-2 rounded-full text-xs font-medium text-[#9A8479] hover:text-[#5D4037] cursor-pointer"
                  >
                    ไว้เปิดทีหลัง
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4 pt-1 relative animate-gift-pop">
                <CafeConfettiBurst burstKey={burstKey} />
                <div className="flex flex-col items-center gap-2">
                  <CozyGiftBoxSvg opened={true} className="w-24 h-24" />
                  <span className="px-3 py-0.5 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold">
                    เปิดกล่องแล้ว
                  </span>
                  <h2 className="text-lg font-black text-[#5D4037]">{openedReward.title}</h2>
                  {openedReward.message && (
                    <p className="text-xs text-[#8D6E63] leading-relaxed">
                      {openedReward.message}
                    </p>
                  )}
                </div>

                {openedReward.rewardType === 'CREDIT' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-1">
                    <p className="text-[11px] font-bold text-[#9A8479]">คุณได้รับเครดิต</p>
                    <p className="text-2xl font-black text-[#5D4037]">
                      +{(openedReward.creditAmount || 0).toLocaleString()} เครดิต
                    </p>
                    <p className="text-[11px] text-[#7D6659]">
                      เติมเข้ากระเป๋าอัตโนมัติเรียบร้อยแล้ว
                      {openedReward.newBalance !== undefined
                        ? ` (คงเหลือ ${openedReward.newBalance.toLocaleString()} ฿)`
                        : ''}
                    </p>
                  </div>
                )}

                {openedReward.rewardType === 'APP_PRODUCT' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] text-left space-y-2.5 text-xs">
                    <div className="text-center pb-2 border-b border-[#E8DCCF]">
                      <p className="text-[10px] font-bold text-[#9A8479]">คุณได้รับสินค้า</p>
                      <p className="text-sm font-black text-[#5D4037]">{openedReward.productName}</p>
                      <p className="text-[10px] font-mono text-[#8D6E63]">{openedReward.orderNumber}</p>
                    </div>

                    {openedReward.email && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-[#9A8479] block">อีเมล / ไอดี</span>
                          <span className="font-mono font-bold text-[#5D4037] break-all">
                            {openedReward.email}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(openedReward.email || '', 'email')}
                          className="p-1.5 rounded-full bg-white border border-[#E8DCCF] text-[#7D6659] flex-shrink-0 cursor-pointer"
                        >
                          {copiedField === 'email' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {openedReward.password && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-[#9A8479] block">รหัสผ่าน</span>
                          <span className="font-mono font-bold text-[#5D4037] break-all">
                            {openedReward.password}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(openedReward.password || '', 'password')}
                          className="p-1.5 rounded-full bg-white border border-[#E8DCCF] text-[#7D6659] flex-shrink-0 cursor-pointer"
                        >
                          {copiedField === 'password' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {openedReward.slotName && (
                      <p className="text-[11px] text-[#6D4C41]">
                        จอ/โปรไฟล์: <span className="font-bold">{openedReward.slotName}</span>
                        {openedReward.slotPin ? ` (PIN: ${openedReward.slotPin})` : ''}
                      </p>
                    )}

                    <p className="text-[10px] text-[#9A8479] text-center pt-1">
                      ดูย้อนหลังได้ตลอดที่หน้าประวัติการซื้อ
                    </p>
                  </div>
                )}

                {openedReward.rewardType === 'CONTACT_ITEM' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-3">
                    <div>
                      <p className="text-[10px] font-bold text-[#9A8479]">คุณได้รับของขวัญ</p>
                      <p className="text-base font-black text-[#5D4037]">
                        {openedReward.itemName}
                      </p>
                    </div>
                    {openedReward.contactNote && (
                      <p className="text-[11px] text-[#7D6659] leading-relaxed">
                        {openedReward.contactNote}
                      </p>
                    )}
                    {openedReward.contactUrl && (
                      <a
                        href={openedReward.contactUrl}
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

                <p className="text-[10px] text-[#9A8479] text-center">
                  การ์ดใบนี้ถูกเก็บไว้ดูซ้ำได้ที่หน้า จัดอันดับ &gt; ชั้นเหรียญตรา
                </p>

                <div className="flex flex-col gap-2">
                  {pendingGifts.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleOpenAnother}
                      className="w-full py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold cursor-pointer"
                    >
                      เปิดกล่องถัดไป (เหลือ {pendingGifts.length} กล่อง)
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-2 rounded-full border border-[#E8DCCF] bg-white text-xs font-bold text-[#6D4C41] cursor-pointer"
                  >
                    ปิดหน้าต่าง
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
