import { Link } from "react-router-dom";
import {
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
} from "lucide-react";

export const WorksNavigation = () => {
  return (
    <div className="w-fit ms-4 mt-4 bg-white rounded-lg shadow-sm border p-2">
      <div className="flex space-x-4 rounded-md w-fit">
        <button className="flex items-center gap-2 py-1 px-5 text-white font-bold bg-blue-600 rounded-md">
          <ClipboardList size={18} />
          Ишлар
        </button>

        <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
          <Link
            to={"/tasks/work-plan"}
            className="flex items-center font-bold"
          >
            <CalendarCheck size={18} />
            Ишлар режаси
          </Link>
        </button>

        <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
          <Link
            to={"/tasks/work-types"}
            className="flex items-center font-bold"
          >
            <ListChecks size={18} />
            Иш турлари рўйхати
          </Link>
        </button>

        <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
          <Link
            to={"/tasks/work-categories"}
            className="flex items-center font-bold"
          >
            <Building2 size={18} />
            Иш бўлимлари
          </Link>
        </button>
      </div>
    </div>
  );
};

