'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface RegisterCatModalProps {
  isOpen: boolean;
  isSuccess: boolean;
  memberName: string;
  username?: string;
  referrerName?: string | null;
  lineOaUrl?: string | null;
  onProceed: () => void;
}

export function RegisterCatModal({
  isOpen,
  isSuccess,
  memberName,
  username,
  referrerName,
  lineOaUrl,
  onProceed,
}: RegisterCatModalProps) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const messages = useMemo(
    () => [
      'น้องแมวกำลังสมัครสมาชิกให้น้า',
      'กำลังเตรียมข้อมูลตัวแทน',
      'รอสักครู่นะคะ',
    ],
    []
  );

  useEffect(() => {
    if (!isOpen || isSuccess) return;

    const timer = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 2400);

    return () => clearInterval(timer);
  }, [isOpen, isSuccess, messages.length]);

  const handleCopyUsername = () => {
    if (!username) return;
    navigator.clipboard.writeText(username);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs">
      <div className="relative w-full max-w-sm bg-white border border-[#E8DCCF] rounded-3xl p-6 sm:p-7 text-center">
        {!isSuccess ? (
          <div className="flex flex-col items-center space-y-4">
            <div className="relative bg-[#FFF8F3] border border-[#FFD9CE] rounded-2xl px-4 py-3 max-w-[260px]">
              <div className="text-xs sm:text-sm font-bold text-[#5D4037] flex items-center justify-center min-h-[24px]">
                <span>{messages[msgIndex]}</span>
                <span className="inline-flex items-center gap-1 ml-1.5 flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB4A2] animate-typing-dot-1" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB4A2] animate-typing-dot-2" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB4A2] animate-typing-dot-3" />
                </span>
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#FFF8F3] border-b border-r border-[#FFD9CE] rotate-45" />
            </div>

            <div className="w-32 h-32 flex items-center justify-center pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/cat-mascot.png"
                alt="น้องแมวมิกิ"
                draggable={false}
                className="w-28 h-auto object-contain select-none"
              />
            </div>

            <p className="text-[11px] text-[#A1887F] font-medium pt-1">
              ระบบกำลังเชื่อมต่อและบันทึกข้อมูลตัวแทน
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-4">
            <div className="w-24 h-24 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/cat-mascot.png"
                alt="น้องแมวมิกิ"
                draggable={false}
                className="w-20 h-auto object-contain select-none"
              />
            </div>

            <div className="bg-[#FFF8F3] border border-[#FFD9CE] rounded-2xl p-4 w-full text-center space-y-2">
              <h3 className="text-sm sm:text-base font-bold text-[#5D4037] leading-snug">
                สมัครสมาชิกสำเร็จ <span className="text-[#B6715C] font-black">{memberName || 'ตัวแทนใหม่'}</span>
              </h3>
              <p className="text-xs font-medium text-[#8D6E63] leading-relaxed">
                คัดลอกยูสเซอร์ด้านล่างแล้วส่งให้แอดมินทาง LINE ออฟฟิเชียลเพื่อยืนยันตัวตน เมื่อแอดมินยืนยันแล้วจึงจะนำยูสเซอร์ไปเข้าสู่ระบบร้านได้ค่ะ
              </p>

              {referrerName && (
                <p className="text-[11px] font-bold text-[#4B6B58] bg-[#EEF5F0] border border-[#CFE0D4] rounded-xl px-3 py-1.5">
                  บันทึกรหัสเชิญจาก &quot;{referrerName}&quot; แล้ว (รับ +5 เครดิตเมื่อสั่งซื้อครั้งแรก)
                </p>
              )}

              {username && (
                <div className="mt-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#E8DCCF] flex items-center justify-between gap-2">
                  <div className="text-left min-w-0">
                    <span className="text-[10px] font-bold text-[#9A8479] block">
                      ยูสเซอร์ของคุณ
                    </span>
                    <span className="text-sm font-black font-mono text-[#5D4037] break-all">
                      {username}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUsername}
                    className="px-3 py-1.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#EDC2B4] text-[#8A5040] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap flex-shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกยูสเซอร์</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="w-full pt-1 space-y-2">
              {lineOaUrl && (
                <a
                  href={lineOaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-full text-xs sm:text-sm font-bold bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#EDC2B4] text-[#8A5040] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>ไปที่ LINE ออฟฟิเชียลเพื่อยืนยันตัวตน</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={onProceed}
                className="w-full py-2.5 rounded-full text-xs font-bold bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] transition-colors cursor-pointer"
              >
                ไปหน้าเข้าสู่ระบบ
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RegisterCatModal;
