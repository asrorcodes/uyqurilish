/**
 * AnalyticsModal — танланган ишлар бўйича қаватлар аналитикаси.
 *
 * Структура (расмга мос):
 * - Юқорида: «АНАЛИТИКА — ТАНЛАНГАН ИШЛАР» сарлавҳаси.
 * - Чап юқорида: section таблари (`Дом 1.1`, `+ Дом` ва ҳ.к.) — танланган ишлардан йиғилади.
 * - Ўнг юқорида: «🚀 Ишлар қўшиш» тугмаси (`onAddWorks`).
 * - Жадвал устунлари: танланган section даги ишлар (`Норма`, `Бирлик`, иш номи).
 * - Жадвал қаторлари: 1-Қават … n-Қават.
 *
 * Маълумот: `GET /works/boards/requires/floors/reports?sectionId=` орқали олинади.
 * Таҳрирлаш: ҳужайра рақами 600мс пауза билан `PUT /works/boards/requires/floors`
 * га юборилади. Муваффақиятдан кейин жадвал refetch қилинади.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Plus, X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppToast } from "@/components/common/toast";
import { useBuildingSectionV1 } from "@/hooks/common/useBuildingSection";
import {
  getFloorsReport,
  updateFloorAmounts,
  type FloorReportHeaderItem,
  type FloorReportRow,
} from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";

interface AnalyticsModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedWorks: BoardWorkItem[];
  /** Танловдан битта ишни ўчириш (✕). */
  onUnselectWork?: (workId: number) => void;
  /** «Ишлар қўшиш» тугмаси босилганда. */
  onAddWorks?: () => void;
}

interface SectionTab {
  id: number;
  name: string;
  /** Шу section га тегишли танланган ишлар (хажм/танлов учун). */
  works: BoardWorkItem[];
}

const PUT_DEBOUNCE_MS = 600;

const formatNumber = (n: number) => {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 2,
  }).format(n);
};

const headerKey = (h: FloorReportHeaderItem, idx: number): string =>
  String(h.requiredWorkId ?? h.id ?? idx);

const headerName = (h: FloorReportHeaderItem): string =>
  h.workType ?? h.workTypeName ?? h.workCode ?? "—";

const headerNorma = (h: FloorReportHeaderItem): number =>
  Number(h.amount ?? h.totalAmount ?? 0);

export const AnalyticsModal = ({
  open,
  onOpenChange,
  selectedWorks,
  onUnselectWork,
  onAddWorks,
}: AnalyticsModalProps) => {
  const toast = useAppToast();
  const buildingId = selectedWorks[0]?.buildingId ?? null;
  const { buildingSection } = useBuildingSectionV1(buildingId);

  const sections: SectionTab[] = useMemo(() => {
    const map = new Map<number, SectionTab>();
    for (const work of selectedWorks) {
      const sid = work.buildingSectionId;
      if (!sid) continue;
      const existing = map.get(sid);
      if (existing) {
        existing.works.push(work);
      } else {
        const meta = buildingSection.find((s) => s.id === sid);
        map.set(sid, {
          id: sid,
          name: work.buildingSectionName || meta?.name || `Дом ${sid}`,
          works: [work],
        });
      }
    }
    return [...map.values()];
  }, [selectedWorks, buildingSection]);

  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);

  useEffect(() => {
    if (sections.length === 0) {
      setActiveSectionId(null);
      return;
    }
    if (
      activeSectionId == null ||
      !sections.find((s) => s.id === activeSectionId)
    ) {
      setActiveSectionId(sections[0].id);
    }
  }, [sections, activeSectionId]);

  const activeSection =
    sections.find((s) => s.id === activeSectionId) ?? sections[0] ?? null;

  /** Backend'дан келадиган ҳисобот. */
  const [headers, setHeaders] = useState<FloorReportHeaderItem[]>([]);
  const [matrix, setMatrix] = useState<FloorReportRow[]>([]);
  const [sectionTitle, setSectionTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(
    async (sectionId: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getFloorsReport(sectionId);
        setHeaders(res.data?.headers ?? []);
        setMatrix(res.data?.matrix ?? []);
        setSectionTitle(res.metadata?.other?.sectionName ?? null);
      } catch (e: unknown) {
        const err = e as { response?: { data?: { message?: string } } };
        const msg =
          err?.response?.data?.message || "Аналитикани олишда хатолик";
        setError(msg);
        setHeaders([]);
        setMatrix([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    if (!activeSection) return;
    fetchReport(activeSection.id);
  }, [open, activeSection?.id, fetchReport]);

  /** Inline edit state: `{cellId: amount}` буферини сақлаймиз. */
  const [draft, setDraft] = useState<Record<number, number>>({});
  const [savingIds, setSavingIds] = useState<Set<number>>(new Set());
  const debounceRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    setDraft({});
    setSavingIds(new Set());
    const m = debounceRef.current;
    m.forEach((t) => clearTimeout(t));
    m.clear();
  }, [activeSection?.id]);

  const persistCell = useCallback(
    async (cellId: number, amount: number) => {
      setSavingIds((prev) => {
        const n = new Set(prev);
        n.add(cellId);
        return n;
      });
      try {
        await updateFloorAmounts([{ id: cellId, amount }]);
        if (activeSection) {
          await fetchReport(activeSection.id);
        }
      } catch (e: unknown) {
        const err = e as { response?: { data?: { message?: string } } };
        toast.error(
          "Хатолик",
          err?.response?.data?.message || "Сақлашда хатолик",
        );
      } finally {
        setSavingIds((prev) => {
          const n = new Set(prev);
          n.delete(cellId);
          return n;
        });
      }
    },
    [activeSection, fetchReport, toast],
  );

  const handleCellChange = useCallback(
    (cellId: number, raw: string) => {
      const numeric = Number(raw.replace(/[^\d.,-]/g, "").replace(",", "."));
      const amount = Number.isFinite(numeric) ? numeric : 0;
      setDraft((prev) => ({ ...prev, [cellId]: amount }));

      const map = debounceRef.current;
      const prevTimer = map.get(cellId);
      if (prevTimer) clearTimeout(prevTimer);
      const t = setTimeout(() => {
        map.delete(cellId);
        void persistCell(cellId, amount);
      }, PUT_DEBOUNCE_MS);
      map.set(cellId, t);
    },
    [persistCell],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1100px] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-3 text-center border-b border-gray-100">
          <DialogTitle className="text-base font-bold tracking-wide text-gray-900">
            АНАЛИТИКА — ТАНЛАНГАН ИШЛАР
          </DialogTitle>
          <p className="mt-1 text-xs text-gray-500">
            {sectionTitle
              ? `Этажлар бўйича бажарилиш ҳисоботи · ${sectionTitle}`
              : "Этажлар бўйича бажарилиш ҳисоботи"}
          </p>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {sections.map((s) => {
              const isActive = activeSection?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSectionId(s.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "border border-[#1e3a8a] text-[#1e3a8a] bg-white"
                      : "border border-gray-200 text-gray-600 bg-white hover:bg-gray-50",
                  )}
                >
                  {s.name}
                </button>
              );
            })}
            {onAddWorks && (
              <button
                type="button"
                onClick={onAddWorks}
                className="rounded-full border border-dashed border-gray-300 px-3.5 py-1.5 text-sm text-gray-500 hover:bg-gray-50"
              >
                <Plus className="inline-block size-3.5 -mt-0.5" /> Дом
              </button>
            )}
          </div>

          {onAddWorks && (
            <Button
              size="sm"
              className="bg-[#1e3a8a] hover:bg-[#1d3380] text-white gap-1.5"
              onClick={onAddWorks}
            >
              🚀 Ишлар қўшиш
            </Button>
          )}
        </div>

        <div className="px-6 pb-6">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 size-5 animate-spin" /> Юкланмоқда…
            </div>
          ) : error ? (
            <div className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : !activeSection ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Танланган ишлар йўқ
            </div>
          ) : (
            <AnalyticsTable
              headers={headers}
              matrix={matrix}
              draft={draft}
              savingIds={savingIds}
              works={activeSection.works}
              onCellChange={handleCellChange}
              onUnselectWork={onUnselectWork}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface AnalyticsTableProps {
  headers: FloorReportHeaderItem[];
  matrix: FloorReportRow[];
  draft: Record<number, number>;
  savingIds: Set<number>;
  works: BoardWorkItem[];
  onCellChange: (cellId: number, raw: string) => void;
  onUnselectWork?: (workId: number) => void;
}

function AnalyticsTable({
  headers,
  matrix,
  draft,
  savingIds,
  works,
  onCellChange,
  onUnselectWork,
}: AnalyticsTableProps) {
  /**
   * Backend'дан келаётган header'нинг ҳақиқий ишга мослашуви учун
   * `requiredWorkId` ёки `id` ни танланган `works` орасидан излаймиз.
   */
  const findWorkForHeader = (h: FloorReportHeaderItem): BoardWorkItem | null => {
    const hid = h.requiredWorkId ?? h.id;
    if (hid == null) return null;
    return (
      works.find((w) => w.requiredWorkId === hid) ??
      works.find((w) => w.id === hid) ??
      null
    );
  };

  /** Ҳужайрани топиш — `requiredWorkId` бўйича. */
  const findCell = (
    row: FloorReportRow,
    h: FloorReportHeaderItem,
    headerIdx: number,
  ) => {
    if (!row?.cells?.length) return null;
    const hid = h.requiredWorkId ?? h.id;
    if (hid != null) {
      const matched = row.cells.find((c) => c.requiredWorkId === hid);
      if (matched) return matched;
    }
    return row.cells[headerIdx] ?? null;
  };

  if (headers.length === 0 || matrix.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center text-sm text-gray-500">
        Бу бўлим учун аналитика маълумоти йўқ
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-gray-100">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-emerald-50">
            <th className="w-[220px] px-4 py-2.5 text-left text-[13px] font-semibold text-gray-800">
              Норма
            </th>
            {headers.map((h, idx) => (
              <th
                key={`norma-${headerKey(h, idx)}`}
                className="px-4 py-2.5 text-center text-[13px] font-semibold text-gray-800"
              >
                <span className="inline-flex items-center justify-center min-w-[44px] rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-gray-800 ring-1 ring-emerald-100">
                  {formatNumber(headerNorma(h))}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="bg-white">
            <td className="px-4 py-2 text-[13px] text-gray-500">Бирлик</td>
            {headers.map((h, idx) => (
              <td
                key={`unit-${headerKey(h, idx)}`}
                className="px-4 py-2 text-center text-[13px] text-gray-600"
              >
                {h.unit || "—"}
              </td>
            ))}
          </tr>
          <tr className="bg-gray-50/40">
            <td className="px-4 py-2 text-[13px] text-gray-500">№</td>
            {headers.map((h, idx) => {
              const linked = findWorkForHeader(h);
              return (
                <td
                  key={`name-${headerKey(h, idx)}`}
                  className="px-4 py-2 text-center text-[13px]"
                >
                  <span className="inline-flex items-center gap-1.5 text-[#1e3a8a]">
                    {headerName(h)}
                    {onUnselectWork && linked && (
                      <button
                        type="button"
                        onClick={() => onUnselectWork(linked.id)}
                        className="rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        aria-label="Танловдан ўчириш"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </span>
                </td>
              );
            })}
          </tr>

          {matrix.map((row) => (
            <tr
              key={`floor-${row.floor}`}
              className="border-t border-gray-100"
            >
              <td className="px-4 py-2.5 text-[13px] text-gray-700">
                {row.floor}-Қават
              </td>
              {headers.map((h, idx) => {
                const cell = findCell(row, h, idx);
                if (!cell) {
                  return (
                    <td
                      key={`cell-empty-${row.floor}-${idx}`}
                      className="px-4 py-2.5 text-center text-[13px] text-gray-300"
                    >
                      —
                    </td>
                  );
                }
                const draftValue = draft[cell.id];
                const value =
                  draftValue !== undefined ? draftValue : cell.amount;
                const isSaving = savingIds.has(cell.id);
                const percent = cell.percent ?? 0;
                const unit = h.unit || "";
                return (
                  <td
                    key={`cell-${cell.id}`}
                    className="px-3 py-2.5 text-center"
                  >
                    <div className="flex items-center justify-center gap-1 text-[13px] font-semibold text-gray-900">
                      {Math.round(percent)}%
                      {isSaving && (
                        <Loader2 className="size-3 animate-spin text-gray-400" />
                      )}
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={Number.isFinite(value) ? String(value) : ""}
                      onChange={(e) =>
                        onCellChange(cell.id, e.target.value)
                      }
                      className="mx-auto mt-0.5 block w-full max-w-[110px] rounded border border-transparent bg-transparent px-1 py-0.5 text-center text-[11px] text-gray-500 outline-none transition-colors focus:border-[#1e3a8a]/40 focus:bg-white"
                    />
                    {unit && (
                      <div className="text-[10px] text-gray-400 -mt-0.5">
                        {unit}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AnalyticsModal;
