import { Search, Filter, Settings2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUS_OPTIONS_LIST } from "./WorkStatusBadge";

interface BossItem {
  id: number;
  name: string;
}

interface BuildingItem {
  id: number;
  name: string;
}

interface WorksFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedBoss: string;
  onBossChange: (value: string) => void;
  selectedBuilding: string;
  onBuildingChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  bosses: BossItem[];
  buildings: BuildingItem[];
  onColumnSettingsClick?: () => void;
}

export const WorksFilters = ({
  search,
  onSearchChange,
  selectedBoss,
  onBossChange,
  selectedBuilding,
  onBuildingChange,
  selectedStatus,
  onStatusChange,
  bosses,
  buildings,
  onColumnSettingsClick,
}: WorksFiltersProps) => {
  return (
    <div className="px-6 py-4 border-b">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <h1 className="text-xl font-semibold">Ишлар</h1>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={18}
          />
          <Input
            placeholder="Қидириш..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Select value={selectedBoss} onValueChange={onBossChange}>
            <SelectTrigger className="w-[160px] h-9">
              <div className="flex items-center gap-1.5">
                <Filter size={14} />
                <SelectValue placeholder="Масъул шахс" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Барчаси</SelectItem>
              {bosses.length > 0 ? (
                bosses.map((boss) => (
                  <SelectItem key={boss.id} value={String(boss.id)}>
                    {boss.name}
                  </SelectItem>
                ))
              ) : (
                <div className="px-2 py-1.5 text-sm text-gray-500">
                  Маълумот йўқ
                </div>
              )}
            </SelectContent>
          </Select>

          <Select value={selectedBuilding} onValueChange={onBuildingChange}>
            <SelectTrigger className="w-[160px] h-9">
              <div className="flex items-center gap-1.5">
                <Filter size={14} />
                <SelectValue placeholder="Объект" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Барчаси</SelectItem>
              {buildings.length > 0 ? (
                buildings.map((building) => (
                  <SelectItem key={building.id} value={String(building.id)}>
                    {building.name}
                  </SelectItem>
                ))
              ) : (
                <div className="px-2 py-1.5 text-sm text-gray-500">
                  Маълумот йўқ
                </div>
              )}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={onStatusChange}>
            <SelectTrigger className="w-[160px] h-9">
              <div className="flex items-center gap-1.5">
                <Filter size={14} />
                <SelectValue placeholder="Ҳолати" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Барчаси</SelectItem>
              {STATUS_OPTIONS_LIST.length > 0 ? (
                STATUS_OPTIONS_LIST.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))
              ) : (
                <div className="px-2 py-1.5 text-sm text-gray-500">
                  Маълумот йўқ
                </div>
              )}
            </SelectContent>
          </Select>
        </div>

        {onColumnSettingsClick && (
          <div className="ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={onColumnSettingsClick}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

