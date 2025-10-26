import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar, File, Plus, Search } from "lucide-react";

const FinancePage = () => {
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <File className="w-5 h-5 text-blue-600" />
          Finance Management
        </h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Yangi qo‘shish
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 dark:bg-gray-900 p-5 rounded-xl border grid grid-cols-1 md:grid-cols-10 gap-4 items-center">
        {/* Search */}
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input type="search" placeholder="Search..." className="w-full" />
        </div>

        {/* Date pickers */}
        <div className="col-span-2 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-500" />
          <Input type="date" className="w-full" />
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-500" />
          <Input type="date" className="w-full" />
        </div>

        {/* Selects */}
        <Select defaultValue="all">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Teglar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barchasi</SelectItem>
            <SelectItem value="income">Daromad</SelectItem>
            <SelectItem value="expense">Xarajat</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="all">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Pul turi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barchasi</SelectItem>
            <SelectItem value="usd">USD</SelectItem>
            <SelectItem value="uzs">UZS</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="all">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Obyekt" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barchasi</SelectItem>
            <SelectItem value="park">New Park</SelectItem>
            <SelectItem value="mall">Mega Mall</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="all">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Mas’ul" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barchasi</SelectItem>
            <SelectItem value="ali">Ali</SelectItem>
            <SelectItem value="sardor">Sardor</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="all">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barchasi</SelectItem>
            <SelectItem value="paid">To‘langan</SelectItem>
            <SelectItem value="pending">Kutilmoqda</SelectItem>
            <SelectItem value="cancelled">Bekor qilingan</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default FinancePage;
