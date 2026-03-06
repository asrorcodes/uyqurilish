/**
 * MoveToProgressModal (CREATED → IN_PROGRESS) uchun tiplar.
 */
export type { BoardWorkItem, MoveToProgressRequest } from "../../../../types";

export interface MoveToProgressFormState {
  buildingId: number | null;
  buildingSectionId: number | null;
  categoryName: string;
  workTypeName: string;
  workCode: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number | null;
  bossId: number | null;
  startDate: string;
  endDate: string;
  comment: string;
  createdWorkOrderId: number | null;
}

export interface MoveToProgressFormForSubmit extends MoveToProgressFormState {
  setCreatedWorkOrderId: (id: number | null) => void;
}

export interface MoveToProgressPermissions {
  isRequestMoney: boolean;
  isCreate: boolean;
  isUpdateStatus: boolean;
  isUpdateChildStatus: boolean;
  isUpdate: boolean;
  isDelete: boolean;
}

export interface BrigadirItem {
  id: number;
  fullName?: string;
  name?: string;
  jobTitle?: string;
  phoneNumber?: string;
}
