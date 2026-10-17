import React, { useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { useAuthStore } from "../../store/useAuthStore";
import {
  Edit3,
  Plus,
  BarChart3,
  Users,
  Eye,
  Check,
  X,
  Bell,
  Video,
  Quote,
  HelpCircle,
  FileText,
  RotateCcw
} from "lucide-react";

export default function GoogleSitesLiveToolbar({
  onOpenAddBlock,
  onOpenDashboardTab
}) {
  const { isLiveEditMode, setIsLiveEditMode, isSaveSuccess, resetSiteData } = useAppStore();
  const { currentUser } = useAuthStore();
  const [isPreviewingAsStudent, setIsPreviewingAsStudent] = useState(false);

  if (!isLiveEditMode) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-[#0F2942]/95 backdrop-blur-md text-white px-4 py-2.5 rounded-full shadow-2xl border border-amber-400/50 animate-in slide-in-from-bottom-5 duration-300 max-w-[95vw] overflow-x-auto">
      
      {/* Huy hiệu chế độ Real-time */}
      <div className="flex items-center gap-1.5 pr-2 border-r border-white/20 whitespace-nowrap">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
        <span className="text-xs font-black tracking-wide uppercase text-amber-300">
          Chỉnh Sửa Google Sites
        </span>
      </div>

      {/* Nút Thêm Khối Component Mới */}
      <button
        onClick={onOpenAddBlock}
        className="px-3 py-1.5 rounded-full bg-[#8B1A1A] hover:bg-[#a32222] text-white text-xs font-bold flex items-center gap-1.5 shadow transition whitespace-nowrap"
      >
        <Plus className="w-4 h-4" />
        <span>+ Thêm Khối Mới</span>
      </button>

      {/* Nút Thống Kê LMS */}
      <button
        onClick={() => onOpenDashboardTab("analytics")}
        className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
      >
        <BarChart3 className="w-3.5 h-3.5 text-blue-300" />
        <span>Thống Kê</span>
      </button>

      {/* Nút Quản Lý User */}
      <button
        onClick={() => onOpenDashboardTab("users")}
        className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
      >
        <Users className="w-3.5 h-3.5 text-purple-300" />
        <span>Quản Lý Users</span>
      </button>

      {/* Trạng thái Tự động lưu */}
      <div className="hidden lg:flex items-center gap-1 text-[11px] text-green-300 px-2 font-medium whitespace-nowrap">
        <Check className="w-3 h-3 text-green-400" />
        <span>Tự động lưu</span>
      </div>

      {/* Nút Thoát Chế Độ Sửa */}
      <button
        onClick={() => setIsLiveEditMode(false)}
        className="p-1.5 rounded-full bg-white/10 hover:bg-red-600 text-white/80 hover:text-white transition ml-1"
        title="Thoát chế độ chỉnh sửa"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

