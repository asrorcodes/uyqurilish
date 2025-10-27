import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function ReportsPage() {
  // Statistika ma'lumotlari
  const statsData = [
    {
      title: "Jami sarflangan",
      value: "2,847,500,000",
      subtitle: "UZS",
      color: "bg-blue-500",
      percent: "+12.5%",
    },
    {
      title: "Mavjud zaxira",
      value: "1,234,800,000",
      subtitle: "UZS",
      color: "bg-gray-500",
      percent: "-3.2%",
    },
    {
      title: "Kerakli miqdor",
      value: "890,300,000",
      subtitle: "UZS",
      color: "bg-purple-500",
      percent: "+8.7%",
    },
    {
      title: "Jami harakatlar",
      value: "145",
      subtitle: "ta harakat",
      color: "bg-green-500",
      percent: "+15.3%",
    },
  ];

  // Material sarfi dinamikasi (Bar Chart)
  const materialDynamicsData = [
    { month: "Yan", ishlatilgan: 420000, qolgan: 180000 },
    { month: "Fev", ishlatilgan: 350000, qolgan: 160000 },
    { month: "Mar", ishlatilgan: 500000, qolgan: 150000 },
    { month: "Apr", ishlatilgan: 450000, qolgan: 130000 },
    { month: "May", ishlatilgan: 600000, qolgan: 120000 },
    { month: "Iyn", ishlatilgan: 520000, qolgan: 140000 },
  ];

  // Zaxira taqsimoti (Pie Chart)
  const stockDistributionData = [
    { name: "Ishlatilgan", value: 65, color: "#000000" },
    { name: "Mavjud", value: 35, color: "#9CA3AF" },
  ];

  // Obyektlar bo'yicha material sarfi (Horizontal Bar)
  const objectMaterialData = [
    { name: "Mega Planet", value: 85 },
    { name: "TECHSOFT", value: 72 },
    { name: "Anor plaza", value: 58 },
    { name: "newport", value: 45 },
    { name: "Tashkent City", value: 92 },
  ];

  // Materiallar jadvali uchun ma'lumotlar
  const materialTableData = [
    { name: "Sement M500", unit: "tonna", quantity: 125, amount: "312,500,000 UZS" },
    { name: "Gʻisht qizil", unit: "ming dona", quantity: 45, amount: "36,385,000 UZS" },
    { name: "Qum oq", unit: "m³", quantity: 380, amount: "68,400,000 UZS" },
    { name: "Armatura 12mm", unit: "tonna", quantity: 28, amount: "196,000,000 UZS" },
    { name: "Sement M400", unit: "tonna", quantity: 97, amount: "195,750,000 UZS" },
  ];

  return (
    <div className="w-full h-full flex flex-col p-6 space-y-6 overflow-auto">
      {/* Sarlavha */}
      <div>
        <h1 className="text-3xl font-bold">Hisobotlar</h1>
        <p className="text-gray-500 mt-1">Umumiy statistika va ma'lumotlar</p>
      </div>

      {/* Statistika kartochkalari */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsData.map((stat, index) => (
          <Card key={index} className="overflow-hidden">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-2">
                <div className="text-xs text-gray-500">{stat.title}</div>
                <Badge
                  variant="secondary"
                  className={`text-xs ${
                    stat.percent.startsWith("+")
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {stat.percent}
                </Badge>
              </div>
              <div className="text-2xl font-bold mb-1">{stat.value}</div>
              <div className="text-xs text-gray-500">{stat.subtitle}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Material sarfi dinamikasi - Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Material sarfi dinamikasi</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={materialDynamicsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="ishlatilgan" fill="#000000" radius={[4, 4, 0, 0]} />
                <Bar dataKey="qolgan" fill="#9CA3AF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Zaxira taqsimoti - Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Zaxira taqsimoti</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stockDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {stockDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-black"></div>
                <span className="text-sm text-gray-600">
                  Ishlatilgan (65%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                <span className="text-sm text-gray-600">Mavjud (35%)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Obyektlar bo'yicha material sarfi - Horizontal Bar */}
      <Card>
        <CardHeader>
          <CardTitle>Obyektlar bo'yicha material sarfi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {objectMaterialData.map((item, index) => (
              <div key={index} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-gray-600">{item.value}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gray-400 h-2 rounded-full transition-all"
                    style={{ width: `${item.value}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Materiallar jadvali */}
      <Card>
        <CardHeader>
          <CardTitle>Eng ko'p ishlatiladigan materiallar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4 font-semibold">Material nomi</th>
                  <th className="text-left py-3 px-4 font-semibold">O'lchov</th>
                  <th className="text-left py-3 px-4 font-semibold">Miqdor</th>
                  <th className="text-left py-3 px-4 font-semibold">Summa</th>
                </tr>
              </thead>
              <tbody>
                {materialTableData.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{item.name}</td>
                    <td className="py-3 px-4 text-gray-600">{item.unit}</td>
                    <td className="py-3 px-4 text-gray-600">{item.quantity}</td>
                    <td className="py-3 px-4 font-medium">{item.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}