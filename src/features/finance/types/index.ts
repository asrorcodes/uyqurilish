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
  amount: string;
  moneyType: string;
  moneyTypeId: number;
  tags: TagItem[];
  userName: string;
  userId: number | null;
  buildingName: string;
  buildingId: number | null;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
  files: any[];
  source: string;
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
  amount: string;
  moneyTypeId: number;
  tags: TagItem[];
  userId: number | null;
  buildingId: number | null;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
  source?: string | null;
}

export interface TransactionUpdateRequest {
  type: "INCOME" | "EXPENSE";
  date: string;
  comment?: string | null;
  amount: string;
  moneyTypeId: number;
  tags: TagItem[];
  userId: number | null;
  buildingId: number | null;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
  source?: string | null;
}

export interface TransactionResponse {
  data: TransactionItem[];
  message: string | null;
  statusCode: number;
  metadata: TransactionMetadata;
}
