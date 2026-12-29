'use client';

import React, { useState } from 'react';
import { Check, Copy, ExternalLink, ShieldAlert } from 'lucide-react';

function resolveLineUrl(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const val = raw.trim();
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  return `https://line.me/R/ti/p/${encodeURIComponent(val)}`;
}

interface VerifyAgentBannerProps {
  username: string;
  contactLine?: string | null;
}

export function VerifyAgentBanner({ username, contactLine }: VerifyAgentBannerProps) {
  const [copied, setCopied] = useState(false);
  const lineUrl = resolveLineUrl(contactLine);

  const handleCopy = () => {
    navigator.clipboard.writeText(username);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-[#FFF8F2] border border-[#F0CFC4] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[#FFF0EB] border border-[#EDC2B4] flex items-center justify-center flex-shrink-0 mt-0.5">
          <ShieldAlert className="w-4 h-4 text-[#B6715C]" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs sm:text-sm font-bold text-[#5D4037]">
            บัญชีของคุณอยู่ระหว่างรอยืนยันตัวแทน ({username})
          </p>
          <p className="text-[11px] sm:text-xs text-[#8D6E63] leading-relaxed">
            คัดลอกยูสเซอร์แล้วกดทัก LINE ออฟฟิเชียลเพื่อยืนยันตัวตน เมื่อแอดมินยืนยันแล้วจึงจะซื้อในราคาตัวแทนได้ค่ะ
            (ระหว่างรอสามารถเลือกซื้อในราคาหน้าร้านได้ตามปกติ)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={handleCopy}
          className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#5D4037] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#4B6B58]" />
              <span>คัดลอกแล้ว</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#8D6E63]" />
              <span>คัดลอกยูสเซอร์</span>
            </>
          )}
        </button>

        {lineUrl && (
          <a
            href={lineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>ทัก LINE เพื่อยืนยัน</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
