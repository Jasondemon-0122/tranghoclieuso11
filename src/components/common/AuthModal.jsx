import React, { useState, useEffect, useMemo } from "react";
import { useAuthStore } from "../../store/useAuthStore";
import { useAppStore } from "../../store/useAppStore";
import {
  X,
  Lock,
  User,
  Mail,
  GraduationCap,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  BookOpen,
  School,
  Building2,
  Info
} from "lucide-react";
import {
  normalizeClassInput,
  reconcileClassAndStudent
} from "../../utils/classEnrollmentUtils";

export default function AuthModal({ isOpen, onClose, initialTab = "login", initialRole = "student", noticeMessage = "" }) {
  const { login, register, authLoading, authError } = useAuthStore();
  const { siteData, classesList } = useAppStore();

  const [activeTab, setActiveTab] = useState(
    initialTab === "register" ? "register" : "login"
  ); // 'login' | 'register'
  const [role, setRole] = useState(initialRole); // 'student' | 'teacher' | 'admin'

  // Form đăng nhập
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Form đăng ký
  const [regFullName, setRegFullName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regClass, setRegClass] = useState("11A1");
  const [regSubject, setRegSubject] = useState("Lịch sử");
  const [regTeacherCode, setRegTeacherCode] = useState("");

  // Đối chiếu trực tiếp theo thời gian thực (Live Reconciliation)
  const reconciliation = useMemo(() => {
    if (role !== "student") return null;
    return reconcileClassAndStudent(regFullName, regClass, classesList, regEmail);
  }, [role, regFullName, regClass, classesList, regEmail]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setSuccessMsg("");

    if (!identifier.trim()) {
      setLocalError("Vui lòng nhập Email hoặc Tên đăng nhập!");
      return;
    }

    const res = await login({
      identifier,
      password,
      expectedRole: role
    });

    if (res.success) {
      setSuccessMsg(`Chào mừng ${res.user.name} đã đăng nhập thành công!`);
      setTimeout(() => {
        onClose();
        setSuccessMsg("");
      }, 700);
    } else {
      setLocalError(res.message || "Đăng nhập không thành công, vui lòng thử lại!");
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setSuccessMsg("");

    if (!regFullName.trim()) {
      setLocalError("Vui lòng nhập Họ và tên!");
      return;
    }
    if (role === "student" && !regClass.trim()) {
      setLocalError("Vui lòng nhập Lớp học của bạn!");
      return;
    }
    if (!regPassword || regPassword.length < 3) {
      setLocalError("Mật khẩu phải có ít nhất 3 ký tự!");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setLocalError("Mật khẩu xác nhận không khớp!");
      return;
    }

    const res = await register({
      name: regFullName.trim(),
      username: regUsername.trim() || regEmail.split("@")[0] || regFullName.trim().toLowerCase().replace(/\s+/g, "_"),
      email: regEmail.trim(),
      password: regPassword,
      role: role,
      className: role === "student" ? regClass.trim() : "Bộ môn " + regSubject,
      subject: role === "teacher" ? regSubject : "Học sinh"
    });

    if (res.success) {
      if (res.pendingApproval) {
        setSuccessMsg(res.message);
        setActiveTab("login");
        setRole("teacher");
        setIdentifier(res.user?.email || res.user?.username || "");
        setPassword("");
        return;
      }
      setSuccessMsg(res.message || `Đăng ký thành công! Chào mừng ${res.user.name} đến với Đại Việt Duy Tân.`);
      setTimeout(() => {
        onClose();
        setSuccessMsg("");
      }, 1200);
    } else {
      setLocalError(res.message || "Đăng ký không thành công!");
    }
  };



  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden my-6 animate-scale-in">
        
        {/* Header Modal */}
        <div className="bg-[#8B1A1A] text-white p-5 flex items-center justify-between relative">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-bold tracking-wider uppercase">
                Hệ Thống Xác Thực
              </span>
              <span className="text-amber-300 text-xs font-semibold">Đại Việt Duy Tân</span>
            </div>
            <h3 className="font-montserrat font-black text-xl uppercase mt-1">
              {activeTab === "login"
                ? "Đăng Nhập Tài Khoản"
                : activeTab === "register"
                ? "Đăng Ký Tài Khoản Mới"
                : "Đăng Nhập Nhanh Trải Nghiệm"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-stone-200 bg-stone-50 text-xs font-bold">
          <button
            onClick={() => {
              setActiveTab("login");
              setLocalError("");
            }}
            className={`flex-1 py-3 text-center transition border-b-2 ${
              activeTab === "login"
                ? "border-[#8B1A1A] text-[#8B1A1A] bg-white font-extrabold"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            Đăng Nhập
          </button>
          <button
            onClick={() => {
              setActiveTab("register");
              setLocalError("");
            }}
            className={`flex-1 py-3 text-center transition border-b-2 ${
              activeTab === "register"
                ? "border-[#8B1A1A] text-[#8B1A1A] bg-white font-extrabold"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            Đăng Ký Mới
          </button>

        </div>

        <div className="p-6">
          {/* Thông báo yêu cầu đăng nhập từ nội dung khóa */}
          {noticeMessage && !successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2.5 animate-fadeIn shadow-2xs">
              <div className="p-1 rounded-full bg-amber-200 text-amber-800 shrink-0">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <span className="leading-relaxed">{noticeMessage}</span>
            </div>
          )}

          {/* Thông báo Thành công */}
          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Thông báo Lỗi */}
          {(localError || authError) && !successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{localError || authError}</span>
            </div>
          )}

          {/* ================= TAB 1: ĐĂNG NHẬP ================= */}
          {activeTab === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Chọn vai trò */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                  Bạn đăng nhập với tư cách:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("student")}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                      role === "student"
                        ? "bg-[#0F2942] text-white border-[#0F2942] shadow-sm"
                        : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Học sinh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("teacher")}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                      role === "teacher"
                        ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-sm"
                        : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Giáo viên</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                      role === "admin"
                        ? "bg-purple-900 text-white border-purple-900 shadow-sm"
                        : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Quản trị viên</span>
                  </button>
                </div>
              </div>





              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Email hoặc Tên đăng nhập
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      role === "admin"
                        ? "Email hoặc tên đăng nhập Quản trị viên"
                        : role === "teacher"
                        ? "Email hoặc tên đăng nhập Giáo viên"
                        : "Email hoặc tên đăng nhập Học sinh"
                    }
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A] focus:ring-1 focus:ring-[#8B1A1A]"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold uppercase text-gray-700">
                    Mật khẩu
                  </label>
                  
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A] focus:ring-1 focus:ring-[#8B1A1A]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white font-montserrat font-bold text-sm uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{authLoading ? "Đang xác thực..." : "Đăng Nhập Vào Hệ Thống"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => setActiveTab("register")}
                  className="font-bold text-[#8B1A1A] hover:underline"
                >
                  Đăng ký tài khoản mới ngay
                </button>
              </div>
            </form>
          )}

          {/* ================= TAB 2: ĐĂNG KÝ MỚI ================= */}
          {activeTab === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                  Đăng ký với vai trò:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("student")}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                      role === "student"
                        ? "bg-[#0F2942] text-white border-[#0F2942] shadow-sm"
                        : "bg-stone-50 text-gray-700 border-stone-200"
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Dành cho Học Sinh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("teacher")}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                      role === "teacher"
                        ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-sm"
                        : "bg-stone-50 text-gray-700 border-stone-200"
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Dành cho Giáo Viên</span>
                  </button>
                </div>
              </div>

              {/* Thông báo quy định kiểm duyệt Giáo viên */}
              {role === "teacher" && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1 animate-fadeIn shadow-xs">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    Cơ chế xét duyệt tài khoản Giáo Viên:
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Để đảm bảo an toàn học liệu và bảo mật trường học, sau khi đăng ký, tài khoản Giáo viên sẽ chuyển vào trạng thái <strong>CHỜ DUYỆT</strong>. Bạn sẽ cần <strong>Quản trị viên (Admin) xét duyệt</strong> trước khi có thể đăng nhập.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Họ và tên {role === "teacher" ? "Giáo viên" : "Học sinh"} *
                </label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder={role === "teacher" ? "VD: Cô Nguyễn Mai Lan" : "VD: Trần Bảo Nam"}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Tên đăng nhập
                  </label>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="VD: namtb"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Email liên hệ *
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="VD: nam@gmail.com"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    required
                  />
                </div>
              </div>

              {role === "student" ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase text-gray-700">
                      Lớp học của bạn *
                    </label>
                    <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/80 flex items-center gap-1 shadow-2xs">
                      <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                      Tự điền hoặc chọn gợi ý
                    </span>
                  </div>

                  <div className="relative">
                    <School className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={regClass}
                      onChange={(e) => setRegClass(e.target.value)}
                      placeholder="VD: 11A1, 10 Chuyên Sử, 12D3..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-800 placeholder:font-normal focus:outline-none focus:border-[#8B1A1A] focus:ring-2 focus:ring-[#8B1A1A]/10 transition"
                      required
                    />
                  </div>

                  {/* Danh sách chip gợi ý nhanh các lớp đang có của trường */}
                  {classesList && classesList.length > 0 && (
                    <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Gợi ý nhanh:</span>
                      {classesList.slice(0, 6).map((cls) => {
                        const isSelected =
                          regClass.trim().toUpperCase() === cls.id.toUpperCase() ||
                          regClass.trim().toLowerCase() === (cls.name || "").toLowerCase();
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => setRegClass(cls.id)}
                            className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all flex items-center gap-1 cursor-pointer ${
                              isSelected
                                ? "bg-[#0F2942] text-white border-[#0F2942] font-bold shadow-xs scale-102"
                                : "bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200 hover:border-stone-300"
                            }`}
                          >
                            <span>{cls.id}</span>
                            {cls.teacherName && cls.teacherName !== "Chưa phân công" && (
                              <span className={`text-[10px] ${isSelected ? "text-stone-300" : "text-stone-500"}`}>
                                • {cls.teacherName.replace(/^Cô\s+|^Thầy\s+/i, "")}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* THẺ ĐỐI CHIẾU THỜI GIAN THỰC (LIVE RECONCILIATION FEEDBACK) */}
                  {regClass.trim() ? (
                    <div className="pt-1">
                      {reconciliation?.status === "matched_roster" && (
                        <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 shadow-xs flex items-start gap-2.5 animate-fadeIn">
                          <div className="p-1 rounded-full bg-emerald-500 text-white shrink-0 mt-0.5 shadow-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="text-xs">
                            <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                              <span>🎉 Đã tìm thấy bạn trong danh sách lớp!</span>
                              <span className="text-[10px] bg-emerald-200 text-emerald-800 px-1.5 py-0.2 rounded font-bold">
                                Khớp GVCN
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                              Họ tên <strong>"{reconciliation.matchedStudent?.name || regFullName}"</strong> khớp với danh sách <strong>{reconciliation.matchedClass?.name || reconciliation.matchedClass?.id}</strong> do GV <strong>{reconciliation.teacherName}</strong> tải lên. Bạn sẽ được xác thực và liên kết chính thức vào lớp.
                            </p>
                          </div>
                        </div>
                      )}

                      {reconciliation?.status === "matched_class_only" && (
                        <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-200 shadow-xs flex items-start gap-2.5 animate-fadeIn">
                          <div className="p-1 rounded-full bg-blue-600 text-white shrink-0 mt-0.5 shadow-xs">
                            <Building2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="text-xs">
                            <div className="font-bold text-blue-900 flex items-center gap-1.5">
                              <span>📚 Lớp {reconciliation.matchedClass?.name || reconciliation.matchedClass?.id} đã có trên hệ thống</span>
                            </div>
                            <p className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
                              {reconciliation.teacherName && reconciliation.teacherName !== "Chưa phân công"
                                ? `Do Giáo viên ${reconciliation.teacherName} phụ trách.`
                                : "Lớp đã sẵn sàng trên hệ thống."}{" "}
                              Chưa có tên trong danh sách tải lên, hệ thống sẽ <strong>tự động thêm mới bạn vào sĩ số lớp này</strong>.
                            </p>
                          </div>
                        </div>
                      )}

                      {reconciliation?.status === "new_class" && (
                        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 shadow-xs flex items-start gap-2.5 animate-fadeIn">
                          <div className="p-1 rounded-full bg-amber-500 text-white shrink-0 mt-0.5 shadow-xs">
                            <Sparkles className="w-3.5 h-3.5" />
                          </div>
                          <div className="text-xs">
                            <div className="font-bold text-amber-950 flex items-center gap-1.5">
                              <span>✨ Hệ thống sẽ tự động tạo {reconciliation.classInfo?.displayName}</span>
                              <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded font-bold">
                                Lớp mới
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                              Lớp chưa từng có trên hệ thống. Khi bạn hoàn tất đăng ký, hệ thống sẽ <strong>tự động khởi tạo lớp và đưa bạn vào danh sách</strong> để Thầy/Cô tiếp nhận quản lý.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-500 flex items-center gap-1 pt-0.5">
                      <Info className="w-3 h-3 text-gray-400 shrink-0" />
                      Nhập tên lớp bạn đang học. Hệ thống sẽ tự động đối chiếu danh sách Thầy/Cô hoặc tạo lớp mới.
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Tổ Bộ Môn
                    </label>
                    <input
                      type="text"
                      value={regSubject}
                      onChange={(e) => setRegSubject(e.target.value)}
                      placeholder="VD: Lịch sử Khối 11"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Mã Kích Hoạt GV
                    </label>
                    <input
                      type="text"
                      value={regTeacherCode}
                      onChange={(e) => setRegTeacherCode(e.target.value)}
                      placeholder="Gợi ý: GV2026"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Mật khẩu *
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mật khẩu..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Nhập lại mật khẩu *
                  </label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Nhập lại..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 mt-2 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white font-montserrat font-bold text-sm uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{authLoading ? "Đang xử lý..." : "Hoàn Tất Đăng Ký & Vào Học Ngay"}</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center text-xs text-gray-500">
                Đã có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => setActiveTab("login")}
                  className="font-bold text-[#8B1A1A] hover:underline"
                >
                  Đăng nhập tại đây
                </button>
              </div>
            </form>
          )}

          </div>
      </div>
    </div>
  );
}

