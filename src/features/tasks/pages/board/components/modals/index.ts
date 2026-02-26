/**
 * Board modallari – бир жойда экспорт.
 * Импорт: import { WorkModal, CreateWorkModal, RequestMoneyModal } from "@/features/tasks/pages/board/components/modals";
 * Ёки: import { WorkModal, CreateWorkModal } from "./modals";
 */

export { WorkModal } from "./WorkModal";
export type { WorkModalMode, WorkModalPermissions, WorkModalProps } from "./WorkModal";

export { CreateWorkModal } from "./create-work";

export { RequestMoneyModal } from "./request-money";
export type { RequestMoneyModalProps } from "./request-money";

export { MoveToProgressModal } from "./created-in-progress";

export { WarehousemanBoardModal } from "./warehouseman";

export { EditWorkOrderModal, EditWorkOrderModalHeader } from "./edit-work-order";
export type { EditWorkOrderModalHeaderProps } from "./edit-work-order";

export { ViewCreatedWorkModal } from "./view-created-work";

export { ReturnResourceDialog } from "./ReturnResourceDialog";
