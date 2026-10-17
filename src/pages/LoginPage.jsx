import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import DaiVietLogo from "../components/common/DaiVietLogo";
import {
  Lock,
  User,
  GraduationCap,
  Shield,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function LoginPage() {
  const { login, register, authLoading, authError } = useAuthStore();
  const [activeTab, setActiveTab] = useState("login"); // 'login' | 'register'
  const [role, setRole] = useState("student"); // 'student' | 'teacher' | 'admin'

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Register
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [regPass, setRegPass] = useState("");
  const [className, setClassName] = useState("11A1");
  const [subject, setSubject] = useState("Lịch sử");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const res = await login({ identifier, password, expectedRole: role });
    if (res.success) {
      setSuccessMsg(`Chào mừng ${res.user.name} đăng nhập thành công!`);
      setTimeout(() => {
        window.location.href = "/";
      }, 800);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const res = await register({
      name,
      username: username || email.split("@")[0],
      email,
      password: regPass,
      role,
      className: role === "student" ? className : "Khối 11",
      subject: role === "teacher" ? subject : "Học sinh"
    });

    if (res.success) {
      setSuccessMsg(`Đăng ký thành công! Đang chuyển hướng...`);
      setTimeout(() => {
        window.location.href = "/";
      }, 900);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3E8] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-stone-200">
        <div className="bg-[#8B1A1A] p-6 text-white text-center">
          <div className="w-16 h-16 mx-auto bg-white p-1 rounded-xl shadow-md mb-3 flex items-center justify-center overflow-hidden">
            <DaiVietLogo className="w-full h-full" />
          </div>
          <h1 className="font-serif text-xl font-bold tracking-wide">ĐẠI VIỆT DUY TÂN</h1>
          <p className="text-xs text-amber-200 mt-1">Cổng Đăng Nhập & Đăng Ký Hệ Thống Học Liệu</p>
        </div>

        <div className="flex border-b border-stone-200 bg-stone-50 text-xs font-bold">
          <button
            onClick={() => setActiveTab("login")}
            className={`flex-1 py-3 text-center transition border-b-2 ${
              activeTab === "login"
                ? "border-[#8B1A1A] text-[#8B1A1A] bg-white"
                : "border-transparent text-gray-500"
            }`}
          >
            Đăng Nhập
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`flex-1 py-3 text-center transition border-b-2 ${
              activeTab === "register"
                ? "border-[#8B1A1A] text-[#8B1A1A] bg-white"
                : "border-transparent text-gray-500"
            }`}
          >
            Đăng Ký Mới
          </button>
        </div>

        <div className="p-6">
          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-green-50 text-green-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {(errorMsg || authError) && !successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{errorMsg || authError}</span>
            </div>
          )}

          {activeTab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                  Tư cách đăng nhập:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("student")}
                    className={`py-2 text-xs font-bold rounded-lg border ${
                      role === "student" ? "bg-[#0F2942] text-white" : "bg-stone-50 text-gray-700"
                    }`}
                  >
                    Học sinh
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("teacher")}
                    className={`py-2 text-xs font-bold rounded-lg border ${
                      role === "teacher" ? "bg-[#8B1A1A] text-white" : "bg-stone-50 text-gray-700"
                    }`}
                  >
                    Giáo viên
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    className={`py-2 text-xs font-bold rounded-lg border ${
                      role === "admin" ? "bg-purple-900 text-white" : "bg-stone-50 text-gray-700"
                    }`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Email hoặc Tên đăng nhập
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nhập tên đăng nhập..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white font-montserrat font-bold text-xs uppercase tracking-wider transition shadow"
              >
                {authLoading ? "Đang xác thực..." : "Đăng Nhập"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Mật khẩu *</label>
                <input
                  type="password"
                  required
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white font-montserrat font-bold text-xs uppercase tracking-wider transition shadow mt-2"
              >
                {authLoading ? "Đang xử lý..." : "Đăng Ký Tài Khoản"}
              </button>
            </form>
          )}

          <div className="mt-4 pt-4 border-t border-stone-200 text-center">
            <a href="/" className="text-xs text-[#0F2942] font-bold hover:underline">
              ← Quay về Trang Chủ Học Liệu
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

