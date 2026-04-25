export interface ObjectItem {
  id: number;
  name: string;
}

export interface StaffItem {
  id: number;
  fullName: string;
  phoneNumber: string;
  salary: number;
  totalMade: number;
  buildings: ObjectItem[];
  roles: string[];
  job: string;
  comment?: string;
  createdAt: string;
  type: string;
  january: number;
  february: number;
  march: number;
  april: number;
  may: number;
  june: number;
  july: number;
  august: number;
  september: number;
  october: number;
  november: number;
  december: number;
}

export interface StaffsResponse {
  data: StaffItem[];
  message: string;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    total?: number;
  };
  time: string;
}

export interface StaffTransactionItem {
  id: number;
  createdAt: string;
  amount: number;
  month: string;
  year: number;
  comment?: string | null;
}

export interface StaffHistoryData {
  id: number;
  fullName: string;
  items: StaffTransactionItem[];
}

export interface StaffHistoryResponse {
  data: StaffHistoryData;
  message: string;
  statusCode: number;
  metadata: Record<string, any>;
  time: string;
}

export interface StaffPayItem {
  id: number;
  amount: number;
  type: string;
  comment: string;
}

export interface StaffPayPayload {
  items: StaffPayItem[];
  yearMonth: {
    year: number;
    month: string;
  };
}

export interface StaffSelectionItem {
  id: number;
  fullName: string;
  roles: string[] | null;
  salary: number | null;
  job: string | null;
}

export interface StaffSelectionsResponse {
  data: StaffSelectionItem[];
  message: string | null;
  statusCode: number;
  metadata: any | null;
  time: string;
}

export interface CreateWorkerPayload {
  fullName: string;
  phoneNumber: string;
  job: string;
  salary?: number | null;
  buildingIds?: number[];
}

export interface UpdateWorkerPayload {
  id: number;
  fullName: string;
  phoneNumber: string;
  job: string;
  salary?: number | null;
  buildingIds?: number[];
}
