import { memo, useCallback, useRef, useState } from "react";
import { Calendar, Archive } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import type { MoneyRequisitionItem } from "../types";
import { formatCurrencyMln } from "../utils/format";
import { TruncatedTextWithTooltip } from "@/components/common/truncated-text-with-tooltip";

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const getInitial = (name: string) => {
  if (!name || !name.trim()) return "?";
  return name.trim().charAt(0).toUpperCase();
};

interface MoneyKanbanCardProps {
  item: MoneyRequisitionItem;
  onCardClick?: (item: MoneyRequisitionItem) => void;
  onArchive?: (item: MoneyRequisitionItem) => void;
  onDragStart?: (e: React.DragEvent, item: MoneyRequisitionItem) => void;
}

export const MoneyKanbanCard = memo(function MoneyKanbanCard({
  item,
  onCardClick,
  onArchive,
  onDragStart,
}: MoneyKanbanCardProps) {
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const ignoreNextCardClickRef = useRef(false);
  const total = item.finance?.total ?? 0;
  const made = item.finance?.made ?? 0;
  const moneyType = item.finance?.moneyType ?? "";
  const dateStr = formatDate(item.date);
  const madeDateStr = item.madeDate ? formatDate(item.madeDate) : null;
  const markIgnoreNextCardClick = useCallback(() => {
    ignoreNextCardClickRef.current = true;
    setTimeout(() => {
      ignoreNextCardClickRef.current = false;
    }, 300);
  }, []);

  const handleArchiveConfirm = useCallback(() => {
    onArchive?.(item);
    setArchiveModalOpen(false);
    markIgnoreNextCardClick();
  }, [item, onArchive, markIgnoreNextCardClick]);

  const handleArchiveModalOpenChange = useCallback(
    (open: boolean) => {
      setArchiveModalOpen(open);
      if (!open) markIgnoreNextCardClick();
    },
    [markIgnoreNextCardClick],
  );

  const handleCardClick = useCallback(() => {
    if (ignoreNextCardClickRef.current) return;
    onCardClick?.(item);
  }, [item, onCardClick]);

  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      e.dataTransfer.setData("application/json", JSON.stringify(item));
      e.dataTransfer.setData("workId", String(item.id));
      e.dataTransfer.effectAllowed = "move";
      onDragStart?.(e, item);
    },
    [item, onDragStart],
  );

  return (
    <>
      <div
        draggable
        onDragStart={handleDragStart}
        onClick={handleCardClick}
        className="bg-white rounded-xl px-2 py-1 shadow-[0px_2px_4px_rgba(0,0,0,0.05)] hover:shadow-[0px_4px_12px_rgba(0,0,0,0.08)] transition-shadow cursor-pointer select-none border border-gray-100"
      >
        {/* Yuqori qator: avatar + ism | sana + arxiv */}
        {/* <div className="flex items-start gap-3 mb-3"> */}

        <div className="w-full flex items-center justify-between ">
          <div className=" text-gray-900 text-[15px]">
            <TruncatedTextWithTooltip
              text={item.userName}
              className="font-semibold text-gray-900 text-sm leading-tight block"
            />
          </div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
              <span>{dateStr}</span>
              {madeDateStr && (
                <>
                  <span className="text-gray-400">–</span>
                  <span>{madeDateStr}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setArchiveModalOpen(true);
              }}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Архив"
            >
              {item.status !== "ARCHIVED" && <Archive className="size-3.5" />}
            </button>
          </div>
        </div>
        {/* </div> */}

        {/* Pastki qator: Сўралди va Берилди */}
        <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-gray-100">
          <div className="text-sm text-gray-800">
            <span className="text-gray-600">Сўралди: </span>
            <span className="font-medium text-gray-900">
              {formatCurrencyMln(total, moneyType)}
            </span>
          </div>
          <div className="text-sm">
            <span className="text-gray-600">Берилди: </span>
            <span
              className={
                made > 0
                  ? "font-semibold text-green-600"
                  : "font-medium text-gray-900"
              }
            >
              {formatCurrencyMln(made, moneyType)}
            </span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={archiveModalOpen}
        onOpenChange={handleArchiveModalOpenChange}
        onConfirm={handleArchiveConfirm}
        title="Ишончингиз комилми?"
        description="Пул сўрови архивга ўтказилади. Қуйидаги сўров архивланади:"
        extraContent={
          <div className="rounded-lg border border-gray-200 bg-gray-50/80 p-4 space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-semibold">
                {getInitial(item.userName)}
              </div>
              <span className="font-semibold text-gray-900">
                {item.userName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-gray-600">
              <Calendar className="size-3.5 flex-shrink-0 text-gray-500" />
              <span>
                {madeDateStr ? `${dateStr} – ${madeDateStr}` : dateStr}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-1 border-t border-gray-200">
              <span className="text-gray-600">
                Сўралди:{" "}
                <span className="font-medium text-gray-900">
                  {formatCurrencyMln(total, moneyType)}
                </span>
              </span>
              <span className="text-gray-600">
                Берилди:{" "}
                <span
                  className={
                    made > 0
                      ? "font-semibold text-green-600"
                      : "font-medium text-gray-900"
                  }
                >
                  {formatCurrencyMln(made, moneyType)}
                </span>
              </span>
            </div>
          </div>
        }
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="primary"
      />
    </>
  );
});
