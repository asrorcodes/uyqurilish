// ======================================
// FINANCE TRANSACTION TYPES
// ======================================

export interface TagItem {
  id: number | null;
  name: string;
  tag: {
    id: number;
    comment: string;
    name: string;
    type: string;
  } | null;
}

export interface TransactionItem {
  id: number;
  type: "INCOME" | "EXPENSE";
  date: string;
  comment: string | null;
  amount: number;
  moneyType: string;
  moneyTypeId: number;
  tags: TagItem[];
  userName: string;
  userId: number;
  buildingName: string;
  buildingId: number;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
  files: any[];
}

export interface MetadataOther {
  moneyType: string;
  totalIncome: number;
  totalExpense: number;
}

export interface TransactionMetadata {
  total: number;
  page: number;
  size: number;
  other: MetadataOther[];
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface TransactionCreateRequest {
  type: "INCOME" | "EXPENSE";
  date: string;
  comment?: string | null;
  amount: number;
  moneyTypeId: number;
  tags: TagItem[];
  userId: number;
  buildingId: number;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
}

export interface TransactionUpdateRequest {
  type: "INCOME" | "EXPENSE";
  date: string;
  comment?: string | null;
  amount: number;
  moneyTypeId: number;
  tags: TagItem[];
  userId: number;
  buildingId: number;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
}

export interface TransactionResponse {
  data: TransactionItem[];
  message: string | null;
  statusCode: number;
  metadata: TransactionMetadata;
}

