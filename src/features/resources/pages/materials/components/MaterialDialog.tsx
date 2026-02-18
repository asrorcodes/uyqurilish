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
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { Loader2 } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type MaterialType =
  | "WORK"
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
  type: MaterialType;
}

interface Option {
  label: string;
  value: string;
}

export interface MaterialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialValues?: Partial<MaterialFormValues>;
  categoryOptions: Option[];
  unitOptions: Option[];
  onSubmit: (values: MaterialFormValues) => Promise<void>;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_OPTIONS: Option[] = [
  { label: "Материал", value: "MATERIAL" },
  { label: "Иш", value: "WORK" },
  { label: "Техника", value: "TECHNIQUE" },
  { label: "Асбоб-ускуна", value: "INSTRUMENT" },
  { label: "Иш ҳақи", value: "SALARY" },
  { label: "Бошқа", value: "OTHER" },
];

const DEFAULT_VALUES: MaterialFormValues = {
  name: "",
  code: "",
  category: "",
  unit: "",
  type: "MATERIAL",
};

// ─── Validation ───────────────────────────────────────────────────────────────

function validate(values: MaterialFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Ном киритилиши шарт";
  if (!values.code.trim()) errors.code = "Код киритилиши шарт";
  if (!values.category.trim()) errors.category = "Категория танланиши шарт";
  if (!values.unit.trim()) errors.unit = "Бирлик танланиши шарт";
  if (!values.type) errors.type = "Тур танланиши шарт";
  return errors;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function MaterialDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  categoryOptions,
  unitOptions,
  onSubmit,
}: MaterialDialogProps) {
  const [values, setValues] = useState<MaterialFormValues>(DEFAULT_VALUES);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setValues({ ...DEFAULT_VALUES, ...initialValues });
      setErrors({});
      setSubmitError(null);
    }
  }, [open]);

  const set = <K extends keyof MaterialFormValues>(
    key: K,
    val: MaterialFormValues[K],
  ) => {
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
      await onSubmit(values);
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Янги материал қўшиш" : "Материални таҳрирлаш"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Nom */}
          <Field label="Номи" error={errors.name} required>
            <Input
              placeholder="Материал номи"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              className={
                errors.name ? "border-red-400 focus-visible:ring-red-400" : ""
              }
            />
          </Field>

          {/* Kod */}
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

          {/* Tur */}
          <Field label="Тур" error={errors.type} required>
            <EditableCombobox
              value={values.type}
              options={TYPE_OPTIONS}
              onChange={(val) => set("type", val as MaterialType)}
              placeholder="Тур танланг"
              allowCustomValue={false}
              searchEnabled={false}
            />
          </Field>

          {/* Kategoriya */}
          <Field label="Категория" error={errors.category} required>
            <EditableCombobox
              value={values.category}
              options={categoryOptions}
              onChange={(val) => set("category", val)}
              placeholder="Категория танланг"
              searchPlaceholder="Категория қидириш..."
              emptyMessage="Категория топилмади"
              allowCustomValue
            />
          </Field>

          {/* O'lchov birligi */}
          <Field label="Ўлчов бирлиги" error={errors.unit} required>
            <EditableCombobox
              value={values.unit}
              options={unitOptions}
              onChange={(val) => set("unit", val)}
              placeholder="Бирлик танланг"
              searchPlaceholder="Бирлик қидириш..."
              emptyMessage="Бирлик топилмади"
              allowCustomValue
            />
          </Field>

          {/* Submit error */}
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
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#635bff] text-white">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Қўшиш" : "Сақлаш"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Field wrapper ────────────────────────────────────────────────────────────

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
