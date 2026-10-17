import React, { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { useAuthStore } from "../store/useAuthStore";
import DaiVietLogo from "../components/common/DaiVietLogo";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  BookOpen,
  Send,
  HelpCircle,
  FileText
} from "lucide-react";

export default function StudentLearningPage({ reformId, onBack }) {
  const { siteData, addStudentLog } = useAppStore();
  const { currentUser } = useAuthStore();

  const reform = (siteData?.reformsList || []).find((r) => r && r.id === reformId) || (siteData?.reformsList && siteData?.reformsList[0]) || {
    id: reformId || "ho-quy-ly",
    title: "Chuyên Đề Lịch Sử",
    period: "Thế kỷ ...",
    summary: "",
    imageUrl: "/images/ho-quy-ly.jpg",
    sections: []
  };

  const [activeTab, setActiveTab] = useState(0);
  const [confidence, setConfidence] = useState("medium");
  const [question, setQuestion] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const statusMap = {
      high: "Đã nắm ý chính",
      medium: "Còn mơ hồ",
      low: "Cần giảng lại"
    };

    await addStudentLog({
      studentName: currentUser?.name || "Học sinh",
      className: currentUser?.className || "11A1",
      reformId: reform.id,
      reformTitle: reform.title,
      timeSpent: "05 phút",
      status: statusMap[confidence],
      confidence,
      question: question.trim()
    });

    setIsSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F3E8] text-[#0F2942] flex flex-col font-sans">
      {/* Header */}
      <header className="bg-[#8B1A1A] text-white shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-bold hover:bg-white/10 px-3 py-1.5 rounded-lg transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Trang Chủ</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white p-0.5 rounded overflow-hidden">
              <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
            </div>
            <span className="font-serif font-bold text-sm">{siteData.projectTitle}</span>
          </div>

          <div className="text-xs font-semibold text-amber-200">
            {currentUser ? `${currentUser.name} (${currentUser.className})` : "Chưa đăng nhập"}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8 flex-1 w-full space-y-6">
        {/* Banner nhân vật */}
        <div className="bg-white rounded-2xl shadow-md border border-stone-200 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 h-64 md:h-auto bg-[#0F2942] relative">
            <img
              src={reform.imageUrl}
              alt={reform.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = "/images/ho-quy-ly.jpg";
              }}
            />
            <span className="absolute top-3 left-3 bg-[#8B1A1A] text-white text-xs font-bold px-3 py-1 rounded-full shadow">
              {reform.period}
            </span>
          </div>

          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A] block mb-1">
              Chủ Đề 5 • Lịch Sử 11
            </span>
            <h1 className="font-montserrat font-black text-2xl sm:text-3xl text-[#0F2942] uppercase mb-3">
              {reform.title}
            </h1>
            <p className="text-sm sm:text-base text-gray-700 leading-relaxed mb-4">
              {reform.summary}
            </p>
          </div>
        </div>

        {/* Nội dung bài học */}
        {reform.sections && reform.sections.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="flex border-b border-stone-200 bg-stone-50 overflow-x-auto text-xs font-bold">
              {reform.sections.map((sec, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveTab(idx)}
                  className={`px-5 py-3.5 border-b-2 whitespace-nowrap transition ${
                    activeTab === idx
                      ? "border-[#8B1A1A] text-[#8B1A1A] bg-white font-extrabold"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {sec.title}
                </button>
              ))}
            </div>

            <div className="p-6 sm:p-8 text-sm text-gray-800 leading-relaxed">
              <h3 className="font-montserrat font-bold text-lg text-[#8B1A1A] uppercase mb-3">
                {reform.sections[activeTab]?.title}
              </h3>
              <p className="text-justify leading-loose">
                {reform.sections[activeTab]?.content}
              </p>
            </div>
          </div>
        )}

        {/* Form gửi câu hỏi thắc mắc cho giáo viên */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200">
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle className="w-5 h-5 text-[#8B1A1A]" />
            <h3 className="font-montserrat font-bold text-base text-[#0F2942] uppercase">
              Tương Tác Học Liệu: Đánh Giá & Gửi Thắc Mắc Đến Giáo Viên
            </h3>
          </div>

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-2">
                  1. Mức độ tự tin về kiến thức chuyên đề này:
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setConfidence("high")}
                    className={`py-2 rounded-lg border transition ${
                      confidence === "high"
                        ? "bg-green-700 text-white border-green-700 shadow"
                        : "bg-stone-50 text-gray-700 border-stone-300"
                    }`}
                  >
                    🟢 Đã nắm ý chính
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfidence("medium")}
                    className={`py-2 rounded-lg border transition ${
                      confidence === "medium"
                        ? "bg-amber-600 text-white border-amber-600 shadow"
                        : "bg-stone-50 text-gray-700 border-stone-300"
                    }`}
                  >
                    🟡 Còn mơ hồ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfidence("low")}
                    className={`py-2 rounded-lg border transition ${
                      confidence === "low"
                        ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow"
                        : "bg-stone-50 text-gray-700 border-stone-300"
                    }`}
                  >
                    🔴 Cần giảng lại
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  2. Câu hỏi thắc mắc của em gửi thầy cô:
                </label>
                <textarea
                  rows="3"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Nhập câu hỏi hoặc phần em chưa hiểu rõ..."
                  className="w-full p-3 rounded-lg border border-gray-300 text-xs sm:text-sm focus:outline-none focus:border-[#8B1A1A]"
                  required
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi Về Bảng Phân Tích Của Giáo Viên</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto" />
              <p className="text-sm font-bold text-green-900">
                Câu hỏi của em đã được gửi thành công đến Giáo viên!
              </p>
              <p className="text-xs text-green-700">
                Thầy cô sẽ đọc và hỗ trợ em giải đáp trong tiết học trực tiếp.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

