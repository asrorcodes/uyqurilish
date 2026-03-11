export interface ObjectItem {
  id: number;
  name: string;
}

export interface StaffItem {
  id: number;
  fullName: string;
  phoneNumber: string;
  password?: string;
  salary: number;
  totalMade: number;
  buildings: ObjectItem[];
  roles: string[];
  status: string;
  comment?: string;
}

export interface StaffsResponse {
  data: StaffItem[];
  message: string;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    totalElements?: number;
    totalPages?: number;
  };
  time: string;
}

export interface StaffTransactionItem {
  id: number;
  createdAt: string;
  amount: number;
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

export interface StaffPayPayloadItem {
  id: number;
  amount: number;
  comment?: string;
}

export interface CreateWorkerPayload {
  fullName: string;
  phoneNumber: string;
  job: string;
  salary?: number | null;
  buildingIds?: number[];
}
