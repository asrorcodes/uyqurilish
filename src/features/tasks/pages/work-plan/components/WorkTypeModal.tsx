import ResourcePooling from "@/components/common/ResourcePooling/components/ResourcePooling";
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
import { Plus } from "lucide-react";
import { useState } from "react";
import { useBrigadirs } from "../hooks/useWorkPlan";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";

interface WorkTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoriesAll: any[];
  unitOptions: { label: string; value: string }[];
  // Required context to create requisition
  requiredWorkId?: number; // Asosiy ish ID
  workTypeId?: number; // Ish turi ID
  moneyTypeId?: number; // Default 1 (UZS)
}

export const WorkTypeModal = ({
  open,
  onOpenChange,
  requiredWorkId,
  workTypeId,
  moneyTypeId = 1,
}: WorkTypeModalProps) => {
  const toast = useAppToast();
  const [openResourseModal, setOpenResourseModal] = useState(false);
  const { brigadirs } = useBrigadirs();

  // State: selected brigadir and table inputs
  const [selectedBrigadirId, setSelectedBrigadirId] = useState<number | null>(
    null
  );
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // State: selected resources from ResourcePooling
  const [materials, setMaterials] = useState<any[]>([]);
  const [instruments, setInstruments] = useState<any[]>([]);

  const handleSubmit = async () => {
    // Validation
    if (!requiredWorkId) {
      toast.error("Хатолик", "Асосий иш танланмаган");
      return;
    }

    if (!workTypeId) {
      toast.error("Хатолик", "Иш тури мажбурий");
      return;
    }

    if (!selectedBrigadirId) {
      toast.error("Хатолик", "Бригадирни танланг");
      return;
    }

    if (!amount || amount <= 0) {
      toast.error("Хатолик", "Иш миқдори мусбат сон бўлиши керак");
      return;
    }

    if (!startDate) {
      toast.error("Хатолик", "Бошланиш санасини киритинг");
      return;
    }

    if (!endDate) {
      toast.error("Хатолик", "Тугаш санасини киритинг");
      return;
    }

    const resources = [...materials, ...instruments].map((r) => ({
      resourceTypeId: r.resourceTypeId,
      amount: Number(r.amount) || 0,
      price: Number(r.price) || 0,
      moneyTypeId: Number(r.moneyTypeId) || 1,
    }));

    const payload = {
      type: "WORK" as const,
      sub: {
        requiredWorkId: requiredWorkId!,
        items: [
          {
            bossId: selectedBrigadirId!,
            workTypeId: workTypeId!,
            startDate,
            endDate,
            amount,
            moneyTypeId: moneyTypeId || 1,
            unitPrice: unitPrice || 0,
            resources,
          },
        ],
      },
    };

    try {
      await api.post("/requisitions", payload);
      toast.success("Муваффақиятли", "Иш сўрови қўшилди");
      onOpenChange(false);
      
      // Reset states
      setSelectedBrigadirId(null);
      setAmount(0);
      setUnitPrice(0);
      setStartDate("");
      setEndDate("");
      setMaterials([]);
      setInstruments([]);
    } catch (e: any) {
      console.error("Requisition create error", e);
      const errorMessage = e?.response?.data?.message || e.message || "Хатолик юз берди";
      toast.error("Хатолик", errorMessage);
    }
  };
  return (
    <>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent className="max-w-6xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Иш тури қўшиш</AlertDialogTitle>
            <AlertDialogDescription>
              Керакли бригадирни танланг ва маълумотларни тўлдиринг.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <h1>Бригадирни танланг:</h1>
          </div>
          <Input type="search" placeholder="Бригадирни қидиринг..." />
          <div className="grid grid-cols-4 gap-4 overflow-x-scroll max-h-[300px]">
            {brigadirs.map((brigadir: any) => (
              <button
                key={brigadir.id}
                onClick={() => setSelectedBrigadirId(brigadir.id)}
                className={`flex flex-col items-center justify-center rounded-md border py-2 px-2 transition-colors ${
                  selectedBrigadirId === brigadir.id
                    ? "border-blue-600 bg-blue-50"
                    : "border-blue-200 hover:bg-gray-50"
                }`}
                title={brigadir.fullName}
              >
                <span className="font-bold text-sm text-center truncate w-full">
                  {brigadir.fullName}
                </span>
                <span className="text-xs text-gray-500">
                  ({brigadir.jobTitle})
                </span>
              </button>
            ))}
          </div>
          <div className="rounded-lg border bg-white">
            <table className="min-w-full table-auto">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Иш миқдори</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Бирлик нарх</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Умумий нарх</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Бошланиш санаси</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Тугаш санаси</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Ресурслар</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="number"
                        value={amount || ""}
                        onChange={(e) => setAmount(Number(e.target.value))}
                        placeholder="Миқдор"
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий майдон</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="number"
                        value={unitPrice || ""}
                        onChange={(e) => setUnitPrice(Number(e.target.value))}
                        placeholder="Бирлик нарх"
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Ихтиёрий</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        value={Number((amount || 0) * (unitPrice || 0)).toLocaleString()}
                        readOnly
                        className="h-9 bg-gray-50"
                      />
                      <p className="text-[11px] text-gray-400">Ҳисобланган</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <Button variant="outline" className="h-9 gap-2" onClick={() => setOpenResourseModal(true)}>
                      <Plus className="size-4" /> Ресурс қўшиш
                    </Button>
                    <p className="mt-1 text-[11px] text-gray-400">Материал ва асбоблар</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <h1 className="text-center text-sm text-gray-500">
            Илтимос, юқоридан бригадирни танланг
          </h1>
          <AlertDialogFooter>
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button onClick={handleSubmit}>Сақлаш</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ResourcePooling
        open={openResourseModal}
        onOpenChange={setOpenResourseModal}
        requiredWorkId={requiredWorkId}
        onSave={({ materials, instruments }) => {
          setMaterials(materials || []);
          setInstruments(instruments || []);
        }}
      />
    </>
  );
};
