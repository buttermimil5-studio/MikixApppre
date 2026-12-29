'use client';

import React, { useEffect, useState } from 'react';
import { getAdminMonthlyReportAction } from '@/lib/actions/adminActions';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';

interface DailyPoint {
  day: number;
  dateLabel: string;
  amount: number;
  orders: number;
}

interface ProductSummary {
  productId: string;
  productName: string;
  amount: number;
  orders: number;
}

interface MonthlyReportData {
  yearMonth: string;
  monthLabel: string;
  availableMonths: { value: string; label: string }[];
  daily: DailyPoint[];
  products: ProductSummary[];
  totals: {
    revenue: number;
    orders: number;
    stockCost: number;
    fullCycleCost?: number;
    stockCount: number;
    estimatedProfit: number;
    bannedCount?: number;
    expiredCount?: number;
  };
}

export function MonthlyReportCard() {
  const [selectedYm, setSelectedYm] = useState<string>('');
  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [showProductBreakdown, setShowProductBreakdown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAdminMonthlyReportAction(selectedYm || undefined)
      .then((data) => {
        if (cancelled) return;
        setReport(data);
        if (!selectedYm) {
          setSelectedYm(data.yearMonth);
        }
        // Pre-select the peak sales day so admin immediately sees a useful callout
        const peak = data.daily.reduce<DailyPoint | null>(
          (best, cur) => (!best || cur.amount > best.amount ? cur : best),
          null
        );
        setSelectedDay(peak && peak.amount > 0 ? peak.day : null);
      })
      .catch((err) => {
        console.error('Monthly report error:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedYm]);

  const maxAmount = report
    ? Math.max(1, ...report.daily.map((d) => d.amount))
    : 1;

  const activePoint =
    report && selectedDay !== null
      ? report.daily.find((d) => d.day === selectedDay) || null
      : null;

  return (
    <div className="miki-card p-5 sm:p-6 bg-white border border-[#E8DCCF] space-y-6">
      {/* Header & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2E9DF] pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[#5D4037] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#E5989B]" />
            <span>สรุปยอดขาย & กราฟรายเดือน</span>
          </h2>
          <p className="text-xs text-[#8D6E63]">
            แตะหรือชี้ที่แท่งกราฟเพื่อดูยอดขายและจำนวนออเดอร์ของวันนั้น
          </p>
        </div>

        {report && (
          <select
            value={selectedYm || report.yearMonth}
            onChange={(e) => {
              setLoading(true);
              setSelectedYm(e.target.value);
            }}
            className="px-4 py-2 rounded-full border border-[#E8DCCF] bg-[#FFFDF9] text-xs font-bold text-[#5D4037] self-start sm:self-auto"
          >
            {report.availableMonths.map((m) => (
              <option key={m.value} value={m.value}>
                เดือน {m.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading && !report ? (
        <p className="text-xs text-[#9A8479] text-center py-8">กำลังโหลดสรุปรายเดือน...</p>
      ) : report ? (
        <>
          {/* KPI Row (Revenue / Orders / Stock Cost / Estimated Profit) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#FFFDF8] border border-[#E8DCCF]">
              <p className="text-[11px] font-bold text-[#8D6E63]">ยอดขายรวม</p>
              <p className="text-lg sm:text-xl font-black text-[#5D4037] mt-0.5">
                {report.totals.revenue.toLocaleString()} ฿
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#FFFDF8] border border-[#E8DCCF]">
              <p className="text-[11px] font-bold text-[#8D6E63]">จำนวนออเดอร์</p>
              <p className="text-lg sm:text-xl font-black text-[#5D4037] mt-0.5">
                {report.totals.orders.toLocaleString()} รายการ
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF]">
              <p className="text-[11px] font-bold text-[#8D6E63]">
                ต้นทุนตามวันที่ใช้ ({report.totals.stockCount} แอค)
              </p>
              <p className="text-lg sm:text-xl font-black text-[#7C5C49] mt-0.5">
                {report.totals.stockCost.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ฿
              </p>
              {report.totals.fullCycleCost !== undefined && report.totals.fullCycleCost > 0 && (
                <p className="text-[10px] text-[#9A8479] mt-0.5">
                  ทุนเต็มรอบที่เปิดเดือนนี้: {report.totals.fullCycleCost.toLocaleString()} ฿
                </p>
              )}
            </div>
            <div className="p-4 rounded-2xl bg-[#FFF5F0] border border-[#F0C8BC]">
              <p className="text-[11px] font-bold text-[#9A5B47]">กำไรสุทธิ (ตามจริง)</p>
              <p
                className={`text-lg sm:text-xl font-black mt-0.5 ${
                  report.totals.estimatedProfit >= 0 ? 'text-[#4B6B58]' : 'text-[#A44D3D]'
                }`}
              >
                {report.totals.estimatedProfit >= 0 ? '+' : ''}
                {report.totals.estimatedProfit.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ฿
              </p>
            </div>
          </div>

          {/* Monthly Archived Accounts Summary (Banned vs Expired) */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] font-bold">
              <span>แอคโดนปิดเดือนนี้:</span>
              <span>{(report.totals.bannedCount ?? 0).toLocaleString()} แอค</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[#7C5C49] font-bold">
              <span>แอคหมดอายุเดือนนี้:</span>
              <span>{(report.totals.expiredCount ?? 0).toLocaleString()} แอค</span>
            </span>
          </div>

          {/* Interactive Daily Bar Chart */}
          <div className="rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 min-h-[36px]">
              <p className="text-xs font-bold text-[#5D4037]">
                กราฟยอดขายรายวัน ({report.monthLabel})
              </p>
              {activePoint ? (
                <div className="px-3.5 py-1.5 rounded-full bg-[#FFF0EB] border border-[#F0C8BC] text-xs font-bold text-[#8A5040]">
                  วันที่ {activePoint.dateLabel}: {activePoint.amount.toLocaleString()} ฿ ({activePoint.orders} ออเดอร์)
                </div>
              ) : (
                <span className="text-[11px] text-[#9A8479]">แตะแท่งกราฟเพื่อดูรายละเอียดรายวัน</span>
              )}
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="flex items-end gap-1 sm:gap-1.5 h-44 min-w-[540px] sm:min-w-0 pt-2 border-b border-[#E8DCCF]">
                {report.daily.map((d) => {
                  const pct = d.amount > 0 ? Math.max(4, Math.round((d.amount / maxAmount) * 100)) : 0;
                  const isActive = selectedDay === d.day;

                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDay(d.day)}
                      onMouseEnter={() => setSelectedDay(d.day)}
                      className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer focus:outline-none"
                      title={`${d.dateLabel}: ${d.amount.toLocaleString()} ฿ (${d.orders} ออเดอร์)`}
                    >
                      <div className="w-full flex items-end justify-center h-[88%]">
                        <div
                          className={`w-full max-w-[22px] rounded-t-md transition-all duration-200 ${
                            d.amount === 0
                              ? 'h-[2px] bg-[#EFE6DC]'
                              : isActive
                                ? 'bg-[#D98B7C]'
                                : 'bg-[#F2C3B5] group-hover:bg-[#E5A292]'
                          }`}
                          style={d.amount > 0 ? { height: `${pct}%` } : undefined}
                        />
                      </div>
                      <span
                        className={`text-[9px] mt-1 font-bold leading-none ${
                          isActive ? 'text-[#8A5040]' : 'text-[#9A8479]'
                        }`}
                      >
                        {d.day}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Monthly Product Breakdown Table (Collapsed by default) */}
          <div className="space-y-2.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setShowProductBreakdown((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9] hover:bg-[#FAF4EC] transition-colors cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-black text-[#5D4037]">
                สรุปยอดขายแยกตามสินค้า ({report.monthLabel})
                <span className="ml-2 text-[11px] font-medium text-[#9A8479]">
                  {report.products.length} รายการ
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8D6E63]">
                <span>{showProductBreakdown ? 'ซ่อน' : 'กดดูรายละเอียด'}</span>
                {showProductBreakdown ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showProductBreakdown && (
              report.products.length === 0 ? (
                <p className="text-xs text-[#9A8479] text-center py-6 rounded-2xl border border-dashed border-[#E8DCCF]">
                  ยังไม่มียอดขายในเดือนนี้
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DCCF] text-[#8D6E63] font-bold">
                      <th className="pb-2.5">สินค้า</th>
                      <th className="pb-2.5 text-right">จำนวนออเดอร์</th>
                      <th className="pb-2.5 text-right">ยอดขาย (บาท)</th>
                      <th className="pb-2.5 text-right hidden sm:table-cell">สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2E9DF]">
                    {report.products.map((p) => {
                      const share =
                        report.totals.revenue > 0
                          ? Math.round((p.amount / report.totals.revenue) * 100)
                          : 0;
                      return (
                        <tr key={p.productId} className="text-[#5D4037]">
                          <td className="py-2.5 font-bold">{p.productName}</td>
                          <td className="py-2.5 text-right font-medium text-[#6D4C41]">
                            {p.orders.toLocaleString()} รายการ
                          </td>
                          <td className="py-2.5 text-right font-black text-[#5D4037]">
                            {p.amount.toLocaleString()} ฿
                          </td>
                          <td className="py-2.5 text-right hidden sm:table-cell w-36">
                            <div className="inline-flex items-center gap-2 justify-end">
                              <div className="w-16 h-1.5 rounded-full bg-[#F2E9DF] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#EBB4A3]"
                                  style={{ width: `${share}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-[#9A8479] w-8 text-right">{share}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
