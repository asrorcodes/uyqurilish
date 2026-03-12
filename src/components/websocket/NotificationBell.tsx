import { memo } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useNavigate } from "react-router-dom";
import { useNotificationBell } from "./hooks";
import { markNotificationRead } from "./api";

export const NotificationBell = memo(function NotificationBell() {
  const { unreadCount, notifications, status, markAllRead } =
    useNotificationBell();
  const navigate = useNavigate();

  const hasError = status === "error";

  return (
    <Popover>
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
                const idForPatch =
                  sourceId != null && Number.isFinite(sourceId)
                    ? sourceId
                    : typeof (n.raw as any)?.id === "number"
                      ? (n.raw as any).id
                      : Number(n.id);

                const handleClick = () => {
                  if (Number.isFinite(idForPatch)) {
                    markNotificationRead(idForPatch).catch(() => {});
                  }

                  if (!url) return;

                  if (url.startsWith("/tasks/board/created-work") && sourceId) {
                    navigate("/tasks/board", {
                      state: {
                        openCreatedFromNotificationId: sourceId,
                      },
                    });
                    return;
                  }

                  if (url.startsWith("/tasks/board/movetoprogress") && sourceId) {
                    navigate("/tasks/board", {
                      state: {
                        openEditFromNotificationId: sourceId,
                      },
                    });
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

                  navigate(url);
                };

                return (
                  <li
                    key={`${n.id}-${index}`}
                    className="px-3 py-2 text-sm space-y-1 cursor-pointer hover:bg-gray-50"
                    onClick={handleClick}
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

