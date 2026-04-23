import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Trash2 } from "lucide-react";
import type { MaterialItem } from "../types/material";

type MaterialType =
  | "MATERIAL"
  | "TECHNIQUE"
  | "INSTRUMENT"
  | "SALARY"
  | "OTHER";

export interface MaterialFormValues {
  name: string;
  code: string;
  category: string;
  unit: string;
  comment: string;
  type: MaterialType;
}

type FormFields = Omit<MaterialFormValues, "type">;

interface Option {
  label: string;
  value: string;
}

export interface MaterialInitialValues {
  name?: string;
  code?: string;
  category?: string;
  category_id?: number;
  unit?: string;
  unit_id?: number;
  comment?: string;
}

/** Miqdorga tegishli майдонлар ҳаммаси 0 бўлсагина ўчириш актив */
function canDeleteMaterial(m: MaterialItem): boolean {
  return (
    (m.planAmount ?? 0) === 0 &&
    (m.usedAmount ?? 0) === 0 &&
    (m.amount ?? 0) === 0 &&
    (m.progressAmount ?? 0) === 0 &&
    (m.pendingAmount ?? 0) === 0 &&
    (m.planRestAmount ?? 0) === 0
  );
}

export interface MaterialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  type: MaterialType;
  initialValues?: MaterialInitialValues;
  categoryOptions: Option[];
  unitOptions: Option[];
  onSubmit: (values: MaterialFormValues) => Promise<void>;
  /** Edit режимида: картали материал (таҳрир / ўчириш иконкалари учун) */
  selectedMaterial?: MaterialItem | null;
  /** Учириш иконкаси босилганда (фақат selectedMaterial борда ва canDelete бўлса чақирилади) */
  onDelete?: () => void;
}

const DEFAULT_VALUES: FormFields = {
  name: "",
  code: "",
  category: "",
  unit: "",
  comment: "",
};

function validate(values: FormFields): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Ном киритилиши шарт";
  if (!values.code.trim()) errors.code = "Код киритилиши шарт";
  if (!values.category.trim()) errors.category = "Категория танланиши шарт";
  if (!values.unit.trim()) errors.unit = "Бирлик танланиши шарт";
  return errors;
}

const DIALOG_TITLES: Record<MaterialType, { create: string; edit: string }> = {
  MATERIAL: { create: "Янги материал қўшиш", edit: "Материални таҳрирлаш" },
  INSTRUMENT: { create: "Янги асбоб қўшиш", edit: "Асбобни таҳрирлаш" },
  TECHNIQUE: { create: "Янги техника қўшиш", edit: "Техникани таҳрирлаш" },
  SALARY: { create: "Янги маош қўшиш", edit: "Маошни таҳрирлаш" },
  OTHER: { create: "Янги элемент қўшиш", edit: "Элементни таҳрирлаш" },
};

export function MaterialDialog({
  open,
  onOpenChange,
  mode,
  type,
  initialValues,
  categoryOptions,
  unitOptions,
  onSubmit,
  selectedMaterial = null,
  onDelete,
}: MaterialDialogProps) {
  const [values, setValues] = useState<FormFields>(DEFAULT_VALUES);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      const categoryValue = initialValues?.category_id
        ? String(initialValues.category_id)
        : (initialValues?.category ?? "");

      const unitValue = initialValues?.unit_id
        ? String(initialValues.unit_id)
        : (initialValues?.unit ?? "");

      setValues({
        name: initialValues?.name ?? "",
        code: initialValues?.code ?? "",
        category: categoryValue,
        unit: unitValue,
        comment: initialValues?.comment ?? "",
      });
      setErrors({});
      setSubmitError(null);
    }
  }, [open, initialValues]);

  const set = <K extends keyof FormFields>(key: K, val: FormFields[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async () => {
    const newErrors = validate(values);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setLoading(true);
      setSubmitError(null);
      await onSubmit({ ...values, type });
      onOpenChange(false);
    } catch (e: any) {
      setSubmitError(
        e?.response?.data?.message || e?.message || "Хатолик юз берди",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = (val: boolean) => {
    if (loading) return;
    onOpenChange(val);
  };

  const title =
    DIALOG_TITLES[type]?.[mode] ??
    (mode === "create" ? "Янги элемент қўшиш" : "Таҳрирлаш");

  const showActions = mode === "edit" && selectedMaterial != null;
  const deleteEnabled =
    showActions && onDelete != null && canDeleteMaterial(selectedMaterial);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-8">
          <DialogTitle>{title}</DialogTitle>
          {showActions && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={deleteEnabled ? onDelete : undefined}
                disabled={!deleteEnabled}
                className={`p-2 rounded-md transition-colors ${
                  deleteEnabled
                    ? "text-red-600 hover:bg-red-50 hover:text-red-700"
                    : "text-gray-300 cursor-not-allowed"
                }`}
                title={
                  deleteEnabled
                    ? "Ўчириш"
                    : "Миқдорга тегишли барча қийматлар 0 бўлгандагина ўчириш мумкин"
                }
                aria-label="Ўчириш"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          )}
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <Field label="Номи" error={errors.name} required>
            <Input
              placeholder="Номи"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              className={
                errors.name ? "border-red-400 focus-visible:ring-red-400" : ""
              }
            />
          </Field>

          <Field label="Код" error={errors.code} required>
            <Input
              placeholder="Масалан: MAT-001"
              value={values.code}
              onChange={(e) => set("code", e.target.value)}
              className={
                errors.code ? "border-red-400 focus-visible:ring-red-400" : ""
              }
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Категория" error={errors.category} required>
              <EditableCombobox
                value={values.category}
                options={categoryOptions}
                onChange={(val) => set("category", val)}
                placeholder="Категория танланг"
                searchPlaceholder="Категория қидириш..."
                emptyMessage="Категория топилмади"
                allowCustomValue={true}
              />
            </Field>

            <Field label="Ўлчов бирлиги" error={errors.unit} required>
              <EditableCombobox
                value={values.unit}
                options={unitOptions}
                onChange={(val) => set("unit", val)}
                placeholder="Бирлик танланг"
                searchPlaceholder="Бирлик қидириш..."
                emptyMessage="Бирлик топилмади"
                allowCustomValue={true}
              />
            </Field>
          </div>

          <Field label="Изоҳ">
            <Textarea
              placeholder="Қўшимча изоҳ (ихтиёрий)"
              value={values.comment}
              onChange={(e) => set("comment", e.target.value)}
              className="resize-none min-h-[80px]"
              rows={3}
            />
          </Field>

          {submitError && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
              {submitError}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={loading}
          >
            Бекор қилиш
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !values.name || !values.code || !values.category || !values.unit}
            className="bg-[#635bff] text-white"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Қўшиш" : "Сақлаш"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
