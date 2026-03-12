import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";
import type { UserBuilding } from "@/types/buildings";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/**
 * Пул сўрови яратиш / тўлаш модали.
 *
 * Иккита асосий сценарий:
 * - `isEditing = false`: фойдаланувчи янги пул сўраяпти;
 * - `isEditing = true`: бухгалтер мавжуд сўров бўйича пул беряпти.
 *
 * Маълумотни сақлаш логикаси ташқи компонент (`RequestMoney`)да,
 * бу ерда фақат форма UI ва `modalData`ни ўзгартириш бор.
 */

interface MoneyReqCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modalData: {
    buildingId: number | null;
    moneyTypeId: number | null;
    moneyType: string;
    amount: number;
    madeAmount: number;
    comment: string;
    madeComment: string;
  };
  onModalDataChange: (data: {
    buildingId: number | null;
    moneyType: string;
    moneyTypeId: number | null;
    amount: number;
    madeAmount: number;
    comment: string;
    madeComment: string;
  }) => void;
  permissions: {
    isMadeMoney: boolean;
    isUpdate: boolean;
    isUpdateStatus: boolean;
  };
  isEditing: boolean;
  moneysOptions: Array<{ label: string; value: string; id: number }>;
  buildings: UserBuilding[];
  onCreate: () => void;
  onClose: () => void;
  disableSave?: boolean;
  /** Тасдиқланди/Архивланди: изоҳ майдони фақат кўриш */
  readOnlyComment?: boolean;
}

export const MoneyReqCreateModal = ({
  open,
  onOpenChange,
  modalData,
  onModalDataChange,
  moneysOptions,
  buildings,
  onCreate,
  onClose,
  permissions,
  isEditing,
  disableSave = false,
  readOnlyComment = false,
}: MoneyReqCreateModalProps) => {
  const user = useAuthStore((s) => s.user);
  const isAccountant = user?.roles?.includes("ACCOUNTANT") ?? false;

  // Янги сўров яратилганда: агар объект танланмаган ва рўйхатда камида битта объект бўлса –
  // биринчи объектни автоматик танлаймиз (UXни енгиллаштириш учун).
  useEffect(() => {
    if (!modalData.buildingId && buildings.length > 0 && !isEditing) {
      onModalDataChange({
        ...modalData,
        buildingId: buildings[0].id,
      });
    }
  }, [
    buildings,
    modalData.buildingId,
    isEditing,
    onModalDataChange,
    modalData,
  ]);

  // Бухгалтер эмас ва валюта танланмаган бўлса – default UZS қилиб юборамиз.
  useEffect(() => {
    if (
      !isAccountant &&
      !modalData.moneyTypeId &&
      moneysOptions.length > 0 &&
      !isEditing
    ) {
      const uzs = moneysOptions.find((m) => m.value === "UZS");
      if (uzs) {
        onModalDataChange({
          ...modalData,
          moneyType: uzs.value,
          moneyTypeId: uzs.id,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAccountant, isEditing, modalData.moneyTypeId, moneysOptions]);

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  const parseNumber = (str: string) => {
    return parseInt(str.replace(/\s/g, "")) || 0;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col p-6">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{isEditing ? "Пул бериш" : "Пул сўраш "}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4 flex-1 min-h-0 overflow-y-auto">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="building">Объект</Label>
              <Select
                disabled={isEditing}
                value={modalData.buildingId?.toString() || ""}
                onValueChange={(val) => {
                  onModalDataChange({
                    ...modalData,
                    buildingId: Number(val),
                  });
                }}
              >
                <SelectTrigger id="building" className="mt-1">
                  <SelectValue placeholder="Объектни танланг" />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((building) => (
                    <SelectItem
                      key={building.id}
                      value={building.id.toString()}
                    >
                      {building.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Бухгалтер режими: сўралган ва берилган суммалар, ҳамда валюта */}
          {isAccountant ? (
            <>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label htmlFor="amount">Сўралган сумма</Label>
                  <Input
                    disabled={isEditing}
                    type="text"
                    value={formatNumber(modalData.amount)}
                    onChange={(e) => {
                      const num = parseNumber(e.target.value);
                      onModalDataChange({
                        ...modalData,
                        amount: num,
                      });
                    }}
                    placeholder="Сўралган сумма"
                    className="w-full mt-1 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label htmlFor="madeAmount">Берилган сумма</Label>
                  <Input
                    disabled={
                      !isEditing ||
                      (isEditing &&
                        !permissions.isMadeMoney &&
                        !permissions.isUpdateStatus)
                    }
                    type="text"
                    value={formatNumber(modalData.madeAmount)}
                    onChange={(e) => {
                      const num = parseNumber(e.target.value);
                      onModalDataChange({
                        ...modalData,
                        madeAmount: num,
                      });
                    }}
                    placeholder="Берилган сумма"
                    className="w-full mt-1 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                <div className="w-[20%] min-w-[90px]">
                  <Label htmlFor="moneyType">Валюта</Label>
                  <Select
                    value={modalData.moneyType}
                    onValueChange={(code) => {
                      const selected = moneysOptions.find(
                        (m) => m.value === code,
                      );
                      onModalDataChange({
                        ...modalData,
                        moneyType: code,
                        moneyTypeId: selected!.id,
                      });
                    }}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Валюта" />
                    </SelectTrigger>
                    <SelectContent>
                      {moneysOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          ) : (
            // Оддий фойдаланувчи: сўралган сумма + валюта
            <div className="flex gap-4">
              <div className="flex-[4]">
                <Label htmlFor="amount">Сўралган сумма</Label>
                <Input
                  disabled={isEditing}
                  type="text"
                  value={formatNumber(modalData.amount)}
                  onChange={(e) => {
                    const num = parseNumber(e.target.value);
                    onModalDataChange({
                      ...modalData,
                      amount: num,
                    });
                  }}
                  placeholder="Сўралган сумма"
                  className="w-full mt-1 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
              <div className="flex-[1] min-w-[90px]">
                <Label htmlFor="moneyType">Валюта</Label>
                <Select
                  value={modalData.moneyType}
                  onValueChange={(code) => {
                    const selected = moneysOptions.find(
                      (m) => m.value === code,
                    );
                    onModalDataChange({
                      ...modalData,
                      moneyType: code,
                      moneyTypeId: selected!.id,
                    });
                  }}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Валюта" />
                  </SelectTrigger>
                  <SelectContent>
                    {moneysOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Таҳрир режимида сўров изоҳини алоҳида блокда кўрсатамиз */}
          {modalData.comment?.trim() && isEditing ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30 p-4 mb-2">
            <div className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">
              Сўров изоҳи
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
              {modalData.comment.trim()}
            </p>
          </div>
        ) : null}

          {/* isEditing: бухгалтер изоҳи, aks holda: сўров изоҳи */}
          {isEditing ? (
            <div>
              <Label htmlFor="madeComment">Бухгалтер изоҳи</Label>
              {readOnlyComment ? (
                <div
                  id="madeComment"
                  className="mt-1 min-h-[80px] w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 resize-none"
                >
                  {modalData.madeComment?.trim() || "—"}
                </div>
              ) : (
                <Textarea
                  disabled={!permissions.isMadeMoney}
                  id="madeComment"
                  value={modalData.madeComment || ""}
                  onChange={(e) =>
                    onModalDataChange({
                      ...modalData,
                      madeComment: e.target.value,
                    })
                  }
                  placeholder="Бухгалтер изоҳини киритинг"
                  className="mt-1 resize-none"
                  rows={4}
                />
              )}
            </div>
          ) : (
            <div>
              <Label htmlFor="comment">Изоҳ</Label>
              {readOnlyComment ? (
                <div
                  id="comment"
                  className="mt-1 min-h-[80px] w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 resize-none"
                >
                  {modalData.comment?.trim() || "—"}
                </div>
              ) : (
                <Textarea
                  disabled={!permissions.isUpdate}
                  id="comment"
                  value={modalData.comment || ""}
                  onChange={(e) =>
                    onModalDataChange({ ...modalData, comment: e.target.value })
                  }
                  placeholder="Қўшимча маълумот"
                  className="mt-1 resize-none"
                  rows={4}
                />
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 border-t pt-4 mt-2">
          <Button variant="outline" onClick={onClose}>
            Бекор қилиш
          </Button>
          <Button
            onClick={onCreate}
            disabled={disableSave}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white disabled:opacity-50 disabled:pointer-events-none"
          >
            Тўлаш
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
