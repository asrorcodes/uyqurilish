import type { File } from "@/features/objects/types/building";

export interface BuildingSection {
  id: number;
  name: string;
  buildingId?: number; // Section ning building ID si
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
  floorCount: number | null;
  imageUrl: string | null;
  images: File[]
  files: File[]
}