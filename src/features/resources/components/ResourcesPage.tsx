import { useState } from "react";
import Materials from "../pages/materials/components/Materials";
import Instruments from "../pages/instruments/components/Instruments";

const ResourcesPage = () => {
  const [inventar, setInventar] = useState<"material" | "instrument">("material");

  return (
    <div className="p-1">
      <div className="bg-gray-300 flex justify-between items-center w-full p-1 gap-2 rounded-md">
        <button
          onClick={() => setInventar("material")}
          className={`px-6 py-2 w-full rounded-md font-medium ${
            inventar === "material" ? "bg-white shadow" : "bg-gray-200"
          }`}
        >
          Материаллар
        </button>
        <button
          onClick={() => setInventar("instrument")}
          className={`px-6 py-2 w-full rounded-md font-medium ${
            inventar === "instrument" ? "bg-white shadow" : "bg-gray-200"
          }`}
        >
          Инструментлар
        </button>
      </div>

      {inventar === "material" && <Materials />}
      {inventar === "instrument" && <Instruments />}
    </div>
  );
};

export default ResourcesPage;
