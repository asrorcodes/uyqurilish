import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";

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
  comment: string;
  setComment: (v: string) => void;
  errors: Record<string, string>;
  buildingOptions: { label: string; value: string }[];
  buildingSectionOptions: { label: string; value: string }[];
  categoryOptions: { label: string; value: string }[];
  workTypeOptions: { label: string; value: string }[];
  unitOptions: { label: string; value: string }[];
  categories: Array<{ id: number; name: string }>;
  workTypes: Array<{
    id: number;
    name: string;
    code: string;
    unit: string;
    category?: string;
    category_id?: number;
  }>;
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
    setAmount,
    unitPrice,
    setUnitPrice,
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
    formatNumber,
    handleUnitChange,
    buildingsLoading,
  } = form;

  return (
    <div className="w-full px-2">
      {/* 1-қатор: Объект номи, Объект бўлими, Категория, Иш тури */}
      <div className="grid grid-cols-4 gap-3 w-full">
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Объект номи *
          </label>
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
          <label className="block text-xs text-gray-600 mb-1">
            Объект бўлими *
          </label>
          <EditableCombobox
            value={buildingSectionId}
            options={buildingSectionOptions}
            onChange={setBuildingSectionId}
            placeholder={
              buildingId ? "Объект бўлимини танланг" : "Аввал объект танланг"
            }
            searchPlaceholder="Қидириш..."
            emptyMessage={
              buildingId ? "Топилмади" : "Аввал объект номини танланг"
            }
            allowCustomValue={true}
            disabled={!buildingId || buildingsLoading}
          />
          {errors.buildingSectionId && (
            <p className="text-xs text-red-500 mt-1">
              {errors.buildingSectionId}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Категория *
          </label>
          <EditableCombobox
            value={categoryName}
            options={categoryOptions.map((o) => ({
              label: o.label,
              value: o.label,
            }))}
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
            options={workTypeOptions.map((o) => ({
              label: o.label,
              value: o.label,
            }))}
            onChange={(value) => {
              const wt = workTypes.find((w) => w.name === value);
              if (wt) {
                setWorkTypeName(wt.name);
                setWorkCode(wt.code);
                setUnit(wt.unit);
                // Avtokategoriyalash
                if (wt.category_id) setCategoryId(wt.category_id);
                if (wt.category) setCategoryName(wt.category);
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

      {/* 2-қатор: Иш бирлиги, Иш коди, Иш миқдори, Бирлик нархи */}
      <div className="grid grid-cols-4 gap-3 my-5">
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Иш бирлиги *
          </label>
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
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Иш миқдори *
          </label>
          <FormattedNumberInput
            value={amount}
            onChange={setAmount}
            placeholder="Миқдор"
            className="h-9 text-sm"
            allowDecimals={true}
          />
          {errors.amount && (
            <p className="text-xs text-red-500 mt-1">{errors.amount}</p>
          )}
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Бирлик нархи *
          </label>
          <FormattedNumberInput
            value={unitPrice}
            onChange={setUnitPrice}
            placeholder="Нарх"
            className="h-9 text-sm"
            allowDecimals={true}
          />
          {errors.unitPrice && (
            <p className="text-xs text-red-500 mt-1">{errors.unitPrice}</p>
          )}
        </div>
      </div>

      {/* 3-қатор: Умумий сумма, Изоҳ */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Умумий сумма
          </label>
          <Input
            value={
              amount > 0 && unitPrice > 0
                ? `${formatNumber(amount * unitPrice)} UZS`
                : "0"
            }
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
