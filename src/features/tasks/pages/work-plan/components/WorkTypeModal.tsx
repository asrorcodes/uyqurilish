import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface WorkTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoriesAll: any[];
  unitOptions: { label: string; value: string }[];
}

export const WorkTypeModal = ({
  open,
  onOpenChange,
  categoriesAll,
  unitOptions,
}: WorkTypeModalProps) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Иш турини қўшиш</AlertDialogTitle>
          <AlertDialogDescription>
            Янги иш турини қўшиш учун қуйидаги маълумотларни киритинг
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Иш тури номи</label>
            <Input placeholder="Иш турини киритинг..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Категория</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Категорияни танланг" />
                </SelectTrigger>
                <SelectContent>
                  {categoriesAll.map((category: any) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Иш бирлиги</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Бирликни танланг" />
                </SelectTrigger>
                <SelectContent>
                  {unitOptions.map((unit) => (
                    <SelectItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Изоҳ (ихтиёрий)</label>
            <Input placeholder="Қўшимча маълумот..." />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button onClick={() => onOpenChange(false)}>Сақлаш</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

