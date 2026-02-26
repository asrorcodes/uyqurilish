import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EditableCombobox } from "@/components/common/EditableCombobox";

export interface CreateWorkDetailsSidebarForm {
  buildingId: string;
  setBuildingId: (v: string) => void;
  buildingSectionId: string;
  setBuildingSectionId: (v: string) => void;
  categoryName: string;
  categoryId: number | undefined;
  setCategoryName: (v: string) => void;
  setCategoryId: (v: number | undefined) => void;
  workTypeName: string;
  setWorkTypeName: (v: string) => void;
  workCode: string;
  setWorkCode: (v: string) => void;
  unit: string;
  setUnit: (v: string) => void;
  amount: number;
  setAmount: (v: number) => void;
  unitPrice: number;
  setUnitPrice: (v: number) => void;
  start: string;
  setStart: (v: string) => void;
  end: string;
  setEnd: (v: string) => void;
  comment: string;
  setComment: (v: string) => void;
  errors: Record<string, string>;
  buildingOptions: { label: string; value: string }[];
  buildingSectionOptions: { label: string; value: string }[];
  categoryOptions: { label: string; value: string }[];
  workTypeOptions: { label: string; value: string }[];
  unitOptions: { label: string; value: string }[];
  categories: Array<{ id: number; name: string }>;
  workTypes: Array<{ id: number; name: string; code: string; unit: string }>;
  getTodayDate: () => string;
  formatNumber: (v: number | null | undefined) => string;
  formatNumberDisplay: (v: number) => string;
  amountInputRef: React.RefObject<HTMLInputElement | null>;
  unitPriceInputRef: React.RefObject<HTMLInputElement | null>;
  handleAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUnitPriceChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleUnitChange: (value: string) => void;
  buildingsLoading: boolean;
}

interface CreateWorkDetailsSidebarProps {
  form: CreateWorkDetailsSidebarForm;
}

export const CreateWorkDetailsSidebar = memo(function CreateWorkDetailsSidebar({
  form,
}: CreateWorkDetailsSidebarProps) {
  const {
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    categoryName,
    setCategoryName,
    setCategoryId,
    workTypeName,
    setWorkTypeName,
    workCode,
    setWorkCode,
    unit,
    setUnit,
    amount,
    unitPrice,
    start,
    setStart,
    end,
    setEnd,
    comment,
    setComment,
    errors,
    buildingOptions,
    buildingSectionOptions,
    categoryOptions,
    workTypeOptions,
    unitOptions,
    categories,
    workTypes,
    getTodayDate,
    formatNumber,
    formatNumberDisplay,
    amountInputRef,
    unitPriceInputRef,
    handleAmountChange,
    handleUnitPriceChange,
    handleInputFocus,
    handleUnitChange,
    buildingsLoading,
  } = form;

  return (
    <div className="w-80 border-l pl-4">
      <h3 className="font-semibold text-gray-900 mb-4">Детали</h3>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Объект номи *</label>
            <EditableCombobox
              value={buildingId}
              options={buildingOptions}
              onChange={setBuildingId}
              placeholder="Объектни танланг"
              searchPlaceholder="Қидириш..."
              emptyMessage="Топилмади"
              allowCustomValue={false}
              disabled={buildingsLoading}
            />
            {errors.buildingId && (
              <p className="text-xs text-red-500 mt-1">{errors.buildingId}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Объект бўлими *</label>
            <EditableCombobox
              value={buildingSectionId}
              options={buildingSectionOptions}
              onChange={setBuildingSectionId}
              placeholder={buildingId ? "Объект бўлимини танланг" : "Аввал объект танланг"}
              searchPlaceholder="Қидириш..."
              emptyMessage={buildingId ? "Топилмади" : "Аввал объект номини танланг"}
              allowCustomValue={true}
              disabled={!buildingId || buildingsLoading}
            />
            {errors.buildingSectionId && (
              <p className="text-xs text-red-500 mt-1">{errors.buildingSectionId}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Категория *</label>
            <EditableCombobox
              value={categoryName}
              options={categoryOptions.map((o) => ({ label: o.label, value: o.label }))}
              onChange={(val) => {
                const cat = categories.find((c) => c.name === val);
                if (cat) {
                  setCategoryId(cat.id);
                  setCategoryName(cat.name);
                } else {
                  setCategoryName(val);
                  setCategoryId(undefined);
                }
              }}
              placeholder="Категорияни танланг"
              searchPlaceholder="Қидириш..."
              emptyMessage="Топилмади"
              allowCustomValue={true}
            />
            {errors.categoryName && (
              <p className="text-xs text-red-500 mt-1">{errors.categoryName}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Иш тури *</label>
            <EditableCombobox
              value={workTypeName}
              options={workTypeOptions.map((o) => ({ label: o.label, value: o.label }))}
              onChange={(value) => {
                const wt = workTypes.find((w) => w.name === value);
                if (wt) {
                  setWorkTypeName(wt.name);
                  setWorkCode(wt.code);
                  setUnit(wt.unit);
                } else {
                  setWorkTypeName(value);
                }
              }}
              placeholder="Иш турини танланг"
              searchPlaceholder="Қидириш..."
              emptyMessage="Топилмади"
              allowCustomValue={true}
            />
            {errors.workTypeName && (
              <p className="text-xs text-red-500 mt-1">{errors.workTypeName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Иш бирлиги *</label>
            <EditableCombobox
              value={unit}
              options={unitOptions}
              onChange={handleUnitChange}
              placeholder="Бирликни танланг"
              searchPlaceholder="Қидириш..."
              emptyMessage="Топилмади"
              allowCustomValue={true}
            />
            {errors.unit && (
              <p className="text-xs text-red-500 mt-1">{errors.unit}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Иш коди *</label>
            <Input
              value={workCode}
              onChange={(e) => setWorkCode(e.target.value)}
              placeholder="Иш коди"
              className="h-9 text-sm"
            />
            {errors.workCode && (
              <p className="text-xs text-red-500 mt-1">{errors.workCode}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Иш миқдори *</label>
            <Input
              ref={amountInputRef}
              type="text"
              value={amount === 0 ? "" : formatNumberDisplay(amount)}
              onChange={handleAmountChange}
              onFocus={handleInputFocus}
              placeholder="Миқдор"
              className="h-9 text-sm"
            />
            {errors.amount && (
              <p className="text-xs text-red-500 mt-1">{errors.amount}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Бирлик нархи *</label>
            <Input
              ref={unitPriceInputRef}
              type="text"
              value={unitPrice === 0 ? "" : formatNumberDisplay(unitPrice)}
              onChange={handleUnitPriceChange}
              onFocus={handleInputFocus}
              placeholder="Нарх"
              className="h-9 text-sm"
            />
            {errors.unitPrice && (
              <p className="text-xs text-red-500 mt-1">{errors.unitPrice}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Бошланиш сана *</label>
            <Input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              min={getTodayDate()}
              className="h-9 text-sm"
            />
            {errors.start && (
              <p className="text-xs text-red-500 mt-1">{errors.start}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Тугаш сана</label>
            <Input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              min={start || getTodayDate()}
              className="h-9 text-sm"
            />
            {errors.end && (
              <p className="text-xs text-red-500 mt-1">{errors.end}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1">Умумий сумма</label>
          <Input
            value={`${formatNumber(amount * unitPrice)} UZS`}
            readOnly
            className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1">Изоҳ</label>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Қўшимча маълумот..."
            className="min-h-[80px] text-sm"
          />
        </div>
      </div>
    </div>
  );
});
