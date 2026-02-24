import { Link } from "react-router-dom";
import { FileCheck, ArrowRight } from "lucide-react";

export type RequisitionSuccessToastContentProps = {
  /** Сўров ID – бўлса, линк ва "Ресурс бордда кўриш" кўрсатилади */
  requisitionId: number | null;
};

/**
 * Заявка юборилгани учун success toast ичидаги контент.
 * Бошқа саҳифаларда ҳам (Instruments, ResourceBoard, ...) ишлатиш мумкин.
 */
export function RequisitionSuccessToastContent({
  requisitionId,
}: RequisitionSuccessToastContentProps) {
  return (
    <div className="flex flex-col gap-2.5 mt-0.5">
      {requisitionId != null ? (
        <>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <FileCheck className="size-3.5 shrink-0" />
            Сўров №{requisitionId} яратилди
          </p>
          <Link
            to={`/resource-board?open=${requisitionId}`}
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
