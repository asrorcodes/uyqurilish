import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import FormattedNumberInput from "@/components/common/formatted-number-input";
import { useAppToast } from "@/components/common/toast";
import { payStaffs, getSelectedStaffs } from "../api/accountantsApi";
import type {
  StaffItem,
  StaffPayPayload,
  StaffPayItem,
  StaffSelectionItem,
} from "../types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MONTHS = [
  { value: "0", label: "Январь" },
  { value: "1", label: "Февраль" },
  { value: "2", label: "Март" },
  { value: "3", label: "Апрель" },
  { value: "4", label: "Май" },
  { value: "5", label: "Июнь" },
  { value: "6", label: "Июль" },
  { value: "7", label: "Август" },
  { value: "8", label: "Сентябрь" },
  { value: "9", label: "Октябрь" },
  { value: "10", label: "Ноябрь" },
  { value: "11", label: "Декабрь" },
];

const MONTH_MAP: Record<string, string> = {
  "0": "JANUARY",
  "1": "FEBRUARY",
  "2": "MARCH",
  "3": "APRIL",
  "4": "MAY",
  "5": "JUNE",
  "6": "JULY",
  "7": "AUGUST",
  "8": "SEPTEMBER",
  "9": "OCTOBER",
  "10": "NOVEMBER",
  "11": "DECEMBER",
};

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [
  { value: String(CURRENT_YEAR), label: String(CURRENT_YEAR) },
  { value: String(CURRENT_YEAR - 1), label: String(CURRENT_YEAR - 1) },
];

export interface PayStaffsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffs: StaffItem[];
  onSuccess?: () => void;
}

export const PayStaffsModal = ({
  open,
  onOpenChange,
  staffs,
  onSuccess,
}: PayStaffsModalProps) => {
  const [rows, setRows] = useState<
    Array<{ id: number; amount: string; comment: string }>
  >([]);
  const [loading, setLoading] = useState(false);
  const [selectedStaffs, setSelectedStaffs] = useState<StaffSelectionItem[]>(
    [],
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().getMonth().toString(),
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    CURRENT_YEAR.toString(),
  );
  const toast = useAppToast();

  useEffect(() => {
    if (open) {
      const loadSelected = async () => {
        try {
          const ids = staffs.map((s) => ({ id: s.id, type: s.type }));
          if (ids.length === 0) {
            setSelectedStaffs([]);
            setRows([]);
            return;
          }
          const res = await getSelectedStaffs(ids);
          setSelectedStaffs(res.data || []);
          setRows(
            (res.data || []).map((s) => ({
              id: s.id,
              amount: String(s.salary ?? 0),
              comment: "",
            })),
          );
        } catch (error: any) {
          toast.error(
            "Хатолик",
            error?.response?.data?.message ||
              "Ходимлар ҳақидаги маълумотларни юклашда хатолик юз берди",
          );
          // Zaxira sifatida eski staffs prop'dan foydalanamiz
          setSelectedStaffs(
            staffs.map((s) => ({
              id: s.id,
              fullName: s.fullName,
              roles: s.roles,
              salary: s.salary ?? null,
              job: s.job ?? null,
            })),
          );
          setRows(
            staffs.map((s) => ({
              id: s.id,
              amount: String(s.salary ?? 0),
              comment: "",
            })),
          );
        }
      };
      loadSelected();
    } else {
      setRows([]);
      setSelectedStaffs([]);
    }
  }, [open, staffs]);

  const handleAmountChange = (id: number, value: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, amount: value } : r)),
    );
  };

  const handleCommentChange = (id: number, value: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, comment: value } : r)),
    );
  };

  const handleSubmit = async () => {
    // Validate
    const validRows = rows.filter(
      (r) => r.amount && !isNaN(Number(r.amount)) && Number(r.amount) > 0,
    );

    if (validRows.length === 0) {
      toast.error(
        "Хатолик",
        "Тўлов учун камида битта ходимга миқдор киритинг!",
      );
      return;
    }

    const items: StaffPayItem[] = validRows.map((r) => {
      const staff = staffs.find((s) => s.id === r.id);
      return {
        id: r.id,
        amount: Number(r.amount),
        type: staff?.type || "STAFF",
        comment: r.comment,
      };
    });

    const payload: StaffPayPayload = {
      items,
      yearMonth: {
        year: Number(selectedYear),
        month: MONTH_MAP[selectedMonth],
      },
    };

    try {
      setLoading(true);
      await payStaffs(payload);
      toast.success("Муваффақиятли", "Тўловлар муваффақиятли амалга оширилди!");
      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error.response?.data?.message ||
          "Тўловларни амалга оширишда хатолик юз берди",
      );
    } finally {
      setLoading(false);
    }
  };

  const getRoleNameUz = (role: string): string => {
    const roleMap: Record<string, string> = {
      ADMIN: "Админ",
      PTO: "ПТО",
      ACCOUNTANT: "Бухгалтер",
      FOREMAN: "Прораб",
      SUPPLIER: "Таъминотчи",
      CHIEF: "Бригадир",
      WAREHOUSEMAN: "Омборчи",
    };
    return roleMap[role.toUpperCase()] || role;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0 sm:rounded-xl">
        <DialogHeader className="flex flex-row items-center justify-start px-6 py-4 border-b bg-white gap-4">
          <DialogTitle className="text-xl font-bold text-gray-900">
            Пул бериш ({staffs.length} ходим)
          </DialogTitle>
          <div className="flex gap-2">
            <div className="w-32">
              <Select value={selectedYear} onValueChange={(value) => {
                const currentMonth = new Date().getMonth();
                setSelectedMonth(currentMonth.toString())
                setSelectedYear(value)
              }}>
                <SelectTrigger className="w-full bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Yil" />
                </SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={year.value} value={year.value}>
                      {year.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-full bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Ойни танланг" />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((month) => {
                    const monthVal = Number(month.value);
                    const currentMonth = new Date().getMonth();
                    const currentYear = new Date().getFullYear();
                    const isFuture =
                      Number(selectedYear) === currentYear &&
                      monthVal > currentMonth + 1;

                    return (
                      <SelectItem
                        key={month.value}
                        value={month.value}
                        disabled={isFuture}
                      >
                        {month.label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto  bg-gray-50">
          <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10">
                <tr>
                  <th className="px-2 py-1 text-center text-xs font-medium text-gray-500 w-12">
                    №
                  </th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 w-1/4">
                    Ф.И.О
                  </th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 w-1/8">
                    Лавозим
                  </th>
                  <th className="px-2 py-1 text-xs font-medium text-gray-500 text-center w-32">
                    Маош
                  </th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 w-48">
                    Берилаётgan миқдор
                  </th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">
                    Изоҳ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {selectedStaffs.map((staff, index) => {
                  const rowData = rows.find((r) => r.id === staff.id) || {
                    amount: "",
                    comment: "",
                  };
                  return (
                    <tr key={staff.id} className="hover:bg-gray-50/50">
                      <td className="px-2 py-1 text-sm text-gray-500 text-center">
                        {index + 1}
                      </td>
                      <td className="px-2 py-1 text-sm font-medium text-gray-900">
                        {staff.fullName}
                      </td>
                      <td className="px-2 py-1 text-sm text-gray-600 text-start">
                        {staff.roles?.[0]
                          ? getRoleNameUz(staff.roles[0])
                          : staff.job}
                      </td>
                      <td className="px-2 py-1 text-sm text-gray-600 text-center">
                        {new Intl.NumberFormat("uz-UZ", {
                          maximumFractionDigits: 0,
                        }).format(staff.salary || 0)}
                      </td>
                      <td className="px-2 py-1">
                        <FormattedNumberInput
                          placeholder="Миқдор"
                          className="h-9 w-full rounded-lg"
                          value={
                            rowData.amount !== ""
                              ? Number(rowData.amount)
                              : undefined
                          }
                          onChange={(val) =>
                            handleAmountChange(staff.id, String(val))
                          }
                          allowDecimals={false}
                          emptyWhenZero={false}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <textarea
                          placeholder="Изоҳ..."
                          className="h-9 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm
               focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
               resize-none transition-colors hover:border-gray-300 leading-tight"
                          value={rowData.comment}
                          onChange={(e) =>
                            handleCommentChange(staff.id, e.target.value)
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 bg-white border-t border-gray-100 flex items-center justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-lg font-medium text-gray-700 bg-white border border-gray-200"
            disabled={loading}
          >
            Бекор қилиш
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || rows.length === 0}
            className="rounded-lg font-medium bg-[#1a237e] hover:bg-[#1a237e]/90 text-white min-w-[120px]"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Пул бериш"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
