import {
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
} from "lucide-react";
import { Link } from "react-router-dom";

const TasksPage = () => {
  return (
    <div className="p-1 ">
      <div className="bg-white rounded-lg shadow-sm border px-5 py-2">
        <h1 className="font-medium text-xl">Ишлар бўлими</h1>
        <p className="mt-1 text-gray-500">
          Ташкилотдаги барча ишлар, бўлимлар ва иш турларини бошқариш учун
          қуйидаги бўлимлардан бирини танланг.
        </p>

        <div className="flex space-x-4 mt-4  p-2 rounded-md w-fit">
          <button className="gap-2 py-3 px-5 text-gray-700">
            <Link to={"works"} className="flex items-center">
              <ClipboardList size={18} />
              Ишлар
            </Link>
          </button>

          <button className=" gap-2 py-3 px-5 text-gray-700 ">
            <Link to={"work-plan"} className="flex items-center">
              <CalendarCheck size={18} />
              Ишлар режаси
            </Link>
          </button>

          <button className="flex items-center gap-2 py-3 px-5 text-gray-700 ">
            <Link to={"work-type"} className="flex items-center">
              <ListChecks size={18} />
              Иш турлари рўйхати
            </Link>
          </button>

          <button className="flex items-center gap-2 py-3 px-5 text-gray-700 ">
            <Building2 size={18} />
            Иш бўлимлари
          </button>
        </div>
      </div>
    </div>
  );
};

export default TasksPage;
