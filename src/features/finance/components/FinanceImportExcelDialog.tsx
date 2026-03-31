import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, File as FileIcon } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  readExcelFile,
  confirmExcelImport,
  type ExcelImportReadResponse,
} from "../api/financeApi";
import { useAppToast } from "@/components/common/toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface FinanceImportExcelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildings: Array<{ id: number; name: string }>;
  onSuccess: () => void;
  defaultBuildingId?: number | null;
}

const EXCEL_COLUMNS = ["Тур", "Сана", "Миқдор", "Пул тури", "Изоҳ", "Манба"];

export const FinanceImportExcelDialog = ({
  open,
  onOpenChange,
  buildings,
  onSuccess,
  defaultBuildingId,
}: FinanceImportExcelDialogProps) => {
  const toast = useAppToast();

  const [file, setFile] = useState<File | null>(null);
  const [sourceId, setSourceId] = useState<number | null>(null);

  const [isReading, setIsReading] = useState(false);
  const [readResult, setReadResult] = useState<
    ExcelImportReadResponse["data"] | null
  >(null);

  const [isConfirming, setIsConfirming] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset/Initialize dialog state when opened/closed
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setFile(null);
      setSourceId(null);
      setReadResult(null);
    } else {
      if (defaultBuildingId && !sourceId) {
        setSourceId(defaultBuildingId);
      }
    }
    onOpenChange(newOpen);
  };

  useEffect(() => {
    if (open && defaultBuildingId) {
      setSourceId(defaultBuildingId);
    }
  }, [open, defaultBuildingId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setReadResult(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (
        droppedFile.name.endsWith(".xlsx") ||
        droppedFile.name.endsWith(".xls")
      ) {
        setFile(droppedFile);
        setReadResult(null);
      } else {
        toast.error("Хатолик", "Фақат Excel файлларни қўллаб-қувватлайди");
      }
    }
  };

  const handleReadExcel = async () => {
    if (!file) {
      toast.error("Хатолик", "Илтимос, файлни танланг");
      return;
    }

    if (!sourceId) {
      toast.error("Хатолик", "Илтимос, объектни (source) танланг");
      return;
    }

    setIsReading(true);
    try {
      const response = await readExcelFile(file);
      setReadResult(response.data);
      toast.success("Муваффақиятли", "Файл муваффақиятли ўқилди");
    } catch (error: any) {
      console.error("Read Excel error:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "Файлни ўқишда хатолик юз берди";
      const metadata = error?.response?.data?.metadata;

      if (
        error?.response?.status === 400 &&
        metadata?.order &&
        metadata?.columnOrder
      ) {
        const errorMsg = `${metadata.order}- қаторнинг ${metadata.columnOrder} - устунидаги қиймат мос келмади.`;
        toast.error("Хатолик", errorMsg);
      } else {
        toast.error("Хатолик", errorMessage);
      }
    } finally {
      setIsReading(false);
    }
  };

  const handleConfirmExcel = async () => {
    if (!readResult || !readResult.token) return;
    if (!sourceId) return;

    setIsConfirming(true);
    try {
      await confirmExcelImport(readResult.token, sourceId);
      toast.success("Муваффақиятли", "Маълумотлар сақланди");
      onSuccess();
      handleOpenChange(false);
    } catch (error: any) {
      console.error("Confirm Excel error:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "Маълумотларни тасдиқлашда хатолик юз берди";
      const metadata = error?.response?.data?.metadata;

      if (
        error?.response?.status === 400 &&
        metadata?.order &&
        metadata?.columnOrder
      ) {
        const errorMsg = `${metadata.order}- қаторнинг ${metadata.columnOrder} - устунидаги қиймат мос келмади.`;
        toast.error("Хатолик", errorMsg);
      } else {
        toast.error("Хатолик", errorMessage);
      }
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`bg-white transition-all duration-300 ease-in-out ${
          readResult
            ? "max-w-[90vw] lg:max-w-[80vw] xl:max-w-[70vw] w-full h-[85vh] lg:h-[75vh] max-h-[85vh] flex flex-col"
            : "max-w-[500px]"
        }`}
      >
        <DialogHeader>
          <DialogTitle>Excel файлни импорт қилиш</DialogTitle>
          <DialogDescription>
            Объектни ва Excel файлни танланг, сўнг "Ўқиш" тугмасини босинг.
          </DialogDescription>
        </DialogHeader>

        <div
          className={`py-4 flex flex-col overflow-y-auto ${
            readResult ? "flex-1 min-h-0 space-y-4 pr-2" : "space-y-4"
          }`}
        >
          <div className="space-y-2 shrink-0">
            <Label>Объект</Label>
            <Select
              value={sourceId?.toString()}
              onValueChange={(val) => setSourceId(Number(val))}
            >
              <SelectTrigger className="w-full h-10">
                <SelectValue placeholder="Объектни танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={b.id.toString()}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!readResult ? (
            <div className="space-y-2">
              <Label>Excel файл (.xlsx, .xls)</Label>
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-colors max-h-[200px] overflow-hidden ${
                  isDragging
                    ? "border-[#635bff] bg-blue-50"
                    : file
                      ? "border-green-500 bg-green-50"
                      : "border-gray-300 hover:border-[#635bff] hover:bg-gray-50"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".xlsx, .xls"
                  className="hidden"
                />
                <div className="flex flex-col items-center text-center space-y-2">
                  <div
                    className={`p-3 rounded-full ${file ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-500"}`}
                  >
                    {file ? <FileIcon size={24} /> : <Upload size={24} />}
                  </div>
                  {file ? (
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Файлни бу ерга ташланг ёки танлаш учун босинг
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Фақат .xlsx ва .xls форматлари
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setReadResult(null);
                    setFile(null);
                  }}
                  className="h-8 text-xs"
                >
                  Бошқа файл танлаш
                </Button>
              </div>
              <div className="flex-1 rounded-md border text-sm w-full overflow-auto relative min-h-[300px]">
                {readResult.cells && readResult.cells.length > 0 ? (
                  <Table className="w-max min-w-full">
                    <TableHeader className="bg-gray-50 sticky top-0 z-10">
                      <TableRow>
                        <TableHead className="w-[50px] whitespace-nowrap px-4 py-2 border-r bg-gray-50 text-gray-700 font-semibold text-center">
                          №
                        </TableHead>
                        {Object.keys(readResult.cells[0] || {}).map((_, i) => (
                          <TableHead
                            key={`head-${i}`}
                            className="whitespace-nowrap px-4 py-2 border-r bg-gray-50 text-gray-700 font-semibold"
                          >
                            {EXCEL_COLUMNS[i] || `Устун ${i + 1}`}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {readResult.cells.map((row, rowIndex) => (
                        <TableRow key={`row-${rowIndex}`}>
                          <TableCell className="whitespace-nowrap px-4 py-2 border-r text-center text-gray-500 font-medium bg-gray-50/50">
                            {rowIndex + 1}
                          </TableCell>
                          {Array.isArray(row)
                            ? row.map((cell, cellIndex) => {
                                let displayValue = String(cell || "");
                                if (
                                  cellIndex === 2 &&
                                  displayValue &&
                                  !isNaN(Number(displayValue))
                                ) {
                                  displayValue = Number(
                                    displayValue,
                                  ).toLocaleString("en-US", {
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 2,
                                  });
                                }
                                return (
                                  <TableCell
                                    key={`cell-${rowIndex}-${cellIndex}`}
                                    className="whitespace-nowrap px-4 py-2 border-r max-w-[200px] truncate"
                                    title={String(cell)}
                                  >
                                    {displayValue}
                                  </TableCell>
                                );
                              })
                            : Object.values(row).map((val, cellIndex) => {
                                let displayValue = String(val || "");
                                if (
                                  cellIndex === 2 &&
                                  displayValue &&
                                  !isNaN(Number(displayValue))
                                ) {
                                  displayValue = Number(
                                    displayValue,
                                  ).toLocaleString("en-US", {
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 2,
                                  });
                                }
                                return (
                                  <TableCell
                                    key={`cell-${rowIndex}-${cellIndex}`}
                                    className="whitespace-nowrap px-4 py-2 border-r max-w-[200px] truncate"
                                    title={String(val)}
                                  >
                                    {displayValue}
                                  </TableCell>
                                );
                              })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="p-4 text-center text-gray-500">
                    Маълумот топилмади
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter
          className={`gap-2 sm:gap-4 sm:flex-row sm:justify-between items-center w-full ${
            readResult ? "mt-auto shrink-0 pt-4 border-t" : "sm:justify-end"
          }`}
        >
          {readResult ? (
            <div className="text-sm font-medium text-gray-700 hidden sm:block">
              Жами қаторлар: {readResult.cells?.length || 0}
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}

          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isReading || isConfirming}
              className="flex-1 sm:flex-none"
            >
              Бекор қилиш
            </Button>

            {!readResult ? (
              <Button
                type="button"
                onClick={handleReadExcel}
                disabled={isReading || !file || !sourceId}
                className="bg-[#635bff] hover:bg-[#7200e0] text-white flex-1 sm:flex-none"
              >
                {isReading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Ўқилмоқда...
                  </>
                ) : (
                  "Ўқиш ва кўриш"
                )}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleConfirmExcel}
                disabled={isConfirming || !readResult.token}
                className="bg-green-600 hover:bg-green-700 text-white flex-1 sm:flex-none"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Сақланмоқда...
                  </>
                ) : (
                  "Тасдиқлаш ва Сақлаш"
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
