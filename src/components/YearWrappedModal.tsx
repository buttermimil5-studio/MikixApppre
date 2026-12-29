'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getMyYearWrappedAction,
  type YearWrappedDataDTO,
} from '@/lib/actions/wrappedActions';
import { CafeConfettiBurst } from './GiftBoxModal';
import { playGiftOpenSound, playGreetingChime } from '@/lib/soundEffects';
import {
  ShokupanIcon,
  WheatStalkIcon,
  CroissantIcon,
  CoffeeCupIcon,
} from './BakeryLineIcons';
import { ArrowLeft, ArrowRight, RotateCcw, X } from 'lucide-react';

function RollingNumber({
  target,
  duration = 1350,
  runKey,
  className = '',
}: {
  target: number;
  duration?: number;
  runKey: number;
  className?: string;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out: spins fast then settles smoothly
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(eased * target);
      setDisplayValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, runKey]);

  return <span className={className}>{displayValue.toLocaleString()}</span>;
}

function getTodayBangkokMonthDay(): { year: number; monthDay: string } {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [y, m, d] = formatted.split('-');
  return { year: parseInt(y, 10), monthDay: `${m}-${d}` };
}

export function YearWrappedModal({
  data,
  storeName = 'Miki App Store',
  isPreview = false,
  onClose,
}: {
  data: YearWrappedDataDTO;
  storeName?: string;
  isPreview?: boolean;
  onClose: () => void;
}) {
  const [slide, setSlide] = useState(0); // 0..3
  const [burstKey, setBurstKey] = useState(0);
  const [runKey, setRunKey] = useState(1);

  const totalSlides = 4;

  const goToSlide = (nextIdx: number) => {
    setSlide(nextIdx);
    setRunKey((prev) => prev + 1);
    if (nextIdx === totalSlides - 1) {
      playGiftOpenSound();
      setBurstKey((prev) => prev + 1);
    } else {
      playGreetingChime();
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] p-3 relative"
      >
        <div className="relative rounded-[1.5rem] border border-[#F0E3D5] bg-[#FFFDF8] px-6 sm:px-8 pt-6 pb-7 min-h-[420px] flex flex-col justify-between overflow-hidden">
          <CafeConfettiBurst burstKey={burstKey} />

          {/* Delicate corner cafe line-art */}
          <div className="absolute -left-3 -top-2 opacity-[0.14] pointer-events-none">
            <WheatStalkIcon className="w-16 h-16" />
          </div>
          <div className="absolute -right-3 -bottom-2 opacity-[0.12] pointer-events-none">
            <CroissantIcon className="w-16 h-16" />
          </div>

          {/* Top story progress bars + close */}
          <div className="relative z-10 flex items-center gap-2">
            <div className="flex-1 flex items-center gap-1.5">
              {Array.from({ length: totalSlides }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`หน้า ${idx + 1}`}
                  className="flex-1 py-1 cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-colors ${
                      idx <= slide ? 'bg-[#E5A292]' : 'bg-[#EFE6DC]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Slide Body */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center py-6 space-y-4">
            {isPreview && slide === 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[10px] font-bold text-[#8D6E63]">
                โหมดตัวอย่าง (แสดงจริงวันที่ 31 ธ.ค.)
              </span>
            )}

            {/* SLIDE 0: Days Together */}
            {slide === 0 && (
              <div key={`s0-${runKey}`} className="space-y-4 animate-gift-pop">
                <div className="mx-auto w-20 h-20 rounded-full bg-[#FFF4EE] border border-[#F3D8CC] flex items-center justify-center p-2.5 animate-gift-wiggle">
                  <CoffeeCupIcon className="w-full h-full" />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-[#C98A7A]">
                    ความทรงจำสิ้นปี {data.thaiYear}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-black text-[#5D4037]">
                    สวัสดีคุณ {data.profileName}
                  </h2>
                </div>
                <div className="space-y-1 pt-1">
                  <p className="text-xs text-[#8D6E63]">เราอยู่ด้วยกันมาเป็นเวลา</p>
                  <div className="flex items-baseline justify-center gap-2">
                    <RollingNumber
                      target={data.daysTogether}
                      runKey={runKey}
                      className="text-5xl font-black text-[#D98B7C] tabular-nums"
                    />
                    <span className="text-base font-bold text-[#5D4037]">วัน</span>
                  </div>
                  <p className="text-[11px] text-[#9A8479] pt-1">
                    นับตั้งแต่วันที่สมัครตัวแทน ({data.joinedDateLabel})
                  </p>
                </div>
              </div>
            )}

            {/* SLIDE 1: Orders Sold This Year */}
            {slide === 1 && (
              <div key={`s1-${runKey}`} className="space-y-4 animate-gift-pop">
                <div className="mx-auto w-20 h-20 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] flex items-center justify-center p-2.5 animate-gift-wiggle">
                  <ShokupanIcon className="w-full h-full" />
                </div>
                <p className="text-xs font-bold text-[#8D6E63]">
                  ตลอดปี {data.thaiYear} ที่ผ่านมา คุณขายไปแล้ว
                </p>
                <div className="flex items-baseline justify-center gap-2">
                  <RollingNumber
                    target={data.yearOrdersCount}
                    runKey={runKey}
                    className="text-5xl sm:text-6xl font-black text-[#5D4037] tabular-nums"
                  />
                  <span className="text-base font-bold text-[#8D6E63]">ออเดอร์</span>
                </div>
                <p className="text-xs text-[#8D6E63] max-w-xs leading-relaxed">
                  {data.yearOrdersCount > 0
                    ? `ขอบคุณที่ช่วยส่งมอบความสุขให้ลูกค้าตลอดทั้งปีจากเตาอบ ${storeName}`
                    : 'ปีหน้ามาเริ่มต้นปั้นออเดอร์แรกไปด้วยกันนะคะ'}
                </p>
              </div>
            )}

            {/* SLIDE 2: Most Sold App */}
            {slide === 2 && (
              <div key={`s2-${runKey}`} className="space-y-4 animate-gift-pop">
                <p className="text-[11px] font-bold text-[#C98A7A]">
                  แอพที่คุณขายมากที่สุดในปี {data.thaiYear}
                </p>
                {data.topProduct ? (
                  <>
                    <div className="mx-auto w-24 h-24 rounded-3xl bg-white border border-[#E8DCCF] overflow-hidden flex items-center justify-center p-2 animate-gift-wiggle">
                      {data.topProduct.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={data.topProduct.imageUrl}
                          alt={data.topProduct.name}
                          className="w-full h-full object-contain rounded-2xl"
                        />
                      ) : (
                        <CroissantIcon className="w-16 h-16" />
                      )}
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-[#5D4037] px-2 leading-snug">
                      {data.topProduct.name}
                    </h3>
                    <div className="inline-flex items-baseline gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF0EB] border border-[#F3CBC0]">
                      <span className="text-xs text-[#9A5B47] font-bold">ขายได้ทั้งหมด</span>
                      <RollingNumber
                        target={data.topProduct.orderCount}
                        runKey={runKey}
                        className="text-lg font-black text-[#8A5040] tabular-nums"
                      />
                      <span className="text-xs text-[#9A5B47] font-bold">ออเดอร์</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mx-auto w-20 h-20 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center p-3">
                      <CroissantIcon className="w-full h-full" />
                    </div>
                    <p className="text-sm font-bold text-[#5D4037]">
                      ยังไม่มีประวัติการขายในปีนี้
                    </p>
                    <p className="text-xs text-[#9A8479]">
                      ปีหน้ามารอดูกันว่าแอพไหนจะเป็นขวัญใจลูกค้าของคุณ
                    </p>
                  </>
                )}
              </div>
            )}

            {/* SLIDE 3: Summary Card */}
            {slide === 3 && (
              <div key={`s3-${runKey}`} className="w-full space-y-4 animate-gift-pop">
                <div className="space-y-1">
                  <span className="px-3 py-0.5 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold">
                    สรุปความทรงจำ {data.thaiYear}
                  </span>
                  <h3 className="text-lg font-black text-[#5D4037]">
                    ขอบคุณที่อยู่ด้วยกันนะคุณ {data.profileName}
                  </h3>
                </div>

                <div className="rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] p-4 space-y-2.5 text-xs text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8D6E63] font-medium">อยู่ด้วยกันมา</span>
                    <span className="font-black text-[#5D4037]">
                      {data.daysTogether.toLocaleString()} วัน
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E8DCCF]/70 pt-2.5">
                    <span className="text-[#8D6E63] font-medium">ยอดขายปี {data.thaiYear}</span>
                    <span className="font-black text-[#5D4037]">
                      {data.yearOrdersCount.toLocaleString()} ออเดอร์
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#E8DCCF]/70 pt-2.5">
                    <span className="text-[#8D6E63] font-medium flex-shrink-0">แอพขายดีที่สุด</span>
                    <span className="font-black text-[#8A5040] truncate text-right">
                      {data.topProduct ? data.topProduct.name : '-'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#8D6E63] leading-relaxed">
                  ขอให้ปีหน้าเป็นปีที่ยอดขายปัง เต็มไปด้วยรอยยิ้มและลูกค้าประจำนะคะ
                </p>
              </div>
            )}
          </div>

          {/* Bottom Controls */}
          <div className="relative z-10 flex items-center justify-between gap-2 pt-2">
            {slide > 0 ? (
              <button
                type="button"
                onClick={() => goToSlide(slide - 1)}
                className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-xs font-bold text-[#6D4C41] inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ย้อนกลับ</span>
              </button>
            ) : (
              <span />
            )}

            {slide < totalSlides - 1 ? (
              <button
                type="button"
                onClick={() => goToSlide(slide + 1)}
                className="px-6 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-xs font-bold text-[#8A5040] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>ต่อไป</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToSlide(0)}
                  className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-xs font-bold text-[#6D4C41] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ดูอีกครั้ง</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-xs font-bold text-[#8A5040] cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}

/**
 * Automatically shows Year-in-Review on December 31 (Asia/Bangkok) once per year.
 * Costs 0 DB queries on every other day of the year.
 */
export function YearWrappedTrigger({
  isLoggedIn,
  storeName,
}: {
  isLoggedIn: boolean;
  storeName?: string | null;
}) {
  const [data, setData] = useState<YearWrappedDataDTO | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) return;
    const { year, monthDay } = getTodayBangkokMonthDay();
    if (monthDay !== '12-31') return;

    const seenKey = `miki_wrapped_seen_${year}`;
    try {
      if (localStorage.getItem(seenKey)) return;
    } catch {
      // Ignore storage errors
    }

    let cancelled = false;
    getMyYearWrappedAction(year)
      .then((res) => {
        if (cancelled || !res.success || !res.data) return;
        setData(res.data);
        setOpen(true);
      })
      .catch(() => {
        // Silent fail
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  const handleClose = () => {
    const { year } = getTodayBangkokMonthDay();
    try {
      localStorage.setItem(`miki_wrapped_seen_${year}`, '1');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  };

  if (!open || !data) return null;

  return (
    <YearWrappedModal
      data={data}
      storeName={storeName || 'Miki App Store'}
      onClose={handleClose}
    />
  );
}
