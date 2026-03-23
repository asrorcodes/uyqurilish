import { api } from "@/shared/lib/axios";
import type {
  InventarTarixiResponse,
  InventarTarixiParams,
} from "../types/index";

// ======================================
// INVENTAR TARIXI API — GET /inventories/resources
// ======================================

export const inventarTarixiGet = async (
  params: InventarTarixiParams,
): Promise<InventarTarixiResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 30));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);

  if (params.buildingIds && params.buildingIds.length > 0) {
    params.buildingIds.forEach((id) => query.append("buildingIds", String(id)));
  }

  if (params.counterPartyIds && params.counterPartyIds.length > 0) {
    params.counterPartyIds.forEach((id) =>
      query.append("counterPartyIds", String(id)),
    );
  }

  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);

  if (params.sort && params.sort.length > 0) {
    params.sort.forEach((s) => query.append("sort", s));
  }

  const res = await api.get<InventarTarixiResponse>(
    `/inventories/resources?${query.toString()}`,
  );
  return res.data;
};

// ======================================
// EXCEL EXPORT
// ======================================

export const inventarTarixiExportExcel = async (
  params: InventarTarixiParams,
  fileName: string = "inventar-tarixi.xlsx",
): Promise<void> => {
  const query = new URLSearchParams();

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.buildingIds && params.buildingIds.length > 0) {
    params.buildingIds.forEach((id) => query.append("buildingIds", String(id)));
  }
  if (params.counterPartyIds && params.counterPartyIds.length > 0) {
    params.counterPartyIds.forEach((id) =>
      query.append("counterPartyIds", String(id)),
    );
  }
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);
  query.append("fileName", fileName);

  const res = await api.post(
    `/inventories/resources/excel?${query.toString()}`,
    {},
    { responseType: "blob" },
  );

  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// ======================================
// EXCEL IMPORT
// ======================================

export interface InventarExcelImportReadResponse {
  data: {
    token: string;
    cells: any[][];
  };
  message: string | null;
  statusCode: number;
  metadata: any;
  time: string;
}

export const inventarTarixiReadExcel = async (
  file: File,
): Promise<InventarExcelImportReadResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<InventarExcelImportReadResponse>(
    "/inventories/resources/excels/reads",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return res.data;
};

export const inventarTarixiConfirmExcel = async (
  token: string,
): Promise<any> => {
  const res = await api.post("/inventories/resources/excel/confirm", { token });
  return res.data;
};
