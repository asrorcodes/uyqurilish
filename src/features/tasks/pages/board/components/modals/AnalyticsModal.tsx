/**
 * AnalyticsModal — танланган ишлар бўйича қаватлар аналитикаси.
 *
 * Структура (расмга мос):
 * - Юқорида: «АНАЛИТИКА — ТАНЛАНГАН ИШЛАР» сарлавҳаси.
 * - Чап юқорида: section таблари (`Дом 1.1`, `+ Дом` ва ҳ.к.) — танланган ишлардан йиғилади.
 * - Ўнг юқорида: «Ишлар қўшиш» тугмаси — танлов модали орқали PUT/GET.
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
import { X, Loader2, Edit, Trash2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useAppToast } from "@/components/common/toast";
import { TruncatedTextWithTooltip } from "@/components/common/truncated-text-with-tooltip";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useBuildingSectionV1 } from "@/hooks/common/useBuildingSection";
import {
  getFloorsReport,
  updateFloorAmounts,
  deleteFloorWorks,
  type FloorReportCell,
  type FloorReportHeaderItem,
  type FloorReportPayload,
} from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";
import { AnalyticsAddWorksModal } from "./AnalyticsAddWorksModal";

interface AnalyticsModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedWorks: BoardWorkItem[];
  /** Танловдан битта ишни ўчириш (✕). */
  onUnselectWork?: (workId: number) => void;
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
  String(h.reqWorkId ?? h.requiredWorkId ?? h.id ?? idx);

const headerName = (h: FloorReportHeaderItem): string =>
  h.workType ?? h.workTypeName ?? h.workCode ?? "—";

const headerNorma = (h: FloorReportHeaderItem): number =>
  Number(h.amount ?? h.totalAmount ?? 0);

/** Header'нинг устун ID си — янги/эски форматни ҳам тушунади. */
const headerId = (h: FloorReportHeaderItem): number | null =>
  h.reqWorkId ?? h.requiredWorkId ?? h.id ?? null;

/** Ҳужайранинг тегишли устун ID си. */
const cellHeaderId = (c: FloorReportCell): number | null =>
  c.reqWorkId ?? c.requiredWorkId ?? null;

export const AnalyticsModal = ({
  open,
  onOpenChange,
  selectedWorks,
  onUnselectWork,
}: AnalyticsModalProps) => {
  const toast = useAppToast();
  // Барча секциялар (`/buildings/sections`) — буилдингсиз олиб келамиз, чунки
  // танланган ишлар турли буилдингларга тегишли бўлиши мумкин.
  const { buildingSection: allSections } = useBuildingSectionV1(null);

  const sections: SectionTab[] = useMemo(() => {
    // 1. Танланган ишларни секция бўйича гуруҳлаймиз.
    const worksBySection = new Map<number, BoardWorkItem[]>();
    for (const work of selectedWorks) {
      const sid = work.buildingSectionId;
      if (!sid) continue;
      const list = worksBySection.get(sid) ?? [];
      list.push(work);
      worksBySection.set(sid, list);
    }

    // 2. API'дан келган секциялар — асос.
    const apiSections: SectionTab[] = allSections.map((s) => ({
      id: s.id,
      name: s.name,
      works: worksBySection.get(s.id) ?? [],
    }));

    // 3. API'да топилмаган, лекин танловда бор бўлган секциялар — қўшимча.
    const apiIds = new Set(apiSections.map((s) => s.id));
    const orphanSections: SectionTab[] = [];
    for (const [sid, works] of worksBySection.entries()) {
      if (apiIds.has(sid)) continue;
      orphanSections.push({
        id: sid,
        name: works[0]?.buildingSectionName || `Дом ${sid}`,
        works,
      });
    }

    // 4. Танланган ишга эга секцияларни олдинга чиқарамиз; қолганлари — алифбо.
    const all = [...apiSections, ...orphanSections];
    all.sort((a, b) => {
      const aSel = a.works.length > 0 ? 1 : 0;
      const bSel = b.works.length > 0 ? 1 : 0;
      if (aSel !== bSel) return bSel - aSel;
      return a.name.localeCompare(b.name);
    });
    return all;
  }, [selectedWorks, allSections]);

  /**
   * Активное `activeSectionId` тахт устида:
   * - Модал очилганда асосий `useEffect` (қуйида) дастлабки қиймат қўяди:
   *   танлов бор → API жавобидаги `sectionId`,
   *   танлов йўқ → `allSections[0].id`.
   * - Tab босилганида — `handleSectionTabClick` ёзади.
   * - Модал ёпилганда — `null` га тушириб юборилади.
   */
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);

  const activeSection =
    sections.find((s) => s.id === activeSectionId) ?? null;

  /** Фаол таб доим рўйхат бошида — узун рўйхатда скролл қилмасдан кўринади. */
  const visibleSections = useMemo(() => {
    if (activeSectionId == null) return sections;
    const activeIdx = sections.findIndex((s) => s.id === activeSectionId);
    if (activeIdx <= 0) return sections;
    return [
      sections[activeIdx],
      ...sections.slice(0, activeIdx),
      ...sections.slice(activeIdx + 1),
    ];
  }, [sections, activeSectionId]);

  /** Backend'дан келадиган ҳисобот. */
  const [headers, setHeaders] = useState<FloorReportHeaderItem[]>([]);
  const [matrix, setMatrix] = useState<FloorReportCell[][]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addWorksOpen, setAddWorksOpen] = useState(false);

  /**
   * Танловда нечта иш борлигини "очилиш онидаги" қийматда муздай ушлаймиз.
   * Сабаб: модал очилгандан кейин фойдаланувчи бирор қаторни ✕ орқали ўчирса,
   * аввалги `byIds` запросимизни такрорлаб юбормаслигимиз керак.
   */
  const initialIdsRef = useRef<number[] | null>(null);
  const sectionTabsScrollRef = useRef<HTMLDivElement>(null);

  const applyPayload = useCallback((payload: FloorReportPayload | null) => {
    setHeaders(payload?.data?.headers ?? []);
    setMatrix(payload?.data?.matrix ?? []);
  }, []);

  const handleFetchError = useCallback((e: unknown) => {
    const err = e as { response?: { data?: { message?: string } } };
    const msg = err?.response?.data?.message || "Аналитикани олишда хатолик";
    setError(msg);
    setHeaders([]);
    setMatrix([]);
  }, []);

  /** Иккита режимда `getFloorsReport` чақириш + натижани сақлаш. */
  const fetchReportBySection = useCallback(
    async (sectionId: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getFloorsReport({ sectionId });
        applyPayload(res);
      } catch (e) {
        handleFetchError(e);
      } finally {
        setLoading(false);
      }
    },
    [applyPayload, handleFetchError],
  );

  const fetchReportByIds = useCallback(
    async (ids: number[]): Promise<FloorReportPayload | null> => {
      setLoading(true);
      setError(null);
      try {
        const res = await getFloorsReport({ ids });
        applyPayload(res);
        return res;
      } catch (e) {
        handleFetchError(e);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [applyPayload, handleFetchError],
  );

  /**
   * Модал очилганда дастлабки запрос:
   * - Танлов бор → `?ids=...` ва жавобдаги `sectionId` бўйича tab фаоллашади.
   * - Танлов йўқ → сектялар юкланганини кутиб, биринчисини олиб `?sectionId=...`.
   * Tab босилганида (`handleSectionTabClick`) — бошқа запрос ишлайди.
   */
  useEffect(() => {
    if (!open) {
      initialIdsRef.current = null;
      setActiveSectionId(null);
      setHeaders([]);
      setMatrix([]);
      setError(null);
      setAddWorksOpen(false);
      return;
    }

    if (initialIdsRef.current !== null) return;

    if (selectedWorks.length > 0) {
      const ids = selectedWorks.map((w) => w.id);
      initialIdsRef.current = ids;
      void fetchReportByIds(ids).then((res) => {
        const sid = res?.metadata?.other?.sectionId ?? null;
        if (sid != null) setActiveSectionId(sid);
      });
      return;
    }

    if (allSections.length > 0) {
      const firstId = allSections[0].id;
      initialIdsRef.current = [];
      setActiveSectionId(firstId);
      void fetchReportBySection(firstId);
    }
  }, [
    open,
    selectedWorks,
    allSections,
    fetchReportByIds,
    fetchReportBySection,
  ]);

  /** Tab босилганида — sectionId бўйича янгилаймиз. */
  const handleSectionTabClick = useCallback(
    (sid: number) => {
      setActiveSectionId(sid);
      void fetchReportBySection(sid);
    },
    [fetchReportBySection],
  );

  useEffect(() => {
    if (activeSectionId == null) return;
    sectionTabsScrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [activeSectionId]);

  const refreshReport = useCallback(async () => {
    if (activeSectionId != null) {
      await fetchReportBySection(activeSectionId);
      return;
    }

    const ids = initialIdsRef.current;
    if (ids && ids.length > 0) {
      await fetchReportByIds(ids);
    }
  }, [activeSectionId, fetchReportByIds, fetchReportBySection]);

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
          await fetchReportBySection(activeSection.id);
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
    [activeSection, fetchReportBySection, toast],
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

  const [editingNormaId, setEditingNormaId] = useState<number | null>(null);
  const [normaDraft, setNormaDraft] = useState<Record<number, number>>({});
  const [normaBusyIds, setNormaBusyIds] = useState<Set<number>>(new Set());
  const [deleteNormaId, setDeleteNormaId] = useState<number | null>(null);

  useEffect(() => {
    setEditingNormaId(null);
    setNormaDraft({});
    setNormaBusyIds(new Set());
    setDeleteNormaId(null);
  }, [activeSection?.id]);

  const startNormaEdit = useCallback(
    (workId: number, currentAmount: number) => {
      setEditingNormaId(workId);
      setNormaDraft((prev) => ({ ...prev, [workId]: currentAmount }));
    },
    [],
  );

  const cancelNormaEdit = useCallback((workId: number) => {
    setEditingNormaId((prev) => (prev === workId ? null : prev));
    setNormaDraft((prev) => {
      const next = { ...prev };
      delete next[workId];
      return next;
    });
  }, []);

  const saveNorma = useCallback(
    async (workId: number) => {
      const amount = normaDraft[workId] ?? 0;
      if (amount <= 0) {
        toast.error("Хатолик", "Норма миқдорини киритинг");
        return;
      }

      setNormaBusyIds((prev) => new Set(prev).add(workId));
      try {
        await updateFloorAmounts([{ id: workId, amount }]);
        toast.success("Муваффақиятли", "Норма янгиланди");
        setEditingNormaId(null);
        setNormaDraft((prev) => {
          const next = { ...prev };
          delete next[workId];
          return next;
        });
        await refreshReport();
      } catch (e: unknown) {
        const err = e as { response?: { data?: { message?: string } } };
        toast.error(
          "Хатолик",
          err?.response?.data?.message || "Нормани сақлашда хатолик",
        );
      } finally {
        setNormaBusyIds((prev) => {
          const next = new Set(prev);
          next.delete(workId);
          return next;
        });
      }
    },
    [normaDraft, refreshReport, toast],
  );

  const confirmDeleteNorma = useCallback(async () => {
    if (deleteNormaId == null) return;

    const workId = deleteNormaId;
    setNormaBusyIds((prev) => new Set(prev).add(workId));
    try {
      await deleteFloorWorks([workId]);
      toast.success("Муваффақиятли", "Иш аналитикадан ўчирилди");
      setDeleteNormaId(null);
      if (editingNormaId === workId) {
        setEditingNormaId(null);
      }
      await refreshReport();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Ишни ўчиришда хатолик",
      );
    } finally {
      setNormaBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(workId);
        return next;
      });
    }
  }, [deleteNormaId, editingNormaId, refreshReport, toast]);

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/*
        Модал ўлчами:
        - Кенглик: 95vw (мобилда тор экранга), макс 1100px.
        - Баландлик: 90vh — катта экранда ҳам сиғади.
        - Ички layout: `flex flex-col` → header/секциялар фиксированный, контент
          (жадвал) `flex-1 overflow-auto` бўйича скролл бўлади.
      */}
      <DialogContent className="w-[95vw] !max-w-[1100px] max-h-[90vh] p-0 overflow-hidden grid-rows-[auto_auto_minmax(0,1fr)] gap-0">
        <DialogHeader className="px-5 pt-4 pb-2 text-center border-b border-gray-100">
          <DialogTitle className="text-sm font-bold tracking-wide text-gray-900">
            АНАЛИТИКА — ТАНЛАНГАН ИШЛАР
          </DialogTitle>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Этажлар бўйича бажарилиш ҳисоботи
          </p>
        </DialogHeader>

        {/*
          MUHIM: DialogContent `display: grid` ишлатади. Grid item `min-width: auto`
          бўлгани учун ўз контентидан камая олмайди → `overflow-x-auto` ишламай қолади.
          Шу боис ушбу wrapper'нинг ўзига ҳам `min-w-0 w-full` бериш ШАРТ.
        */}
        <div className="flex w-full min-w-0 items-center gap-3 px-5 py-2 border-b border-gray-100">
          {/*
            Чап томон — секциялар. Ташқи блок: `overflow-x-auto` (block, flex эмас).
            Ички блок: `inline-flex` — битта қаторда, кенгайса горизонтал скролл.
          */}
          <div
            ref={sectionTabsScrollRef}
            className="min-w-0 flex-1 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-track]:bg-transparent"
            role="tablist"
            aria-label="Секциялар"
          >
            <div className="inline-flex items-center gap-2 whitespace-nowrap">
              {visibleSections.map((s) => {
                const isActive = activeSection?.id === s.id;
                const hasSelection = s.works.length > 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSectionTabClick(s.id)}
                    className={cn(
                      "inline-flex max-w-[220px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "border border-[#1e3a8a] bg-[#eef2ff] text-[#1e3a8a]"
                        : hasSelection
                          ? "border border-[#1e3a8a]/30 bg-white text-[#1e3a8a] hover:bg-[#eef2ff]"
                          : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50",
                    )}
                  >
                    <TruncatedTextWithTooltip
                      text={s.name}
                      className="min-w-0 max-w-[160px]"
                      side="top"
                    />
                    {hasSelection && (
                      <span
                        className={cn(
                          "ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold",
                          isActive
                            ? "bg-[#1e3a8a] text-white"
                            : "bg-[#1e3a8a]/10 text-[#1e3a8a]",
                        )}
                      >
                        {s.works.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddWorksOpen(true)}
            className="shrink-0 rounded-md bg-[#1e3a8a] px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#1d3380]"
          >
            Ишлар қўшиш
          </button>
        </div>

        {/*
          Жадвал контейнери — баландлик чегараланган, ичида:
          - Вертикал скролл (узун қаватлар рўйхати учун).
          - Горизонтал скролл (кўп устунли иш номлари учун).
        */}
        <div className="min-h-0 overflow-auto px-5 pb-5 pt-3">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 size-5 animate-spin" /> Юкланмоқда…
            </div>
          ) : error ? (
            <div className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : headers.length === 0 && matrix.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Аналитика маълумоти йўқ
            </div>
          ) : (
            <AnalyticsTable
              headers={headers}
              matrix={matrix}
              draft={draft}
              savingIds={savingIds}
              works={activeSection?.works ?? selectedWorks}
              onCellChange={handleCellChange}
              onUnselectWork={onUnselectWork}
              editingNormaId={editingNormaId}
              normaDraft={normaDraft}
              normaBusyIds={normaBusyIds}
              onNormaEditStart={startNormaEdit}
              onNormaEditCancel={cancelNormaEdit}
              onNormaDraftChange={(workId, amount) =>
                setNormaDraft((prev) => ({ ...prev, [workId]: amount }))
              }
              onNormaSave={saveNorma}
              onNormaDeleteRequest={setDeleteNormaId}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>

    <AnalyticsAddWorksModal
      open={addWorksOpen}
      onOpenChange={setAddWorksOpen}
      onSuccess={refreshReport}
    />

    <ConfirmDialog
      open={deleteNormaId != null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setDeleteNormaId(null);
      }}
      onConfirm={confirmDeleteNorma}
      title="Ишни аналитикадан ўчириш"
      description="Ушбу иш аналитика жадвалидан ўчирилади. Давом этасизми?"
      confirmText="Ўчириш"
      cancelText="Бекор қилиш"
      variant="destructive"
    />
    </>
  );
};

interface AnalyticsTableProps {
  headers: FloorReportHeaderItem[];
  matrix: FloorReportCell[][];
  draft: Record<number, number>;
  savingIds: Set<number>;
  works: BoardWorkItem[];
  onCellChange: (cellId: number, raw: string) => void;
  onUnselectWork?: (workId: number) => void;
  editingNormaId: number | null;
  normaDraft: Record<number, number>;
  normaBusyIds: Set<number>;
  onNormaEditStart: (workId: number, currentAmount: number) => void;
  onNormaEditCancel: (workId: number) => void;
  onNormaDraftChange: (workId: number, amount: number) => void;
  onNormaSave: (workId: number) => void;
  onNormaDeleteRequest: (workId: number) => void;
}

function AnalyticsTable({
  headers,
  matrix,
  draft,
  savingIds,
  works,
  onCellChange,
  onUnselectWork,
  editingNormaId,
  normaDraft,
  normaBusyIds,
  onNormaEditStart,
  onNormaEditCancel,
  onNormaDraftChange,
  onNormaSave,
  onNormaDeleteRequest,
}: AnalyticsTableProps) {
  /**
   * Backend'дан келаётган header'нинг ҳақиқий ишга мослашуви учун
   * `reqWorkId` ёки `requiredWorkId` ёки `id` ни танланган `works` орасидан излаймиз.
   */
  const findWorkForHeader = (h: FloorReportHeaderItem): BoardWorkItem | null => {
    const hid = headerId(h);
    if (hid == null) return null;
    return (
      works.find((w) => w.requiredWorkId === hid) ??
      works.find((w) => w.id === hid) ??
      null
    );
  };

  /**
   * Ҳужайрани топиш — фақат `reqWorkId` бўйича.
   *
   * Backend жавобида ҳар бир қатор (`matrix[i]`) фақат шу қаватда мавжуд бўлган
   * ишлар учун ҳужайраларни қайтаради. Headers'да бўлиб, лекин шу қаватда мос
   * ҳужайраси йўқ устунлар учун — `null` қайтарамиз (render'да "—" чиқади).
   *
   * Index бўйича fallback ишлатилмайди — у нотўғри устунга маълумот тушириб
   * қўяди (масалан, headers[0] устун учун аслида headers[1]'нинг катаги).
   *
   * Index бўйича fallback фақат эски API мослиги учун — қачонки на header'да,
   * на ҳужайрада `reqWorkId/requiredWorkId/id` мавжуд бўлмаса.
   */
  const findCell = (
    rowCells: FloorReportCell[],
    h: FloorReportHeaderItem,
    headerIdx: number,
  ): FloorReportCell | null => {
    if (!rowCells?.length) return null;

    const hid = headerId(h);
    if (hid != null) {
      // Бу — асосий йўл. `reqWorkId` мос келса — қайтарамиз, бўлмаса null.
      return rowCells.find((c) => cellHeaderId(c) === hid) ?? null;
    }

    // Header'да на `reqWorkId`, на `requiredWorkId`, на `id` бўлмаганда —
    // эски API учун index'га таяниб қайтарамиз. Бу йўл янги API'да ишламайди.
    return rowCells[headerIdx] ?? null;
  };

  if (headers.length === 0 || matrix.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center text-sm text-gray-500">
        Бу бўлим учун аналитика маълумоти йўқ
      </div>
    );
  }

  return (
    /*
      Sticky жадвал қоидалари:
      1. Sticky'ни `<thead>`/`<tr>`'га эмас, ҳар бир `<th>`/`<td>` ҳужайрасига беришимиз керак —
         браузерлар `display: table-header-group`'га sticky'ни турли тарзда қўллайди.
      2. Биринчи устун (Норма / Бирлик / № / N-Қават) — `sticky left-0` (horizontal).
      3. Биринчи қатор (Норма) — `sticky top-0` (vertical).
      4. Чап-юқори бурчак ҳужайра — `top-0 left-0` ва энг юқори z-индекс (30).
      5. `border-separate` + `border-spacing-0` — sticky ҳужайрада бордерлар бузилмайди.
      6. Ҳар бир sticky ҳужайра ўз орқа фонига эга бўлсин — пастидан/орқасидан контент кўринмаслиги учун.
    */
    <div className="rounded-md border border-gray-100">
      <table className="w-full border-separate border-spacing-0 text-xs">
        <thead>
          <tr>
            <th className="sticky top-0 left-0 z-30 w-[120px] bg-emerald-50 px-3 py-2 text-left text-xs font-semibold text-gray-800 shadow-[inset_-1px_-1px_0_0_#d1fae5]">
              Норма
            </th>
            {headers.map((h, idx) => {
              const workId = headerId(h);
              const isEditing = workId != null && editingNormaId === workId;
              const isBusy = workId != null && normaBusyIds.has(workId);
              const normaValue = headerNorma(h);
              const draftNorma =
                workId != null && normaDraft[workId] !== undefined
                  ? normaDraft[workId]
                  : normaValue;

              return (
                <th
                  key={`norma-${headerKey(h, idx)}`}
                  className="sticky top-0 z-20 min-w-[132px] bg-emerald-50 px-2 py-2 text-center text-xs font-semibold text-gray-800 shadow-[inset_0_-1px_0_0_#d1fae5]"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    {isEditing ? (
                      <FormattedNumberInput
                        value={draftNorma}
                        onChange={(value) => {
                          if (workId != null) onNormaDraftChange(workId, value);
                        }}
                        className="h-8 w-full max-w-[90px] shrink-0 rounded-full border border-[#1e3a8a]/30 bg-white px-2 text-center text-[11px] font-semibold text-gray-800 shadow-sm focus:border-[#1e3a8a]/50 focus:ring-2 focus:ring-[#1e3a8a]/15"
                        allowDecimals
                        emptyWhenZero
                        allowNegative={false}
                        disabled={isBusy}
                      />
                    ) : (
                      <span className="inline-flex min-h-8 min-w-[56px] shrink-0 items-center justify-center rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-800 ring-1 ring-emerald-100">
                        {formatNumber(normaValue)}
                      </span>
                    )}

                    {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (workId != null) void onNormaSave(workId);
                            }}
                            disabled={isBusy || workId == null}
                            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Нормани сақлаш"
                          >
                            {isBusy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Check className="size-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (workId != null) onNormaEditCancel(workId);
                            }}
                            disabled={isBusy || workId == null}
                            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Таҳрирни бекор қилиш"
                          >
                            <X className="size-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (workId != null) {
                                onNormaEditStart(workId, normaValue);
                              }
                            }}
                            disabled={isBusy || workId == null}
                            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-[#1e3a8a]/15 bg-white text-[#1e3a8a] transition-colors hover:bg-[#eef2ff] disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Нормани таҳрирлаш"
                          >
                            <Edit className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (workId != null) onNormaDeleteRequest(workId);
                            }}
                            disabled={isBusy || workId == null}
                            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-red-100 bg-white text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Ишни аналитикадан ўчириш"
                          >
                            {isBusy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="size-3.5" />
                            )}
                          </button>
                        </>
                      )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="sticky left-0 z-10 bg-white px-3 py-1.5 text-xs text-gray-500 shadow-[inset_-1px_0_0_0_#f3f4f6]">
              Бирлик
            </td>
            {headers.map((h, idx) => (
              <td
                key={`unit-${headerKey(h, idx)}`}
                className="bg-white px-2 py-1.5 text-center text-xs text-gray-600"
              >
                {h.unit || "—"}
              </td>
            ))}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 bg-gray-50 px-3 py-1.5 text-xs text-gray-500 shadow-[inset_-1px_0_0_0_#f3f4f6]">
              №
            </td>
            {headers.map((h, idx) => {
              const linked = findWorkForHeader(h);
              return (
                <td
                  key={`name-${headerKey(h, idx)}`}
                  className="bg-gray-50 px-2 py-1.5 text-center text-xs"
                >
                  <span className="inline-flex max-w-[180px] items-center gap-1 text-[#1e3a8a]">
                    <TruncatedTextWithTooltip
                      text={headerName(h)}
                      className="min-w-0 max-w-[150px]"
                      side="top"
                    />
                    {onUnselectWork && linked && (
                      <button
                        type="button"
                        onClick={() => onUnselectWork(linked.id)}
                        className="shrink-0 rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        aria-label="Танловдан ўчириш"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </span>
                </td>
              );
            })}
          </tr>

          {matrix.map((rowCells, rowIdx) => {
            // Қаватнинг ҳақиқий рақамини олиш: биринчи ҳужайрадан, бўлмаса idx+1.
            const floorNum =
              rowCells.find((c) => typeof c.floor === "number")?.floor ??
              rowIdx + 1;
            return (
              <tr key={`floor-${floorNum}-${rowIdx}`}>
                <td className="sticky left-0 z-10 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-[inset_-1px_1px_0_0_#f3f4f6]">
                  {floorNum}-Қават
                </td>
                {headers.map((h, idx) => {
                  const cell = findCell(rowCells, h, idx);
                  if (!cell) {
                    return (
                      <td
                        key={`cell-empty-${floorNum}-${idx}`}
                        className="px-2 py-1.5 text-center text-xs text-gray-300 shadow-[inset_0_1px_0_0_#f3f4f6]"
                      >
                        —
                      </td>
                    );
                  }
                  // PUT учун `id` керак; жавобда келмаса — input read-only бўлади.
                  const cellId = cell.id ?? null;
                  const draftValue = cellId != null ? draft[cellId] : undefined;
                  const value =
                    draftValue !== undefined ? draftValue : cell.amount;
                  const isSaving =
                    cellId != null ? savingIds.has(cellId) : false;
                  const percent = cell.percent ?? 0;
                  const unit = cell.unit ?? h.unit ?? "";
                  return (
                    <td
                      key={`cell-${floorNum}-${idx}`}
                      className="px-2 py-1 text-center shadow-[inset_0_1px_0_0_#f3f4f6]"
                    >
                      <div className="flex items-center justify-center gap-1 text-xs font-semibold text-gray-900">
                        {Math.round(percent)}%
                        {isSaving && (
                          <Loader2 className="size-3 animate-spin text-gray-400" />
                        )}
                      </div>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={Number.isFinite(value) ? String(value) : ""}
                        readOnly={cellId == null}
                        onChange={(e) => {
                          if (cellId != null)
                            onCellChange(cellId, e.target.value);
                        }}
                        className="mx-auto mt-0.5 block w-full max-w-[90px] rounded border border-transparent bg-transparent px-1 py-0 text-center text-[11px] text-gray-500 outline-none transition-colors focus:border-[#1e3a8a]/40 focus:bg-white"
                      />
                      {unit && (
                        <div className="text-[10px] leading-tight text-gray-400">
                          {unit}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default AnalyticsModal;
