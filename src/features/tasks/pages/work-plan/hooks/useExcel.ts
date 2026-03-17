import { useState } from "react";
import { readExcelFile, confirmExcelImport, type ExcelReadResponse } from "../api/excelApi";

export function useExcelImport() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cells, setCells] = useState<any[][]>([]);

  const read = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const res: ExcelReadResponse = await readExcelFile(file);
      setToken(res.token);
      setCells(res.cells);
    } catch (e: any) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      const message = data?.message;
      const metadata = data?.metadata;

      if (
        status === 400 &&
        message === "Row didnt match" &&
        metadata != null &&
        typeof metadata.order === "number" &&
        typeof metadata.columnOrder === "number"
      ) {
        setError(
          `${metadata.order} - қаторнинг ${metadata.columnOrder} - устуни мос келмади`
        );
      } else {
        setError(message || e.message || "Юклашда хатолик");
      }
      setToken(null);
      setCells([]);
    } finally {
      setLoading(false);
    }
  };

  const confirm = async (sectionId: number) => {
    if (!token) throw new Error("Token is not available");
    await confirmExcelImport({ token, sectionId });
  };

  const reset = () => {
    setToken(null);
    setCells([]);
    setLoading(false);
    setError(null);
  };

  return { loading, error, token, cells, read, confirm, reset, setCells };
}


