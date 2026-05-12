import { api } from "@/shared/lib/axios";
import type {
  BoardWorkItem,
  BoardStatus,
  MoveToProgressRequest,
  BoardResourceResponse,
} from "../types";
import type { WorkItem as WorksItem } from "../../works/types/works";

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
  status: "CREATED" | "IN_PROGRESS";
  buildingName?: string;
  buildingSectionName?: string;
  unitPrice?: number;
  moneyTypeId?: number;
  startDate?: string | null;
  endDate?: string | null;
  comment?: string | null;
  order?: number;
  buildingColor: string | null;
  files: Files[];
  images: Files[];
  /** Объект бўлимидаги қаватлар сони (тақсимот UI учун). */
  floorCount?: number;
}

// Created work detail response
export interface CreatedWorkDetail {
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
  status: "CREATED" | "IN_PROGRESS";
  buildingName?: string;
  buildingSectionName?: string;
  unitPrice?: number;
  moneyTypeId?: number;
  startDate?: string | null;
  endDate?: string | null;
  comment?: string | null;
}

// API'dan keladigan IN_PROGRESS va FINISHED (Жараёнда va Якунланди) ustunlari uchun board item tipi
interface ActiveBoardApiItem {
  id: number;
  workType: string;
  workCode?: string;
  unit: string;
  prePaymentPercent: number;
  username: string;
  createdAt: string;
  workCategory: string;
  status: "IN_PROGRESS" | "PENDING" | "COMPLETED";
  requiredWorkId: number;
  buildingSectionName?: string;
  startDate?: string | null;
  endDate?: string | null;
  order?: number;
  amount: number;
  totalPrice: number;
  buildingColor: string | null;
  files: Files[];
  images: Files[];
  tag?: string;
}

// "Яратилди" ustuni uchun query parametrlari
// Backend bir martalik ID'ларни кутади (buildingId, sectionId, categoryId, bossId)
/**
 * "Яратилди" устуни учун progress (workStatus) фильтри.
 * - `NOT_STARTED` — бошланмаган (0%).
 * - `IN_PROGRESS` — жараёнда (>0% & <100%).
 * - `COMPLETED` — якунланган (100%).
 */
export type CreatedWorkStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface CreatedWorksParams {
  buildingIds?: string[];
  buildingSectionIds?: string[];
  workCategoryIds?: string[];
  bossIds?: string[];
  search?: string;
  startDate?: string | null;
  endDate?: string | null;
  page?: number;
  size?: number;
  /** Прогресс бўйича сервер фильтри: NOT_STARTED / IN_PROGRESS / COMPLETED. */
  workStatus?: CreatedWorkStatus | null;
}

// Transform CreatedBoardApiItem to BoardWorkItem
const transformCreatedBoardItem = (
  item: CreatedBoardApiItem,
): BoardWorkItem => {
  const totalAmount = item.amount || 0;
  const completedAmount = item.completeAmount || 0;
  const progress = item.completePercent ?? 0;

  return {
    id: item.id,
    workType: item.workType,
    workTypeId: 0,
    workCode: item.workCode,
    categoryName: item.workCategory,
    bossName: item.username || "",
    boosId: undefined,
    unit: item.unit,
    unitId: 0,
    amount: item.amount,
    moneyType: "",
    moneyTypeId: item.moneyTypeId || 0,
    unitPrice: item.unitPrice || 0,
    status: item.status === "IN_PROGRESS" ? "IN_PROGRESS" : "CREATED",
    buildingName: item.buildingName || "",
    buildingId: 0, // Will be set by finding building by name
    buildingSectionName: item.buildingSectionName || "",
    buildingSectionId: 0, // Will be set by finding section by name
    requisitionId: undefined,
    requiredWorkId: item.id,
    start: item.createdAt,
    end: item.createdAt,
    comment: null,
    progress,
    completedAmount,
    totalAmount,
    totalPrice: 0,
    order: item.order,
    buildingColor: item.buildingColor,
    files: item.files,
    images: item.images,
    floorCount:
      typeof item.floorCount === "number" ? item.floorCount : undefined,
  };
};

// Transform ActiveBoardApiItem to BoardWorkItem (for IN_PROGRESS, PENDING, FINISHED)
// frontendStatus: WAREHOUSEMAN uchun ustun to'g'ri ko'rsatilishi kerak (CREATED / IN_PROGRESS / FINISHED)
const transformActiveBoardItem = (
  item: ActiveBoardApiItem,
  frontendStatus?: BoardStatus,
): BoardWorkItem => {
  // Response'da amount va boshqa maydonlar yo'q, shuning uchun default qiymatlar
  const progress = item.prePaymentPercent ?? 0;
  const totalAmount = 0; // API'dan kelmaydi
  const completedAmount = 0; // API'dan kelmaydi
  const status: BoardStatus =
    frontendStatus ??
    (item.status === "COMPLETED" ? "FINISHED" : "IN_PROGRESS");

  return {
    id: item.id,
    workType: item.workType,
    workTypeId: 0, // API'dan kelmaydi
    workCode: item.workCode,
    categoryName: item.workCategory,
    bossName: item.username || undefined,
    boosId: undefined,
    unit: item.unit,
    unitId: 0,
    amount: item.amount, // API'dan kelmaydi
    moneyType: "",
    moneyTypeId: 0,
    unitPrice: 0,
    status,
    buildingName: "",
    buildingId: 0,
    buildingSectionName: item.buildingSectionName || "",
    buildingSectionId: 0,
    requisitionId: undefined,
    requiredWorkId: item.requiredWorkId,
    start: item.startDate || item.createdAt,
    end: item.endDate || item.createdAt,
    createdAt: item.createdAt,
    comment: null,
    progress,
    completedAmount,
    totalAmount,
    totalPrice: item.totalPrice,
    order: item.order,
    buildingColor: item.buildingColor,
    originalStatus: item.status,
    files: item.files,
    images: item.images,
  };
};

// "Яратилди" (requires) uchun order'ni yangilash
// PATCH /works/boards/requires/{id}/order?order={orderId}
export const updateCreatedOrder = async (
  id: number,
  order: number,
): Promise<void> => {
  await api.patch(
    `/works/boards/requires/${id}/order`,
    {},
    {
      params: { order },
    },
  );
};

export const deleteCreatedOrder = async (id: Number) => {
  try {
    await api.delete(`/pto/works/required/${id}`);
    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.response?.data?.message || "Хатолик юз берди",
      status: error?.response?.status,
    };
  }
};

export const deleteWorkOrder = async (id: Number) => {
  try {
    await api.delete(`/foreman/works/orders/${id}`);
    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.response?.data?.message || "Хатолик юз берди",
      status: error?.response?.status,
    };
  }
};

// "Жараёнда" va "Якунланди" (orders) uchun order'ni yangilash
// PATCH /works/boards/orders/{id}/order?order={orderId}
export const updateOrdersOrder = async (
  id: number,
  order: number,
): Promise<void> => {
  await api.patch(
    `/works/boards/orders/${id}/order`,
    {},
    {
      params: { order },
    },
  );
};

// Transform WorksItem to BoardWorkItem (legacy, hozircha ishlatilmaydi)
const transformWorksItem = (item: WorksItem): BoardWorkItem => {
  const totalAmount = item.amount || 0;
  // Calculate progress from finance if available
  const completedAmount = item.finance?.made || 0;
  const progress =
    totalAmount > 0 ? Math.round((completedAmount / totalAmount) * 100) : 0;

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
    status:
      item.status === "COMPLETED" ? "FINISHED" : (item.status as BoardStatus),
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
    totalPrice: 0,
    buildingColor: null,
    files: item.files,
    images: item.images,
  };
};

// Board lazy loading: har sahifada 20 ta
const BOARD_PAGE_SIZE = 20;

// Get CREATED items ("Яратилди" ustuni) from board API
export type GetCreatedWorksResult = { data: BoardWorkItem[]; total: number };
export const getCreatedWorks = async (
  params: CreatedWorksParams,
): Promise<GetCreatedWorksResult> => {
  const {
    page = 0,
    size = BOARD_PAGE_SIZE,
    buildingIds,
    buildingSectionIds,
    workCategoryIds,
    bossIds,
    search,
    startDate,
    endDate,
    workStatus,
  } = params;

  // Query stringni qo'lda yasaymiz, shunda arraylar
  // buildingId=1&buildingId=2 ko'rinishida jo'natiladi
  const searchParams = new URLSearchParams();
  searchParams.append("status", "CREATED");
  searchParams.append("page", String(page));
  searchParams.append("size", String(size));
  if (workStatus) {
    searchParams.append("workStatus", workStatus);
  }

  if (buildingIds && buildingIds.length > 0) {
    buildingIds.forEach((id) => {
      if (id) searchParams.append("buildingId", id);
    });
  }

  if (buildingSectionIds && buildingSectionIds.length > 0) {
    buildingSectionIds.forEach((id) => {
      if (id) searchParams.append("sectionId", id);
    });
  }

  if (workCategoryIds && workCategoryIds.length > 0) {
    workCategoryIds.forEach((id) => {
      if (id) searchParams.append("categoryId", id);
    });
  }

  if (bossIds && bossIds.length > 0) {
    bossIds.forEach((id) => {
      if (id) searchParams.append("bossId", id);
    });
  }

  if (search && search.trim()) {
    searchParams.append("search", search.trim());
  }
  if (startDate) {
    searchParams.append("start", startDate);
  }
  if (endDate) {
    searchParams.append("end", endDate);
  }

  const response = await api.get<{
    data: CreatedBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>(`/works/boards/requires?${searchParams.toString()}`);

  const data = (response.data.data || []).map(transformCreatedBoardItem);
  const total = response.data.metadata?.total ?? data.length;
  return { data, total };
};

// Get CREATED work detail by ID
export const getCreatedWorkDetail = async (
  id: number,
): Promise<CreatedWorkDetail> => {
  const response = await api.get<{
    data: CreatedBoardApiItem;
    statusCode: number;
    message: string | null;
  }>(`/works/boards/requires/${id}`);

  const item = response.data.data;

  if (!item) {
    throw new Error(`Work with id ${id} not found`);
  }

  // Map CreatedBoardApiItem to CreatedWorkDetail
  return {
    id: item.id,
    workType: item.workType,
    workCode: item.workCode,
    unit: item.unit,
    completePercent: item.completePercent,
    amount: item.amount,
    completeAmount: item.completeAmount,
    username: item.username,
    workCategory: item.workCategory,
    createdAt: item.createdAt,
    status: item.status,
    buildingName: item.buildingName,
    buildingSectionName: item.buildingSectionName,
    unitPrice: item.unitPrice,
    moneyTypeId: item.moneyTypeId,
    startDate: (item as any).startDate || null,
    endDate: (item as any).endDate || null,
    comment: (item as any).comment || null,
  };
};

// "Жараёнда" va "Якунланди" ustunlari учун query parametrlari
// Backend buildingId, sectionId, categoryId, bossId каби бир марталик ID'ларни кутади
export interface ActiveWorksParams {
  page?: number;
  size?: number;
  buildingIds?: string[];
  buildingSectionIds?: string[];
  workCategoryIds?: string[];
  bossIds?: string[];
  search?: string;
  startDate?: string | null;
  endDate?: string | null;
}

// Get IN_PROGRESS and FINISHED items (from board orders API)
export type GetActiveWorksResult = {
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  inProgressTotal: number;
  finishedTotal: number;
};
export const getActiveWorks = async (
  params: ActiveWorksParams = {},
): Promise<GetActiveWorksResult> => {
  const {
    page = 0,
    size = BOARD_PAGE_SIZE,
    buildingIds,
    buildingSectionIds,
    workCategoryIds,
    bossIds,
    search,
    startDate,
    endDate,
  } = params;

  const buildSearchParams = (
    status: "IN_PROGRESS" | "PENDING" | "COMPLETED",
  ) => {
    const sp = new URLSearchParams();
    sp.append("status", status);
    sp.append("page", String(page));
    sp.append("size", String(size));

    if (buildingIds && buildingIds.length > 0) {
      buildingIds.forEach((id) => {
        if (id) sp.append("buildingId", id);
      });
    }

    if (buildingSectionIds && buildingSectionIds.length > 0) {
      buildingSectionIds.forEach((id) => {
        if (id) sp.append("sectionId", id);
      });
    }

    if (workCategoryIds && workCategoryIds.length > 0) {
      workCategoryIds.forEach((id) => {
        if (id) sp.append("categoryId", id);
      });
    }

    if (bossIds && bossIds.length > 0) {
      bossIds.forEach((id) => {
        if (id) sp.append("bossId", id);
      });
    }

    if (search && search.trim()) {
      sp.append("search", search.trim());
    }
    if (startDate) {
      sp.append("start", startDate);
    }
    if (endDate) {
      sp.append("end", endDate);
    }

    return sp.toString();
  };

  // Get IN_PROGRESS items
  const inProgressResponse = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>(`/works/boards/orders?${buildSearchParams("IN_PROGRESS")}`);

  // Get FINISHED items (COMPLETED status)
  const finishedResponse = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>(`/works/boards/orders?${buildSearchParams("COMPLETED")}`);

  const inProgress = (inProgressResponse.data.data || []).map((item) =>
    transformActiveBoardItem(item),
  );
  const finished = (finishedResponse.data.data || []).map((item) =>
    transformActiveBoardItem(item),
  );
  const inProgressTotal =
    inProgressResponse.data.metadata?.total ?? inProgress.length;
  const finishedTotal =
    finishedResponse.data.metadata?.total ?? finished.length;
  return { inProgress, finished, inProgressTotal, finishedTotal };
};

// Orders API orqali bitta status bo'yicha ishlarni olish (WAREHOUSEMAN: IN_PROGRESS / PENDING / COMPLETED)
// frontendStatus: qaysi ustunda ko'rsatish (CREATED / IN_PROGRESS / FINISHED)
export type GetOrdersByStatusResult = { data: BoardWorkItem[]; total: number };
export const getOrdersByStatus = async (
  params: ActiveWorksParams = {},
  apiStatus: "IN_PROGRESS" | "PENDING" | "COMPLETED",
  frontendStatus?: BoardStatus,
): Promise<GetOrdersByStatusResult> => {
  const {
    page = 0,
    size = 20,
    buildingIds,
    buildingSectionIds,
    workCategoryIds,
    bossIds,
    search,
    startDate,
    endDate,
  } = params;

  const sp = new URLSearchParams();
  sp.append("status", apiStatus);
  sp.append("page", String(page));
  sp.append("size", String(size));

  if (buildingIds?.length) {
    buildingIds.forEach((id) => {
      if (id) sp.append("buildingId", id);
    });
  }
  if (buildingSectionIds?.length) {
    buildingSectionIds.forEach((id) => {
      if (id) sp.append("sectionId", id);
    });
  }
  if (workCategoryIds?.length) {
    workCategoryIds.forEach((id) => {
      if (id) sp.append("categoryId", id);
    });
  }
  if (bossIds?.length) {
    bossIds.forEach((id) => {
      if (id) sp.append("bossId", id);
    });
  }
  if (search?.trim()) sp.append("search", search.trim());
  if (startDate) sp.append("start", startDate);
  if (endDate) sp.append("end", endDate);

  const response = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>(`/works/boards/orders?${sp.toString()}`);

  const items = response.data.data || [];
  const data = items.map((item) =>
    transformActiveBoardItem(item, frontendStatus),
  );
  const total = response.data.metadata?.total ?? data.length;
  return { data, total };
};

// Get ARCHIVED items (from board orders API)
export const getArchivedWorks = async (
  params: ActiveWorksParams = {},
): Promise<BoardWorkItem[]> => {
  const {
    page = 0,
    size = 20,
    buildingIds,
    buildingSectionIds,
    workCategoryIds,
    bossIds,
    search,
    startDate,
    endDate,
  } = params;

  const sp = new URLSearchParams();
  sp.append("status", "ARCHIVED");
  sp.append("page", String(page));
  sp.append("size", String(size));

  if (buildingIds && buildingIds.length > 0) {
    buildingIds.forEach((id) => {
      if (id) sp.append("buildingId", id);
    });
  }

  if (buildingSectionIds && buildingSectionIds.length > 0) {
    buildingSectionIds.forEach((id) => {
      if (id) sp.append("sectionId", id);
    });
  }

  if (workCategoryIds && workCategoryIds.length > 0) {
    workCategoryIds.forEach((id) => {
      if (id) sp.append("categoryId", id);
    });
  }

  if (bossIds && bossIds.length > 0) {
    bossIds.forEach((id) => {
      if (id) sp.append("bossId", id);
    });
  }

  if (search && search.trim()) {
    sp.append("search", search.trim());
  }
  if (startDate) {
    sp.append("start", startDate);
  }
  if (endDate) {
    sp.append("end", endDate);
  }

  const response = await api.get<{
    data: ActiveBoardApiItem[];
    statusCode: number;
    message: string | null;
    metadata?: { page: number; size: number; total: number };
  }>(`/works/boards/orders?${sp.toString()}`);

  return (response.data.data || []).map((item) =>
    transformActiveBoardItem(item, "ARCHIVED"),
  );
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
  status: "CREATED" | "IN_PROGRESS";
  comment?: string | null;
  resources: Array<{
    resourceTypeId: number;
    unitPrice: number | null;
    amount: number;
    moneyTypeId: number;
  }>;
  /** WebSocket notification path (e.g. /tasks/board/movetoprogress) */
  path?: string;
  tag: string;
  /** Қаватлар бўйича тақсимот — backend `floors` майдонига юборилади. */
  floors?: WorkOrderFloorAmount[];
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
  // Backend dagi statuslar: CREATED, IN_PROGRESS, COMPLETED, PENDING
  status: "CREATED" | "IN_PROGRESS" | "COMPLETED" | "PENDING";
  comment?: string | null;
  resources: Array<{
    resourceTypeId: number;
    unitPrice: number | null;
    amount: number;
    moneyTypeId: number;
  }>;
  tag?: string;
  /** Қаватлар бўйича тақсимот — backend `floors` майдонига юборилади. */
  floors?: WorkOrderFloorAmount[];
}

/** Иш буюрмасининг қават-бўйича тақсимоти. */
export interface WorkOrderFloorAmount {
  floor: number;
  amount: number;
}

// GET work order response
export interface WorkOrderDetail {
  id: number;
  buildingName: string;
  buildingSection: string;
  workCategory: string;
  workType: string;
  workCode?: string;
  unit: string;
  amount: number;
  unitPrice: number;
  bossName: string;
  bossId: number;
  start: string;
  end: string;
  prePaymentAmount: number;
  remainAmount: number;
  requiredWorkId?: number;
  requisitionId?: number;
  // Qo'shimcha maydonlar: режа ва бажарилган миқдорлар
  planAmount?: number;
  completedAmount?: number;
  completedPercent?: number;
  comment?: string | null;
  // Backend /works/boards/orders/{id} javobidagi status (masalan: PENDING)
  status?: "CREATED" | "IN_PROGRESS" | "COMPLETED" | "PENDING" | "ARCHIVED";
  files: Files[];
  images?: Files[];
  tag?: string;
  /** Объект бўлимидаги қаватлар сони (UI'да тақсимот учун). */
  floorCount?: number;
  /** Қаватлар бўйича тақсимот рўйхати. */
  floors?: WorkOrderFloorAmount[];
}

export interface Files {
  filePath: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
}

// Work order resource usage history item
export interface WorkOrderResourceHistoryItem {
  id: number;
  type: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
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
  usedDate: string;
  usedAmount: number;
}

// Pre-payment (avans) item
export interface PrePaymentItem {
  id: number;
  createdAt: string; // Берилган сана
  requestDate?: string | null; // Сўралган сана
  status?: string | null; // ACCEPTED / REJECTED / ...
  comment: string | null;
  amount: number;
}

// Pre-payments response
export interface PrePaymentsResponse {
  data: PrePaymentItem[];
  message: string | null;
  statusCode: number;
  metadata?: {
    other?: {
      sum: number;
      rest: number;
    };
  };
}

export const createWorkOrder = async (data: CreateWorkOrderRequest) => {
  try {
    const res = await api.post("/works/boards/orders", data);

    // success
    return {
      success: true,
      data: res.data,
    };
  } catch (error: any) {
    // fail
    return {
      success: false,
      message: error?.response?.data?.message || "Хатолик юз берди",
      status: error?.response?.status,
    };
  }
};

// GET work order by ID
export const getWorkOrder = async (id: number): Promise<WorkOrderDetail> => {
  const res = await api.get<{ data: WorkOrderDetail }>(
    `/works/boards/orders/${id}`,
  );
  return res.data.data;
};

export const getRequiredResources = async (
  requiredWorkId: number,
  page: number = 0,
  size: number = 1000,
): Promise<BoardResourceResponse> => {
  const res = await api.get<BoardResourceResponse>(
    `/pto/works/required/resources?requiredWorkId=${requiredWorkId}&page=${page}&size=${size}`,
  );
  return res.data;
};

// PUT update work order
export const updateWorkOrder = async (
  id: number,
  data: UpdateWorkOrderRequest,
): Promise<any> => {
  const res = await api.put(`/works/boards/orders/${id}`, data);
  return res.data;
};

// Get work order resources usage history (all types) for a given work order
export const getWorkOrderResources = async (
  workOrderId: number,
): Promise<WorkOrderResourceHistoryItem[]> => {
  const res = await api.get<{ data: WorkOrderResourceHistoryItem[] }>(
    "/foreman/works/orders/resources",
    {
      params: {
        workOrderId,
      },
    },
  );

  return res.data.data || [];
};

// Get work order resources usage history by requiredWorkId (for ViewCreatedWorkModal)
export const getWorkOrderResourcesByRequiredWorkId = async (
  requiredWorkId: number,
): Promise<WorkOrderResourceHistoryItem[]> => {
  const res = await api.get<{ data: WorkOrderResourceHistoryItem[] }>(
    "/foreman/works/orders/resources",
    {
      params: {
        requiredWorkId,
      },
    },
  );

  return res.data.data || [];
};

// Consume resources (POST /foreman/works/orders/resources/all)
export interface ConsumeResourceItem {
  resourceTypeId: number;
  unitPrice: number;
  amount: number;
  moneyTypeId: number;
  workOrderId: number;
}

export const consumeResourcesToWorkOrder = async (
  resources: ConsumeResourceItem[],
): Promise<void> => {
  await api.post("/foreman/works/orders/resources/all", resources);
};

// Return resources API
export interface ReturnResourceRequest {
  id: number;
  amount: number;
}

export const returnResources = async (
  workOrderId: number,
  data: ReturnResourceRequest[],
): Promise<any> => {
  const res = await api.put("/foreman/works/orders/resources/returns", data, {
    params: { workOrderId },
  });

  return res.data;
};

// Get pre-payments (avanslar) for a work order
export const getWorkOrderPrePayments = async (
  workOrderId: number,
): Promise<PrePaymentsResponse> => {
  const res = await api.get<PrePaymentsResponse>(
    `/works/boards/orders/${workOrderId}/pre-payments`,
  );

  return res.data;
};

// Request money for work order
export interface RequestMoneyForWorkOrderRequest {
  amount: number;
  moneyTypeId: number;
  comment: string;
}

export const requestMoneyForWorkOrder = async (
  requisitionId: number,
  sourceId: number,
  data: RequestMoneyForWorkOrderRequest,
): Promise<any> => {
  const res = await api.post(
    `/requisitions/moneys/requests?requisitionId=${requisitionId}&sourceId=${sourceId}`,
    data,
  );
  return res.data;
};

// Move CREATED to IN_PROGRESS (POST request) - legacy
export const moveToProgress = async (
  data: MoveToProgressRequest,
): Promise<BoardWorkItem> => {
  const res = await api.post<WorksItem>("/foreman/works/orders", {
    requiredWorkId: data.requiredWorkId,
    boosId: data.bossId,
    start: data.start,
    end: data.end,
    comment: data.comment,
    status: "IN_PROGRESS",
  });
  return transformWorksItem(res.data);
};

// Update work status (for moving between IN_PROGRESS, FINISHED, and ARCHIVED)
// PATCH /works/boards/orders/{id}?status=COMPLETED|PENDING|ARCHIVED&path=/tasks/board/closed-work
export const updateWorkStatus = async (
  id: number,
  status: "IN_PROGRESS" | "COMPLETED" | "PENDING" | "ARCHIVED",
): Promise<BoardWorkItem> => {
  const response = await api.patch<ActiveBoardApiItem>(
    `/works/boards/orders/${id}`,
    {},
    {
      params: {
        status,
        path: "/tasks/board/closed-work",
      },
    },
  );

  return transformActiveBoardItem(response.data);
};

// Get required resources for CREATED work (ViewCreatedWorkModal uchun)
export interface RequiredResourceItem {
  url: string;
  code: string;
  name: string;
  unit: string;
  unitId: number;
  amount: number;
  price: number;
  moneyType: string;
  comment: string | null;
  resourceTypeId: number;
  favorite: boolean;
  requiredWorkId: number;
  usedAmount: number;
  availableAmount: number;
  totalUsedPrice: number;
  category: string;
}

export interface RequiredResourcesResponse {
  data: {
    items: RequiredResourceItem[];
    moneyType: string;
    total: number;
    usedTotal: number;
  };
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export const getRequiredResourcesForCreatedWork = async (
  requiredWorkId: number,
  params: {
    type?: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
    page?: number;
    size?: number;
    search?: string;
  } = {},
): Promise<RequiredResourcesResponse> => {
  const { type, page = 0, size = 10, search } = params;

  const queryParams = new URLSearchParams();
  queryParams.append("requiredWorkId", String(requiredWorkId));
  queryParams.append("page", String(page));
  queryParams.append("size", String(size));

  if (type) {
    queryParams.append("type", type);
  }

  if (search && search.trim()) {
    queryParams.append("search", search.trim());
  }

  const response = await api.get<RequiredResourcesResponse>(
    `/resources/required?${queryParams.toString()}`,
  );

  return response.data;
};

// Get files and report data for CREATED work (ViewCreatedWorkModal uchun)
export interface WorkReportResponse {
  data: {
    files: Files[];
    report?: any;
  };
  message: string | null;
  statusCode: number;
}

export const getWorkReportByRequiredWorkId = async (
  requiredWorkId: number,
): Promise<WorkReportResponse> => {
  const res = await api.get<WorkReportResponse>("/reports/works", {
    params: {
      requiredWorkId,
    },
  });
  return res.data;
};

// Upload document for work order (POST /files?type=REQUIRED_WORK&id={workOrderId}, form key: files)
export const uploadWorkOrderDocument = async (
  workOrderId: number,
  file: File,
  status: BoardStatus,
  typeOverride?: "REQUIRED_WORK" | "WORK_ORDER",
): Promise<Files> => {
  const formData = new FormData();
  formData.append("files", file);
  const res = await api.post<{
    data: Files;
    message: string | null;
    statusCode: number;
    metadata?: unknown;
  }>(`/files`, formData, {
    params: {
      type:
        typeOverride || (status === "CREATED" ? "REQUIRED_WORK" : "WORK_ORDER"),
      id: workOrderId,
    },
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data;
};

// Get files for a board card: CREATED uses report API, IN_PROGRESS/FINISHED use work order detail
export const getFilesForBoardWork = async (
  workId: number,
  status: BoardStatus,
): Promise<Files[]> => {
  if (status === "CREATED") {
    const res = await getWorkReportByRequiredWorkId(workId);
    return res.data?.files ?? [];
  }
  const detail = await getWorkOrder(workId);
  return detail.files ?? [];
};

// ==========================================
// CREATE WORK (POST /works/boards/requires)
// ==========================================

export type CreateWorkResourceType = "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";

export interface CreateWorkResource {
  type: CreateWorkResourceType;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number | null; // null for MATERIAL and INSTRUMENT, number for TECHNIQUE
  moneyTypeId: number;
}

export interface CreateWorkRequest {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  buildingSectionId: number;
  start: string | null;
  end: string | null;
  comment?: string;
  resources?: CreateWorkResource[];
  /** WebSocket notification path (e.g. /tasks/board/created-work) */
  path?: string;
}

export interface CreateWorkResponse {
  data: any;
  message: string | null;
  statusCode: number;
}

export const createWork = async (
  data: CreateWorkRequest,
): Promise<CreateWorkResponse> => {
  const res = await api.post<CreateWorkResponse>(
    "/works/boards/requires",
    data,
  );
  return res.data;
};

// ==========================================
// GET RESOURCE TYPES (api/v1/resources/types — omborda йўқ ресурсни қўшиш учун)
// ==========================================

export interface ResourceTypeItem {
  id: number;
  name: string;
  code: string;
  unit: string;
  category?: string;
  category_id?: number;
  unitCode?: string;
  unit_id?: number;
}

export const getResourceTypes = async (
  params: {
    type: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
    search?: string;
    page?: number;
    size?: number;
  } = { type: "MATERIAL" },
): Promise<ResourceTypeItem[]> => {
  const query = new URLSearchParams();
  query.append("type", params.type);
  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 50));
  if (params.search?.trim()) {
    query.append("search", params.search.trim());
  }
  const res = await api.get<{ data: ResourceTypeItem[] }>(
    `/resources/types?${query.toString()}`,
  );
  return res.data?.data ?? [];
};

export interface CreateResourceTypeRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: "WORK" | "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
}

export const createResourceType = async (
  data: CreateResourceTypeRequest,
): Promise<ResourceTypeItem> => {
  const res = await api.post<ResourceTypeItem>("/resources/types", data);
  return res.data;
};

// ==========================================
// GET RESOURCE SELECTIONS (for CreateWorkModal)
// ==========================================

export interface ResourceSelectionItem {
  materialType: string;
  code: string;
  amount: number;
  resourceTypeId: number;
  unit: string;
  url: string;
  isFavorite: boolean;
  planAmount: number | null;
  usedAmount: number;
}

export interface ResourceSelectionsResponse {
  data: ResourceSelectionItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export const getResourceSelections = async (
  buildingId: number,
  params: {
    type?: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
    page?: number;
    size?: number;
    search?: string;
  } = {},
): Promise<ResourceSelectionsResponse> => {
  const { type = "MATERIAL", page = 0, size = 10, search } = params;

  const queryParams = new URLSearchParams();
  queryParams.append("buildingId", String(buildingId));
  queryParams.append("type", type);
  queryParams.append("page", String(page));
  queryParams.append("size", String(size));

  if (search && search.trim()) {
    queryParams.append("search", search.trim());
  }

  const response = await api.get<{
    data: ResourceSelectionItem[];
    message: string | null;
    statusCode: number;
    metadata: {
      page: number;
      size: number;
      total: number;
    };
  }>(`/foreman/works/orders/resources/selections?${queryParams.toString()}`);

  // Return response in expected format
  return {
    data: response.data.data || [],
    message: response.data.message,
    statusCode: response.data.statusCode,
    metadata: response.data.metadata || {
      page,
      size,
      total: 0,
    },
  };
};

// ==========================================
// REQUEST MONEY FOR SELECTED WORKS
// ==========================================

/** GET /works/boards/orders/selections/requests?ids=... — танланган ишлар учун пул сўраш модали маълумотлари */
export interface SelectionRequestItem {
  id: number;
  fullName: string;
  workType: string;
  made: number | null;
  rest: number;
  amount: number;
}

export interface GetSelectionsRequestsResponse {
  data: SelectionRequestItem[];
  message: string | null;
  statusCode: number;
  metadata: unknown;
  time: string;
}

export const getSelectionsRequests = async (
  ids: number[],
): Promise<SelectionRequestItem[]> => {
  if (ids.length === 0) return [];
  const params = new URLSearchParams();
  ids.forEach((id) => params.append("ids", String(id)));
  const res = await api.get<GetSelectionsRequestsResponse>(
    `/works/boards/orders/selections/requests?${params.toString()}`,
  );
  return res.data.data ?? [];
};

export interface RequestMoneyItem {
  id: number;
  amount: number;
  comment?: string;
}

export interface RequestMoneyResponse {
  data: any;
  message: string | null;
  statusCode: number;
}

export const requestMoneyForSelectedWorks = async (
  requests: RequestMoneyItem[],
): Promise<RequestMoneyResponse> => {
  const res = await api.post<RequestMoneyResponse>(
    "/works/boards/orders/requests",
    requests,
    {
      params: {
        path: "/request-money?type=WORK_ORDER/pending",
      },
    },
  );
  return res.data;
};

// ==========================================
// ARCHIVE CREATED WORKS (PATCH /works/boards/requires/status/all?status=ARCHIVED)
// ==========================================

export interface ArchiveCreatedWorksResponse {
  data: any;
  message: string | null;
  statusCode: number;
}

export const archiveCreatedWorks = async (
  workIds: number[],
): Promise<ArchiveCreatedWorksResponse> => {
  const res = await api.patch<ArchiveCreatedWorksResponse>(
    "/works/boards/requires/status/all",
    workIds,
    {
      params: {
        status: "ARCHIVED",
      },
    },
  );
  return res.data;
};

// ==========================================
// BULK UPDATE ORDERS STATUS (PATCH /works/boards/orders/status/all?status=ARCHIVED|COMPLETED|PENDING)
// Body: [{ id: number }, ...]
// FOREMAN: Жараёнда → Yakunlash = PENDING (кутилмоқда), бошқа роллар = COMPLETED
// ==========================================

export type OrdersStatusBulkStatus = "ARCHIVED" | "COMPLETED" | "PENDING";

export const updateOrdersStatusBulk = async (
  items: Array<{ id: number }>,
  status: OrdersStatusBulkStatus,
): Promise<{ data?: unknown; message: string | null; statusCode: number }> => {
  const res = await api.patch<{
    data?: unknown;
    message: string | null;
    statusCode: number;
  }>("/works/boards/orders/status/all", items, { params: { status } });
  return res.data;
};

// ==========================================
// GET BALANCE (GET /transactions/balance)
// ==========================================

export interface BalanceItem {
  moneyType: string;
  totalIncome: number;
  totalExpense: number;
}

export interface BalanceResponse {
  data: BalanceItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getBalance = async (): Promise<BalanceResponse> => {
  const res = await api.get<BalanceResponse>("/transactions/balance");
  return res.data;
};

// ==========================================
// GET WORKS TABLE DATA (GET /works/boards/requires)
// ==========================================

export interface WorksTableItem {
  id: number;
  workType: string;
  workCode: string;
  unit: string;
  completePercent: number;
  amount: number;
  completeAmount: number;
  username: string;
  workCategory: string;
  createdAt: string;
  status: string;
  buildingName: string;
  buildingSectionName: string;
  unitPrice: number;
  moneyTypeId: number;
  startDate: string | null;
  endDate: string | null;
  comment: string | null;
  progressAmount: number;
  restPlanAmount: number;
  order: number;
  files: Files[];
  images: Files[];
}

export interface WorksTableResponse {
  data: WorksTableItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export interface WorksTableParams {
  page?: number;
  size?: number;
  search?: string;
}

export const getWorksTable = async (
  params: WorksTableParams = {},
  signal?: AbortSignal,
): Promise<WorksTableResponse> => {
  const { page = 0, size = 10, search } = params;
  const searchParams = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  if (search && search.trim()) {
    searchParams.append("search", search.trim());
  }

  const res = await api.get<WorksTableResponse>(
    `/works/boards/requires?${searchParams.toString()}`,
    { signal },
  );
  return res.data;
};

// ==========================================
// GET WORKS TABLE DETAIL (GET /works/boards/requires/{id})
// ==========================================

export interface WorksTableDetail {
  id: number;
  workType: string;
  workCode: string | null;
  unit: string;
  amount: number;
  completeAmount: number;
  completePercent?: number;
  username: string;
  workCategory: string;
  buildingName: string;
  buildingSectionName: string;
  unitPrice: number;
  moneyTypeId: number;
  startDate: string | null;
  endDate: string | null;
  comment: string | null;
  progressAmount?: number;
  restPlanAmount?: number;
}

export interface WorksTableDetailResponse {
  data: WorksTableDetail;
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getWorksTableDetail = async (
  id: number,
): Promise<WorksTableDetailResponse> => {
  const res = await api.get<WorksTableDetailResponse>(
    `/works/boards/requires/${id}`,
  );
  return res.data;
};

// ======================================
// Board filters – WAREHOUSEMAN role
// ======================================

/** GET /buildings – WAREHOUSEMAN uchun объектлар рўйхати */
export interface BuildingsForWarehousemanResponse {
  data: Array<{ id: number; name: string }>;
  message: string | null;
  statusCode: number;
  metadata: null;
  time?: string;
}

export const getBuildingsForWarehouseman =
  async (): Promise<BuildingsForWarehousemanResponse> => {
    const res = await api.get<BuildingsForWarehousemanResponse>("/buildings");
    return res.data;
  };

/** GET /hr/staffs/selections?role=WAREHOUSEMAN – WAREHOUSEMAN учун биргадирлар (staff) */
export interface StaffSelectionItem {
  id: number;
  fullName: string;
  job: string;
}

export interface StaffSelectionsResponse {
  data: StaffSelectionItem[];
  message: string | null;
  statusCode: number;
  metadata?: { page: number; size: number; total: number };
  time?: string;
}

export const getStaffSelectionsForWarehouseman = async (params?: {
  search?: string;
  page?: number;
  size?: number;
}): Promise<StaffSelectionsResponse> => {
  const query = new URLSearchParams();
  query.set("role", "WAREHOUSEMAN");
  query.set("page", String(params?.page ?? 0));
  query.set("size", String(params?.size ?? 100));
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const res = await api.get<StaffSelectionsResponse>(
    `/hr/staffs/selections?${query.toString()}`,
  );
  return res.data;
};

// GET /resources/all?resourceTypeIds=1&resourceTypeIds=2&... — Resurs so'rash modal uchun tanlangan resurslar
export interface ResourceAllItem {
  materialType: string;
  code: string;
  unit: string;
  planAmount?: number;
  usedAmount?: number;
  amount?: number;
  planRestAmount?: number;
  resourceTypeId: number;
  unitId?: number;
  url?: string;
  favorite?: boolean;
}

export interface ResourcesAllResponse {
  data: ResourceAllItem[];
  message: string | null;
  statusCode: number;
  metadata?: { page: number; size: number; total: number };
}

export const getResourcesByTypeIds = async (
  resourceTypeIds: number[],
): Promise<ResourcesAllResponse> => {
  if (resourceTypeIds.length === 0) {
    return { data: [], message: null, statusCode: 200 };
  }
  const query = new URLSearchParams();
  resourceTypeIds.forEach((id) => query.append("resourceTypeIds", String(id)));
  const res = await api.get<ResourcesAllResponse>(
    `/resources/all?${query.toString()}`,
  );
  return res.data;
};

// GET /works/boards/orders/selections/resources?workOrderIds=... — Жараёнда tanlangan ishlar uchun resurslar (Resurs so'rash modal)
export interface SelectionsResourceItem {
  materialType: string;
  code: string;
  amount: number;
  resourceTypeId: number;
  unit: string;
  url?: string;
  planAmount: number;
  usedAmount: number;
  isPlan: boolean;
}

export interface SelectionsResourcesResponse {
  data: SelectionsResourceItem[];
  message: string | null;
  statusCode: number;
  metadata?: {
    other?: { id: number; name: string };
  };
}

export const getSelectionsResources = async (
  workOrderIds: number[],
  type?: "WORK" | "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" | "SALARY" | "OTHER",
  resourceTypeIds?: number[],
): Promise<SelectionsResourcesResponse> => {
  if (workOrderIds.length === 0) {
    return { data: [], message: null, statusCode: 200 };
  }
  const query = new URLSearchParams();
  workOrderIds.forEach((id) => query.append("workOrderIds", String(id)));
  if (type) query.append("type", type);
  if (resourceTypeIds && resourceTypeIds.length > 0) {
    resourceTypeIds.forEach((id) =>
      query.append("resourceTypeIds", String(id)),
    );
  }
  const res = await api.get<SelectionsResourcesResponse>(
    `/works/boards/orders/selections/resources?${query.toString()}`,
  );
  return res.data;
};

// PUT /works/boards/orders/:orderId/plan-resources?resourceTypeIds=... — rejaга ресурсларни қўшиш
export const putPlanResources = async (
  workOrderId: number,
  resourceTypeIds: number[],
): Promise<void> => {
  if (resourceTypeIds.length === 0) return;
  const query = new URLSearchParams();
  resourceTypeIds.forEach((id) => query.append("resourceTypeIds", String(id)));
  await api.put(
    `/works/boards/orders/${workOrderId}/plan-resources?${query.toString()}`,
  );
};

// POST /resources/types — мавжуд бўлмаган ресурс яратиш (Resurs qo'shish диалоги учун)
// CreateResourceTypeRequest yuqorida e'lon qilingan (type: "WORK" | "MATERIAL" | ...)

export interface CreateResourceTypeResponse {
  id: number;
  name?: string;
  code?: string;
  category?: string;
  unit?: string;
  type?: string;
  [key: string]: unknown;
}

export const postResourceType = async (
  data: CreateResourceTypeRequest,
): Promise<CreateResourceTypeResponse> => {
  const res = await api.post<CreateResourceTypeResponse>(
    "/resources/types",
    data,
  );
  return res.data;
};

export interface TagsResponse {
  data: string[];
  message: string;
  statusCode: number;
  metadata: any;
  time: string;
}

export const getWorkOrderTags = async (
  search?: string,
): Promise<TagsResponse> => {
  const params: any = {};
  if (search && search.trim()) {
    params.search = search.trim();
  }
  const res = await api.get<TagsResponse>("/foreman/works/orders/tags", {
    params,
  });
  return res.data;
};

// ============================================================================
// FLOOR ANALYTICS REPORTS
// ----------------------------------------------------------------------------
// GET /works/boards/requires/floors/reports — иккита режим:
//   1) ?sectionId=X — бўлим бўйича бутун ҳисобот.
//   2) ?ids=1&ids=2&... — танланган иш картлари бўйича ҳисобот.
// Структура backend'дан динамик келади (headers + 2D matrix).
// ============================================================================

export interface FloorReportHeaderItem {
  /** Янги API'да устун ID си `reqWorkId` сифатида келади. */
  reqWorkId?: number;
  /** Эски API мослиги учун — оптинал. */
  requiredWorkId?: number;
  id?: number;
  workType?: string;
  workTypeName?: string;
  workCode?: string;
  unit?: string | null;
  /** Норма (umumiy hajm). */
  amount?: number;
  /** Изоҳ — ба'зан backend totalAmount sifatida yuborиши мумкин. */
  totalAmount?: number;
}

export interface FloorReportCell {
  /** Қават ёзуви ID — PUT учун (баъзи жавобларда йўқ бўлиши мумкин). */
  id?: number;
  /** Шу катакдаги ҳажм. */
  amount: number;
  /** Шу катак учун фоиз (бэкэнд ҳисоблаб юбориши мумкин). */
  percent?: number;
  /** Янги API: устун ID си. */
  reqWorkId?: number;
  /** Эски API мослиги. */
  requiredWorkId?: number;
  /** Қават рақами. */
  floor?: number;
  /** Бирлик — ҳужайра ичида ёки headerда. */
  unit?: string | null;
}

/**
 * `matrix` — қаватлар бўйича ҳужайралар (2D массив).
 * Ҳар бир `matrix[floorIdx]` — шу қаватдаги ҳужайралар рўйхати (бўш бўлиши ҳам мумкин).
 * Қаватнинг ҳақиқий рақами `cell.floor` ёки `floorIdx + 1` орқали аниқланади.
 */
export interface FloorReportPayload {
  data: {
    headers: FloorReportHeaderItem[];
    matrix: FloorReportCell[][];
  };
  message: string | null;
  statusCode: number;
  metadata: {
    other?: {
      sectionId?: number;
      sectionName?: string;
    } | null;
  } | null;
  time?: string;
}

/**
 * `getFloorsReport` — иккита режимда ишлайди:
 * - `{ ids: [1, 2, 3] }` — танланган иш картларининг ID лари.
 *   So‘rov: `?ids=1&ids=2&ids=3`.
 * - `{ sectionId: 56 }` — бўлим бўйича бутун ҳисобот.
 *   So‘rov: `?sectionId=56`.
 */
export type FloorsReportArgs =
  | { sectionId: number }
  | { ids: number[] };

export const getFloorsReport = async (
  args: FloorsReportArgs,
): Promise<FloorReportPayload> => {
  const searchParams = new URLSearchParams();
  if ("ids" in args) {
    args.ids.forEach((id) => searchParams.append("ids", String(id)));
  } else {
    searchParams.append("sectionId", String(args.sectionId));
  }
  const res = await api.get<FloorReportPayload>(
    `/works/boards/requires/floors/reports?${searchParams.toString()}`,
  );
  return res.data;
};

export interface FloorAmountUpdateItem {
  id: number;
  amount: number;
}

export const updateFloorAmounts = async (
  items: FloorAmountUpdateItem[],
): Promise<void> => {
  await api.put("/works/boards/requires/floors", items);
};

/** DELETE /works/boards/requires/floors?ids=1&ids=2 — аналитика устунини ўчириш. */
export const deleteFloorWorks = async (ids: number[]): Promise<void> => {
  const searchParams = new URLSearchParams();
  ids.forEach((id) => searchParams.append("ids", String(id)));
  await api.delete(
    `/works/boards/requires/floors?${searchParams.toString()}`,
  );
};

/** GET /works/boards/requires/selections — аналитика жадвалига қўшиш учун ишлар рўйхати. */
export interface FloorWorkSelectionItem {
  id: number;
  workType: string;
  workCode: string;
  unit: string;
}

export interface FloorWorkSelectionsResponse {
  data: FloorWorkSelectionItem[];
  message: string | null;
  statusCode: number;
  metadata?: { page: number; size: number; total: number };
  time?: string;
}

export const getFloorWorkSelections = async (params: {
  page?: number;
  size?: number;
  search?: string;
  buildingIds?: string[];
  sectionIds?: string[];
  categoryIds?: string[];
}): Promise<FloorWorkSelectionsResponse> => {
  const searchParams = new URLSearchParams();
  searchParams.append("page", String(params.page ?? 0));
  searchParams.append("size", String(params.size ?? 20));
  if (params.search?.trim()) {
    searchParams.append("search", params.search.trim());
  }
  params.buildingIds?.forEach((id) => {
    if (id) searchParams.append("buildingId", id);
  });
  params.sectionIds?.forEach((id) => {
    if (id) searchParams.append("sectionId", id);
  });
  params.categoryIds?.forEach((id) => {
    if (id) searchParams.append("categoryId", id);
  });
  const res = await api.get<FloorWorkSelectionsResponse>(
    `/works/boards/requires/selections?${searchParams.toString()}`,
  );
  return res.data;
};
