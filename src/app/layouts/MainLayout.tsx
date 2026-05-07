// src/app/layouts/MainLayout.tsx
import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { useMemo, memo, useState, useRef, useEffect, useCallback } from "react";
import { Toaster } from "@/components/ui/toaster";
import {
  ArrowLeft,
  ArrowRight,
  LogOut,
  MessageCircle,
  Package,
  Paperclip,
  Send,
  X,
} from "lucide-react";
import { useBoardHeader } from "@/features/tasks/pages/board/context/BoardHeaderContext";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useAppToast } from "@/components/common/toast";
import { showRequisitionSuccessToast } from "@/components/common/requisition-success-toast-content";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import {
  getSelectionsResources,
  type SelectionsResourceItem,
} from "@/features/tasks/pages/board/api/boardApi";
import { api } from "@/shared/lib/axios";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useWebSocketNotifications } from "@/components/websocket/hooks";
import { NotificationBell } from "@/components/websocket/NotificationBell";

// Sahifa nomlarini URL bilan bog'lab olamiz
const pageTitles: Record<string, string> = {
  "/": "Бош саҳифа",
  "/dashboard": "Бош саҳифа",
  "/organizations": "Ташкилотлар",
  "/admins": "Админлар",
  "/tariffs": "Тарифлар",
  "/employees": "Ходимлар",
  "/chiefs": "Бригадирлар",
  "/objects": "Объектлар",
  "/tasks/board": "Ишлар доскаси",
  "/resource-board": "Ресурс борд",
  "/request-money": "Пул сўровлари",
  "/request-money?type=WORK_ORDER": "Иш учун пул сўровлари",
  "/request-money?type=COUNTER_PARTY": "Контрагентлар учун пул сўровлари",
  "/tasks/work-plan": "Смета",
  "/tasks/work-types": "Иш турлари рўйхати",
  "/tasks/works": "Ишлар",
  "/tasks/work-categories": "Иш бўлимлари",
  "/resources": "Ресурслар ",
  "/resources?tab=material": "Материаллар",
  "/resources?tab=instrument": "Асбоблар",
  "/resources?tab=technique": "Техника",
  "/finance": "Кирим-чиқим",
  "/permissions": "Рухсатлар",
  "/reports": "Хисоботлар",
  "/contractors": "Контрагентлар",
  "/settings": "Созламалар",
  "/settings?tab=currency": "Пул турлари",
  "/settings?tab=measurements": "Бирликлар",
  "/settings?tab=tags": "Теглар",
  "/settings?tab=warehouses": "Омборхоналар",
  "/accountants": "Ишчилар",
  "/inventory-history": "Инвентар тарихи",
};

export interface ChatMessage {
  who: string;
  message: string;
  date: string;
  image?: File | null;
}

const MainLayout = memo(function MainLayout() {
  const { user, logout } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isForeman = user?.roles?.includes("FOREMAN");
  const isAdmin = user?.roles?.includes("ADMIN");
  const isPTO = user?.roles?.includes("PTO");
  const location = useLocation();
  const [showPtoLogoutDialog, setShowPtoLogoutDialog] = useState(false);
  const { state, toggleSidebar } = useSidebar();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [sidebarWidth, setSidebarWidth] = useState(0);
  const [chatVisibility, setChatVisibility] = useState(false);
  const boardHeader = useBoardHeader();
  const isBoardPage = location.pathname === "/tasks/board";
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      who: "dev",
      message:
        "Саломалайкум! Қўллаб-қувватлаш хизматига хуш келибсиз. Сизга қандай ёрдам бера оламиз?",
      date: Date.now().toString(),
    },
  ]);
  const [userMessage, setUserMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // WAREHOUSEMAN: Resurs so'rash (Жараёнда tanlangan ishlar) — modal ochilganda API chaqiriladi
  const [resourceRequestOpen, setResourceRequestOpen] = useState(false);
  const [requestItems, setRequestItems] = useState<
    Array<{
      id?: number;
      resourceTypeId?: number;
      materialType?: string;
      name?: string;
      code?: string;
      unit?: string;
      planAmount?: number;
      usedAmount?: number;
      planRestAmount?: number;
    }>
  >([]);
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestSource, setRequestSource] = useState<string>("");
  const [requestNote, setRequestNote] = useState("");
  const [requestDate, setRequestDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSubmitLoading, setRequestSubmitLoading] = useState(false);
  const [requestItemsLoading, setRequestItemsLoading] = useState(false);
  const [buildingFromBoard, setBuildingFromBoard] = useState<{
    id: number;
    name: string;
  } | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const toast = useAppToast();
  const { toast: toastWithNode } = useToast();

  // Barcha rollar uchun global WebSocket notification'larni ishga tushirish
  useWebSocketNotifications();

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // URL bo'yicha title aniqlaymiz (pathname + search params)
  const pageTitle = useMemo(() => {
    // Avval to'liq URL (pathname + search) ni tekshiramiz
    const fullUrl = location.pathname + location.search;
    if (pageTitles[fullUrl]) {
      return pageTitles[fullUrl];
    }
    // Agar to'liq URL topilmasa, faqat pathname ni tekshiramiz
    return pageTitles[location.pathname] || "BuildPro ERP";
  }, [location.pathname, location.search]);

  useEffect(() => {
    const el = sidebarRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (!sidebarRef.current) return;
      setSidebarWidth(sidebarRef.current.offsetWidth);
    };

    // Birinchi mount
    updateWidth();

    // Agar collapsable bo‘lsa va o‘zgarishlar bo‘lsa
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);

    return () => observer.disconnect();
  }, [state]);

  const formatTimeHHMM = (timestamp: string | number): string => {
    const date = new Date(Number(timestamp));

    const hh = date.getHours().toString().padStart(2, "0");
    const mm = date.getMinutes().toString().padStart(2, "0");

    return `${hh}:${mm}`;
  };

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        uploadImageDirectly(file);
        e.target.value = "";
      }
    },
    [user?.username, location.pathname, userMessage, toast],
  );

  const uploadImageDirectly = async (file: File) => {
    const formData = new FormData();
    formData.append("chat_id", "-1003639120915");
    formData.append("message_thread_id", "4");
    formData.append("photo", file);
    formData.append(
      "caption",
      `1.Telefon raqami: ${user?.username}\n2.Organizatsiya: ${
        user?.organizationName || ""
      }\n3.Bo'lim nomi: ${location.pathname}\n4.Habar matni: ${
        userMessage.trim() || "Расм"
      }`,
    );
    formData.append("parse_mode", "HTML");

    const url = `https://api.telegram.org/bot7978023711:AAHk2mBpnQ_Ngmyk8wnkA3QbdGgB1zD-IDg/sendPhoto`;

    try {
      const res = await fetch(url, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        toast.success("Муваффақиятли", "Расм юборилди");
        const newMessage = {
          who: "user",
          message: userMessage.trim(),
          date: Date.now().toString(),
          image: file,
        } as ChatMessage;

        const newMessage2 = {
          who: "dev",
          message: "Рахмат! Расмингиз қабул қилинди.",
          date: Date.now().toString(),
        } as ChatMessage;

        setMessages((prev) => [...prev, newMessage, newMessage2]);
      } else {
        toast.error("Хатолик", "Расмни юбориб бўлмади");
      }
    } catch (error) {
      toast.error("Хатолик", "Расмни юбориб бўлмади");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const text = [
      `1.Телефон рақами: ${user?.username}`,
      `2.Организация номи: ${user?.organizationName || ""}`,
      `3.Бўлим номи: ${location.pathname}`,
      `4.Хабар матни: ${userMessage.trim()}`,
    ].join("\n");

    const url = `https://api.telegram.org/bot7978023711:AAHk2mBpnQ_Ngmyk8wnkA3QbdGgB1zD-IDg/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: -1003639120915,
        message_thread_id: 4,
        text,
        parse_mode: "HTML",
      }),
    });

    if (res.ok) {
      toast.success("Муваффақиятли", "Хабар юборилди");
      const newMessage = {
        who: "user",
        message: userMessage.trim(),
        date: Date.now().toString(),
      } as ChatMessage;

      const newMessage2 = {
        who: "dev",
        message:
          "Рахмат! Сизнинг хабарингиз қабул қилинди. Тез орада жавоб берамиз.",
        date: Date.now().toString(),
      } as ChatMessage;

      setMessages((prev) => [...prev, newMessage, newMessage2]);
      setUserMessage("");
    } else {
      toast.error("Хатолик", "Хабаригизни юбориб бўлмади");
    }
  };

  const isObjectsPage = location.pathname.includes("/objects");
  const isChiefsDetailPage = location.pathname.includes("/chiefs/");
  const isContractorsPage = location.pathname.includes("/contractors/");

  // Barqaror dependency — array reference o‘rniga string (cheksiz loop oldini olish)
  const idsForResourceRequest =
    boardHeader?.selectedWorkIdsForResourceRequest ?? [];
  const idsKey =
    resourceRequestOpen && idsForResourceRequest.length > 0
      ? idsForResourceRequest.join(",")
      : "";

  // Modal ochilganda GET .../selections/resources?workOrderIds=...
  useEffect(() => {
    if (!resourceRequestOpen || !idsKey) {
      if (!resourceRequestOpen) {
        setRequestItems([]);
        setRequestQty({});
        setBuildingFromBoard(null);
      }
      return;
    }
    const ids = idsKey.split(",").map(Number).filter(Boolean);
    let cancelled = false;
    setRequestItemsLoading(true);
    setRequestError(null);
    getSelectionsResources(ids)
      .then((res) => {
        if (cancelled) return;
        const list = res.data ?? [];
        const planRest = (row: SelectionsResourceItem) =>
          Math.max(
            0,
            (row.planAmount ?? 0) - (row.usedAmount ?? 0) - (row.amount ?? 0),
          );
        const items = list.map((row) => ({
          id: row.resourceTypeId,
          resourceTypeId: row.resourceTypeId,
          materialType: row.materialType,
          name: row.materialType,
          code: row.code,
          unit: row.unit,
          planAmount: row.planAmount,
          usedAmount: row.usedAmount,
          planRestAmount: planRest(row),
        }));
        const qty: Record<number, number> = {};
        list.forEach((row) => {
          qty[row.resourceTypeId] = planRest(row) || 0;
        });
        setRequestItems(items);
        setRequestQty(qty);
        setRequestDate(new Date().toISOString().split("T")[0]);
        const other = res.metadata?.other;
        if (other) {
          setBuildingFromBoard({ id: other.id, name: other.name });
          setRequestSource(String(other.id));
        } else {
          setBuildingFromBoard(null);
          setRequestSource("");
        }
      })
      .catch((e: any) => {
        if (!cancelled) {
          setRequestError(
            e?.response?.data?.message ||
              e?.message ||
              "Ресурслар юклашда хатолик",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setRequestItemsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resourceRequestOpen, idsKey]);

  const handleResourceRequestSubmit = useCallback(async () => {
    try {
      setRequestSubmitLoading(true);
      setRequestError(null);
      const items = requestItems
        .map((item) => {
          const key = Number(item.id ?? item.resourceTypeId ?? 0);
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
          return amount > 0 && resourceTypeId
            ? { resourceTypeId, amount }
            : null;
        })
        .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

      if (items.length === 0) {
        setRequestError("Кам та 1 та ресурс учун миқдор киритинг");
        setRequestSubmitLoading(false);
        return;
      }

      const res = await api.post<{ data?: number }>("/requisitions", {
        type: "REQUEST_MATERIAL",
        sub: {
          sourceId: Number(requestSource) || 0,
          date: requestDate || undefined,
          comment: requestNote ?? "",
          items,
        },
        path: "/resource-board/requests",
      });
      const rawId =
        res.data?.data ?? (typeof res.data === "number" ? res.data : undefined);
      const requisitionId = typeof rawId === "number" ? rawId : null;
      showRequisitionSuccessToast(toastWithNode, requisitionId);
      setResourceRequestOpen(false);
      // WAREHOUSEMAN: Resurs so'rashдан кейин чекбокс танловларини тозалаш
      if (isWarehouseman && boardHeader?.setClearSelectionToken) {
        boardHeader.setClearSelectionToken(Date.now());
      }
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
    } catch (e: any) {
      setRequestError(
        e?.response?.data?.message || e?.message || "Юборишда хатолик",
      );
    } finally {
      setRequestSubmitLoading(false);
    }
  }, [
    requestItems,
    requestQty,
    requestSource,
    requestDate,
    requestNote,
    toastWithNode,
  ]);

  const handleResourceRequestClose = useCallback((open: boolean) => {
    setResourceRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
      setRequestError(null);
    }
  }, []);

  const handleResourceRequestQtyChange = useCallback(
    (key: number, value: number) => {
      setRequestQty((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resourceRequestBuildingOptions = useMemo(
    () =>
      buildingFromBoard
        ? [
            {
              id: buildingFromBoard.id,
              name: buildingFromBoard.name,
              value: String(buildingFromBoard.id),
            },
          ]
        : [],
    [buildingFromBoard?.id, buildingFromBoard?.name],
  );

  return (
    <div className="w-full h-screen flex overflow-hidden">
      {/* Sidebar — PTO roli uchun yashirin */}
      {!isPTO && <AppSidebar ref={sidebarRef} />}

      {/* Asosiy kontent qismi */}
      <div
        className="relative flex min-h-0 flex-1 flex-col"
        style={{ width: isPTO ? "100%" : `calc(100% - ${sidebarWidth}px)` }}
      >
        {!isPTO && (
          <button
            onClick={toggleSidebar}
            className="absolute left-0 top-6 -translate-y-1/2 -translate-x-1/2
             w-5 h-5 flex items-center justify-center bg-white dark:bg-gray-800
             rounded-full shadow border z-50"
          >
            {state === "expanded" ? (
              <ArrowLeft className="size-4" />
            ) : (
              <ArrowRight className="size-4" />
            )}
          </button>
        )}
        {/* Header */}
        {!isObjectsPage && !isChiefsDetailPage && !isContractorsPage && (
          <header className="relative flex items-center gap-2 px-4 py-1 bg-white dark:bg-gray-950">
            {/* Sarlavha */}
            <div className="flex items-center gap-4 flex-1">
              <h1 className="text-xl font-semibold">{pageTitle}</h1>
            </div>
            <NotificationBell />

            {/* PTO: sidebar yo'q — headerda notification bell va chiqish tugmasi */}
            {isPTO && (
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                  onClick={() => setShowPtoLogoutDialog(true)}
                >
                  <LogOut className="size-4" />
                  Чиқиш
                </Button>
              </div>
            )}

            {/* Board page selection actions */}
            {isBoardPage && boardHeader && boardHeader.selectedCount > 0 && (
              <div className="flex items-center gap-3 ml-auto">
                <span className="text-sm text-gray-700">
                  <span className="font-semibold">
                    {boardHeader.selectedCount}
                  </span>{" "}
                  та иш танланган
                </span>
                <div className="flex items-center gap-2">
                  {/* CREATED (Жараёнда): WAREHOUSEMAN — faqat Resurs so'rash; boshqalar — Arxivlash */}
                  {boardHeader.selectedStatus === "CREATED" && (
                    <>
                      {isWarehouseman &&
                        boardHeader.selectedWorkIdsForResourceRequest?.length >
                          0 && (
                          <Button
                            size="sm"
                            className="bg-orange-500 hover:bg-orange-600 text-white"
                            onClick={() => setResourceRequestOpen(true)}
                          >
                            <Package className="w-4 h-4 mr-2" />
                            Ресурс сўраш (
                            {
                              boardHeader.selectedWorkIdsForResourceRequest
                                .length
                            }
                            )
                          </Button>
                        )}
                      {!isWarehouseman && boardHeader.onArchive && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-300"
                          onClick={boardHeader.onArchive}
                        >
                          📦 Архивлаш
                        </Button>
                      )}
                      {boardHeader.onAnalytics && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-300"
                          onClick={boardHeader.onAnalytics}
                        >
                          📊 Аналитика
                        </Button>
                      )}
                    </>
                  )}

                  {/* IN_PROGRESS (Кутилмоқда): WAREHOUSEMAN — faqat Yakunlash; boshqalar — Pul so'rash, Yakunlash */}
                  {boardHeader.selectedStatus === "IN_PROGRESS" && (
                    <>
                      {isAdmin &&
                        boardHeader.selectedWorkIdsForResourceRequest?.length >
                          0 && (
                          <Button
                            size="sm"
                            className="bg-orange-500 hover:bg-orange-600 text-white"
                            onClick={() => setResourceRequestOpen(true)}
                          >
                            <Package className="w-4 h-4 mr-2" />
                            Ресурс сўраш (
                            {
                              boardHeader.selectedWorkIdsForResourceRequest
                                .length
                            }
                            )
                          </Button>
                        )}
                      {(!isWarehouseman ||
                        ((isForeman || isAdmin) &&
                          boardHeader.hasMixedProgressFinished)) &&
                        boardHeader.onRequestMoney && (
                          <Button
                            size="sm"
                            variant="default"
                            className="bg-[#635bff] hover:bg-[#5548d9] text-white"
                            onClick={boardHeader.onRequestMoney}
                            disabled={boardHeader.isRequestMoneyDisabled}
                            title={
                              boardHeader.isRequestMoneyDisabled
                                ? "Барча танланган ишлар 100% якунланган"
                                : undefined
                            }
                          >
                            💸 Пул сўраш
                          </Button>
                        )}
                      {boardHeader.onComplete &&
                        !boardHeader.hasMixedProgressFinished &&
                        !isForeman && (
                          <Button
                            size="sm"
                            variant="default"
                            className="bg-emerald-500 hover:bg-emerald-600 text-white"
                            onClick={boardHeader.onComplete}
                          >
                            ✓ Якунлаш
                          </Button>
                        )}
                      {boardHeader.onAnalytics && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-300"
                          onClick={boardHeader.onAnalytics}
                        >
                          📊 Аналитика
                        </Button>
                      )}
                    </>
                  )}

                  {boardHeader.selectedStatus === "FINISHED" && (
                    <>
                      {(() => {
                        const originalStatuses =
                          boardHeader.selectedFinishedOriginalStatuses ?? [];
                        const hasPending = originalStatuses.some(
                          (s) => s === "PENDING",
                        );

                        const showRequestMoney =
                          isForeman || isAdmin || !isWarehouseman;

                        const showArxiv = isForeman ? !hasPending : true;

                        return (
                          <>
                            {showRequestMoney && boardHeader.onRequestMoney && (
                              <Button
                                size="sm"
                                variant="default"
                                className="bg-[#635bff] hover:bg-[#5548d9] text-white"
                                onClick={boardHeader.onRequestMoney}
                                disabled={boardHeader.isRequestMoneyDisabled}
                                title={
                                  boardHeader.isRequestMoneyDisabled
                                    ? "Барча танланган ишлар 100% якунланган"
                                    : undefined
                                }
                              >
                                💸 Пул сўраш
                              </Button>
                            )}
                            {showArxiv && boardHeader.onArchive && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-gray-300"
                                onClick={boardHeader.onArchive}
                              >
                                📦 Архивлаш
                              </Button>
                            )}
                            {boardHeader.onAnalytics && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-gray-300"
                                onClick={boardHeader.onAnalytics}
                              >
                                📊 Аналитика
                              </Button>
                            )}
                          </>
                        );
                      })()}
                    </>
                  )}
                </div>
              </div>
            )}
          </header>
        )}

        {/* PTO: header ko'rinmasa (chiefs/contractors) — fixed chiqish tugmasi */}
        {isPTO && (isChiefsDetailPage || isContractorsPage) && (
          <div className="fixed bottom-5 left-5 z-[100]">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300 bg-white shadow"
              onClick={() => setShowPtoLogoutDialog(true)}
            >
              <LogOut className="size-4" />
              Чиқиш
            </Button>
          </div>
        )}

        {/* Sahifalar chiqadigan joy */}
        <main className="relative min-h-0 flex-1 overflow-auto bg-gray-50 dark:bg-gray-900">
          <Outlet />
          <Toaster />
        </main>

        {/* WAREHOUSEMAN / ADMIN: Resurs so'rash — faqat ochiq bo'lganda mount (setRef/ol infinite loop oldini olish) */}
        {(isWarehouseman || isAdmin) && resourceRequestOpen && (
          <ResourceRequestDialog
            open={true}
            onOpenChange={handleResourceRequestClose}
            title="Ресурс сўраш"
            description="Ҳар бир ресурс учун сўралган миқдорни киритинг."
            itemLabel="Ресурс"
            requestSource={requestSource}
            onSourceChange={setRequestSource}
            buildingOptions={resourceRequestBuildingOptions}
            hideSourceSelect={true}
            sourceLabel={buildingFromBoard?.name ?? "Объект"}
            requestItems={requestItems}
            requestQty={requestQty}
            onQtyChange={handleResourceRequestQtyChange}
            requestLoading={requestItemsLoading}
            requestError={requestError}
            requestNote={requestNote}
            onNoteChange={setRequestNote}
            requestDate={requestDate}
            onDateChange={setRequestDate}
            onSubmit={handleResourceRequestSubmit}
            submitLoading={requestSubmitLoading}
            selectedCount={requestItems.length}
          />
        )}

        {/* PTO: chiqish tasdiqlash dialogi */}
        <ConfirmDialog
          open={showPtoLogoutDialog}
          onOpenChange={setShowPtoLogoutDialog}
          onConfirm={() => {
            logout();
            setShowPtoLogoutDialog(false);
          }}
          title="Ростан чиқишни хоҳлайсизми?"
          description="Тизимдан чиқишни тасдиқлайсизми?"
          confirmText="Тасдиқлаш"
          cancelText="Бекор қилиш"
          variant="destructive"
        />

        <div className="fixed bottom-5 right-5 z-50">
          <Popover open={chatVisibility} onOpenChange={setChatVisibility}>
            <PopoverTrigger asChild>
              <button className="w-14 h-14 flex items-center justify-center rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] shadow-lg">
                {chatVisibility ? (
                  <X className="text-white" />
                ) : (
                  <MessageCircle className="text-white" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[350px] p-0 mb-2"
              side="top"
              align="end"
              sideOffset={10}
            >
              <div className="h-[500px] flex flex-col">
                <div className="h-[70px] p-4 flex items-center justify-start gap-2 rounded-tl-lg rounded-tr-lg bg-[#286bfc]">
                  <div className="w-[40px] h-[40px] flex items-center justify-center rounded-full bg-[#2259ce]">
                    <MessageCircle size={15} className="text-white" />
                  </div>
                  <div className="flex flex-col flex-1">
                    <span className="text-sm font-semibold text-white">
                      Қўллаб-қувватлаш
                    </span>
                    <span className="text-xs font-normal text-white">
                      Developer жамоаси
                    </span>
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        setChatVisibility((prev) => !prev);
                      }}
                      className="p-2 flex items-center justify-center rounded-sm hover:bg-[#2259ce] text-white hover:text-black"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col overflow-y-scroll flex-1 gap-y-2 p-3">
                  {/* {messages.map((message, index) => {
                    return (
                      <div
                        key={index}
                        className={`w-full flex items-center ${
                          message.who === 'dev'
                            ? 'justify-start'
                            : 'justify-end'
                        }`}
                      >
                        <div
                          className={`max-w-[250px] flex flex-col ${
                            message.who === 'dev'
                              ? 'bg-gray-200 text-black'
                              : 'bg-[#2563EB] text-white'
                          } rounded-lg overflow-hidden text-sm`}
                        >
                          {message.image && message.who === 'user' && (
                            <div className="w-full">
                              <img
                                src={URL.createObjectURL(message.image)}
                                alt="Uploaded"
                                className="w-full h-auto object-cover max-h-[200px]"
                              />
                            </div>
                          )}

                          <div className="p-2 flex flex-col gap-1">
                            {message.message && (
                              <span className="break-words whitespace-pre-wrap">
                                {message.message}
                              </span>
                            )}

                            <span
                              className={`text-[10px] self-end ${
                                message.who === 'dev'
                                  ? 'text-gray-600'
                                  : 'text-blue-100'
                              }`}
                            >
                              {formatTimeHHMM(message.date)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })} */}
                  {messages.map((message, index) => {
                    const hasImage = message.image && message.who === "user";
                    const hasMessage =
                      message.message && message.message.trim().length > 0;

                    return (
                      <div
                        key={index}
                        className={`w-full flex items-center ${
                          message.who === "dev"
                            ? "justify-start"
                            : "justify-end"
                        }`}
                      >
                        <div
                          className={`max-w-[250px] flex flex-col ${
                            message.who === "dev"
                              ? "bg-gray-200 text-black"
                              : "bg-[#2563EB] text-white"
                          } rounded-lg overflow-hidden text-sm`}
                        >
                          {/* Rasm */}
                          {hasImage && (
                            <div className="w-full relative">
                              <img
                                src={URL.createObjectURL(message.image!)}
                                alt="Uploaded"
                                className="w-full h-auto object-cover max-h-[200px]"
                              />
                              {/* Agar faqat rasm bo'lsa, vaqtni rasm ustiga qo'yamiz */}
                              {!hasMessage && (
                                <span className="absolute bottom-1 right-1 text-[10px] bg-black/50 text-white px-1.5 py-0.5 rounded">
                                  {formatTimeHHMM(message.date)}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Matn va vaqt (agar matn bo'lsa) */}
                          {hasMessage && (
                            <div className="p-2 flex flex-col gap-1">
                              <span className="break-words whitespace-pre-wrap">
                                {message.message}
                              </span>

                              <span
                                className={`text-[10px] self-end ${
                                  message.who === "dev"
                                    ? "text-gray-600"
                                    : "text-blue-100"
                                }`}
                              >
                                {formatTimeHHMM(message.date)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                <div className="h-[100px] border-t rounded-br-lg rounded-bl-lg p-3">
                  <form onSubmit={handleSubmit}>
                    <div className="flex items-end gap-2">
                      <Textarea
                        value={userMessage}
                        placeholder="Хабар ёзинг..."
                        onChange={(e) => setUserMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e as any);
                          }
                        }}
                        className="w-full flex-1 resize-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none"
                      />

                      <div className="flex flex-col justify-between items-center gap-y-4">
                        <div
                          onClick={() =>
                            document.getElementById("image-upload")?.click()
                          }
                          className="p-2 border hover:bg-gray-200 rounded-lg cursor-pointer"
                        >
                          <Paperclip size={15} />
                        </div>
                        <input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <button
                          type="submit"
                          disabled={userMessage.trim().length === 0}
                          className="p-2 flex items-center justify-center rounded-sm bg-[#2563EB] disabled:bg-[#2564ebb6] disabled:cursor-not-allowed"
                        >
                          <Send size={15} className="text-white" />
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
});

export default function MainLayoutWrapper() {
  return (
    <SidebarProvider>
      <MainLayout />
    </SidebarProvider>
  );
}
