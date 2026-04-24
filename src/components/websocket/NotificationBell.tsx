import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Bell, BellOff, CheckSquare, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLocation, useNavigate } from "react-router-dom";
import { useNotificationBell } from "./hooks";
import { getNotifications, markNotificationRead } from "./api";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export const NotificationBell = memo(function NotificationBell() {
  const { unreadCount, notifications, status, markAllRead, markRead } =
    useNotificationBell();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [tab, setTab] = useState<"unread" | "history">("unread");
  const queryClient = useQueryClient();

  const hasError = status === "error";

  const HISTORY_PAGE_SIZE = 20;

  const historyQuery = useInfiniteQuery({
    queryKey: ["notifications", "history"],
    initialPageParam: 0,
    enabled: popoverOpen && tab === "history",
    queryFn: ({ pageParam }) =>
      getNotifications({ page: pageParam, size: HISTORY_PAGE_SIZE }),
    getNextPageParam: (lastPage) => {
      const nextPage = (lastPage?.metadata?.page ?? 0) + 1;
      const total = lastPage?.metadata?.total ?? 0;
      const size = lastPage?.metadata?.size ?? HISTORY_PAGE_SIZE;
      const loaded = nextPage * size;
      return loaded < total ? nextPage : undefined;
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const historyItems = useMemo(() => {
    return historyQuery.data?.pages.flatMap((p) => p.data ?? []) ?? [];
  }, [historyQuery.data]);

  const markAsRead = useCallback(
    async (id: number | string) => {
      const numericId = Number(id);
      if (!Number.isFinite(numericId)) return;

      try {
        await markNotificationRead(numericId);
      } catch {
        // backend xato bersa ham lokal UI ni yangilaymiz
      }

      // WS list (unread) dan olib tashlash
      markRead(String(numericId));

      // History listda read=true qilib qo'yish
      queryClient.setQueryData(["notifications", "history"], (old: any) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            data: (page.data ?? []).map((n: any) =>
              n.id === numericId ? { ...n, read: true } : n,
            ),
          })),
        };
      });
    },
    [markRead, queryClient],
  );

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log("[WS] bell state", {
        unreadCount,
        notificationsCount: notifications.length,
        status,
      });
    }
  }, [unreadCount, notifications.length, status]);

  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full hover:bg-gray-100"
        >
          {hasError ? (
            <BellOff className="w-5 h-5 text-red-500" />
          ) : (
            <Bell className="w-5 h-5 text-gray-700" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white min-w-[18px]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-3 py-2 border-b bg-gray-50">
          <div className="flex items-center gap-2">
            {/* <span className="text-sm font-semibold text-gray-800">
              Билдиришномалар
            </span> */}
            <div className="flex items-center gap-1 rounded-md border bg-white p-0.5">
              <button
                type="button"
                onClick={() => setTab("unread")}
                className={`px-2 py-1 text-xs rounded ${
                  tab === "unread"
                    ? "bg-[#635bff] text-white"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                Янги
              </button>
              <button
                type="button"
                onClick={() => setTab("history")}
                className={`px-2 py-1 text-xs rounded ${
                  tab === "history"
                    ? "bg-[#635bff] text-white"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                Тарих
              </button>
            </div>
          </div>

          {tab === "unread" && unreadCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                await markAllRead();
                // History cache dagi barcha notificationlarni read: true qilish
                queryClient.setQueryData(
                  ["notifications", "history"],
                  (old: any) => {
                    if (!old?.pages) return old;
                    return {
                      ...old,
                      pages: old.pages.map((page: any) => ({
                        ...page,
                        data: (page.data ?? []).map((n: any) => ({
                          ...n,
                          read: true,
                        })),
                      })),
                    };
                  },
                );
                // History tabni yangilash uchun qayta yuklash
                void queryClient.invalidateQueries({
                  queryKey: ["notifications", "history"],
                });
              }}
              className="text-xs text-blue-600 hover:underline"
            >
              Ҳаммаси ўқилган
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {tab === "unread" ? (
            notifications.length === 0 ? (
              <div className="px-3 py-4 text-sm text-gray-500 text-center">
                Билдиришномалар йўқ
              </div>
            ) : (
              <ul className="divide-y">
                {notifications.map((n, index) => {
                  const url = n.url || (n.raw as any)?.url;
                  const sourceId = (n.raw as any)?.sourceId as
                    | number
                    | undefined;

                  // PTO: obyekt kontekstidagi bildirishnoma uchun buildingId:
                  // 1) URL query (?buildingId=)
                  // 2) /objects/:id path
                  // 3) oxirgi board filter (localStorage["board-filters"].buildingIds[0])
                  let currentBuildingId: string | null = null;
                  try {
                    const search = new URLSearchParams(location.search);
                    const fromQuery = search.get("buildingId");
                    if (fromQuery) {
                      currentBuildingId = fromQuery;
                    } else {
                      // App subpathda bo'lsa ham (masalan, /erp/objects/123) ishlashi uchun
                      const match = location.pathname.match(/\/objects\/(\d+)/);
                      if (match) {
                        currentBuildingId = match[1] ?? null;
                      } else if (typeof window !== "undefined") {
                        const stored =
                          window.localStorage.getItem("board-filters");
                        if (stored) {
                          const parsed = JSON.parse(stored) as {
                            buildingIds?: string[];
                          };
                          if (
                            parsed.buildingIds &&
                            parsed.buildingIds.length > 0
                          ) {
                            currentBuildingId = parsed.buildingIds[0] ?? null;
                          }
                        }
                      }
                    }
                    // Debug: obyekt kontekstidan buildingId aniqlash
                    // eslint-disable-next-line no-console
                    console.log(
                      "[NotificationBell] resolved currentBuildingId:",
                      {
                        fromQuery,
                        pathname: location.pathname,
                        currentBuildingId,
                      },
                    );
                  } catch {
                    currentBuildingId = null;
                  }

                  // Notification'ni o'qilgan deb belgilash uchun faqat NotificationMessage.id dan foydalanamiz
                  const idForPatch = Number(n.id);

                  const handleClick = (e: React.MouseEvent) => {
                    e.preventDefault();
                    e.stopPropagation();

                    setPopoverOpen(false);

                    void markAsRead(idForPatch);

                    if (!url) return;

                    const isRestrictedRole = !user?.roles?.some((role) =>
                      ["PTO", "ADMIN", "ACCOUNTANT"].includes(role),
                    );

                    const boardState = sourceId
                      ? url.startsWith("/tasks/board/created-work")
                        ? { openCreatedFromNotificationId: sourceId }
                        : {
                            openEditFromNotificationId: sourceId,
                          }
                      : undefined;

                    const doNavigate = () => {
                      // Backend'dan kelgan buildingId (agar bo'lsa) — obyekt board'iga o'tish uchun ustuvor
                      const payloadBuildingId = (n.raw as any)?.buildingId as
                        | number
                        | string
                        | undefined;
                      const targetBuildingId =
                        payloadBuildingId != null
                          ? String(payloadBuildingId)
                          : currentBuildingId;

                      if (
                        url.startsWith("/tasks/board/created-work") &&
                        sourceId
                      ) {
                        if (targetBuildingId) {
                          // eslint-disable-next-line no-console
                          console.log(
                            "[NotificationBell] navigating to board (created-work)",
                            { targetBuildingId, sourceId, boardState },
                          );
                          if (isRestrictedRole) {
                            navigate(
                              `/tasks/board?buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          } else {
                            navigate(
                              `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          }
                        } else {
                          // eslint-disable-next-line no-console
                          console.log(
                            "[NotificationBell] navigating to /tasks/board (created-work)",
                            {
                              sourceId,
                              boardState,
                            },
                          );
                          navigate("/tasks/board", { state: boardState });
                        }
                        return;
                      }

                      if (
                        url.startsWith("/tasks/board/movetoprogress") &&
                        sourceId
                      ) {
                        if (targetBuildingId) {
                          // eslint-disable-next-line no-console
                          console.log(
                            "[NotificationBell] navigating to board (movetoprogress)",
                            { targetBuildingId, sourceId, boardState },
                          );
                          if (isRestrictedRole) {
                            navigate(
                              `/tasks/board?buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          } else {
                            navigate(
                              `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          }
                        } else {
                          navigate("/tasks/board", { state: boardState });
                        }
                        return;
                      }

                      if (
                        url.startsWith("/tasks/board/closed-work") &&
                        sourceId
                      ) {
                        if (targetBuildingId) {
                          // eslint-disable-next-line no-console
                          console.log(
                            "[NotificationBell] navigating to board (closed-work)",
                            { targetBuildingId, sourceId, boardState },
                          );
                          if (isRestrictedRole) {
                            navigate(
                              `/tasks/board?buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          } else {
                            navigate(
                              `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                              { state: boardState },
                            );
                          }
                        } else {
                          // eslint-disable-next-line no-console
                          console.log(
                            "[NotificationBell] navigating to /tasks/board (closed-work)",
                            { sourceId, boardState },
                          );
                          navigate("/tasks/board", { state: boardState });
                        }
                        return;
                      }

                      if (
                        url.startsWith(
                          "/request-money?type=WORK_ORDER/pending",
                        ) &&
                        sourceId
                      ) {
                        navigate("/request-money?type=WORK_ORDER", {
                          state: {
                            openPendingFromNotificationId: sourceId,
                          },
                        });
                        return;
                      }

                      if (
                        url.startsWith(
                          "/request-money?type=COUNTER_PARTY/pending",
                        ) &&
                        sourceId
                      ) {
                        navigate("/request-money?type=COUNTER_PARTY", {
                          state: {
                            openPendingFromNotificationId: sourceId,
                          },
                        });
                        return;
                      }

                      if (
                        url.startsWith("/resource-board/requests") &&
                        sourceId
                      ) {
                        navigate(`/resource-board?open=${sourceId}`);
                        return;
                      }

                      navigate(url);
                    };

                    requestAnimationFrame(() => {
                      doNavigate();
                    });
                  };

                  return (
                    <li
                      key={`${n.id}-${index}`}
                      role="button"
                      tabIndex={0}
                      className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-50"
                      onClick={handleClick}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleClick(e as unknown as React.MouseEvent);
                        }
                      }}
                    >
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          className="mt-0.5 text-gray-500 hover:text-gray-800"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            void markAsRead(idForPatch);
                          }}
                          aria-label="Ўқилган деб белгилаш"
                          title="Ўқилган деб белгилаш"
                        >
                          <Square className="w-4 h-4" />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          {n.message && (
                            <div className="text-gray-900 text-xs font-medium">
                              {n.message}
                            </div>
                          )}
                          {n.createdAt && (
                            <div className="text-[10px] text-gray-400">
                              {new Date(n.createdAt).toLocaleString("uz-UZ")}
                            </div>
                          )}
                        </div>
                      </div>
                      {/* {url && (
                      <div className="text-[11px] text-blue-600 break-all">
                        {url}
                      </div>
                    )} */}
                    </li>
                  );
                })}
              </ul>
            )
          ) : historyQuery.isLoading ? (
            <div className="px-3 py-4 text-sm text-gray-500 text-center">
              Юкланмоқда...
            </div>
          ) : historyItems.length === 0 ? (
            <div className="px-3 py-4 text-sm text-gray-500 text-center">
              Тарих йўқ
            </div>
          ) : (
            <div>
              <ul className="divide-y">
                {historyItems.map((n) => (
                  <li
                    key={n.id}
                    className={`px-3 py-2 text-sm hover:bg-gray-50 ${
                      n.read ? "opacity-70" : ""
                    }`}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setPopoverOpen(false);
                      void markAsRead(n.id);
                      if (n.url) navigate(n.url);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPopoverOpen(false);
                        void markAsRead(n.id);
                        if (n.url) navigate(n.url);
                      }
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        className="mt-0.5 text-gray-500 hover:text-gray-800"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          void markAsRead(n.id);
                        }}
                        aria-label="Ўқилган деб белгилаш"
                        title="Ўқилган деб белгилаш"
                      >
                        {n.read ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-gray-900 text-xs font-medium">
                          {n.message}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {new Date(n.createdAt).toLocaleString("uz-UZ")}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="p-2 border-t bg-white">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => historyQuery.fetchNextPage()}
                  disabled={
                    !historyQuery.hasNextPage || historyQuery.isFetchingNextPage
                  }
                >
                  {historyQuery.isFetchingNextPage
                    ? "Юкланмоқда..."
                    : historyQuery.hasNextPage
                      ? "Яна кўрсатиш"
                      : "Ҳаммаси кўрсатилди"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
});
