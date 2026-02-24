import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Edit, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import {
  getHistory,
  chiefDelete,
  chiefUpdate,
  getOneChief,
} from "../api/chiefApi";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useRoles } from "../hooks/useChiefs";
import type {
  HistoryItem,
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
} from "../types";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { ChiefCreateModal } from "./ChiefCreateModal";

const ChiefDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useAppToast();

  const chiefId = id ? parseInt(id) : null;
  const instrumentsRef = useRef<HTMLDivElement>(null);

  const locationState = location.state as {
    fullName?: string;
    job?: string;
    phoneNumber?: string;
  } | null;

  const [data, setData] = useState<HistoryItem | null>(null);
  const [chiefItem, setChiefItem] = useState<ChiefItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  const scrollToInstruments = useCallback(() => {
    instrumentsRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const { buildings } = useUserBuildings();
  const { chiefRole } = useRoles();

  const buildingOptions = buildings.map((b) => ({
    label: b.name,
    value: String(b.id),
  }));

  useEffect(() => {
    const load = async () => {
      if (!chiefId) {
        setError("ID topilmadi");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await getHistory(chiefId);
        setData(res);
      } catch (err: any) {
        setError(err?.message || "Ma'lumotni yuklashda xatolik");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [chiefId]);

  const fmt = useCallback(
    (num: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "UZS",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(num),
    [],
  );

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
        phoneNumber: chief?.phoneNumber ?? locationState?.phoneNumber ?? "",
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
      toast.error("Xatolik", "Ma'lumotni yuklashda xatolik");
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
        salary: chiefItem?.salary ?? modalData.salary,
        moneyTypeId: chiefItem?.moneyTypeId ?? modalData.moneyTypeId,
        jobTitle: modalData.jobTitle,
        roles: chiefItem?.roles ?? modalData.roles ?? [],
        comment: modalData.comment ?? "",
        status: modalData.status,
      };
      await chiefUpdate(chiefId, updateData);
      toast.success("Muvaffaqiyatli", "Birgadir yangilandi");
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
        "Xatolik",
        err?.response?.data?.message || "Yangilashda xatolik",
      );
    }
  }, [chiefId, chiefItem, modalData, toast, navigate]);

  const handleDelete = async () => {
    if (!chiefId) return;
    try {
      await chiefDelete(chiefId);
      toast.success("Muvaffaqiyatli", "Birgadir o'chirildi");
      navigate("/chiefs");
    } catch (err: any) {
      toast.error(
        "Xatolik",
        err?.response?.data?.message || "O'chirishda xatolik",
      );
    }
  };

  const totalWork =
    data?.prePayments?.reduce((s, p) => s + (p.made ?? 0), 0) ?? 0;
  const totalAvans =
    data?.prePayments?.reduce((s, p) => s + (p.made ?? 0), 0) ?? 0;
  const totalRemaining = totalWork - totalAvans;
  const totalInstruments =
    data?.instruments?.reduce((s, i) => s + (i.total ?? 0), 0) ?? 0;

  if (loading) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-500">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error || "Ma'lumot topilmadi"}</p>
          <Button onClick={() => navigate("/chiefs")} className="mt-4">
            Orqaga
          </Button>
        </div>
      </div>
    );
  }

  const displayName = locationState?.fullName ?? "";
  const displayJob = locationState?.job ?? "";
  const displayPhone = locationState?.phoneNumber ?? "";

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-y-auto mb-[80px]">
      <div className="flex-shrink-0 border-b bg-white px-6 py-1">
        <div className="flex items-end justify-between gap-6">
          <button
            onClick={() => navigate(-1)}
            title="Orqaga"
            className="flex-shrink-0 w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-400 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="flex-shrink-0">
            <h2 className="text-lg font-bold text-gray-900 leading-tight">
              {displayName}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {displayJob}
              {displayPhone ? ` · ${displayPhone}` : ""}
            </p>
          </div>

          <div className="flex items-center flex-1 gap-2 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleEditOpen}
              className="flex items-center gap-2"
            >
              <Edit size={16} />
              Tahrirlash
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
              className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 size={16} />
              O'chirish
            </Button>
          </div>

          <div className="flex items-center gap-8 justify-center">
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-0.5">Jami ish</p>
              <p className="text-base font-bold text-gray-900">
                {fmt(totalWork)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-0.5">Olingan avanslar</p>
              <p className="text-base font-bold text-green-600">
                {fmt(totalAvans)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-0.5">Qolgan pul</p>
              <p className="text-base font-bold text-orange-500">
                {fmt(totalRemaining)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-0.5">
                Instrumentlar narxi
              </p>
              <p className="text-base font-bold text-gray-700">
                {fmt(totalInstruments)}
              </p>
            </div>

            <button
              onClick={scrollToInstruments}
              title="Instrumentlarga o'tish"
              className="flex-shrink-0 w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-colors"
            >
              <Wrench size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 px-6 py-1 space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            Ishlar ro'yxati
          </h2>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-10">
                    #
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Obyekt
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Ish turi nomi
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Jami summa
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Olgan summa
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Qolgan summa
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Izoh
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.prePayments && data.prePayments.length > 0 ? (
                  data.prePayments.map((payment, index) => (
                    <tr
                      key={index}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-1 text-gray-400">{index + 1}</td>
                      <td className="px-4 py-1 text-gray-900 font-medium">
                        {payment.workType}
                      </td>
                      <td className="px-4 py-1 text-gray-700">
                        {payment.workType}
                      </td>
                      <td className="px-4 py-1 text-right text-gray-900 font-medium">
                        {fmt(payment.made ?? 0)}
                      </td>
                      <td className="px-4 py-1 text-right text-green-600 font-medium">
                        {fmt(payment.made ?? 0)}
                      </td>
                      <td className="px-4 py-1 text-right text-orange-500 font-medium">
                        {fmt(0)}
                      </td>
                      <td className="px-4 py-1 text-gray-500">
                        {payment.comment || "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-gray-400 text-sm"
                    >
                      Ma'lumot mavjud emas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div ref={instrumentsRef}>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            Instrumentlar
          </h2>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-10">
                    #
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Ish turi nomi
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Sana
                  </th>
                  <th className="px-4 py-1 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Instrument nomi
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Miqdori
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Narxi
                  </th>
                  <th className="px-4 py-1 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Umumiy summa
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.instruments && data.instruments.length > 0 ? (
                  data.instruments.map((instrument, index) => (
                    <tr
                      key={index}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-1 text-gray-400">{index + 1}</td>
                      <td className="px-4 py-1 text-gray-900 font-medium">
                        {instrument.workType}
                      </td>
                      <td className="px-4 py-1 text-gray-600">
                        {instrument.date}
                      </td>
                      <td className="px-4 py-1 text-gray-700">
                        {instrument.name}
                      </td>
                      <td className="px-4 py-1 text-right text-gray-900">
                        {instrument.amount}
                      </td>
                      <td className="px-4 py-1 text-right text-gray-900">
                        {fmt(instrument.unitPrice ?? 0)}
                      </td>
                      <td className="px-4 py-1 text-right font-semibold text-gray-900">
                        {fmt(instrument.total ?? 0)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-gray-400 text-sm"
                    >
                      Ma'lumot mavjud emas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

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
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default ChiefDetailPage;
