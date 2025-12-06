import type { Metadata } from '@/features/employees/types';

export interface OrganizationCreateRequest {
  id: null;
  comment: string | null;
  name: string;
  innNumber: number | null;
  ownerFullName: string;
  phoneNumber: string;
  startDate: string | null;
  endDate: string | null;
  email: string | null;
  businessType: string | null;
  address: string | null;
  status: string | null;
  tariff: TariffItem | null;
  website: string | null;
}

export interface TariffItem {
  id: number;
  comment: string;
  name: string;
  cost: number;
  status: string;
}

export interface TariffResponse {
  data: TariffItem[];
  message: string;
  statusCode: number;
  metadata: Metadata;
}

export interface Logo {
  filePath: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
}

export interface OrganizationUpdateRequest extends OrganizationCreateRequest {}

export interface OrganizationItem {
  id: number;
  createdAt: string;
  updatedAt: string;
  comment: string;
  name: string;
  innNumber: number;
  ownerFullName: string;
  phoneNumber: string;
  startDate: string;
  endDate: string;
  email: string;
  businessType: string;
  address: string;
  status: string;
  tariff: TariffItem;
  logo: Logo;
  website: string;
}

export interface OrganizationResponse {
  data: OrganizationItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}
