import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import {
  ArrowLeft,
  Edit,
  Trash2,
  Search,
  Briefcase,
  DollarSign,
  Wrench,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppToast } from "@/components/common/toast";
import {
  getChiefWorks,
  getChiefInstruments,
  getWorkTransactions,
  chiefDelete,
  chiefUpdate,
  getOneChief,
} from "../api/chiefApi";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useRoles } from "../hooks/useChiefs";
import type {
  ChiefWorkItem,
  ChiefWorksHeader,
  ChiefInstrumentItem,
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  WorkTransaction,
} from "../types";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ChiefCreateModal } from "./ChiefCreateModal";

// ── helpers ──────────────────────────────────────────────
const EMPTY_HEADER: ChiefWorksHeader = {
  total: 0,
  prePayment: 0,
  rest: 0,
  instrumentsTotal: 0,
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "UZS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n ?? 0);

type Tab = "works" | "instruments";

// ── component ─────────────────────────────────────────────
const ChiefDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useAppToast();
  const queryClient = useQueryClient();

  const chiefId = id ? parseInt(id) : null;

  const locationState = location.state as {
    fullName?: string;
    job?: string;
    phoneNumber?: string;
  } | null;

  // ── tabs & filters ─────────────────────────────────────
  const [activeTab, setActiveTab] = useState<Tab>("works");
  const [search, setSearch] = useState("");

  // ── works state ────────────────────────────────────────
  const [works, setWorks] = useState<ChiefWorkItem[]>([]);
  const [header, setHeader] = useState<ChiefWorksHeader>(EMPTY_HEADER);
  const [worksLoading, setWorksLoading] = useState(true);

  // ── transactions dialog state ──────────────────────────
  const [txDialog, setTxDialog] = useState<{
    open: boolean;
    workId: number | null;
    workType: string;
    transactions: WorkTransaction[];
    loading: boolean;
  }>({
    open: false,
    workId: null,
    workType: "",
    transactions: [],
    loading: false,
  });

  const openTxDialog = useCallback(async (work: ChiefWorkItem) => {
    setTxDialog({
      open: true,
      workId: work.id,
      workType: work.workType,
      transactions: [],
      loading: true,
    });
    try {
      const data = await getWorkTransactions(work.id);
      setTxDialog((prev) => ({ ...prev, transactions: data, loading: false }));
    } catch {
      setTxDialog((prev) => ({ ...prev, loading: false }));
      toast.error("Хатолик", "Тўловларни юклашда хатолик");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const closeTxDialog = useCallback(() => {
    setTxDialog((prev) => ({ ...prev, open: false }));
  }, []);

  // ── instruments state ──────────────────────────────────
  const [instruments, setInstruments] = useState<ChiefInstrumentItem[]>([]);
  const [instrLoading, setInstrLoading] = useState(false);
  const [instrSearch, setInstrSearch] = useState("");
  const [debouncedInstrSearch, setDebouncedInstrSearch] = useState("");

  // ── edit/delete ────────────────────────────────────────
  const [chiefItem, setChiefItem] = useState<ChiefItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [modalData, setModalData] = useState<ChiefCreateRequest>({
    fullName: "",
    phoneNumber: "",
    jobTitle: "",
    status: "ACTIVE",
    buildingIds: [],
    comment: "",
    password: "",
    salary: 0,
    moneyTypeId: 0,
    roles: [],
  });

  const { buildings } = useUserBuildings();
  const { chiefRole } = useRoles();
  const buildingOptions = buildings.map((b) => ({
    label: b.name,
    value: String(b.id),
  }));

  // ── debounced search value ─────────────────────────────
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // ── fetch works ────────────────────────────────────────
  useEffect(() => {
    if (!chiefId) return;
    let cancelled = false;
    setWorksLoading(true);
    getChiefWorks(chiefId, {
      search: debouncedSearch.trim() || undefined,
      size: 200,
    })
      .then((res) => {
        if (cancelled) return;
        setWorks(res.data?.items ?? []);
        setHeader(res.data?.header ?? EMPTY_HEADER);
      })
      .catch(() => {
        if (!cancelled) toast.error("Хатолик", "Ишларни юклашда хатолик");
      })
      .finally(() => {
        if (!cancelled) setWorksLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [chiefId, debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── debounce instruments search ─────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedInstrSearch(instrSearch), 400);
    return () => clearTimeout(t);
  }, [instrSearch]);

  // ── fetch instruments (new API) ─────────────────────────
  useEffect(() => {
    if (activeTab !== "instruments" || !chiefId) return;
    let cancelled = false;
    setInstrLoading(true);
    getChiefInstruments(chiefId, {
      search: debouncedInstrSearch.trim() || undefined,
      size: 200,
    })
      .then((res) => {
        if (cancelled) return;
        setInstruments(res.data?.items ?? []);
        if (res.data?.header) setHeader(res.data.header);
      })
      .catch(() => {
        if (!cancelled) toast.error("Хатолик", "Асбобларни юклашда хатолик");
      })
      .finally(() => {
        if (!cancelled) setInstrLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, chiefId, debouncedInstrSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── edit ───────────────────────────────────────────────
  const handleEditOpen = useCallback(async () => {
    if (!chiefId) return;
    try {
      let chief = chiefItem;
      if (!chief) {
        try {
          chief = await getOneChief(chiefId);
          setChiefItem(chief);
        } catch {}
      }
      setModalData({
        fullName: chief?.fullName ?? locationState?.fullName ?? "",
        phoneNumber: chief?.phone ?? locationState?.phoneNumber ?? "",
        jobTitle: chief?.jobTitle ?? locationState?.job ?? "",
        status: chief?.status ?? "ACTIVE",
        buildingIds: chief?.buildings.map((b) => b.id) ?? [],
        comment: chief?.comment ?? "",
        password: chief?.password ?? "",
        salary: chief?.salary ?? 0,
        moneyTypeId: chief?.moneyTypeId ?? 0,
        roles: chief?.roles ?? (chiefRole ? [chiefRole] : []),
      });
      setEditModalOpen(true);
    } catch {
      toast.error("Хатолик", "Маълумотни юклашда хатолик");
    }
  }, [chiefId, chiefItem, locationState, chiefRole, toast]);

  const handleEditSubmit = useCallback(async () => {
    if (!chiefId) return;
    try {
      const updateData: ChiefUpdateRequest = {
        fullName: modalData.fullName,
        phoneNumber: modalData.phoneNumber,
        password: chiefItem?.password ?? modalData.password,
        buildingIds: modalData.buildingIds,
        salary: null,
        moneyTypeId: chiefItem?.moneyTypeId ?? modalData.moneyTypeId,
        jobTitle: modalData.jobTitle,
        roles: chiefItem?.roles ?? modalData.roles ?? [],
        comment: modalData.comment ?? "",
        status: modalData.status,
      };
      await chiefUpdate(chiefId, updateData);
      queryClient.invalidateQueries({ queryKey: ["chiefs"] });
      toast.success("Муваффақиятли", "Биргадир янгиланди");
      setEditModalOpen(false);
      navigate(`/chiefs/${chiefId}`, {
        replace: true,
        state: {
          fullName: modalData.fullName,
          job: modalData.jobTitle,
          phoneNumber: modalData.phoneNumber,
        },
      });
    } catch (err: any) {
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Янгилашда хатолик",
      );
    }
  }, [chiefId, chiefItem, modalData, toast, navigate]);

  // ── delete ─────────────────────────────────────────────
  const handleDelete = async () => {
    if (!chiefId) return;
    try {
      await chiefDelete(chiefId);
      queryClient.invalidateQueries({ queryKey: ["chiefs"] });
      toast.success("Муваффақиятли", "Биргадир ўчирилди");
      navigate("/chiefs");
    } catch (err: any) {
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Ўчиришда хатолик",
      );
    }
  };

  // ── display info ───────────────────────────────────────
  const displayName = locationState?.fullName ?? "";
  const displayJob = locationState?.job ?? "";
  const displayPhone = locationState?.phoneNumber ?? "";

  // ── render ─────────────────────────────────────────────
  const thCls =
    "px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-200 whitespace-nowrap";
  const tdCls = "px-4 py-1.5 text-sm border-b border-gray-100";

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-hidden">
      {/* ── HEADER BAR ─────────────────────────────────── */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-2.5">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Back */}
          <button
            onClick={() => navigate(-1)}
            className="flex-shrink-0 w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-400 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>

          {/* Name + job */}
          <div className="flex-shrink-0">
            <h2 className="text-base font-bold text-gray-900 leading-tight">
              {displayName}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {displayJob}
              {displayPhone ? ` · ${displayPhone}` : ""}
            </p>
          </div>

          {/* Edit / Delete */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleEditOpen}
              className="h-8 px-3 gap-1.5 text-xs"
            >
              <Edit size={13} />
              Tahrirlash
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
              className="h-8 px-3 gap-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 size={13} />
              Ўчириш
            </Button>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg ml-2">
            <button
              onClick={() => setActiveTab("works")}
              className={`px-4 h-8 rounded-md text-sm font-medium transition-all ${
                activeTab === "works"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Ishlar
            </button>
            <button
              onClick={() => setActiveTab("instruments")}
              className={`px-4 h-8 rounded-md text-sm font-medium transition-all ${
                activeTab === "instruments"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Instrumentlar
            </button>
          </div>

          {/* Search — inline with tabs */}
          <div className="relative ml-2">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={14}
            />
            {activeTab === "works" ? (
              <Input
                placeholder="Qidirish..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-sm w-[220px]"
              />
            ) : (
              <Input
                placeholder="Qidirish..."
                value={instrSearch}
                onChange={(e) => setInstrSearch(e.target.value)}
                className="pl-8 h-8 text-sm w-[220px]"
              />
            )}
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Stats */}
          <div className="flex items-center gap-3 flex-wrap">
            <StatCard
              icon={<Briefcase className="w-3.5 h-3.5 text-white" />}
              bg="bg-slate-700"
              container="bg-slate-50 border-slate-200"
              label="Жами иш"
              value={fmt(header.total)}
              valueColor="text-gray-800"
            />
            <StatCard
              icon={<DollarSign className="w-3.5 h-3.5 text-white" />}
              bg="bg-green-600"
              container="bg-green-50 border-green-200"
              label="Олинган аванслар"
              value={fmt(header.prePayment)}
              valueColor="text-green-600"
            />
            <StatCard
              icon={<DollarSign className="w-3.5 h-3.5 text-white" />}
              bg="bg-orange-500"
              container="bg-orange-50 border-orange-200"
              label="Қолган пул"
              value={fmt(header.rest)}
              valueColor="text-orange-500"
            />
            <StatCard
              icon={<Wrench className="w-3.5 h-3.5 text-white" />}
              bg="bg-blue-500"
              container="bg-blue-50 border-blue-200"
              label="Инструментлар"
              value={fmt(header.instrumentsTotal)}
              valueColor="text-blue-600"
            />
          </div>
        </div>
      </div>

      {/* ── TABLE AREA ──────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        {/* WORKS TAB */}
        {activeTab === "works" && (
          <>
            {worksLoading ? (
              <LoadingSpinner />
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={`${thCls} w-10`}>#</th>
                    <th className={thCls}>Obyekt</th>
                    <th className={thCls}>Ish turi nomi</th>
                    <th className={`${thCls} text-right`}>Jami summa</th>
                    <th className={`${thCls} text-right`}>Olingan summa</th>
                    <th className={`${thCls} text-right`}>Qolgan summa</th>
                    <th className={thCls}>Izoh</th>
                  </tr>
                </thead>
                <tbody>
                  {works.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-16 text-center text-gray-400 text-sm"
                      >
                        Ma'lumot mavjud emas
                      </td>
                    </tr>
                  ) : (
                    works.map((w, i) => (
                      <tr
                        key={w.id}
                        onClick={() => openTxDialog(w)}
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <td className={`${tdCls} text-gray-400 text-center`}>
                          {i + 1}
                        </td>
                        <td className={`${tdCls} text-gray-900 font-medium`}>
                          {w.building}
                          {w.buildingSection ? ` - ${w.buildingSection}` : ""}
                        </td>
                        <td className={`${tdCls} text-gray-700`}>
                          {w.workType}
                        </td>
                        <td
                          className={`${tdCls} text-right font-medium text-gray-900`}
                        >
                          {(w.total || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td
                          className={`${tdCls} text-right font-medium text-green-600`}
                        >
                          {(w.prePayment || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td
                          className={`${tdCls} text-right font-medium text-orange-500`}
                        >
                          {(w.rest || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td
                          className={`${tdCls} text-gray-500 text-xs max-w-[160px] truncate`}
                        >
                          {w.comment || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </>
        )}

        {/* INSTRUMENTS TAB */}
        {activeTab === "instruments" && (
          <>
            {instrLoading ? (
              <LoadingSpinner />
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={`${thCls} w-10`}>#</th>
                    <th className={thCls}>Obyekt</th>
                    <th className={thCls}>Ish turi nomi</th>
                    <th className={thCls}>Sana</th>
                    <th className={thCls}>Instrument nomi</th>
                    <th className={`${thCls} text-right`}>Miqdori</th>
                    <th className={`${thCls} text-right`}>Narxi</th>
                    <th className={`${thCls} text-right`}>Umumiy summa</th>
                  </tr>
                </thead>
                <tbody>
                  {instruments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-16 text-center text-gray-400 text-sm"
                      >
                        Ma'lumot mavjud emas
                      </td>
                    </tr>
                  ) : (
                    instruments.map((ins, i) => (
                      <tr
                        key={i}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className={`${tdCls} text-gray-400 text-center`}>
                          {i + 1}
                        </td>
                        <td className={`${tdCls} text-gray-900 font-medium`}>
                          {ins.building}
                          {ins.buildingSection
                            ? ` - ${ins.buildingSection}`
                            : ""}
                        </td>
                        <td className={`${tdCls} text-gray-700`}>
                          {ins.workType}
                        </td>
                        <td className={`${tdCls} text-gray-600`}>
                          {ins.createdAt
                            ? new Date(ins.createdAt).toLocaleDateString(
                                "uz-UZ",
                              )
                            : "—"}
                        </td>
                        <td className={`${tdCls} text-gray-700`}>{ins.name}</td>
                        <td className={`${tdCls} text-right text-gray-900`}>
                          {ins.amount}
                        </td>
                        <td className={`${tdCls} text-right text-gray-900`}>
                          {(ins.price ?? 0).toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td
                          className={`${tdCls} text-right font-semibold text-gray-900`}
                        >
                          {(ins.total ?? 0).toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      {/* ── MODALS ──────────────────────────────────────── */}
      <ChiefCreateModal
        isEditing
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        modalData={modalData}
        onModalDataChange={setModalData}
        buildingOptions={buildingOptions}
        onCreate={handleEditSubmit}
        onClose={() => setEditModalOpen(false)}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title={`"${displayName}" birgadirni o'chirish`}
        description="Bu amalni ortga qaytarib bo'lmaydi. Birgadirni o'chirishni tasdiqlaysizmi?"
        confirmText="Tasdiqlash"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* ── TRANSACTIONS DIALOG ───────────────────────────── */}
      {txDialog.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={closeTxDialog}
        >
          {/* overlay */}
          <div className="absolute inset-0 bg-black/50" />

          {/* panel */}
          <div
            className="relative z-10 bg-white text-gray-900 rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 flex flex-col max-h-[70vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 flex-shrink-0">
              <h3 className="text-base font-semibold text-gray-900">
                {txDialog.workType} — To'lovlar
              </h3>
              <button
                onClick={closeTxDialog}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X size={14} className="text-gray-600" />
              </button>
            </div>

            {/* content */}
            <div className="p-6 overflow-y-auto">
              {txDialog.loading ? (
                <div className="py-10 flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
                </div>
              ) : txDialog.transactions.length === 0 ? (
                <p className="text-center text-gray-400 py-10 text-sm">
                  To'lovlar mavjud emas
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white shadow-[0_1px_0_0_#f3f4f6]">
                    <tr>
                      <th className="pb-2 pt-1 text-left text-xs font-semibold text-gray-500 uppercase">
                        Sana
                      </th>
                      <th className="pb-2 pt-1 text-left text-xs font-semibold text-gray-500 uppercase">
                        Pul miqdori
                      </th>
                      <th className="pb-2 pt-1 text-left text-xs font-semibold text-gray-500 uppercase pl-6">
                        Izoh
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {txDialog.transactions.map((tx) => (
                      <tr key={tx.id} className="border-b border-gray-100">
                        <td className="py-2.5 text-gray-700">
                          {new Date(tx.createdAt).toLocaleDateString("uz-UZ")}
                        </td>
                        <td className="py-2.5 text-left font-semibold text-gray-900">
                          {tx.amount.toLocaleString("en-US", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td className="py-2.5 pl-6 text-gray-500">
                          {tx.comment || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const LoadingSpinner = () => (
  <div className="w-full py-20 flex items-center justify-center">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
  </div>
);

const StatCard = ({
  icon,
  bg,
  container,
  label,
  value,
  valueColor,
}: {
  icon: React.ReactNode;
  bg: string;
  container: string;
  label: string;
  value: string;
  valueColor: string;
}) => (
  <div
    className={`flex items-center gap-2 ${container} border rounded-lg px-3 py-1.5`}
  >
    <div
      className={`flex items-center justify-center w-7 h-7 rounded-md ${bg}`}
    >
      {icon}
    </div>
    <div className="flex flex-col leading-tight">
      <span className="text-[10px] text-gray-500 font-medium">{label}</span>
      <span className={`text-sm font-bold ${valueColor}`}>{value}</span>
    </div>
  </div>
);

export default ChiefDetailPage;
