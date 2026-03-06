export interface Building {
  id: number;
  name: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  totalAmountMoney: string;
  status: string;
  usedAmount: number;
  usedAmountMoney: string;
  difference: number;
  completionPercent: number;
  comment: string;
  imageUrl: string;
}

export interface UserBuilding {
  id: number;
  name: string;
}