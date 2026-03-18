import { memo, useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLocation, useNavigate } from "react-router-dom";
import { useNotificationBell } from "./hooks";
import { markNotificationRead } from "./api";

export const NotificationBell = memo(function NotificationBell() {
  const { unreadCount, notifications, status, markAllRead, markRead } =
    useNotificationBell();
  const navigate = useNavigate();
  const location = useLocation();
  const [popoverOpen, setPopoverOpen] = useState(false);

  const hasError = status === "error";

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
          <span className="text-sm font-semibold text-gray-800">
            Билдиришномалар
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs text-blue-600 hover:underline"
            >
              Ҳаммаси ўқилган
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-3 py-4 text-sm text-gray-500 text-center">
              Билдиришномалар йўқ
            </div>
          ) : (
            <ul className="divide-y">
              {notifications.map((n, index) => {
                const url = n.url || (n.raw as any)?.url;
                const sourceId = (n.raw as any)?.sourceId as number | undefined;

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
                      const stored = window.localStorage.getItem("board-filters");
                      if (stored) {
                        const parsed = JSON.parse(stored) as {
                          buildingIds?: string[];
                        };
                        if (parsed.buildingIds && parsed.buildingIds.length > 0) {
                          currentBuildingId = parsed.buildingIds[0] ?? null;
                        }
                      }
                    }
                  }
                  // Debug: obyekt kontekstidan buildingId aniqlash
                  // eslint-disable-next-line no-console
                  console.log("[NotificationBell] resolved currentBuildingId:", {
                    fromQuery,
                    pathname: location.pathname,
                    currentBuildingId,
                  });
                } catch {
                  currentBuildingId = null;
                }

                // Notification'ni o'qilgan deb belgilash uchun faqat NotificationMessage.id dan foydalanamiz
                const idForPatch = Number(n.id);

                const handleClick = (e: React.MouseEvent) => {
                  e.preventDefault();
                  e.stopPropagation();

                  setPopoverOpen(false);

                  if (Number.isFinite(idForPatch)) {
                    markNotificationRead(idForPatch).catch(() => {});
                    markRead(String(idForPatch));
                  }

                  if (!url) return;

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

                    if (url.startsWith("/tasks/board/created-work") && sourceId) {
                      if (targetBuildingId) {
                        // eslint-disable-next-line no-console
                        console.log(
                          "[NotificationBell] navigating to objects board (created-work)",
                          { targetBuildingId, sourceId, boardState },
                        );
                        navigate(
                          `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                          {
                            state: boardState,
                          },
                        );
                      } else {
                        // eslint-disable-next-line no-console
                        console.log("[NotificationBell] navigating to /tasks/board (created-work)", {
                          sourceId,
                          boardState,
                        });
                        navigate("/tasks/board", { state: boardState });
                      }
                      return;
                    }

                    if (url.startsWith("/tasks/board/movetoprogress") && sourceId) {
                      if (targetBuildingId) {
                        // eslint-disable-next-line no-console
                        console.log(
                          "[NotificationBell] navigating to objects board (movetoprogress)",
                          { targetBuildingId, sourceId, boardState },
                        );
                        navigate(
                          `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                          {
                            state: boardState,
                          },
                        );
                      } else {
                        navigate("/tasks/board", { state: boardState });
                      }
                      return;
                    }

                    if (url.startsWith("/tasks/board/closed-work") && sourceId) {
                      if (targetBuildingId) {
                        // eslint-disable-next-line no-console
                        console.log(
                          "[NotificationBell] navigating to objects board (closed-work)",
                          { targetBuildingId, sourceId, boardState },
                        );
                        navigate(
                          `/objects/${targetBuildingId}?tab=board&buildingId=${targetBuildingId}`,
                          {
                            state: boardState,
                          },
                        );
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
                      url.startsWith("/request-money?type=WORK_ORDER/pending") &&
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
                      url.startsWith("/request-money?type=COUNTER_PARTY/pending") &&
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
                    className="px-3 py-2 text-sm space-y-1 cursor-pointer hover:bg-gray-50"
                    onClick={handleClick}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleClick(e as unknown as React.MouseEvent);
                      }
                    }}
                  >
                    {n.message && (
                      <div className="text-gray-900 text-xs font-medium">
                        {n.message}
                      </div>
                    )}
                    {url && (
                      <div className="text-[11px] text-blue-600 break-all">
                        {url}
                      </div>
                    )}
                    {n.createdAt && (
                      <div className="text-[10px] text-gray-400">
                        {new Date(n.createdAt).toLocaleString("uz-UZ")}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
});

