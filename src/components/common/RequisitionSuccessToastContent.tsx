import { Link } from "react-router-dom";
import { FileCheck, ArrowRight } from "lucide-react";
import type { useToast } from "@/hooks/use-toast";

export type RequisitionSuccessToastContentProps = {
  /** Сўров ID – бўлса, линк ва "Ресурс бордда кўриш" кўрсатилади; йўқ бўлса умумый хабар */
  requisitionId?: number | null;
};

/**
 * Заявка (ресурс сўрови) юборилгани учун success toast ичидаги контент.
 *
 * Ишлатиш (Materials, Instruments, MainLayout board header, ...):
 * 1. useToast() дан toast олинг (description да React node берадиган учун useAppToast эмас).
 * 2. POST /requisitions дан кейин жавобдан requisitionId олинг (мас. res.data?.data ?? res.data).
 * 3. showRequisitionSuccessToast(toast, requisitionId) чақиринг ёки
 *    toast({ title: "Заявка юборилди", description: <RequisitionSuccessToastContent requisitionId={id} />, variant: "success", duration: 6000 }).
 */
export function RequisitionSuccessToastContent({
  requisitionId,
}: RequisitionSuccessToastContentProps) {
  const id = requisitionId != null ? requisitionId : null;
  return (
    <div className="flex flex-col gap-2.5 mt-0.5">
      {id != null ? (
        <>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <FileCheck className="size-3.5 shrink-0" />
            Сўров №{id} яратилди
          </p>
          <Link
            to={`/resource-board?open=${id}`}
            className="inline-flex items-center gap-2 w-fit rounded-lg bg-primary/10 text-primary px-3 py-2 text-sm font-medium hover:bg-primary/20 transition-colors"
          >
            <span>Ресурс бордда кўриш</span>
            <ArrowRight className="size-4 shrink-0" />
          </Link>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Заявка муваффақиятли юборилди.
        </p>
      )}
    </div>
  );
}

const DEFAULT_TITLE = "Заявка юборилди";
// Toast avtomatik ravishda 5 soniyada yopilishi uchun
const DEFAULT_DURATION = 5000;

type ToastFn = ReturnType<typeof useToast>["toast"];

/**
 * Ресурс сўрови муваффақиятли юборилганида бир хил success toast кўрсатиш учун.
 * Барча joyda (Materials, Instruments, MainLayout "Resurs so'rash", ...) шу функцияни чақиринг.
 *
 * @param toast - useToast() дан олинган toast
 * @param requisitionId - POST /requisitions жавобидан олинган сўров ID (мас. res.data?.data ?? res.data); йўқ бўлса умумый хабар чиқади
 */
export function showRequisitionSuccessToast(
  toast: ToastFn,
  requisitionId?: number | null,
): void {
  toast({
    title: DEFAULT_TITLE,
    description: (
      <RequisitionSuccessToastContent requisitionId={requisitionId ?? null} />
    ),
    variant: "success",
    duration: DEFAULT_DURATION,
  });
}
