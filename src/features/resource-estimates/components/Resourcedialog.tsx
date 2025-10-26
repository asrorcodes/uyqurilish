import { useState, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import type {
  ResourceEstimateItem,
  ResourceEstimateCreateRequest,
} from "../types/resourcestimateTypes";

interface ResourceDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    data: ResourceEstimateCreateRequest
  ) => Promise<{ success: boolean; error?: string }>;
  resource?: ResourceEstimateItem | null;
  categories: any[];
  units: any[];
  title?: string; // Dynamic title based on resource type
}

export const ResourceDialog = ({
  open,
  onClose,
  onSubmit,
  resource,
  categories,
  units,
  title = "Resurs",
}: ResourceDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<ResourceEstimateCreateRequest>({
    name: "",
    code: "",
    category_id: 0,
    unit_id: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Edit mode uchun ma'lumotlarni yuklash
  useEffect(() => {
    if (resource) {
      setFormData({
        name: resource.name,
        code: resource.code,
        category_id: 0, // API dan keladigan ma'lumotda category_id yo'q
        unit_id: resource.unitId,
      });
    } else {
      setFormData({
        name: "",
        code: "",
        category_id: 0,
        unit_id: 0,
      });
    }
    setErrors({});
  }, [resource, open]);

  // Validatsiya
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Nom kiritilishi shart";
    }
    if (!formData.code.trim()) {
      newErrors.code = "Kod kiritilishi shart";
    }
    if (!formData.category_id || formData.category_id === 0) {
      newErrors.category_id = "Kategoriya tanlanishi shart";
    }
    if (!formData.unit_id || formData.unit_id === 0) {
      newErrors.unit_id = "Birlik tanlanishi shart";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      const result = await onSubmit(formData);
      if (result.success) {
        onClose();
      } else {
        setErrors({ submit: result.error || "Xatolik yuz berdi" });
      }
    } catch (error: any) {
      setErrors({ submit: error.message || "Xatolik yuz berdi" });
    } finally {
      setLoading(false);
    }
  };

  // Input change handler
  const handleChange = (
    field: keyof ResourceEstimateCreateRequest,
    value: any
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {resource ? `${title}ni tahrirlash` : `Yangi ${title} qo'shish`}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nom */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Nomi <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Nomini kiriting"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className={errors.name ? "border-red-500" : ""}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Kod */}
          <div className="space-y-2">
            <Label htmlFor="code">
              Kod <span className="text-red-500">*</span>
            </Label>
            <Input
              id="code"
              placeholder="Masalan: M12303"
              value={formData.code}
              onChange={(e) => handleChange("code", e.target.value)}
              className={errors.code ? "border-red-500" : ""}
            />
            {errors.code && (
              <p className="text-sm text-red-500">{errors.code}</p>
            )}
          </div>

          {/* Kategoriya */}
          <div className="space-y-2">
            <Label htmlFor="category">
              Kategoriya <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.category_id.toString()}
              onValueChange={(value) =>
                handleChange("category_id", Number(value))
              }
            >
              <SelectTrigger
                className={errors.category_id ? "border-red-500" : ""}
              >
                <SelectValue placeholder="Kategoriya tanlang" />
              </SelectTrigger>
              <SelectContent>
                {categories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id.toString()}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category_id && (
              <p className="text-sm text-red-500">{errors.category_id}</p>
            )}
          </div>

          {/* Birlik */}
          <div className="space-y-2">
            <Label htmlFor="unit">
              O'lchov birligi <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.unit_id.toString()}
              onValueChange={(value) => handleChange("unit_id", Number(value))}
            >
              <SelectTrigger
                className={errors.unit_id ? "border-red-500" : ""}
              >
                <SelectValue placeholder="Birlik tanlang" />
              </SelectTrigger>
              <SelectContent>
                {units?.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id.toString()}>
                    {unit.code} - {unit.name || "Nomi yo'q"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.unit_id && (
              <p className="text-sm text-red-500">{errors.unit_id}</p>
            )}
          </div>

          {/* Submit error */}
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {errors.submit}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Bekor qilish
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saqlanmoqda...
                </>
              ) : resource ? (
                "Saqlash"
              ) : (
                "Qo'shish"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};