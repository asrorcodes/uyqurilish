import { api } from '@/shared/lib/axios';
import type { BoardWorkItem, BoardStatus, MoveToProgressRequest } from '../types';
import type { WorkItem as WorksItem } from '../../works/types/works';

// API'dan keladigan CREATED (Яратилди) ustuni uchun board item tipi
interface CreatedBoardApiItem {
  id: number;
  workType: string;
  workCode?: string;
  unit: string;
  completePercent: number;
  amount: number;
  completeAmount: number;
  username: string;
  workCategory: string;
  createdAt: string;
  status: 'CREATED' | 'IN_PROGRESS';
  buildingName?: string;
  buildingSectionName?: string;
  unitPrice?: number;
  moneyTypeId?: number;
}

// API'dan keladigan IN_PROGRESS va FINISHED (Жараёнда va Якунланди) ustunlari uchun board item tipi
interface ActiveBoardApiItem {
  id: number;
  workType: string;
  unit: string;
  prePaymentPercent: number;
  username: string;
  createdAt: string;
  workCategory: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
}

// "Яратилди" ustuni uchun query parametrlari
export interface CreatedWorksParams {
  buildingId?: number;
  buildingSectionId?: number;
  workCategoryId?: number;
  search?: string;
  startDate?: string | null;
  endDate?: string | null;
  page?: number;
  size?: number;
}

// Transform CreatedBoardApiItem to BoardWorkItem
const transformCreatedBoardItem = (item: CreatedBoardApiItem): BoardWorkItem => {
  const totalAmount = item.amount || 0;
  const completedAmount = item.completeAmount || 0;
  const progress = item.completePercent ?? 0;

  return {
    id: item.id,
    workType: item.workType,
    workTypeId: 0,
    workCode: item.workCode,
    categoryName: item.workCategory,
    bossName: item.username || undefined,
    boosId: undefined,
    unit: item.unit,
    unitId: 0,
    amount: item.amount,
    moneyType: '',
    moneyTypeId: item.moneyTypeId || 0,
    unitPrice: item.unitPrice || 0,
    status: item.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'CREATED',
    buildingName: item.buildingName || '',
    buildingId: 0, // Will be set by finding building by name
    buildingSectionName: item.buildingSectionName || '',
    buildingSectionId: 0, // Will be set by finding section by name
    requisitionId: undefined,
    requiredWorkId: item.id,
    start: item.createdAt,
    end: item.createdAt,
    comment: null,
    progress,
    completedAmount,
    totalAmount,
  };
};

// Transform ActiveBoardApiItem to BoardWorkItem (for IN_PROGRESS and FINISHED)
const transformActiveBoardItem = (item: ActiveBoardApiItem): BoardWorkItem => {
  // Response'da amount va boshqa maydonlar yo'q, shuning uchun default qiymatlar
  const progress = item.prePaymentPercent ?? 0;
  const totalAmount = 0; // API'dan kelmaydi
  const completedAmount = 0; // API'dan kelmaydi

  return {
    id: item.id,
    workType: item.workType,
    workTypeId: 0, // API'dan kelmaydi
    workCode: undefined,
    categoryName: item.workCategory,
    bossName: item.username || undefined,
    boosId: undefined,
    unit: item.unit,
    unitId: 0,
    amount: 0, // API'dan kelmaydi
    moneyType: '',
    moneyTypeId: 0,
    unitPrice: 0,
    status: item.status === 'COMPLETED' ? 'FINISHED' : 'IN_PROGRESS',
    buildingName: '',
    buildingId: 0,
    buildingSectionName: '',
    buildingSectionId: 0,
    requisitionId: undefined,
    requiredWorkId: undefined,
    start: item.createdAt,
    end: item.createdAt,
    comment: null,
    progress,
    completedAmount,
    totalAmount,
  };
};

// Transform WorksItem to BoardWorkItem (legacy, hozircha ishlatilmaydi)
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

// Get CREATED items ("Яратилди" ustuni) from board API
export const getCreatedWorks = async (
  params: CreatedWorksParams
): Promise<BoardWorkItem[]> => {
  const {
    page = 0,
    size = 20,
    buildingId,
    buildingSectionId,
    workCategoryId,
    search,
    startDate,
    endDate,
  } = params;

  const response = await api.get<{
    data: CreatedBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>('/works/boards/requires', {
    params: {
      status: 'CREATED',
      page,
      size,
      buildingId,
      sectionId: buildingSectionId,
      search,
      categoryId: workCategoryId,
      start: startDate || undefined,
      end: endDate || undefined,
     
    },
  });

  return (response.data.data || []).map(transformCreatedBoardItem);
};

// "Жараёнда" va "Якунланди" ustunlari uchun query parametrlari
export interface ActiveWorksParams {
  page?: number;
  size?: number;
  buildingId?: number;
  buildingSectionId?: number;
  workCategoryId?: number;
  search?: string;
  startDate?: string | null;
  endDate?: string | null;
}

// Get IN_PROGRESS and FINISHED items (from board orders API)
export const getActiveWorks = async (
  params: ActiveWorksParams = {}
): Promise<{ inProgress: BoardWorkItem[]; finished: BoardWorkItem[] }> => {
  const {
    page = 0,
    size = 20,
    buildingId,
    buildingSectionId,
    workCategoryId,
    search,
    startDate,
    endDate,
  } = params;

  // Get IN_PROGRESS items
  const inProgressResponse = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>('/works/boards/orders', {
    params: {
      status: 'IN_PROGRESS',
      page,
      size,
      buildingId,
      sectionId: buildingSectionId,
      categoryId: workCategoryId,
      search,
      start: startDate || undefined,
      end: endDate || undefined,
    },
  });

  // Get FINISHED items (COMPLETED status)
  const finishedResponse = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>('/works/boards/orders', {
    params: {
      status: 'COMPLETED',
      page,
      size,
      buildingId,
      sectionId: buildingSectionId,
      categoryId: workCategoryId,
      search,
      start: startDate || undefined,
      end: endDate || undefined,
    },
  });

  return {
    inProgress: (inProgressResponse.data.data || []).map(transformActiveBoardItem),
    finished: (finishedResponse.data.data || []).map(transformActiveBoardItem),
  };
};

// Create work order (POST request to /works/boards/orders)
export interface CreateWorkOrderRequest {
  categoryName: string;
  workTypeName: string;
  workCode: string;
  unit: string;
  boosId: number;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  start: string;
  end: string;
  requiredWorkId: number;
  status: 'CREATED' | 'IN_PROGRESS';
  comment?: string | null;
  resources: Array<{
    resourceTypeId: number;
    unitPrice: number | null;
    amount: number;
    moneyTypeId: number;
  }>;
}

// Update work order (PUT request to /works/boards/orders/{id})
export interface UpdateWorkOrderRequest {
  categoryName: string;
  workTypeName: string;
  workCode: string;
  unit: string;
  boosId: number;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  start: string;
  end: string;
  requiredWorkId: number;
  status: 'CREATED' | 'IN_PROGRESS' | 'COMPLETED';
  comment?: string | null;
  resources: Array<{
    resourceTypeId: number;
    unitPrice: number | null;
    amount: number;
    moneyTypeId: number;
  }>;
}

// GET work order response
export interface WorkOrderDetail {
  id: number;
  buildingName: string;
  buildingSection: string;
  workCategory: string;
  workType: string;
  unit: string;
  amount: number;
  unitPrice: number;
  bossName: string;
  bossId: number;
  start: string;
  end: string;
  prePaymentAmount: number;
  remainAmount: number;
}

// Work order resource usage history item
export interface WorkOrderResourceHistoryItem {
  id: number;
  type: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';
  code: string;
  resourceTypeName: string;
  resourceTypeId: number;
  unit: string;
  unitId: number;
  amount: number;
  price: number;
  moneyTypeName: string;
  moneyTypeId: number;
  requisitionStatus: string | null;
}

export const createWorkOrder = async (
  data: CreateWorkOrderRequest
): Promise<any> => {
  const res = await api.post('/works/boards/orders', data);
  return res.data;
};

// GET work order by ID
export const getWorkOrder = async (id: number): Promise<WorkOrderDetail> => {
  const res = await api.get<{ data: WorkOrderDetail }>(`/works/boards/orders/${id}`);
  return res.data.data;
};

// PUT update work order
export const updateWorkOrder = async (
  id: number,
  data: UpdateWorkOrderRequest
): Promise<any> => {
  const res = await api.put(`/works/boards/orders/${id}`, data);
  return res.data;
};

// Get work order resources usage history (all types) for a given work order
export const getWorkOrderResources = async (
  workOrderId: number
): Promise<WorkOrderResourceHistoryItem[]> => {
  const res = await api.get<{ data: WorkOrderResourceHistoryItem[] }>(
    '/foreman/works/orders/resources',
    {
      params: {
        workOrderId,
      },
    }
  );

  return res.data.data || [];
};

// Move CREATED to IN_PROGRESS (POST request) - legacy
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
// Uses PATCH /works/boards/orders/{id}?status=COMPLETED
export const updateWorkStatus = async (
  id: number,
  status: 'IN_PROGRESS' | 'COMPLETED'
): Promise<BoardWorkItem> => {
  // PATCH request to update status
  const response = await api.patch<ActiveBoardApiItem>(
    `/works/boards/orders/${id}`,
    {}, // Empty body, status is in query params
    {
      params: {
        status: status,
      },
    }
  );

  // Transform the response to BoardWorkItem
  return transformActiveBoardItem(response.data);
};

