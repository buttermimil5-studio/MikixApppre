'use client';

import React, { useEffect, useState } from 'react';
import {
  getAdminInventoryGoalsDataAction,
  saveInventoryGoalAction,
  deleteInventoryGoalAction,
  type AdminInventoryGoalsPayload,
  type InventoryGoalItemDTO,
} from '@/lib/actions/goalActions';
import {
  Target,
  Plus,
  Edit3,
  Trash2,
  Check,
  Search,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export function GoalsTab() {
  const [data, setData] = useState<AdminInventoryGoalsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [targetCount, setTargetCount] = useState('100');
  const [note, setNote] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const payload = await getAdminInventoryGoalsDataAction();
      setData(payload);
    } catch {
      setNotice({ type: 'error', text: 'ไม่สามารถโหลดข้อมูลเป้าหมายสต็อกได้' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    getAdminInventoryGoalsDataAction()
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) {
          setNotice({ type: 'error', text: 'ไม่สามารถโหลดข้อมูลเป้าหมายสต็อกได้' });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setTargetCount('100');
    setNote('');
    setSelectedProductIds([]);
    setProductQuery('');
    setFormOpen(false);
  };

  const openCreateForm = () => {
    setNotice(null);
    setEditingId(null);
    setTitle('');
    setTargetCount('100');
    setNote('');
    setSelectedProductIds([]);
    setProductQuery('');
    setFormOpen(true);
  };

  const openEditForm = (goal: InventoryGoalItemDTO) => {
    setNotice(null);
    setEditingId(goal.id);
    setTitle(goal.title);
    setTargetCount(String(goal.targetCount));
    setNote(goal.note || '');
    setSelectedProductIds(goal.productIds);
    setProductQuery('');
    setFormOpen(true);
  };

  const toggleProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const filteredProducts = (data?.products || []).filter((p) => {
    if (!productQuery.trim()) return true;
    const q = productQuery.trim().toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q)
    );
  });

  const handleSelectAllFiltered = () => {
    const ids = filteredProducts.map((p) => p.id);
    setSelectedProductIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const res = await saveInventoryGoalAction({
      id: editingId || undefined,
      title,
      productIds: selectedProductIds,
      targetCount: Number(targetCount),
      note,
    });

    setSaving(false);

    if (res.success) {
      setNotice({
        type: 'success',
        text: editingId ? 'อัปเดตหลอดเป้าหมายเรียบร้อยแล้ว' : 'เพิ่มหลอดเป้าหมายใหม่เรียบร้อยแล้ว',
      });
      resetForm();
      await loadData(true);
    } else {
      setNotice({ type: 'error', text: res.error || 'ไม่สามารถบันทึกเป้าหมายได้' });
    }
  };

  const handleDelete = async (goal: InventoryGoalItemDTO) => {
    if (!window.confirm(`ต้องการลบหลอดเป้าหมาย "${goal.title}" ใช่หรือไม่?`)) return;
    setDeletingId(goal.id);
    setNotice(null);

    const res = await deleteInventoryGoalAction(goal.id);
    setDeletingId(null);

    if (res.success) {
      setNotice({ type: 'success', text: `ลบเป้าหมาย "${goal.title}" เรียบร้อยแล้ว` });
      if (editingId === goal.id) resetForm();
      await loadData(true);
    } else {
      setNotice({ type: 'error', text: res.error || 'ไม่สามารถลบเป้าหมายได้' });
    }
  };

  const overallPercent =
    data && data.summary.totalTargetAccounts > 0
      ? Math.min(
          100,
          Math.round((data.summary.totalActiveAccounts / data.summary.totalTargetAccounts) * 100)
        )
      : 0;

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-white border border-[#E8DCCF] rounded-[1.75rem] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F2E9DF]">
          <div className="space-y-0.5">
            <h2 className="text-lg font-black text-[#5D4037] flex items-center gap-2">
              <Target className="w-5 h-5 text-[#C98A7A]" />
              <span>เป้าหมายแอคทีฟสต็อก</span>
            </h2>
            <p className="text-xs text-[#8D6E63]">
              ตั้งเป้าจำนวนแอคที่ใช้งานจริง (นับสถานะ ACTIVE และ FULL แบบไม่นับซ้ำ) แล้วเพิ่มหลอดได้เองตามแอพ
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadData(true)}
              className="px-3.5 py-2 rounded-full border border-[#E8DCCF] bg-[#FFFDF8] hover:bg-[#FAF4EC] text-[#6D4C41] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="px-4 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มหลอดเป้าหมาย</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-3.5">
            <p className="text-[10px] font-bold text-[#9A8479]">หลอดเป้าหมายทั้งหมด</p>
            <p className="text-xl font-black text-[#5D4037] mt-0.5">
              {data ? data.summary.totalGoals : 0}{' '}
              <span className="text-xs font-medium text-[#9A8479]">รายการ</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F8F6] border border-[#DCE7DF] p-3.5">
            <p className="text-[10px] font-bold text-[#6E8B78]">ทำครบเป้าแล้ว</p>
            <p className="text-xl font-black text-[#4B6B58] mt-0.5">
              {data ? data.summary.achievedGoals : 0}{' '}
              <span className="text-xs font-medium text-[#6E8B78]">รายการ</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE6DC] p-3.5">
            <p className="text-[10px] font-bold text-[#9A8479]">แอคทีฟจริงรวม</p>
            <p className="text-xl font-black text-[#5D4037] mt-0.5">
              {data ? data.summary.totalActiveAccounts.toLocaleString() : 0}{' '}
              <span className="text-xs font-medium text-[#9A8479]">
                / {data ? data.summary.totalTargetAccounts.toLocaleString() : 0}
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF5F0] border border-[#F3D8CC] p-3.5">
            <p className="text-[10px] font-bold text-[#9A5B47]">ความคืบหน้ารวม</p>
            <p className="text-xl font-black text-[#8A5040] mt-0.5">{overallPercent}%</p>
          </div>
        </div>

        {notice && (
          <div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
              notice.type === 'success'
                ? 'bg-[#EEF5F0] text-[#4B6B58] border-[#CFE0D4]'
                : 'bg-[#FFF0EB] text-[#A44D3D] border-[#F3CBC0]'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}
      </div>

      {/* Add / Edit Form Card */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-[#FFFDF9] border border-[#E8DCCF] rounded-[1.75rem] p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F2E9DF]">
            <h3 className="text-sm sm:text-base font-bold text-[#5D4037]">
              {editingId ? 'แก้ไขหลอดเป้าหมาย' : 'สร้างหลอดเป้าหมายใหม่'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="p-1.5 rounded-full text-[#9A8479] hover:text-[#5D4037] hover:bg-[#FAF4EC] cursor-pointer"
              aria-label="ปิดฟอร์ม"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-[#5D4037]">ชื่อเป้าหมาย / แอพ</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น Netflix แอคทีฟ, YouTube Premium, Canva Pro"
                className="w-full miki-input text-xs font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#5D4037]">เป้าหมาย (จำนวนแอคทีฟ)</label>
              <input
                type="number"
                min={1}
                step={1}
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
                placeholder="100"
                className="w-full miki-input text-xs font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#5D4037]">โน้ตเพิ่มเติม (ไม่บังคับ)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น เป้าสต็อกช่วงปีใหม่ หรือ แพลน Q1 2570"
              className="w-full miki-input text-xs font-medium"
            />
          </div>

          {/* Product Picker */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#5D4037]">
                เลือกสินค้าที่จะนับรวมในหลอดนี้ (เลือกได้หลายรายการ) — เลือกแล้ว {selectedProductIds.length} รายการ
              </label>
              {selectedProductIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedProductIds([])}
                  className="text-[11px] font-bold text-[#9A8479] hover:text-[#5D4037] underline cursor-pointer"
                >
                  ล้างที่เลือก
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#BCAAA4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="พิมพ์ค้นหาแอพ เช่น net, youtube, canva..."
                  className="w-full miki-input pl-9 text-xs"
                />
              </div>
              {filteredProducts.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="px-3.5 py-2 rounded-full bg-[#FAF4EC] hover:bg-[#F3E8DC] border border-[#E8DCCF] text-[11px] font-bold text-[#6D4C41] whitespace-nowrap cursor-pointer"
                >
                  เลือกทั้งหมดที่ค้นเจอ ({filteredProducts.length})
                </button>
              )}
            </div>

            <div className="max-h-52 overflow-y-auto p-2.5 rounded-2xl bg-white border border-[#EFE6DC] flex flex-wrap gap-2">
              {filteredProducts.length === 0 ? (
                <p className="text-xs text-[#9A8479] p-2">ไม่พบสินค้าที่ตรงกับคำค้น</p>
              ) : (
                filteredProducts.map((p) => {
                  const selected = selectedProductIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p.id)}
                      className={`px-3 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#FFF0EB] border-[#E9B5A4] text-[#8A5040]'
                          : 'bg-[#FFFDF9] border-[#E8DCCF] text-[#7D6659] hover:border-[#DEC9BA]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 text-[#B6715C]" />}
                      <span>{p.name}</span>
                      {!p.isActive && (
                        <span className="text-[9px] text-[#9A8479] font-medium">(ปิดขาย)</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <p className="text-[10px] text-[#9A8479]">
              หมายเหตุ: ถ้า 1 บัญชีสต็อกมีหลายจอที่ผูกกับสินค้าคนละแพ็กเกจในเป้าหมายเดียวกัน ระบบจะนับเป็น 1 แอคทีฟโดยไม่นับซ้ำ
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F2E9DF]">
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2 rounded-full border border-[#E8DCCF] bg-white hover:bg-[#FAF4EC] text-xs font-bold text-[#6D4C41] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE2D6] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'สร้างหลอดเป้าหมาย'}
            </button>
          </div>
        </form>
      )}

      {/* Goals Progress Bars List */}
      {loading ? (
        <div className="bg-white border border-[#E8DCCF] rounded-[1.75rem] p-10 text-center text-xs text-[#9A8479]">
          กำลังโหลดหลอดเป้าหมายสต็อก...
        </div>
      ) : !data || data.goals.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8DCCF] rounded-[1.75rem] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EC] border border-[#E8DCCF] flex items-center justify-center mx-auto">
            <Target className="w-6 h-6 text-[#C98A7A]" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#5D4037]">ยังไม่มีหลอดเป้าหมาย</p>
            <p className="text-xs text-[#9A8479]">
              กดปุ่ม &quot;เพิ่มหลอดเป้าหมาย&quot; เพื่อตั้งเป้าแอคทีฟ เช่น Netflix 100 แอค ได้เลยค่ะ
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="px-5 py-2 rounded-full bg-[#FFF0EB] hover:bg-[#FFE4DA] border border-[#EDC2B4] text-[#8A5040] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>สร้างหลอดแรก</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {data.goals.map((goal) => (
            <div
              key={goal.id}
              className={`rounded-[1.75rem] border p-5 sm:p-6 space-y-4 ${
                goal.isAchieved
                  ? 'bg-[#F8FBF9] border-[#CFE0D4]'
                  : 'bg-white border-[#E8DCCF]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black text-[#5D4037]">{goal.title}</h3>
                    {goal.isAchieved ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E5EFE8] border border-[#CFE0D4] text-[#4B6B58] text-[10px] font-bold">
                        ครบเป้าแล้ว
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFF3ED] border border-[#F3CBC0] text-[#9A5B47] text-[10px] font-bold">
                        ขาดอีก {goal.remaining.toLocaleString()} แอค
                      </span>
                    )}
                    {goal.overBy > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF2E1] border border-[#E4CDA2] text-[#8F6E3D] text-[10px] font-bold">
                        เกินเป้า +{goal.overBy.toLocaleString()} แอค
                      </span>
                    )}
                  </div>

                  {goal.note && (
                    <p className="text-xs text-[#8D6E63]">{goal.note}</p>
                  )}

                  {goal.productNames.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {goal.productNames.map((name) => (
                        <span
                          key={name}
                          className="px-2 py-0.5 rounded-full bg-[#FAF4EC] border border-[#EFE3D7] text-[10px] font-medium text-[#7D6659]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 flex-shrink-0">
                  <div className="sm:text-right">
                    <p className="text-xl sm:text-2xl font-black text-[#5D4037] leading-none">
                      {goal.activeAccounts.toLocaleString()}
                      <span className="text-xs sm:text-sm font-medium text-[#9A8479]">
                        {' '}
                        / {goal.targetCount.toLocaleString()} แอค
                      </span>
                    </p>
                    <p
                      className={`text-[11px] font-bold mt-1 ${
                        goal.isAchieved ? 'text-[#4B6B58]' : 'text-[#C98A7A]'
                      }`}
                    >
                      {goal.progressPercent}% ของเป้าหมาย
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(goal)}
                      className="p-2 rounded-full border border-[#E8DCCF] bg-white hover:bg-[#FAF4EC] text-[#7D6659] cursor-pointer"
                      title="แก้ไขเป้าหมาย"
                      aria-label="แก้ไขเป้าหมาย"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === goal.id}
                      onClick={() => handleDelete(goal)}
                      className="p-2 rounded-full border border-[#F3CBC0] bg-white hover:bg-[#FFF0EB] text-[#B05A4B] cursor-pointer disabled:opacity-50"
                      title="ลบเป้าหมาย"
                      aria-label="ลบเป้าหมาย"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Matte Progress Bar */}
              <div className="space-y-2">
                <div className="w-full h-3.5 rounded-full bg-[#F2E9DF] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      goal.isAchieved ? 'bg-[#9FC0AA]' : 'bg-[#F2B5A5]'
                    }`}
                    style={{
                      width: `${Math.max(goal.progressPercent, goal.activeAccounts > 0 ? 3 : 0)}%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8D6E63]">
                  <span>
                    ว่างรับลูกค้า{' '}
                    <span className="font-bold text-[#5D4037]">
                      {goal.availableAccounts.toLocaleString()}
                    </span>{' '}
                    แอค • เต็มจอ{' '}
                    <span className="font-bold text-[#5D4037]">
                      {goal.fullAccounts.toLocaleString()}
                    </span>{' '}
                    แอค
                    {goal.servicingAccounts > 0
                      ? ` • กำลังซ่อม ${goal.servicingAccounts.toLocaleString()} แอค (ไม่นับรวม)`
                      : ''}
                  </span>
                  <span>
                    จอว่างพร้อมขาย{' '}
                    <span className="font-bold text-[#5D4037]">
                      {goal.availableSlots.toLocaleString()}
                    </span>{' '}
                    จอ
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
