/**
 * Resurslar sahifasi: URL ?tab= orqali bitta tab tanlanadi (material | instrument | technique).
 * Har bir tab lazy yuklanadi; tanlangan bitta komponent (Materials, Instruments, Technologies) render qilinadi.
 */
import { lazy, Suspense, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useResourcesTab } from "../hooks/useResourcesTab";
import { ResourcesPageLoadingState } from "./ResourcesPageLoadingState";
import { cn } from "@/lib/utils";

const Materials = lazy(() =>
  import("../pages/materials/components/Materials")
);
const Instruments = lazy(() =>
  import("../pages/instruments/components/Instruments")
);
const Technologies = lazy(() =>
  import("../pages/technologies/components/Technologies")
);

const ResourcesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const buildingId = searchParams.get("buildingId");
  const { user } = useAuthStore();
  const isPTO = user?.roles?.includes("PTO");
  const { tab } = useResourcesTab();

  const tabQuery = useMemo(
    () => (buildingId ? `&buildingId=${buildingId}` : ""),
    [buildingId],
  );

  const content = useMemo(() => {
    switch (tab) {
      case "material":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Materials />
          </Suspense>
        );
      case "instrument":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Instruments />
          </Suspense>
        );
      case "technique":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Technologies />
          </Suspense>
        );
      default:
        return null;
    }
  }, [tab]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {isPTO && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-gray-200 bg-white">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              onClick={() =>
                buildingId
                  ? navigate(`/objects/${buildingId}`)
                  : navigate(-1)
              }
            >
              <ArrowLeft className="size-4" />
              Орқага
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                tab === "material" && "bg-gray-100 border-gray-300 font-medium",
              )}
              asChild
            >
              <Link to={`/resources?tab=material${tabQuery}`}>
                Материаллар
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                tab === "instrument" &&
                  "bg-gray-100 border-gray-300 font-medium",
              )}
              asChild
            >
              <Link to={`/resources?tab=instrument${tabQuery}`}>
                Асбоблар
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                tab === "technique" &&
                  "bg-gray-100 border-gray-300 font-medium",
              )}
              asChild
            >
              <Link to={`/resources?tab=technique${tabQuery}`}>
                Техника
              </Link>
            </Button>
          </div>
        </div>
      )}
      {content}
    </div>
  );
};

export default ResourcesPage;
