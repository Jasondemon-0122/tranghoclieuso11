import React, { useState, useRef, useEffect } from "react";
import { useAuthStore } from "../../store/useAuthStore";
import { useAppStore } from "../../store/useAppStore";
import {
  User,
  LogOut,
  Layers,
  BarChart3,
  Users,
  Shield,
  BookOpen,
  GraduationCap,
  ChevronDown,
  Sparkles,
  Edit3,
  Check,
  UserCheck
} from "lucide-react";

export default function UserAvatarMenu({ onOpenAuth, onOpenDashboardTab }) {
  const { currentUser, users, logout } = useAuthStore();
  const { isLiveEditMode, setIsLiveEditMode, studentLogs } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const pendingTeachersCount = users?.filter((u) => u.role === "teacher" && u.status === "pending_approval").length || 0;

  // Đóng menu khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!currentUser) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => onOpenAuth("login")}
          className="px-3.5 py-1.5 rounded-lg bg-white text-[#8B1A1A] hover:bg-amber-50 text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Đăng nhập</span>
        </button>
        <button
          onClick={() => onOpenAuth("register")}
          className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-black/25 border border-white/30 text-white hover:bg-black/40 text-xs font-bold items-center gap-1 transition"
        >
          <span>Đăng ký</span>
        </button>
      </div>
    );
  }

  const isStaff = currentUser.role === "teacher" || currentUser.role === "admin";

  const getRoleBadge = () => {
    if (currentUser.role === "admin") {
      return {
        label: "Quản Trị Viên",
        bg: "bg-purple-100 text-purple-900 border-purple-200",
        ring: "ring-purple-400",
        icon: Shield
      };
    }
    if (currentUser.role === "teacher") {
      return {
        label: "Giáo Viên",
        bg: "bg-amber-100 text-[#8B1A1A] border-amber-200",
        ring: "ring-amber-400",
        icon: BookOpen
      };
    }
    return {
      label: `Học Sinh (${currentUser.className || "11A1"})`,
      bg: "bg-emerald-100 text-emerald-900 border-emerald-200",
      ring: "ring-emerald-400",
      icon: GraduationCap
    };
  };

  const roleInfo = getRoleBadge();
  const RoleIcon = roleInfo.icon;

  return (
    <div className="relative" ref={menuRef}>
      {/* Nút Avatar tròn tinh gọn trên Header - Không làm tràn banner */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 p-1 rounded-full hover:bg-white/10 transition group focus:outline-none"
        title={`${currentUser.name} (${roleInfo.label})`}
        aria-expanded={isOpen}
      >
        <div className="relative">
          <img
            src={currentUser.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.username}`}
            alt={currentUser.name}
            className={`w-9 h-9 rounded-full object-cover bg-white p-0.5 shadow-sm ring-2 ${roleInfo.ring} transition-transform group-hover:scale-105`}
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0F2942] text-white flex items-center justify-center text-[9px] border border-white shadow">
            <RoleIcon className="w-2.5 h-2.5" />
          </span>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 text-white/80 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Menu sổ xuống khi click Avatar */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 py-3 z-50 text-stone-800 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header Thông tin User */}
          <div className="px-4 pb-3 border-b border-stone-200 flex items-center gap-3">
            <img
              src={currentUser.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.username}`}
              alt={currentUser.name}
              className={`w-12 h-12 rounded-full object-cover bg-stone-100 p-0.5 ring-2 ${roleInfo.ring} shadow`}
            />
            <div className="flex-1 min-w-0">
              <strong className="text-sm font-bold text-[#0F2942] block truncate" title={currentUser.name}>
                {currentUser.name}
              </strong>
              <span className="text-xs text-gray-500 block truncate font-mono">
                {currentUser.email || `@${currentUser.username}`}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border mt-1 ${roleInfo.bg}`}>
                <RoleIcon className="w-2.5 h-2.5" />
                <span>{roleInfo.label}</span>
              </span>
            </div>
          </div>

          {/* Quick Switch Chế độ Chỉnh sửa Real-time (Google Sites Style) - Chỉ cho Teacher & Admin */}
          {isStaff && (
            <div className="p-3 mx-3 my-2 bg-amber-50/80 rounded-xl border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${isLiveEditMode ? "bg-[#8B1A1A] text-white" : "bg-stone-200 text-stone-600"}`}>
                  <Edit3 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#0F2942] block">Chế độ Sửa Real-time</span>
                  <span className="text-[10px] text-gray-500 block">Sửa trực tiếp trên trang</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsLiveEditMode(!isLiveEditMode);
                  setIsOpen(false);
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition flex items-center gap-1 shadow-sm ${
                  isLiveEditMode
                    ? "bg-[#8B1A1A] text-white hover:bg-[#6e1414]"
                    : "bg-white text-stone-700 border border-stone-300 hover:bg-stone-100"
                }`}
              >
                {isLiveEditMode ? (
                  <>
                    <Check className="w-3 h-3 text-green-300" />
                    <span>Đang BẬT</span>
                  </>
                ) : (
                  <span>BẬT</span>
                )}
              </button>
            </div>
          )}

          {/* Menu Actions */}
          <div className="px-2 py-1 text-xs font-semibold space-y-0.5">
            {isStaff && (
              <>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenDashboardTab("cms");
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100 text-[#0F2942] flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-[#8B1A1A]" />
                    <span>Tùy Biến Giao Diện (CMS)</span>
                  </div>
                  <span className="text-[10px] text-gray-400">Google Sites</span>
                </button>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenDashboardTab("analytics");
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100 text-[#0F2942] flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 text-blue-700" />
                    <span>Thống Kê Hiểu Bài (LMS)</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 font-bold">
                    {studentLogs.length}
                  </span>
                </button>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenDashboardTab("users");
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100 text-[#0F2942] flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-purple-700" />
                    <span>Quản Lý Giáo Viên & Học Sinh</span>
                  </div>
                  {currentUser.role === "admin" && (
                    pendingTeachersCount > 0 ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-stone-950 font-black animate-pulse shadow-xs">
                        {pendingTeachersCount} GV chờ duyệt
                      </span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-100 text-purple-800 font-bold">
                        Admin
                      </span>
                    )
                  )}
                </button>
              </>
            )}

            {!isStaff && (
              <div className="px-3 py-2 text-gray-600 bg-stone-50 rounded-lg text-[11px] leading-relaxed">
                🎓 Em đang đăng nhập với tư cách học sinh lớp <strong>{currentUser.className}</strong>. Mọi câu hỏi và đánh giá của em sẽ được gửi trực tiếp đến thầy cô.
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="my-1.5 border-t border-stone-200" />

          {/* Đăng xuất */}
          <div className="px-2">
            <button
              onClick={() => {
                logout();
                setIsLiveEditMode(false);
                setIsOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-red-700 hover:bg-red-50 text-xs font-bold flex items-center gap-2.5 transition"
            >
              <LogOut className="w-4 h-4 text-red-600" />
              <span>Đăng Xuất Tài Khoản</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

