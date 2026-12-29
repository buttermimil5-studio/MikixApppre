'use client';

import React, { useEffect, useState } from 'react';
import {
  getAdminBadgesDataAction,
  saveBadgeAction,
  deleteBadgeAction,
  saveQuestAction,
  deleteQuestAction,
  grantBadgeToUserAction,
  revokeUserBadgeAction,
  getBadgeHoldersAction,
  grantSeasonalBadgeAction,
} from '@/lib/actions/badgeActions';
import {
  BADGE_ICON_OPTIONS,
  BADGE_CATEGORY_OPTIONS,
  QUEST_TYPE_OPTIONS,
  getBadgeCategoryLabel,
  getBadgeCategoryStyle,
  getQuestTypeLabel,
  getQuestUnit,
} from '@/lib/badges';
import { BadgeIconArtwork } from '@/components/BadgeShelf';
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  Gift,
  Award,
  ScrollText,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface AdminBadgeItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  iconKey: string;
  category: string;
  seasonLabel: string;
  isActive: boolean;
  sortOrder: number;
  holdersCount: number;
  questsCount: number;
}

interface AdminQuestItem {
  id: string;
  title: string;
  description: string;
  type: string;
  targetValue: number;
  seasonLabel: string;
  rewardBadgeId: string;
  rewardBadgeName: string;
  rewardBadgeIconKey: string;
  rewardBadgeImageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

interface AdminUserLite {
  id: string;
  username: string;
  profileName: string;
  role: string;
}

interface HolderItem {
  userId: string;
  username: string;
  profileName: string;
  source: string;
  note: string;
  earnedAt: string;
}

export function BadgesTab() {
  const [subTab, setSubTab] = useState<'BADGES' | 'QUESTS' | 'GRANT'>('BADGES');
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState<AdminBadgeItem[]>([]);
  const [quests, setQuests] = useState<AdminQuestItem[]>([]);
  const [users, setUsers] = useState<AdminUserLite[]>([]);
  const [currentQuarterLabel, setCurrentQuarterLabel] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Badge modal state
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [editBadgeId, setEditBadgeId] = useState<string | null>(null);
  const [bName, setBName] = useState('');
  const [bDesc, setBDesc] = useState('');
  const [bImageUrl, setBImageUrl] = useState('');
  const [bIconKey, setBIconKey] = useState('shokupan');
  const [bCategory, setBCategory] = useState('SEASON');
  const [bSeasonLabel, setBSeasonLabel] = useState('');
  const [bIsActive, setBIsActive] = useState(true);
  const [bSortOrder, setBSortOrder] = useState(0);
  const [bSaving, setBSaving] = useState(false);

  // Quest modal state
  const [questModalOpen, setQuestModalOpen] = useState(false);
  const [editQuestId, setEditQuestId] = useState<string | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qType, setQType] = useState('ORDER_COUNT_QUARTER');
  const [qTarget, setQTarget] = useState<number>(10);
  const [qSeasonLabel, setQSeasonLabel] = useState('');
  const [qRewardBadgeId, setQRewardBadgeId] = useState('');
  const [qIsActive, setQIsActive] = useState(true);
  const [qSortOrder, setQSortOrder] = useState(0);
  const [qSaving, setQSaving] = useState(false);

  // Holders modal
  const [holdersBadge, setHoldersBadge] = useState<AdminBadgeItem | null>(null);
  const [holders, setHolders] = useState<HolderItem[]>([]);
  const [holdersLoading, setHoldersLoading] = useState(false);

  // Grant forms
  const [seasonBadgeId, setSeasonBadgeId] = useState('');
  const [seasonGroup, setSeasonGroup] = useState<'TOP_3' | 'TOP_10_PERCENT' | 'ALL_ACTIVE'>('TOP_3');
  const [seasonTargetQuarter, setSeasonTargetQuarter] = useState('');
  const [seasonGrantLoading, setSeasonGrantLoading] = useState(false);

  const [manualUserId, setManualUserId] = useState('');
  const [manualBadgeId, setManualBadgeId] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [manualUserSearch, setManualUserSearch] = useState('');
  const [manualGrantLoading, setManualGrantLoading] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const loadData = async () => {
    try {
      const data = await getAdminBadgesDataAction();
      setBadges(data.badges);
      setQuests(data.quests);
      setUsers(data.users);
      setCurrentQuarterLabel(data.currentQuarterLabel);
      setSeasonTargetQuarter((prev) => prev || data.currentQuarterLabel);
      setSeasonBadgeId((prev) => prev || data.badges[0]?.id || '');
      setManualBadgeId((prev) => prev || data.badges[0]?.id || '');
      setQRewardBadgeId((prev) => prev || data.badges[0]?.id || '');
    } catch (err: unknown) {
      showNotice('error', err instanceof Error ? err.message : 'โหลดข้อมูลเหรียญตราไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    getAdminBadgesDataAction()
      .then((data) => {
        if (cancelled) return;
        setBadges(data.badges);
        setQuests(data.quests);
        setUsers(data.users);
        setCurrentQuarterLabel(data.currentQuarterLabel);
        setSeasonTargetQuarter((prev) => prev || data.currentQuarterLabel);
        setSeasonBadgeId((prev) => prev || data.badges[0]?.id || '');
        setManualBadgeId((prev) => prev || data.badges[0]?.id || '');
        setQRewardBadgeId((prev) => prev || data.badges[0]?.id || '');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        showNotice('error', err instanceof Error ? err.message : 'โหลดข้อมูลเหรียญตราไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openCreateBadge = () => {
    setEditBadgeId(null);
    setBName('');
    setBDesc('');
    setBImageUrl('');
    setBIconKey('shokupan');
    setBCategory('SEASON');
    setBSeasonLabel(currentQuarterLabel);
    setBIsActive(true);
    setBSortOrder(badges.length);
    setBadgeModalOpen(true);
  };

  const openEditBadge = (b: AdminBadgeItem) => {
    setEditBadgeId(b.id);
    setBName(b.name);
    setBDesc(b.description);
    setBImageUrl(b.imageUrl);
    setBIconKey(b.iconKey);
    setBCategory(b.category);
    setBSeasonLabel(b.seasonLabel);
    setBIsActive(b.isActive);
    setBSortOrder(b.sortOrder);
    setBadgeModalOpen(true);
  };

  const handleSaveBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setBSaving(true);
    const res = await saveBadgeAction({
      id: editBadgeId || undefined,
      name: bName,
      description: bDesc,
      imageUrl: bImageUrl,
      iconKey: bIconKey,
      category: bCategory,
      seasonLabel: bSeasonLabel,
      isActive: bIsActive,
      sortOrder: bSortOrder,
    });
    setBSaving(false);
    if (res.success) {
      setBadgeModalOpen(false);
      showNotice('success', editBadgeId ? 'บันทึกการแก้ไขเหรียญตราแล้ว' : 'เพิ่มเหรียญตราใหม่แล้ว');
      await loadData();
    } else {
      showNotice('error', res.error || 'บันทึกไม่สำเร็จ');
    }
  };

  const handleDeleteBadge = async (b: AdminBadgeItem) => {
    if (!confirm(`ต้องการลบเหรียญ "${b.name}" หรือไม่? (เหรียญที่ถูกแจกไปแล้วและเควสที่ผูกอยู่จะถูกลบด้วย)`)) {
      return;
    }
    const res = await deleteBadgeAction(b.id);
    if (res.success) {
      showNotice('success', `ลบเหรียญ "${b.name}" แล้ว`);
      await loadData();
    } else {
      showNotice('error', res.error || 'ลบไม่สำเร็จ');
    }
  };

  const openHolders = async (b: AdminBadgeItem) => {
    setHoldersBadge(b);
    setHoldersLoading(true);
    try {
      const list = await getBadgeHoldersAction(b.id);
      setHolders(list);
    } catch {
      showNotice('error', 'โหลดรายชื่อผู้ถือเหรียญไม่สำเร็จ');
    } finally {
      setHoldersLoading(false);
    }
  };

  const handleRevokeHolder = async (userId: string, username: string) => {
    if (!holdersBadge) return;
    if (!confirm(`ถอดเหรียญ "${holdersBadge.name}" จาก @${username} หรือไม่?`)) return;
    const res = await revokeUserBadgeAction(userId, holdersBadge.id);
    if (res.success) {
      setHolders((prev) => prev.filter((h) => h.userId !== userId));
      showNotice('success', `ถอดเหรียญจาก @${username} แล้ว`);
      await loadData();
    }
  };

  const openCreateQuest = () => {
    if (badges.length === 0) {
      showNotice('error', 'กรุณาสร้างเหรียญตราก่อนอย่างน้อย 1 เหรียญ เพื่อใช้เป็นรางวัลเควส');
      return;
    }
    setEditQuestId(null);
    setQTitle('');
    setQDesc('');
    setQType('ORDER_COUNT_QUARTER');
    setQTarget(10);
    setQSeasonLabel(currentQuarterLabel);
    setQRewardBadgeId(badges[0]?.id || '');
    setQIsActive(true);
    setQSortOrder(quests.length);
    setQuestModalOpen(true);
  };

  const openEditQuest = (q: AdminQuestItem) => {
    setEditQuestId(q.id);
    setQTitle(q.title);
    setQDesc(q.description);
    setQType(q.type);
    setQTarget(q.targetValue);
    setQSeasonLabel(q.seasonLabel);
    setQRewardBadgeId(q.rewardBadgeId);
    setQIsActive(q.isActive);
    setQSortOrder(q.sortOrder);
    setQuestModalOpen(true);
  };

  const handleSaveQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setQSaving(true);
    const res = await saveQuestAction({
      id: editQuestId || undefined,
      title: qTitle,
      description: qDesc,
      type: qType,
      targetValue: qTarget,
      seasonLabel: qSeasonLabel,
      rewardBadgeId: qRewardBadgeId,
      isActive: qIsActive,
      sortOrder: qSortOrder,
    });
    setQSaving(false);
    if (res.success) {
      setQuestModalOpen(false);
      showNotice('success', editQuestId ? 'บันทึกการแก้ไขเควสแล้ว' : 'เพิ่มเควสใหม่แล้ว');
      await loadData();
    } else {
      showNotice('error', res.error || 'บันทึกไม่สำเร็จ');
    }
  };

  const handleDeleteQuest = async (q: AdminQuestItem) => {
    if (!confirm(`ต้องการลบเควส "${q.title}" หรือไม่?`)) return;
    const res = await deleteQuestAction(q.id);
    if (res.success) {
      showNotice('success', `ลบเควส "${q.title}" แล้ว`);
      await loadData();
    } else {
      showNotice('error', res.error || 'ลบไม่สำเร็จ');
    }
  };

  const handleSeasonalGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonBadgeId) {
      showNotice('error', 'กรุณาเลือกเหรียญที่ต้องการแจก');
      return;
    }
    setSeasonGrantLoading(true);
    const res = await grantSeasonalBadgeAction(
      seasonBadgeId,
      seasonGroup,
      seasonTargetQuarter
    );
    setSeasonGrantLoading(false);
    if (res.success) {
      showNotice('success', res.message || 'แจกเหรียญสำเร็จ');
      await loadData();
    } else {
      showNotice('error', res.error || 'แจกเหรียญไม่สำเร็จ');
    }
  };

  const handleManualGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualUserId || !manualBadgeId) {
      showNotice('error', 'กรุณาเลือกผู้ใช้และเหรียญตรา');
      return;
    }
    setManualGrantLoading(true);
    const res = await grantBadgeToUserAction(manualUserId, manualBadgeId, manualNote);
    setManualGrantLoading(false);
    if (res.success) {
      setManualNote('');
      showNotice('success', res.message || 'แจกเหรียญสำเร็จ');
      await loadData();
    } else {
      showNotice('error', res.error || 'แจกเหรียญไม่สำเร็จ');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = manualUserSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.profileName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="miki-card p-5 sm:p-6 bg-white border border-[#E8DCCF] space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2E9DF] pb-4">
        <div>
          <h2 className="text-lg font-black text-[#5D4037]">จัดการเหรียญตรา & เควส</h2>
          <p className="text-xs text-[#8D6E63]">
            สร้างเหรียญประจำซีซัน เพิ่มเควสให้ตัวแทนสะสมลงชั้นวาง 3 ชั้น และแจกเหรียญให้ Top 3 / Top 10%
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-[#F5EDE4] border border-[#E8DCCF] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('BADGES')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'BADGES' ? 'bg-white text-[#5D4037] border border-[#E8DCCF]' : 'text-[#8D6E63]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>เหรียญตรา ({badges.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('QUESTS')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'QUESTS' ? 'bg-white text-[#5D4037] border border-[#E8DCCF]' : 'text-[#8D6E63]'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>เควส ({quests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('GRANT')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'GRANT' ? 'bg-white text-[#5D4037] border border-[#E8DCCF]' : 'text-[#8D6E63]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>แจกเหรียญ</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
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

      {loading ? (
        <p className="text-xs text-[#9A8479] text-center py-8">กำลังโหลดข้อมูล...</p>
      ) : subTab === 'BADGES' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#8D6E63]">
              วางไฟล์รูป PNG เองได้ที่ <code className="bg-[#FAF4EC] px-1.5 py-0.5 rounded">public/badges/</code> แล้วใส่ลิงก์เช่น <code className="bg-[#FAF4EC] px-1.5 py-0.5 rounded">/badges/ชื่อไฟล์.png</code>
            </p>
            <button
              type="button"
              onClick={openCreateBadge}
              className="px-4 py-2 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] text-[#4E342E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มเหรียญตรา</span>
            </button>
          </div>

          {badges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-8 text-center text-xs text-[#9A8479]">
              ยังไม่มีเหรียญตรา กดปุ่ม &quot;เพิ่มเหรียญตรา&quot; เพื่อสร้างเหรียญแรกได้เลย
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-3.5 p-4 rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9]"
                >
                  <div className="w-14 h-14 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center p-2 flex-shrink-0">
                    <BadgeIconArtwork
                      iconKey={b.iconKey}
                      imageUrl={b.imageUrl || null}
                      alt={b.name}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-[#5D4037] truncate">{b.name}</p>
                      {!b.isActive && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F5EBE1] text-[#9A8479] text-[9px] font-bold">
                          ปิดอยู่
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getBadgeCategoryStyle(b.category)}`}
                      >
                        {getBadgeCategoryLabel(b.category)}
                      </span>
                      {b.seasonLabel && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white border border-[#E8DCCF] text-[#7D6659]">
                          {b.seasonLabel}
                        </span>
                      )}
                    </div>
                    {b.description && (
                      <p className="text-[11px] text-[#8D6E63] line-clamp-1">{b.description}</p>
                    )}
                    <div className="flex items-center gap-3 pt-1 text-[11px] text-[#9A8479]">
                      <button
                        type="button"
                        onClick={() => openHolders(b)}
                        className="inline-flex items-center gap-1 hover:text-[#5D4037] font-medium cursor-pointer"
                      >
                        <Users className="w-3 h-3" />
                        <span>ผู้ถือ {b.holdersCount} คน</span>
                      </button>
                      <span>ผูกเควส {b.questsCount} อัน</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditBadge(b)}
                      className="p-2 rounded-full border border-[#E8DCCF] bg-white text-[#6D4C41] hover:bg-[#FAF4EC] cursor-pointer"
                      title="แก้ไข"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBadge(b)}
                      className="p-2 rounded-full border border-[#F3CBC0] bg-[#FFF5F2] text-[#A44D3D] hover:bg-[#FFE8E2] cursor-pointer"
                      title="ลบ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'QUESTS' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#8D6E63]">
              เมื่อตัวแทนทำครบเงื่อนไข จะสามารถกดรับเหรียญขึ้นชั้นวางได้เองที่แท็บชั้นเหรียญตรา
            </p>
            <button
              type="button"
              onClick={openCreateQuest}
              className="px-4 py-2 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] text-[#4E342E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มเควส</span>
            </button>
          </div>

          {quests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8DCCF] bg-[#FFFDF9] p-8 text-center text-xs text-[#9A8479]">
              ยังไม่มีเควส กดปุ่ม &quot;เพิ่มเควส&quot; เพื่อตั้งภารกิจแจกเหรียญให้ตัวแทน
            </div>
          ) : (
            <div className="space-y-2.5">
              {quests.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center gap-3.5 p-4 rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9]"
                >
                  <div className="w-12 h-12 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center p-1.5 flex-shrink-0">
                    <BadgeIconArtwork
                      iconKey={q.rewardBadgeIconKey}
                      imageUrl={q.rewardBadgeImageUrl || null}
                      alt={q.rewardBadgeName}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-[#5D4037]">{q.title}</p>
                      {!q.isActive && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F5EBE1] text-[#9A8479] text-[9px] font-bold">
                          ปิดอยู่
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8D6E63]">
                      {getQuestTypeLabel(q.type)} ครบ {q.targetValue.toLocaleString()} {getQuestUnit(q.type)}
                      {q.seasonLabel ? ` (${q.seasonLabel})` : ''} • รางวัล: {q.rewardBadgeName}
                    </p>
                    {q.description && (
                      <p className="text-[11px] text-[#9A8479] line-clamp-1">{q.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditQuest(q)}
                      className="p-2 rounded-full border border-[#E8DCCF] bg-white text-[#6D4C41] hover:bg-[#FAF4EC] cursor-pointer"
                      title="แก้ไข"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuest(q)}
                      className="p-2 rounded-full border border-[#F3CBC0] bg-[#FFF5F2] text-[#A44D3D] hover:bg-[#FFE8E2] cursor-pointer"
                      title="ลบ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Seasonal bulk grant */}
          <form
            onSubmit={handleSeasonalGrant}
            className="p-5 rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9] space-y-4"
          >
            <div>
              <h3 className="text-sm font-black text-[#5D4037]">แจกเหรียญประจำไตรมาส (กดทีเดียว)</h3>
              <p className="text-[11px] text-[#8D6E63]">
                ระบบจะดึงอันดับของไตรมาสที่ระบุและแจกให้ทุกคนในกลุ่มที่เลือก (ข้ามคนที่เคยได้แล้วอัตโนมัติ)
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#5D4037] mb-1">เลือกเหรียญตรา</label>
                <select
                  value={seasonBadgeId}
                  onChange={(e) => setSeasonBadgeId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  required
                >
                  <option value="">-- เลือกเหรียญ --</option>
                  {badges.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.seasonLabel ? `(${b.seasonLabel})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">กลุ่มผู้ได้รับ</label>
                <select
                  value={seasonGroup}
                  onChange={(e) =>
                    setSeasonGroup(e.target.value as 'TOP_3' | 'TOP_10_PERCENT' | 'ALL_ACTIVE')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                >
                  <option value="TOP_3">Top 3 (3 อันดับแรก)</option>
                  <option value="TOP_10_PERCENT">Top 10% ของเว็บ</option>
                  <option value="ALL_ACTIVE">ตัวแทนที่มีออเดอร์ทุกคนในไตรมาส</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">ไตรมาส (เช่น {currentQuarterLabel})</label>
                <input
                  type="text"
                  value={seasonTargetQuarter}
                  onChange={(e) => setSeasonTargetQuarter(e.target.value)}
                  placeholder="Q4 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={seasonGrantLoading || badges.length === 0}
              className="w-full py-2.5 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] disabled:opacity-50 text-[#4E342E] text-xs font-bold cursor-pointer"
            >
              {seasonGrantLoading ? 'กำลังแจกเหรียญ...' : 'แจกเหรียญประจำไตรมาส'}
            </button>
          </form>

          {/* Manual grant to single user */}
          <form
            onSubmit={handleManualGrant}
            className="p-5 rounded-2xl border border-[#E8DCCF] bg-[#FFFDF9] space-y-4"
          >
            <div>
              <h3 className="text-sm font-black text-[#5D4037]">แจกเหรียญรายคน</h3>
              <p className="text-[11px] text-[#8D6E63]">
                เหมาะสำหรับรางวัลพิเศษ เควสแบบตรวจสอบเอง หรือมอบให้ตัวแทนเป็นรายบุคคล
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#5D4037] mb-1">ค้นหาผู้ใช้</label>
                <input
                  type="text"
                  value={manualUserSearch}
                  onChange={(e) => setManualUserSearch(e.target.value)}
                  placeholder="พิมพ์ชื่อเล่นหรือ username..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">เลือกผู้ใช้</label>
                <select
                  value={manualUserId}
                  onChange={(e) => setManualUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  required
                >
                  <option value="">-- เลือกผู้ใช้ ({filteredUsers.length}) --</option>
                  {filteredUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.profileName} (@{u.username})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">เลือกเหรียญตรา</label>
                <select
                  value={manualBadgeId}
                  onChange={(e) => setManualBadgeId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  required
                >
                  <option value="">-- เลือกเหรียญ --</option>
                  {badges.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">หมายเหตุ (แสดงบนการ์ดเหรียญ)</label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="เช่น ขอบคุณที่ร่วมกิจกรรมปีใหม่"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={manualGrantLoading || badges.length === 0}
              className="w-full py-2.5 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] disabled:opacity-50 text-[#4E342E] text-xs font-bold cursor-pointer"
            >
              {manualGrantLoading ? 'กำลังแจกเหรียญ...' : 'มอบเหรียญให้ผู้ใช้นี้'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL: Create / Edit Badge */}
      {badgeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#5D4037]/30 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBadgeModalOpen(false)}
        >
          <form
            onSubmit={handleSaveBadge}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E8DCCF] rounded-3xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#FAF4EC] border-b border-[#E8DCCF] flex items-center justify-between">
              <h3 className="font-black text-sm text-[#5D4037]">
                {editBadgeId ? 'แก้ไขเหรียญตรา' : 'เพิ่มเหรียญตราใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setBadgeModalOpen(false)}
                className="p-1 rounded-full text-[#8D6E63] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5 overflow-y-auto text-xs">
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center p-2.5">
                  <BadgeIconArtwork
                    iconKey={bIconKey}
                    imageUrl={bImageUrl.trim() || null}
                    alt={bName || 'preview'}
                    className="w-full h-full"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">ชื่อเหรียญตรา *</label>
                <input
                  type="text"
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  required
                  placeholder="เช่น ขนมปังทองคำ Q4 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">คำอธิบาย</label>
                <textarea
                  value={bDesc}
                  onChange={(e) => setBDesc(e.target.value)}
                  rows={2}
                  placeholder="เช่น รางวัลสำหรับตัวแทน Top 3 ประจำไตรมาส"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ประเภท</label>
                  <select
                    value={bCategory}
                    onChange={(e) => setBCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  >
                    {BADGE_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ซีซัน (ถ้ามี)</label>
                  <input
                    type="text"
                    value={bSeasonLabel}
                    onChange={(e) => setBSeasonLabel(e.target.value)}
                    placeholder="เช่น Q4 2026"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">
                  ลิงก์รูป PNG (เว้นว่างเพื่อใช้ไอคอนลายเส้น)
                </label>
                <input
                  type="text"
                  value={bImageUrl}
                  onChange={(e) => setBImageUrl(e.target.value)}
                  placeholder="/badges/season-q4-2026.png"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ไอคอนสำรอง</label>
                  <select
                    value={bIconKey}
                    onChange={(e) => setBIconKey(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  >
                    {BADGE_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ลำดับการแสดง</label>
                  <input
                    type="number"
                    value={bSortOrder}
                    onChange={(e) => setBSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-bold text-[#5D4037] pt-1">
                <input
                  type="checkbox"
                  checked={bIsActive}
                  onChange={(e) => setBIsActive(e.target.checked)}
                />
                <span>เปิดใช้งานเหรียญนี้</span>
              </label>
            </div>

            <div className="px-6 py-4 bg-[#FFFDF9] border-t border-[#E8DCCF] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBadgeModalOpen(false)}
                className="px-4 py-2 rounded-full border border-[#E8DCCF] text-xs font-bold text-[#6D4C41] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={bSaving}
                className="px-5 py-2 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] text-[#4E342E] text-xs font-bold cursor-pointer"
              >
                {bSaving ? 'กำลังบันทึก...' : 'บันทึกเหรียญตรา'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Create / Edit Quest */}
      {questModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#5D4037]/30 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setQuestModalOpen(false)}
        >
          <form
            onSubmit={handleSaveQuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E8DCCF] rounded-3xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#FAF4EC] border-b border-[#E8DCCF] flex items-center justify-between">
              <h3 className="font-black text-sm text-[#5D4037]">
                {editQuestId ? 'แก้ไขเควส' : 'เพิ่มเควสใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setQuestModalOpen(false)}
                className="p-1 rounded-full text-[#8D6E63] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5 overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-[#5D4037] mb-1">ชื่อเควส *</label>
                <input
                  type="text"
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  required
                  placeholder="เช่น อบครบ 30 ออเดอร์ประจำไตรมาส"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">คำอธิบาย</label>
                <textarea
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                  rows={2}
                  placeholder="รายละเอียดเพิ่มเติมของเควส"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">ประเภทเงื่อนไข</label>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                >
                  {QUEST_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">
                    เป้าหมาย ({getQuestUnit(qType)})
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={qTarget}
                    onChange={(e) => setQTarget(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ไตรมาส (ถ้ามี)</label>
                  <input
                    type="text"
                    value={qSeasonLabel}
                    onChange={(e) => setQSeasonLabel(e.target.value)}
                    placeholder="เช่น Q4 2026"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#5D4037] mb-1">เหรียญรางวัล *</label>
                <select
                  value={qRewardBadgeId}
                  onChange={(e) => setQRewardBadgeId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                >
                  {badges.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-bold text-[#5D4037] mb-1">ลำดับการแสดง</label>
                  <input
                    type="number"
                    value={qSortOrder}
                    onChange={(e) => setQSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCF] bg-white text-[#5D4037]"
                  />
                </div>
                <label className="inline-flex items-center gap-2 font-bold text-[#5D4037] pt-5">
                  <input
                    type="checkbox"
                    checked={qIsActive}
                    onChange={(e) => setQIsActive(e.target.checked)}
                  />
                  <span>เปิดใช้งานเควส</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FFFDF9] border-t border-[#E8DCCF] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuestModalOpen(false)}
                className="px-4 py-2 rounded-full border border-[#E8DCCF] text-xs font-bold text-[#6D4C41] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={qSaving}
                className="px-5 py-2 rounded-full bg-[#FFB4A2] hover:bg-[#FFA590] text-[#4E342E] text-xs font-bold cursor-pointer"
              >
                {qSaving ? 'กำลังบันทึก...' : 'บันทึกเควส'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Badge Holders */}
      {holdersBadge && (
        <div
          className="fixed inset-0 z-50 bg-[#5D4037]/30 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHoldersBadge(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E8DCCF] rounded-3xl overflow-hidden max-h-[80vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#FAF4EC] border-b border-[#E8DCCF] flex items-center justify-between">
              <h3 className="font-black text-sm text-[#5D4037]">
                ผู้ถือเหรียญ: {holdersBadge.name}
              </h3>
              <button
                type="button"
                onClick={() => setHoldersBadge(null)}
                className="p-1 rounded-full text-[#8D6E63] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-2 text-xs">
              {holdersLoading ? (
                <p className="text-center text-[#9A8479] py-4">กำลังโหลด...</p>
              ) : holders.length === 0 ? (
                <p className="text-center text-[#9A8479] py-4">ยังไม่มีใครถือเหรียญนี้</p>
              ) : (
                holders.map((h) => (
                  <div
                    key={h.userId}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#EFE6DC] bg-[#FFFDF9]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#5D4037] truncate">
                        {h.profileName} <span className="font-mono font-normal text-[#9A8479]">@{h.username}</span>
                      </p>
                      {h.note && <p className="text-[11px] text-[#8D6E63] truncate">{h.note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeHolder(h.userId, h.username)}
                      className="px-3 py-1 rounded-full border border-[#F3CBC0] bg-[#FFF5F2] text-[#A44D3D] text-[10px] font-bold flex-shrink-0 cursor-pointer"
                    >
                      ถอดเหรียญ
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
