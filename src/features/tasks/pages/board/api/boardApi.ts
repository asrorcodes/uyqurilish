import { api } from '@/shared/lib/axios';
import { worksRequiredGet, type WorksRequiredParams } from '../../work-plan/api/workplanApi';
import { getWorks, type WorksParams } from '../../works/api/worksApi';
import type { BoardWorkItem, BoardStatus, MoveToProgressRequest } from '../types';
import type { WorkItem as WorkPlanItem } from '../../work-plan/types/workPlan';
import type { WorkItem as WorksItem } from '../../works/types/works';

// Transform WorkPlanItem to BoardWorkItem
const transformWorkPlanItem = (item: WorkPlanItem): BoardWorkItem => {
  const totalAmount = item.amount || 0;
  const completedAmount = 0; // CREATED items have no progress
  const progress = 0;

  return {
    id: item.id,
    workType: item.workTypeName,
    workTypeId: item.workTypeId || 0,
    workCode: item.workCode,
    categoryName: item.categoryName,
    unit: item.workTypeUnit,
    unitId: 0, // Not available in work plan
    amount: item.amount,
    moneyType: item.moneyType || '',
    moneyTypeId: item.moneyTypeId || 0,
    unitPrice: item.unitPrice || 0,
    status: 'CREATED',
    buildingName: item.buildingSectionName || '',
    buildingId: 0, // Not directly available
    buildingSectionName: item.buildingSectionName || '',
    buildingSectionId: item.buildingSectionId,
    requiredWorkId: item.id,
    start: item.start,
    end: item.end,
    comment: item.comment,
    progress,
    completedAmount,
    totalAmount,
  };
};

// Transform WorksItem to BoardWorkItem
const transformWorksItem = (item: WorksItem): BoardWorkItem => {
  const totalAmount = item.amount || 0;
  // Calculate progress from finance if available
  const completedAmount = item.finance?.made || 0;
  const progress = totalAmount > 0 ? Math.round((completedAmount / totalAmount) * 100) : 0;

  return {
    id: item.id,
    workType: item.workType,
    workTypeId: item.workTypeId,
    workCode: item.workCode,
    categoryName: item.categoryName,
    bossName: item.bossName,
    boosId: item.boosId,
    unit: item.unit,
    unitId: item.unitId,
    amount: item.amount,
    moneyType: item.moneyType,
    moneyTypeId: item.moneyTypeId,
    unitPrice: item.unitPrice,
    status: item.status === 'COMPLETED' ? 'FINISHED' : (item.status as BoardStatus),
    buildingName: item.buildingName,
    buildingId: item.buildingId,
    buildingSectionName: item.buildingSectionName,
    buildingSectionId: item.buildingSectionId,
    requisitionId: item.requisitionId,
    requiredWorkId: item.requiredWorkId,
    start: item.start,
    end: item.end,
    comment: item.comment,
    finance: item.finance,
    progress,
    completedAmount,
    totalAmount,
  };
};

// Get CREATED items (from work plan API)
export const getCreatedWorks = async (
  params: WorksRequiredParams
): Promise<BoardWorkItem[]> => {
  // Sahifa yuklanganda backend tomondan default status ishlatilishi uchun
  // bu yerda status yubormaymiz. Barcha kerakli filtrlar (buildingId, section va h.k.)
  // yuqoridan params orqali keladi.
  const response = await worksRequiredGet(params);
  return response.data.map(transformWorkPlanItem);
};

// Get IN_PROGRESS and FINISHED items (from works API)
export const getActiveWorks = async (
  params: WorksParams
): Promise<{ inProgress: BoardWorkItem[]; finished: BoardWorkItem[] }> => {
  // Get IN_PROGRESS items
  const inProgressResponse = await getWorks({
    ...params,
    status: 'IN_PROGRESS',
  });

  // Get FINISHED items (COMPLETED status)
  const finishedResponse = await getWorks({
    ...params,
    status: 'COMPLETED',
  });

  return {
    inProgress: inProgressResponse.data.map(transformWorksItem),
    finished: finishedResponse.data.map(transformWorksItem),
  };
};

// Move CREATED to IN_PROGRESS (POST request)
export const moveToProgress = async (
  data: MoveToProgressRequest
): Promise<BoardWorkItem> => {
  const res = await api.post<WorksItem>(
    '/foreman/works/orders',
    {
      requiredWorkId: data.requiredWorkId,
      boosId: data.bossId,
      start: data.start,
      end: data.end,
      comment: data.comment,
      status: 'IN_PROGRESS',
    }
  );
  return transformWorksItem(res.data);
};

// Update work status (for moving between IN_PROGRESS and FINISHED)
export const updateWorkStatus = async (
  id: number,
  status: 'IN_PROGRESS' | 'COMPLETED'
): Promise<BoardWorkItem> => {
  // First get the work item to preserve other fields
  const getRes = await api.get<WorksItem>(`/foreman/works/orders/${id}`);
  const workItem = getRes.data;

  // Update with new status
  const updateRes = await api.put<WorksItem>(`/foreman/works/orders/${id}`, {
    workTypeId: workItem.workTypeId,
    bossName: workItem.bossName,
    boosId: workItem.boosId,
    unitId: workItem.unitId,
    amount: workItem.amount,
    unitPrice: workItem.unitPrice,
    status: status,
    moneyTypeId: workItem.moneyTypeId,
    requiredWorkId: workItem.requiredWorkId,
    requisitionId: workItem.requisitionId,
    start: workItem.start,
    end: workItem.end,
    comment: workItem.comment,
  });

  return transformWorksItem(updateRes.data);
};

