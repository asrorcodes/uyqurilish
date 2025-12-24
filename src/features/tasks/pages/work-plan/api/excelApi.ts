import { api } from '@/shared/lib/axios';

export type ExcelReadResponse = {
  token: string | null;
  cells: any[][];
};

export async function readExcelFile(file: File): Promise<ExcelReadResponse> {
  const form = new FormData();
  form.append('file', file);
  const res = await api.post('/pto/works/required/excel/read', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const token: string | null = res?.data?.data?.token || null;
  const cells: any[][] = res?.data?.data?.cells || [];
  return { token, cells: Array.isArray(cells) ? cells : [] };
}

export async function confirmExcelImport(params: {
  token: string;
  sectionId: number;
}): Promise<void> {
  await api.post('/pto/works/required/excel/confirm', {
    token: params.token,
    sourceId: params.sectionId,
  });
}

export interface ExportExcelParams {
  buildingId?: number[];
  buildingSectionId?: number[];
  status?: string[];
  workCategoryId?: number[];
  start?: string; // Format: YYYY-MM-DD
  end?: string; // Format: YYYY-MM-DD
}

export async function exportExcelBySection(
  query: URLSearchParams
): Promise<Blob> {
  const res = await api.post(`/pto/works/required/excel?${query.toString()}`, null, {
    responseType: 'blob',
  });
  return res.data as Blob;
}
