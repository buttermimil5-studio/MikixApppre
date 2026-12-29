'use server';

import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    throw new Error('UNAUTHORIZED: สิทธิ์สำหรับผู้ดูแลระบบเท่านั้น');
  }
  return user;
}

function parseProductIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))
    );
  } catch {
    return [];
  }
}

export interface GoalProductOptionDTO {
  id: string;
  name: string;
  categoryName: string;
  isActive: boolean;
}

export interface InventoryGoalItemDTO {
  id: string;
  title: string;
  productIds: string[];
  productNames: string[];
  targetCount: number;
  note: string;
  sortOrder: number;
  activeAccounts: number; // status IN ('ACTIVE', 'FULL')
  availableAccounts: number; // status === 'ACTIVE'
  fullAccounts: number; // status === 'FULL'
  servicingAccounts: number; // status === 'SERVICING'
  availableSlots: number; // AVAILABLE slots on ACTIVE/FULL accounts matching productIds
  progressPercent: number; // 0..100 clamped
  remaining: number; // max(0, target - active)
  overBy: number; // max(0, active - target)
  isAchieved: boolean;
}

export interface AdminInventoryGoalsPayload {
  goals: InventoryGoalItemDTO[];
  products: GoalProductOptionDTO[];
  summary: {
    totalGoals: number;
    achievedGoals: number;
    totalTargetAccounts: number;
    totalActiveAccounts: number;
  };
}

export async function getAdminInventoryGoalsDataAction(): Promise<AdminInventoryGoalsPayload> {
  await requireAdmin();

  const [rawGoals, products, stocks] = await Promise.all([
    prisma.inventoryGoal.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        isActive: true,
        category: { select: { name: true } },
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    }),
    prisma.accountStock.findMany({
      where: {
        status: { in: ['ACTIVE', 'FULL', 'SERVICING'] },
      },
      select: {
        id: true,
        productId: true,
        status: true,
        profileSlots: {
          select: {
            productId: true,
            status: true,
          },
        },
      },
    }),
  ]);

  const productNameMap = new Map(products.map((p) => [p.id, p.name]));

  const goals: InventoryGoalItemDTO[] = rawGoals.map((g) => {
    const productIds = parseProductIds(g.productIds);
    const idSet = new Set(productIds);
    const productNames = productIds
      .map((id) => productNameMap.get(id))
      .filter((name): name is string => Boolean(name));

    let availableAccounts = 0;
    let fullAccounts = 0;
    let servicingAccounts = 0;
    let availableSlots = 0;

    for (const stock of stocks) {
      const stockMatches = idSet.has(stock.productId);
      const slotMatches = stock.profileSlots.some(
        (slot) => slot.productId && idSet.has(slot.productId)
      );

      if (!stockMatches && !slotMatches) continue;

      if (stock.status === 'ACTIVE') {
        availableAccounts += 1;
      } else if (stock.status === 'FULL') {
        fullAccounts += 1;
      } else if (stock.status === 'SERVICING') {
        servicingAccounts += 1;
      }

      if (stock.status === 'ACTIVE' || stock.status === 'FULL') {
        for (const slot of stock.profileSlots) {
          if (slot.status !== 'AVAILABLE') continue;
          const effectiveProductId = slot.productId || stock.productId;
          if (idSet.has(effectiveProductId)) {
            availableSlots += 1;
          }
        }
      }
    }

    const activeAccounts = availableAccounts + fullAccounts;
    const safeTarget = Math.max(1, g.targetCount);
    const progressPercent = Math.min(100, Math.round((activeAccounts / safeTarget) * 100));
    const remaining = Math.max(0, safeTarget - activeAccounts);
    const overBy = Math.max(0, activeAccounts - safeTarget);

    return {
      id: g.id,
      title: g.title,
      productIds,
      productNames,
      targetCount: safeTarget,
      note: g.note || '',
      sortOrder: g.sortOrder,
      activeAccounts,
      availableAccounts,
      fullAccounts,
      servicingAccounts,
      availableSlots,
      progressPercent,
      remaining,
      overBy,
      isAchieved: activeAccounts >= safeTarget,
    };
  });

  const summary = {
    totalGoals: goals.length,
    achievedGoals: goals.filter((g) => g.isAchieved).length,
    totalTargetAccounts: goals.reduce((acc, g) => acc + g.targetCount, 0),
    totalActiveAccounts: goals.reduce((acc, g) => acc + g.activeAccounts, 0),
  };

  return {
    goals,
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      categoryName: p.category?.name || '',
      isActive: p.isActive,
    })),
    summary,
  };
}

export async function saveInventoryGoalAction(data: {
  id?: string;
  title: string;
  productIds: string[];
  targetCount: number;
  note?: string;
}): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin();

  const cleanTitle = (data.title || '').trim();
  if (!cleanTitle) {
    return { success: false, error: 'กรุณาระบุชื่อเป้าหมาย (เช่น Netflix, YouTube Premium)' };
  }

  const cleanProductIds = Array.from(
    new Set((data.productIds || []).map((id) => id.trim()).filter(Boolean))
  );
  if (cleanProductIds.length === 0) {
    return { success: false, error: 'กรุณาเลือกสินค้าที่ต้องการนับรวมอย่างน้อย 1 รายการ' };
  }

  const cleanTarget = Math.floor(Number(data.targetCount));
  if (!Number.isFinite(cleanTarget) || cleanTarget < 1) {
    return { success: false, error: 'กรุณาระบุจำนวนเป้าหมายแอคทีฟตั้งแต่ 1 แอคขึ้นไป' };
  }

  const cleanNote = (data.note || '').trim();
  const productIdsJson = JSON.stringify(cleanProductIds);

  try {
    if (data.id) {
      await prisma.inventoryGoal.update({
        where: { id: data.id },
        data: {
          title: cleanTitle,
          productIds: productIdsJson,
          targetCount: cleanTarget,
          note: cleanNote,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: 'UPDATE_INVENTORY_GOAL',
          details: `แอดมิน ${admin.username} แก้ไขเป้าหมายสต็อก "${cleanTitle}" (เป้า ${cleanTarget} แอคทีฟ)`,
        },
      });
    } else {
      const count = await prisma.inventoryGoal.count();
      await prisma.inventoryGoal.create({
        data: {
          title: cleanTitle,
          productIds: productIdsJson,
          targetCount: cleanTarget,
          note: cleanNote,
          sortOrder: count,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: 'CREATE_INVENTORY_GOAL',
          details: `แอดมิน ${admin.username} เพิ่มเป้าหมายสต็อก "${cleanTitle}" (เป้า ${cleanTarget} แอคทีฟ)`,
        },
      });
    }

    revalidatePath('/admin');
    return { success: true };
  } catch (err) {
    console.error('saveInventoryGoalAction error:', err);
    return { success: false, error: 'เกิดข้อผิดพลาดในการบันทึกเป้าหมาย' };
  }
}

export async function deleteInventoryGoalAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin();

  try {
    const existing = await prisma.inventoryGoal.findUnique({
      where: { id },
      select: { title: true },
    });
    if (!existing) {
      return { success: false, error: 'ไม่พบเป้าหมายนี้' };
    }

    await prisma.inventoryGoal.delete({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'DELETE_INVENTORY_GOAL',
        details: `แอดมิน ${admin.username} ลบเป้าหมายสต็อก "${existing.title}"`,
      },
    });

    revalidatePath('/admin');
    return { success: true };
  } catch (err) {
    console.error('deleteInventoryGoalAction error:', err);
    return { success: false, error: 'เกิดข้อผิดพลาดในการลบเป้าหมาย' };
  }
}
