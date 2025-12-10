import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Currency, Measurements, Tags, Warehouses } from "./index";

const SettingsPage = () => {
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as "currency" | "measurements" | "tags" | "warehouses" | null;
  const [activeTab, setActiveTab] = useState<
    "currency" | "measurements" | "tags" | "warehouses"
  >(tabFromUrl || "currency");

  // URL o'zgarganda state'ni yangilash
  useEffect(() => {
    if (tabFromUrl && ['currency', 'measurements', 'tags', 'warehouses'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  return (
    <div className="p-2 bg-white">
      {/* Dynamic content */}
      <div className="rounded-lg shadow-sm">
        {activeTab === "currency" && <Currency />}
        {activeTab === "measurements" && <Measurements />}
        {activeTab === "tags" && <Tags />}
        {activeTab === "warehouses" && <Warehouses />}
      </div>
    </div>
  );
};

export default SettingsPage;
