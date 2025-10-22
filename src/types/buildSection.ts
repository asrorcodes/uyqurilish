export interface BuildingSection {
  id: number;
  name: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  totalAmountMoney: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | string; // status turlari agar kengaytirilsa
  usedAmount: number;
  usedAmountMoney: string;
  difference: number;
  completionPercent: number;
  comment: string | null;
  imageUrl: string;
}