'use client';

import React, { useEffect, useState } from 'react';
import {
  getAdminGiftsDataAction,
  sendGiftAction,
  deleteGiftAction,
  getAdminGreetingCardAction,
  updateGreetingCardAction,
} from '@/lib/actions/giftActions';
import { Gift, Trash2, CheckCircle2, AlertCircle, Eye, X, ExternalLink, Mail } from 'lucide-react';
import { CozyGiftBoxSvg, CozyGreetingCardModal, CafeConfettiBurst } from '@/components/GiftBoxModal';
import { YearWrappedModal } from '@/components/YearWrappedModal';
import { getMyYearWrappedAction, type YearWrappedDataDTO } from '@/lib/actions/wrappedActions';
import { playGiftOpenSound, playGreetingChime } from '@/lib/soundEffects';

interface GiftRow {
  id: string;
  userId: string;
  username: string;
  profileName: string;
  title: string;
  message: string;
  rewardType: string;
  creditAmount: number;
  productName: string | null;
  itemName: string | null;
  orderNumber: string | null;
  status: string;
  createdAt: string;
  openedAt: string | null;
}

interface ProductLite {
  id: string;
  name: string;
  price: number;
}

interface UserLite {
  id: string;
  username: string;
  profileName: string;
  role: string;
}

export function GiftsTab() {
  const [subTab, setSubTab] = useState<'GIFTS' | 'GREETING'>('GIFTS');
  const [loading, setLoading] = useState(true);
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [products, setProducts] = useState<ProductLite[]>([]);
  const [users, setUsers] = useState<UserLite[]>([]);
  const [currentQuarterLabel, setCurrentQuarterLabel] = useState('');
  const [defaultContactLine, setDefaultContactLine] = useState('');
  const [storeName, setStoreName] = useState('Miki App Store');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Send gift form state
  const [targetGroup, setTargetGroup] = useState<
    'SINGLE' | 'TOP_1' | 'TOP_3' | 'TOP_10_PERCENT' | 'ALL_ACTIVE'
  >('SINGLE');
  const [userSearch, setUserSearch] = useState('');
  const [userId, setUserId] = useState('');
  const [seasonLabel, setSeasonLabel] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [rewardType, setRewardType] = useState<'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM'>('CREDIT');
  const [creditAmount, setCreditAmount] = useState<number>(100);
  const [productId, setProductId] = useState('');
  const [itemName, setItemName] = useState('');
  const [contactUrl, setContactUrl] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [sending, setSending] = useState(false);

  // Greeting card form state
  const [greetingEnabled, setGreetingEnabled] = useState(false);
  const [greetingDate, setGreetingDate] = useState('2027-01-01');
  const [greetingTitle, setGreetingTitle] = useState('สวัสดีปีใหม่ 2570');
  const [greetingMessage, setGreetingMessage] = useState(
    'ขอบคุณที่อยู่ด้วยกันตลอดปีที่ผ่านมานะคะ ขอให้ปีใหม่นี้เต็มไปด้วยความสุขและขายดีทุกวันเลย'
  );
  const [greetingButtonText, setGreetingButtonText] = useState('รับพรและเปิดของขวัญ');
  const [savingGreeting, setSavingGreeting] = useState(false);

  // Preview modals (simulation only — no DB write, no stock/credit touched)
  const [greetingPreviewOpen, setGreetingPreviewOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewOpened, setPreviewOpened] = useState(false);
  const [previewBurstKey, setPreviewBurstKey] = useState(0);
  const [wrappedPreviewData, setWrappedPreviewData] = useState<YearWrappedDataDTO | null>(null);
  const [wrappedLoading, setWrappedLoading] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const refreshData = async () => {
    try {
      const [data, card] = await Promise.all([
        getAdminGiftsDataAction(),
        getAdminGreetingCardAction(),
      ]);
      setGifts(data.gifts);
      setProducts(data.products);
      setUsers(data.users);
      setCurrentQuarterLabel(data.currentQuarterLabel);
      setDefaultContactLine(data.defaultContactLine);
      setSeasonLabel((prev) => prev || data.currentQuarterLabel);
      setProductId((prev) => prev || data.products[0]?.id || '');

      setStoreName(card.storeName);
      setGreetingEnabled(card.greetingEnabled);
      setGreetingDate(card.greetingDate || '');
      setGreetingTitle(card.greetingTitle);
      setGreetingMessage(card.greetingMessage);
      setGreetingButtonText(card.greetingButtonText);
    } catch (err: unknown) {
      showNotice('error', err instanceof Error ? err.message : 'โหลดข้อมูลกล่องของขวัญไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAdminGiftsDataAction(), getAdminGreetingCardAction()])
      .then(([data, card]) => {
        if (cancelled) return;
        setGifts(data.gifts);
        setProducts(data.products);
        setUsers(data.users);
        setCurrentQuarterLabel(data.currentQuarterLabel);
        setDefaultContactLine(data.defaultContactLine);
        setSeasonLabel((prev) => prev || data.currentQuarterLabel);
        setProductId((prev) => prev || data.products[0]?.id || '');

        setStoreName(card.storeName);
        setGreetingEnabled(card.greetingEnabled);
        setGreetingDate(card.greetingDate || '');
        setGreetingTitle(card.greetingTitle);
        setGreetingMessage(card.greetingMessage);
        setGreetingButtonText(card.greetingButtonText);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        showNotice('error', err instanceof Error ? err.message : 'โหลดข้อมูลกล่องของขวัญไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const res = await sendGiftAction({
      targetGroup,
      userId: targetGroup === 'SINGLE' ? userId : undefined,
      seasonLabel: targetGroup !== 'SINGLE' ? seasonLabel : undefined,
      title,
      message,
      rewardType,
      creditAmount: rewardType === 'CREDIT' ? creditAmount : undefined,
      productId: rewardType === 'APP_PRODUCT' ? productId : undefined,
      itemName: rewardType === 'CONTACT_ITEM' ? itemName : undefined,
      contactUrl: rewardType === 'CONTACT_ITEM' ? contactUrl : undefined,
      contactNote: rewardType === 'CONTACT_ITEM' ? contactNote : undefined,
    });
    setSending(false);

    if (res.success) {
      setTitle('');
      setMessage('');
      setItemName('');
      setContactNote('');
      showNotice('success', res.message || 'ส่งกล่องของขวัญเรียบร้อย');
      await refreshData();
    } else {
      showNotice('error', res.error || 'ส่งกล่องของขวัญไม่สำเร็จ');
    }
  };

  const handleSaveGreeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGreeting(true);
    const res = await updateGreetingCardAction({
      greetingEnabled,
      greetingDate,
      greetingTitle,
      greetingMessage,
      greetingButtonText,
    });
    setSavingGreeting(false);

    if (res.success) {
      showNotice('success', 'บันทึกการตั้งค่าการ์ดอวยพรเรียบร้อยแล้ว');
    } else {
      showNotice('error', 'บันทึกการ์ดอวยพรไม่สำเร็จ');
    }
  };

  const handleDelete = async (g: GiftRow) => {
    if (!confirm(`ลบกล่องของขวัญ "${g.title}" ของ @${g.username} หรือไม่?`)) return;
    const res = await deleteGiftAction(g.id);
    if (res.success) {
      setGifts((prev) => prev.filter((item) => item.id !== g.id));
      showNotice('success', 'ลบรายการแล้ว');
    } else {
      showNotice('error', res.error || 'ลบไม่สำเร็จ');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.profileName.toLowerCase().includes(q)
    );
  });

  const renderRewardSummary = (g: GiftRow) => {
    if (g.rewardType === 'CREDIT') return `+${g.creditAmount.toLocaleString()} เครดิต`;
    if (g.rewardType === 'APP_PRODUCT') return `สินค้า: ${g.productName || '-'}`;
    return `ของขวัญ: ${g.itemName || '-'}`;
  };

  const previewTitle = title.trim() || 'ของขวัญปีใหม่ 2570';
  const previewMessage = message.trim() || 'ขอบคุณที่อยู่ด้วยกันตลอดปี ขอให้ขายดีตลอดปีใหม่';
  const selectedProd = products.find((p) => p.id === productId);
  const rawUrl = contactUrl.trim() || defaultContactLine.trim();
  const previewLink = rawUrl
    ? rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
      ? rawUrl
      : `https://line.me/R/ti/p/${encodeURIComponent(rawUrl)}`
    : null;

  return (
    <div className="space-y-5">
      {/* Sub-tab header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF]">
          <button
            type="button"
            onClick={() => setSubTab('GIFTS')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'GIFTS'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>ส่งกล่องของขวัญ</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('GREETING')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'GREETING'
                ? 'bg-white text-[#5D4037] border border-[#E8DCCF]'
                : 'text-[#8D6E63]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>การ์ดอวยพร (ปีใหม่)</span>
          </button>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
            greetingEnabled
              ? 'bg-[#E5EFE8] text-[#4B6B58] border-[#CFE0D4]'
              : 'bg-[#FAF4EC] text-[#9A8479] border-[#E8DCCF]'
          }`}
        >
          การ์ดอวยพร: {greetingEnabled ? `เปิด (${greetingDate || 'ทุกวัน'})` : 'ปิดอยู่'}
        </span>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
            feedback.type === 'success'
              ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
              : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {subTab === 'GREETING' ? (
        <form
          onSubmit={handleSaveGreeting}
          className="miki-card p-5 sm:p-6 bg-white border border-[#E8DCCF] space-y-5"
        >
          <div className="border-b border-[#F2E9DF] pb-3">
            <h2 className="text-lg font-black text-[#5D4037] flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#E5989B]" />
              <span>ตั้งค่าการ์ดอวยพร</span>
            </h2>
            <p className="text-xs text-[#8D6E63]">
              เมื่อถึงวันที่กำหนด (ตามเวลาไทย) ผู้ที่เปิดเว็บจะเจอการ์ดอวยพรก่อน และหากมีกล่องของขวัญค้างอยู่ พอกดปุ่มบนการ์ดจะต่อเข้าหน้าเปิดกล่องของขวัญให้อัตโนมัติ
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <label className="inline-flex items-center gap-2.5 font-bold text-[#5D4037] cursor-pointer">
              <input
                type="checkbox"
                checked={greetingEnabled}
                onChange={(e) => setGreetingEnabled(e.target.checked)}
                className="w-4 h-4"
              />
              <span>เปิดใช้งานการ์ดอวยพร</span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-[#5D4037] mb-1">
                  วันที่แสดง (เว้นว่าง = แสดงทันทีทุกวัน)
                </label>
                <input
                  type="date"
                  value={greetingDate}
                  onChange={(e) => setGreetingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
                <p className="text-[11px] text-[#9A8479] mt-1">
                  ตั้งเป็น 2027-01-01 เพื่อให้แสดงเฉพาะวันขึ้นปีใหม่ 1 ม.ค. 2570
                </p>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">
                  ข้อความปุ่มเมื่อมีของขวัญ
                </label>
                <input
                  type="text"
                  value={greetingButtonText}
                  onChange={(e) => setGreetingButtonText(e.target.value)}
                  placeholder="รับพรและเปิดของขวัญ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#5D4037] mb-1">หัวข้อบนการ์ด</label>
              <input
                type="text"
                value={greetingTitle}
                onChange={(e) => setGreetingTitle(e.target.value)}
                placeholder="สวัสดีปีใหม่ 2570"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#5D4037] mb-1">
                ข้อความอวยพร (กด Enter เพื่อขึ้นบรรทัดใหม่ได้)
              </label>
              <textarea
                rows={4}
                value={greetingMessage}
                onChange={(e) => setGreetingMessage(e.target.value)}
                placeholder="เขียนคำอวยพรจากใจถึงลูกค้าและตัวแทน..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037] leading-relaxed"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#F2E9DF]">
            <button
              type="button"
              disabled={wrappedLoading}
              onClick={async () => {
                setWrappedLoading(true);
                const res = await getMyYearWrappedAction();
                setWrappedLoading(false);
                if (res.success && res.data) {
                  setWrappedPreviewData(res.data);
                } else {
                  showNotice('error', res.error || 'โหลดข้อมูลความทรงจำไม่สำเร็จ');
                }
              }}
              className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{wrappedLoading ? 'กำลังโหลด...' : 'ดูตัวอย่างความทรงจำ 31 ธ.ค.'}</span>
            </button>
            <button
              type="button"
              onClick={() => setGreetingPreviewOpen(true)}
              className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>ดูตัวอย่างการ์ด (ต่อกล่องของขวัญ)</span>
            </button>
            <button
              type="submit"
              disabled={savingGreeting}
              className="px-6 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] font-bold text-xs cursor-pointer disabled:opacity-60"
            >
              {savingGreeting ? 'กำลังบันทึก...' : 'บันทึกการ์ดอวยพร'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Send Gift Form */}
          <form
            onSubmit={handleSend}
            className="miki-card p-5 sm:p-6 bg-white border border-[#E8DCCF] space-y-5"
          >
            <div className="border-b border-[#F2E9DF] pb-3">
              <h2 className="text-lg font-black text-[#5D4037] flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#E5989B]" />
                <span>ส่งกล่องของขวัญ</span>
              </h2>
              <p className="text-xs text-[#8D6E63]">
                กล่องของขวัญจะเด้งขึ้นให้ผู้รับกดเปิดลุ้นของรางวัลได้ทันที และส่งซ้ำให้คนเดิมได้หลายกล่อง (เช่น ส่งกล่องเครดิต + กล่องสติ๊กเกอร์ ผู้รับจะเปิดทีละกล่องเรียงต่อกัน)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">กลุ่มผู้รับ</label>
                  <select
                    value={targetGroup}
                    onChange={(e) =>
                      setTargetGroup(
                        e.target.value as
                          | 'SINGLE'
                          | 'TOP_1'
                          | 'TOP_3'
                          | 'TOP_10_PERCENT'
                          | 'ALL_ACTIVE'
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  >
                    <option value="SINGLE">ส่งรายคน</option>
                    <option value="TOP_1">อันดับ 1 ประจำไตรมาส</option>
                    <option value="TOP_3">Top 3 ประจำไตรมาส</option>
                    <option value="TOP_10_PERCENT">Top 10% ของเว็บ</option>
                    <option value="ALL_ACTIVE">ตัวแทนที่มีออเดอร์ทุกคนในไตรมาส</option>
                  </select>
                </div>

                {targetGroup === 'SINGLE' ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="พิมพ์ค้นหาชื่อเล่นหรือ @username..."
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                    />
                    <select
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                    >
                      <option value="">-- เลือกผู้รับ ({filteredUsers.length}) --</option>
                      {filteredUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.profileName} (@{u.username})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-[#5D4037] mb-1">
                      อ้างอิงไตรมาส (เช่น {currentQuarterLabel})
                    </label>
                    <input
                      type="text"
                      value={seasonLabel}
                      onChange={(e) => setSeasonLabel(e.target.value)}
                      placeholder="Q4 2026"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">หัวข้อกล่องของขวัญ *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ของขวัญปีใหม่ 2570"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ข้อความอวยพร (แสดงตอนเปิดกล่อง)</label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="เช่น ขอบคุณที่อยู่ด้วยกันตลอดปี ขอให้ขายดีตลอดปีใหม่"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ประเภทของรางวัล</label>
                  <select
                    value={rewardType}
                    onChange={(e) =>
                      setRewardType(e.target.value as 'CREDIT' | 'APP_PRODUCT' | 'CONTACT_ITEM')
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  >
                    <option value="CREDIT">เครดิต (เติมเข้ากระเป๋าอัตโนมัติ)</option>
                    <option value="APP_PRODUCT">แอพในร้าน (ตัดสต็อกแจกอัตโนมัติ)</option>
                    <option value="CONTACT_ITEM">ของขวัญทักมารับ (สติ๊กเกอร์ / ธีม / อิโมจิ)</option>
                  </select>
                </div>

                {rewardType === 'CREDIT' && (
                  <div>
                    <label className="block font-bold text-[#5D4037] mb-1">จำนวนเครดิต (บาท)</label>
                    <input
                      type="number"
                      min={1}
                      step="any"
                      value={creditAmount}
                      onChange={(e) => setCreditAmount(Number(e.target.value))}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                    />
                  </div>
                )}

                {rewardType === 'APP_PRODUCT' && (
                  <div>
                    <label className="block font-bold text-[#5D4037] mb-1">เลือกแอพ / สินค้าในร้าน</label>
                    <select
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                    >
                      <option value="">-- เลือกสินค้า --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#9A8479] mt-1">
                      เมื่อผู้รับกดเปิด ระบบจะตัดสต็อกว่าง 1 ช่องและสร้างออเดอร์ราคา 0 บาทให้อัตโนมัติ
                    </p>
                  </div>
                )}

                {rewardType === 'CONTACT_ITEM' && (
                  <>
                    <div>
                      <label className="block font-bold text-[#5D4037] mb-1">ชื่อของขวัญ *</label>
                      <input
                        type="text"
                        required
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        placeholder="เช่น สติ๊กเกอร์ LINE ชุดน้องแมว / ธีม / อิโมจิ"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#5D4037] mb-1">
                        ลิงก์ทักมารับ (เว้นว่างจะใช้ LINE ร้าน: {defaultContactLine || 'ไม่ได้ตั้งค่า'})
                      </label>
                      <input
                        type="text"
                        value={contactUrl}
                        onChange={(e) => setContactUrl(e.target.value)}
                        placeholder="https://line.me/R/ti/p/@..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#5D4037] mb-1">คำแนะนำการรับ</label>
                      <input
                        type="text"
                        value={contactNote}
                        onChange={(e) => setContactNote(e.target.value)}
                        placeholder="เช่น แคปหน้าจอนี้ทักไลน์เพื่อเลือกลายที่ต้องการ"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F2E9DF]">
              <button
                type="button"
                onClick={() => {
                  setPreviewOpened(false);
                  setPreviewOpen(true);
                }}
                className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF4EC] border border-[#E8DCCF] text-[#6D4C41] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>ดูตัวอย่างก่อนส่ง</span>
              </button>
              <button
                type="submit"
                disabled={sending}
                className="px-6 py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                {sending ? 'กำลังส่งกล่องของขวัญ...' : 'ส่งกล่องของขวัญเลย'}
              </button>
            </div>
          </form>

          {/* Sent Gifts History */}
          <div className="miki-card p-5 sm:p-6 bg-white border border-[#E8DCCF] space-y-3 overflow-x-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#5D4037]">
                ประวัติกล่องของขวัญที่ส่ง ({gifts.length})
              </h3>
            </div>

            {loading ? (
              <p className="text-xs text-[#9A8479] text-center py-6">กำลังโหลด...</p>
            ) : gifts.length === 0 ? (
              <p className="text-xs text-[#9A8479] text-center py-6">ยังไม่มีประวัติการส่งกล่องของขวัญ</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DCCF] text-[#8D6E63] font-bold">
                    <th className="pb-2.5">ผู้รับ</th>
                    <th className="pb-2.5">กล่องของขวัญ</th>
                    <th className="pb-2.5">ของรางวัล</th>
                    <th className="pb-2.5">สถานะ</th>
                    <th className="pb-2.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2E9DF]">
                  {gifts.map((g) => (
                    <tr key={g.id} className="text-[#5D4037]">
                      <td className="py-2.5">
                        <p className="font-bold">{g.profileName}</p>
                        <p className="text-[10px] text-[#9A8479] font-mono">@{g.username}</p>
                      </td>
                      <td className="py-2.5">
                        <p className="font-bold">{g.title}</p>
                        <p className="text-[10px] text-[#9A8479]">
                          {new Date(g.createdAt).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </td>
                      <td className="py-2.5 text-[#6D4C41]">
                        <p>{renderRewardSummary(g)}</p>
                        {g.orderNumber && (
                          <p className="text-[10px] font-mono text-[#9A8479]">{g.orderNumber}</p>
                        )}
                      </td>
                      <td className="py-2.5">
                        {g.status === 'OPENED' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[10px] font-bold">
                            เปิดแล้ว
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0EB] border border-[#F3CBC0] text-[#9A5B47] text-[10px] font-bold">
                            ยังไม่เปิด
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(g)}
                          className="p-1.5 rounded-full border border-[#F3CBC0] bg-[#FFF5F2] text-[#A44D3D] hover:bg-[#FFE8E2] cursor-pointer"
                          title="ลบ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* Greeting Card Preview Modal -> continues into Gift Box Preview */}
      {greetingPreviewOpen && (
        <CozyGreetingCardModal
          storeName={storeName}
          title={greetingTitle.trim() || 'สวัสดีปีใหม่ 2570'}
          message={greetingMessage.trim() || 'ขอบคุณที่อยู่ด้วยกันตลอดปีที่ผ่านมานะคะ'}
          buttonText={greetingButtonText.trim() || 'รับพรและเปิดของขวัญ'}
          hasGift={true}
          isPreview={true}
          onContinue={() => {
            playGreetingChime();
            setGreetingPreviewOpen(false);
            setPreviewOpened(false);
            setPreviewOpen(true);
          }}
          onClose={() => setGreetingPreviewOpen(false)}
        />
      )}

      {/* Preview Gift Box Modal (Simulation only) */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#5D4037]/25 backdrop-blur-xs"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FFFDF9] border border-[#E8DCCF] rounded-[2rem] p-6 sm:p-7 text-center space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] text-[10px] font-bold text-[#8D6E63]">
              โหมดตัวอย่าง (ไม่หักสต็อก / ไม่บันทึกจริง)
            </span>

            {!previewOpened ? (
              <>
                <div className="flex flex-col items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#FFF0EB] border border-[#F3CBC0] text-[#9A5B47] text-[10px] font-bold">
                    มีกล่องของขวัญสำหรับคุณ
                  </span>
                  <div className="animate-gift-wiggle">
                    <CozyGiftBoxSvg opened={false} className="w-28 h-28" />
                  </div>
                  <h2 className="text-lg font-black text-[#5D4037] leading-snug">
                    {previewTitle}
                  </h2>
                  <p className="text-xs text-[#8D6E63]">
                    กดเปิดกล่องเพื่อลุ้นดูของขวัญจากทางร้านได้เลย
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playGiftOpenSound();
                      setPreviewBurstKey((prev) => prev + 1);
                      setPreviewOpened(true);
                    }}
                    className="w-full py-2.5 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] font-bold text-sm cursor-pointer"
                  >
                    เปิดกล่องของขวัญ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="w-full py-2 rounded-full text-xs font-medium text-[#9A8479] hover:text-[#5D4037] cursor-pointer"
                  >
                    ไว้เปิดทีหลัง
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4 relative animate-gift-pop">
                <CafeConfettiBurst burstKey={previewBurstKey} />
                <div className="flex flex-col items-center gap-2">
                  <CozyGiftBoxSvg opened={true} className="w-24 h-24" />
                  <span className="px-3 py-0.5 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold">
                    เปิดกล่องแล้ว
                  </span>
                  <h2 className="text-lg font-black text-[#5D4037]">{previewTitle}</h2>
                  {previewMessage && (
                    <p className="text-xs text-[#8D6E63] leading-relaxed">{previewMessage}</p>
                  )}
                </div>

                {rewardType === 'CREDIT' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-1">
                    <p className="text-[11px] font-bold text-[#9A8479]">คุณได้รับเครดิต</p>
                    <p className="text-2xl font-black text-[#5D4037]">
                      +{(Number(creditAmount) || 0).toLocaleString()} เครดิต
                    </p>
                    <p className="text-[11px] text-[#7D6659]">
                      เติมเข้ากระเป๋าอัตโนมัติเรียบร้อยแล้ว (ตัวอย่าง)
                    </p>
                  </div>
                )}

                {rewardType === 'APP_PRODUCT' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] text-left space-y-2 text-xs">
                    <div className="text-center pb-2 border-b border-[#E8DCCF]">
                      <p className="text-[10px] font-bold text-[#9A8479]">คุณได้รับสินค้า</p>
                      <p className="text-sm font-black text-[#5D4037]">
                        {selectedProd?.name || 'ชื่อสินค้าในร้าน (ตัวอย่าง)'}
                      </p>
                      <p className="text-[10px] font-mono text-[#8D6E63]">GIFT-EXAMPLE-0001</p>
                    </div>
                    <p className="text-[11px] text-[#6D4C41]">
                      อีเมล / ไอดี: <span className="font-mono font-bold">example@miki.app</span>
                    </p>
                    <p className="text-[11px] text-[#6D4C41]">
                      รหัสผ่าน: <span className="font-mono font-bold">••••••••</span>
                    </p>
                    <p className="text-[10px] text-[#9A8479] text-center pt-1">
                      ของจริงจะดึงจากสต็อกว่างอัตโนมัติและดูย้อนหลังได้ที่ประวัติการซื้อ
                    </p>
                  </div>
                )}

                {rewardType === 'CONTACT_ITEM' && (
                  <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8DCCF] space-y-3">
                    <div>
                      <p className="text-[10px] font-bold text-[#9A8479]">คุณได้รับของขวัญ</p>
                      <p className="text-base font-black text-[#5D4037]">
                        {itemName.trim() || 'สติ๊กเกอร์ LINE ชุดน้องแมว'}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#7D6659] leading-relaxed">
                      {contactNote.trim() || 'แคปหน้าจอนี้แล้วกดปุ่มด้านล่างเพื่อทักมารับของขวัญได้เลย'}
                    </p>
                    {previewLink && (
                      <a
                        href={previewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <span>กดทักมารับของขวัญ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewOpened(false)}
                    className="w-full py-2 rounded-full border border-[#E8DCCF] bg-white text-xs font-bold text-[#6D4C41] cursor-pointer"
                  >
                    ลองกดเปิดใหม่อีกรอบ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="w-full py-2 rounded-full text-xs font-medium text-[#9A8479] hover:text-[#5D4037] cursor-pointer"
                  >
                    ปิดตัวอย่าง
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Year-in-Review Preview Modal */}
      {wrappedPreviewData && (
        <YearWrappedModal
          data={wrappedPreviewData}
          storeName={storeName}
          isPreview={true}
          onClose={() => setWrappedPreviewData(null)}
        />
      )}
    </div>
  );
}
