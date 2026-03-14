import type { BoardWorkItem } from '../types';
import type { WorksTableItem } from '../api/boardApi';

/**
 * BoardWorkItem ni WorksTableItem ga aylantiradi (board cache → jadval ko‘rinishi).
 */
export function boardWorkItemToTableItem(w: BoardWorkItem): WorksTableItem {
  const amount = w.totalAmount ?? w.amount ?? 0;
  const completedAmount = w.completedAmount ?? 0;
  const progress = w.progress ?? (amount > 0 ? Math.round((completedAmount / amount) * 100) : 0);
  const restPlanAmount = Math.max(0, amount - completedAmount);

  return {
    id: w.id,
    workType: w.workType,
    workCode: w.workCode ?? '',
    unit: w.unit,
    completePercent: progress,
    amount,
    completeAmount: completedAmount,
    username: w.bossName ?? '',
    workCategory: w.categoryName ?? '',
    createdAt: w.createdAt ?? new Date().toISOString(),
    status: w.status,
    buildingName: w.buildingName ?? '',
    buildingSectionName: w.buildingSectionName ?? '',
    unitPrice: w.unitPrice ?? 0,
    moneyTypeId: w.moneyTypeId ?? 0,
    startDate: w.start ? w.start.slice(0, 10) : null,
    endDate: w.end ? w.end.slice(0, 10) : null,
    comment: w.comment ?? null,
    progressAmount: completedAmount,
    restPlanAmount,
    order: w.order ?? 0,
    files: w.files,
    images: w.images,
  };
}
