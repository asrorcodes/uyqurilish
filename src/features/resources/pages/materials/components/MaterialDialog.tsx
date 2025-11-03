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
import type { MaterialCreateRequest, MaterialItem } from "../types/material";

interface MaterialDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: MaterialCreateRequest) => Promise<{ success: boolean; error?: string }>;
  material?: MaterialItem | null;
  categories: any[];
  units: any[];
}

export const MaterialDialog = ({
  open,
  onClose,
  onSubmit,
  material,
  categories,
  units,
}: MaterialDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<MaterialCreateRequest>({
    name: "",
    code: "",
    category: "",
    unit: "",
    type: "MATERIAL",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Edit mode uchun ma'lumotlarni yuklash
  useEffect(() => {
    if (material) {
      setFormData({
        name: material.materialType,
        code: material.code,
        category: material.categoryName,
        unit: material.unit,
        type: "MATERIAL",
      });
    } else {
      setFormData({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "MATERIAL",
      });
    }
    setErrors({});
  }, [material, open]);

  // Validatsiya
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Material nomi kiritilishi shart";
    }
    if (!formData.code.trim()) {
      newErrors.code = "Kod kiritilishi shart";
    }
    if (!formData.category || formData.category.trim() === "") {
      newErrors.category = "Kategoriya tanlanishi shart";
    }
    if (!formData.unit || formData.unit.trim() === "") {
      newErrors.unit = "Birlik tanlanishi shart";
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
  const handleChange = (field: keyof MaterialCreateRequest, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field as string]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field as string];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {material ? "Materialni tahrirlash" : "Yangi material qo'shish"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Material nomi */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Material nomi <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Masalan: ГРАВИЙНО-ПЕСЧАНАЯ СМЕСЬ"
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
              placeholder="Masalan: М12303"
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
              value={formData.category}
              onValueChange={(value) => handleChange("category", value)}
            >
              <SelectTrigger className={errors.category ? "border-red-500" : ""}>
                <SelectValue placeholder="Kategoriya tanlang" />
              </SelectTrigger>
              <SelectContent>
                {categories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-red-500">{errors.category}</p>
            )}
          </div>

          {/* Birlik */}
          <div className="space-y-2">
            <Label htmlFor="unit">
              O'lchov birligi <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.unit}
              onValueChange={(value) => handleChange("unit", value)}
            >
              <SelectTrigger className={errors.unit ? "border-red-500" : ""}>
                <SelectValue placeholder="Birlik tanlang" />
              </SelectTrigger>
              <SelectContent>
                {units?.map((u) => (
                  <SelectItem key={u.id} value={u.code}>
                    {u.code} - {u.name || "Nomi yo'q"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.unit && (
              <p className="text-sm text-red-500">{errors.unit}</p>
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
              ) : material ? (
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