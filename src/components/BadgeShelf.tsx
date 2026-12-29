'use client';

import React, { useState } from 'react';
import {
  ShokupanIcon,
  CroissantIcon,
  CoffeeCupIcon,
  PeachTartIcon,
  CaneleIcon,
  WheatStalkIcon,
  BaguetteIcon,
} from '@/components/BakeryLineIcons';
import { getBadgeCategoryLabel, getBadgeCategoryStyle } from '@/lib/badges';
import type { EarnedBadgeDTO } from '@/lib/actions/badgeActions';
import { X } from 'lucide-react';

export function BadgeIconArtwork({
  iconKey,
  imageUrl,
  alt = 'เหรียญตรา',
  className = 'w-12 h-12',
}: {
  iconKey: string;
  imageUrl?: string | null;
  alt?: string;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt}
        className={`${className} object-contain select-none`}
        onError={() => setImgError(true)}
      />
    );
  }

  switch (iconKey) {
    case 'croissant':
      return <CroissantIcon className={className} />;
    case 'coffee':
      return <CoffeeCupIcon className={className} />;
    case 'peach_tart':
      return <PeachTartIcon className={className} />;
    case 'canele':
      return <CaneleIcon className={className} />;
    case 'wheat':
      return <WheatStalkIcon className={className} />;
    case 'baguette':
      return <BaguetteIcon className={className} />;
    case 'shokupan':
    default:
      return <ShokupanIcon className={className} />;
  }
}

interface BadgeShelfProps {
  badges: EarnedBadgeDTO[];
  title?: string;
  subtitle?: string;
  emptyText?: string;
  slotsPerShelf?: number;
  minShelves?: number;
}

export function BadgeShelf({
  badges,
  title = 'ชั้นสะสมเหรียญตรา',
  subtitle,
  emptyText = 'ยังไม่มีเหรียญตราบนชั้นวางนี้ ทำเควสหรือติดอันดับประจำไตรมาสเพื่อเก็บสะสมได้เลย',
  slotsPerShelf = 4,
  minShelves = 3,
}: BadgeShelfProps) {
  const [selectedBadge, setSelectedBadge] = useState<EarnedBadgeDTO | null>(null);

  const shelfCount = Math.max(minShelves, Math.ceil(badges.length / slotsPerShelf));
  const shelves: (EarnedBadgeDTO | null)[][] = [];

  for (let s = 0; s < shelfCount; s++) {
    const row: (EarnedBadgeDTO | null)[] = [];
    for (let i = 0; i < slotsPerShelf; i++) {
      row.push(badges[s * slotsPerShelf + i] || null);
    }
    shelves.push(row);
  }

  return (
    <div className="space-y-4">
      {/* Optional header */}
      {(title || subtitle) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#5D4037]">{title}</h2>
            {subtitle && (
              <p className="text-[11px] text-[#9A8479] font-medium">{subtitle}</p>
            )}
          </div>
          <span className="px-3 py-1 rounded-full bg-[#FAF6F0] border border-[#E8DCCF] text-[11px] font-bold text-[#7D6659]">
            สะสมแล้ว {badges.length} เหรียญ
          </span>
        </div>
      )}

      {/* Cozy 3-Tier Matte Wooden-Cream Cafe Display Cabinet */}
      <div className="rounded-[1.75rem] border border-[#E2D3C1] bg-[#FAF4EC] p-3 sm:p-5 space-y-4 sm:space-y-5">
        {shelves.map((row, rowIdx) => (
          <div key={rowIdx} className="relative">
            {/* Shelf items sitting cleanly on the plank */}
            <div className="grid grid-cols-4 gap-2 sm:gap-4 px-1 sm:px-3 pb-2">
              {row.map((badge, colIdx) => {
                if (!badge) {
                  return (
                    <div
                      key={`empty-${rowIdx}-${colIdx}`}
                      className="flex flex-col items-center justify-end gap-1.5 min-h-[84px] sm:min-h-[104px]"
                    >
                      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-dashed border-[#DFCFC0] bg-[#F5ECE1]/60 flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#DECDBB]" />
                      </div>
                      <span className="text-[9px] sm:text-[10px] text-[#C2B0A0] font-medium truncate max-w-full">
                        ช่องว่าง
                      </span>
                    </div>
                  );
                }

                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setSelectedBadge(badge)}
                    className="group flex flex-col items-center justify-end gap-1.5 min-h-[84px] sm:min-h-[104px] cursor-pointer focus:outline-none"
                    title={badge.name}
                  >
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white border border-[#E8DCCF] group-hover:border-[#E5B8A8] flex items-center justify-center p-1.5 transition-transform duration-150 group-hover:-translate-y-0.5">
                      <BadgeIconArtwork
                        iconKey={badge.iconKey}
                        imageUrl={badge.imageUrl}
                        alt={badge.name}
                        className="w-full h-full"
                      />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-bold text-[#6D4C41] truncate max-w-[72px] sm:max-w-[110px] px-1">
                      {badge.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Flat matte wooden-cream shelf plank */}
            <div className="w-full">
              <div className="h-2.5 sm:h-3 rounded-full bg-[#E8D8C6] border border-[#DBC7B1]" />
              <div className="h-1.5 mx-2 rounded-b-lg bg-[#EDE2D4]/70" />
            </div>
          </div>
        ))}
      </div>

      {badges.length === 0 && (
        <p className="text-center text-xs text-[#9A8479] font-medium px-2">{emptyText}</p>
      )}

      {/* Flat Minimal Badge Detail Modal */}
      {selectedBadge && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs"
          onClick={() => setSelectedBadge(null)}
        >
          <div
            className="w-full max-w-xs bg-[#FFFDF9] border border-[#E8DCCF] rounded-[1.75rem] p-6 text-center space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="absolute right-4 top-4 p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] transition-colors cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center gap-3 pt-1">
              <div className="w-24 h-24 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center p-3">
                <BadgeIconArtwork
                  iconKey={selectedBadge.iconKey}
                  imageUrl={selectedBadge.imageUrl}
                  alt={selectedBadge.name}
                  className="w-full h-full"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getBadgeCategoryStyle(selectedBadge.category)}`}
                >
                  {getBadgeCategoryLabel(selectedBadge.category)}
                </span>
                {selectedBadge.seasonLabel && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFFDF5] border border-[#E8DCCF] text-[#7D6659]">
                    {selectedBadge.seasonLabel}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-black text-[#5D4037]">{selectedBadge.name}</h3>
                {selectedBadge.description && (
                  <p className="text-xs text-[#8D6E63] leading-relaxed">
                    {selectedBadge.description}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#F2E9DF] text-[11px] text-[#9A8479] space-y-0.5">
              {selectedBadge.note && <p className="font-medium text-[#7D6659]">{selectedBadge.note}</p>}
              <p>
                ได้รับเมื่อ{' '}
                {new Date(selectedBadge.earnedAt).toLocaleDateString('th-TH', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
