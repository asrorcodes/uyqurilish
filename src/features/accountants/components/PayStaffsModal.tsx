import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormattedNumberInput from "@/components/common/inputs/FormattedNumberInput";
import { useAppToast } from "@/components/common/Toast";
import { payStaffs } from "../api/accountantsApi";
import type { StaffItem, StaffPayPayloadItem } from "../types";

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
  const toast = useAppToast();

  useEffect(() => {
    if (open) {
      setRows(
        staffs.map((s) => ({
          id: s.id,
          amount: s.salary ? String(s.salary) : "",
          comment: "",
        })),
      );
    } else {
      setRows([]);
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
    const invalidAmount = rows.find(
      (r) => !r.amount || isNaN(Number(r.amount)) || Number(r.amount) <= 0,
    );
    if (invalidAmount) {
      toast.error("Хатолик", "Барча ходимлар учун тўғри миқдор киритинг!");
      return;
    }

    const payload: StaffPayPayloadItem[] = rows.map((r) => ({
      id: r.id,
      amount: Number(r.amount),
      comment: r.comment.trim() || undefined,
    }));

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
        <DialogHeader className="px-6 py-4 border-b bg-white">
          <DialogTitle className="text-xl font-bold text-gray-900">
            Пул бериш ({staffs.length} ходим)
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 w-12">
                    №
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-1/4">
                    Ф.И.О
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 text-center w-32">
                    Маош
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-48">
                    Берилаётган миқдор
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 flex-1">
                    Изоҳ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {staffs.map((staff, index) => {
                  const rowData = rows.find((r) => r.id === staff.id) || {
                    amount: "",
                    comment: "",
                  };
                  const role = staff.roles?.[0] || "";
                  const roleName = getRoleNameUz(role);
                  return (
                    <tr key={staff.id} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 text-sm text-gray-500 text-center">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-900">
                            {staff.fullName}
                          </span>
                          <span className="text-xs text-blue-500">
                            {roleName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 text-center">
                        {new Intl.NumberFormat("uz-UZ", {
                          maximumFractionDigits: 0,
                        }).format(staff.salary || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <FormattedNumberInput
                          placeholder="Миқдор"
                          className="h-9 w-full rounded-lg"
                          value={
                            rowData.amount ? Number(rowData.amount) : undefined
                          }
                          onChange={(val) =>
                            handleAmountChange(staff.id, String(val))
                          }
                          allowDecimals={false}
                          emptyWhenZero={true}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          type="text"
                          placeholder="Изоҳ..."
                          className="h-9 w-full rounded-lg"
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
