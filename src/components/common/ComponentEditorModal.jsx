import React from "react";
import { useAppStore } from "../../store/useAppStore";
import DaiVietLogo from "./DaiVietLogo";
import {
  X,
  Plus,
  Trash2,
  Check,
  Video,
  Bell,
  Quote,
  HelpCircle,
  FileText,
  Palette,
  Image,
  BookOpen,
  Type
} from "lucide-react";

export default function ComponentEditorModal({
  isOpen,
  onClose,
  editTarget // { type: 'brand' | 'banner' | 'intro' | 'reform' | 'block', id: any }
}) {
  const {
    siteData,
    updateSiteData,
    updateReform,
    updateCustomBlock,
    addFaqItem,
    updateFaqItem,
    deleteFaqItem,
    addResourceItem,
    updateResourceItem,
    deleteResourceItem
  } = useAppStore();

  if (!isOpen || !editTarget) return null;

  const { type, id } = editTarget;

  // Tìm block hiện tại nếu đang sửa block
  const currentBlock =
    type === "block"
      ? (siteData.customBlocks || []).find((b) => b.id === id)
      : null;

  // Tìm reform hiện tại nếu đang sửa reform
  const currentReform =
    type === "reform"
      ? (siteData?.reformsList || []).find((r) => r && r.id === id)
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-stone-200 overflow-hidden my-6 animate-scale-in">
        
        {/* Header Modal */}
        <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-400 text-[#0F2942]">
              {type === "brand" && <Palette className="w-4 h-4" />}
              {type === "banner" && <Image className="w-4 h-4" />}
              {type === "intro" && <Type className="w-4 h-4" />}
              {type === "reform" && <BookOpen className="w-4 h-4" />}
              {type === "block" && currentBlock?.type === "faq" && <HelpCircle className="w-4 h-4" />}
              {type === "block" && currentBlock?.type === "resources" && <FileText className="w-4 h-4" />}
              {type === "block" && currentBlock?.type === "notice" && <Bell className="w-4 h-4" />}
              {type === "block" && currentBlock?.type === "video" && <Video className="w-4 h-4" />}
              {type === "block" && currentBlock?.type === "quote" && <Quote className="w-4 h-4" />}
            </span>
            <div>
              <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider block">
                Chỉnh Sửa Real-time (Google Sites)
              </span>
              <h3 className="font-montserrat font-bold text-base uppercase">
                {type === "brand" && "Tiêu Đề, Logo & Màu Sắc"}
                {type === "banner" && "Ảnh Bìa Thư Pháp (Hero Banner)"}
                {type === "intro" && "Khối Giới Thiệu, Phông Chữ & Màu Sắc"}
                {type === "reform" && `Chuyên Đề: ${currentReform?.title}`}
                {type === "block" && currentBlock?.type === "faq" && "Góc Tư Duy & Câu Hỏi Gợi Mở (FAQ)"}
                {type === "block" && currentBlock?.type === "resources" && "Kho Học Liệu & Tư Liệu Mở Rộng"}
                {type === "block" && currentBlock?.type === "notice" && "Khối Thông Báo & Dặn Dò"}
                {type === "block" && currentBlock?.type === "video" && "Khối Video Phim Tư Liệu"}
                {type === "block" && currentBlock?.type === "quote" && "Khối Trích Dẫn Tiền Nhân"}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung Form chỉnh sửa */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
          
          {/* ================= 1. SỬA BRAND & LOGO ================= */}
          {type === "brand" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Tên Dự Án / Website
                </label>
                <input
                  type="text"
                  value={siteData.projectTitle}
                  onChange={(e) => updateSiteData({ projectTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-serif font-bold focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Phụ đề Header
                </label>
                <input
                  type="text"
                  value={siteData.headerSubtitle || "Không Gian Học Liệu Số Lịch Sử 11"}
                  onChange={(e) => updateSiteData({ headerSubtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Đường dẫn Logo (Logo URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={siteData.logoUrl}
                    onChange={(e) => updateSiteData({ logoUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                  />
                  <button
                    type="button"
                    onClick={() => updateSiteData({ logoUrl: "/images/Logo.jpg" })}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-lg"
                  >
                    Mặc Định
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Màu Thanh Header
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: "crimson", name: "Đỏ Đô", bg: "bg-[#8B1A1A]" },
                    { id: "navy", name: "Xanh Lam", bg: "bg-[#0F2942]" },
                    { id: "gold", name: "Vàng Đồng", bg: "bg-[#8B6508]" },
                    { id: "dark", name: "Đen Cổ Điển", bg: "bg-[#1E293B]" }
                  ].map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => updateSiteData({ headerTheme: th.id })}
                      className={`p-2 rounded-lg border-2 flex flex-col items-center gap-1 transition ${
                        siteData.headerTheme === th.id
                          ? "border-amber-400 ring-2 ring-amber-400/30"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full ${th.bg}`} />
                      <span className="text-[11px] font-bold text-gray-700">{th.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. SỬA HERO BANNER ================= */}
          {type === "banner" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-xs font-bold text-gray-800">Hiển thị Khối Ảnh Bìa Này</span>
                <input
                  type="checkbox"
                  checked={siteData.showHeroBanner !== false}
                  onChange={(e) => updateSiteData({ showHeroBanner: e.target.checked })}
                  className="w-4 h-4 text-[#8B1A1A] rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Đường dẫn Ảnh Bìa (Hero Banner URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={siteData.heroBannerUrl}
                    onChange={(e) => updateSiteData({ heroBannerUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                  />
                  <button
                    type="button"
                    onClick={() => updateSiteData({ heroBannerUrl: "/images/banner-bia.jpg" })}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-lg"
                  >
                    Ảnh Thư Pháp
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Nút Cuộn Xuống (CTA Text)
                </label>
                <input
                  type="text"
                  value={siteData.heroCtaText || "Cuộn xuống phần Giới thiệu"}
                  onChange={(e) => updateSiteData({ heroCtaText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>
            </div>
          )}

          {/* ================= 3. SỬA KHỐI GIỚI THIỆU, FONT, CỠ & MÀU CHỮ ================= */}
          {type === "intro" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Tiêu đề chính kẹp 2 gạch ngang
                </label>
                <input
                  type="text"
                  value={siteData.mainHeading}
                  onChange={(e) => updateSiteData({ mainHeading: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 font-bold text-sm text-[#8B1A1A] uppercase focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              {/* Nhóm tùy chỉnh Tiêu đề: Font, Cỡ, Màu */}
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <span className="text-[11px] font-extrabold uppercase text-[#8B1A1A] block">
                  🎨 Tùy Chỉnh Tiêu Đề Chính (Heading Typography)
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Font Tiêu đề */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Font chữ:
                    </label>
                    <select
                      value={siteData.headingFont || "montserrat"}
                      onChange={(e) => updateSiteData({ headingFont: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                    >
                      <option value="montserrat">Montserrat Black</option>
                      <option value="serif">Playfair Display (Serif)</option>
                      <option value="cinzel">Cinzel (Cung đình)</option>
                      <option value="merriweather">Merriweather (Cổ điển)</option>
                      <option value="lobster">Lobster (Thư pháp)</option>
                      <option value="charm">Charm (Hoàng gia)</option>
                      <option value="sans">Be Vietnam Pro (Sans)</option>
                    </select>
                  </div>

                  {/* Cỡ chữ Tiêu đề */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Cỡ chữ:
                    </label>
                    <select
                      value={siteData.headingSize || "28px"}
                      onChange={(e) => updateSiteData({ headingSize: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                    >
                      <option value="22px">Nhỏ (22px)</option>
                      <option value="26px">Vừa (26px)</option>
                      <option value="28px">Chuẩn (28px)</option>
                      <option value="32px">Lớn (32px)</option>
                      <option value="36px">Rất lớn (36px)</option>
                      <option value="42px">Cực lớn (42px)</option>
                    </select>
                  </div>

                  {/* Màu chữ Tiêu đề */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Màu chữ:
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={siteData.headingColor || "#8B1A1A"}
                        onChange={(e) => updateSiteData({ headingColor: e.target.value })}
                        className="w-8 h-8 rounded border border-gray-300 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={siteData.headingColor || "#8B1A1A"}
                        onChange={(e) => updateSiteData({ headingColor: e.target.value })}
                        className="flex-1 px-2 py-1 rounded border border-gray-300 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Nội dung Lời chào mừng */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Nội dung Lời Chào Mừng & Giới thiệu Chuyên đề
                </label>
                <textarea
                  rows="4"
                  value={siteData.welcomeDescription}
                  onChange={(e) => updateSiteData({ welcomeDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs leading-relaxed focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              {/* Nhóm tùy chỉnh Lời chào: Font, Cỡ, Màu */}
              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <span className="text-[11px] font-extrabold uppercase text-[#0F2942] block">
                  🖋️ Tùy Chỉnh Lời Chào Mừng (Body Typography)
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Font Lời chào */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Font chữ:
                    </label>
                    <select
                      value={siteData.descFont || "lobster"}
                      onChange={(e) => updateSiteData({ descFont: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                    >
                      <option value="lobster">Lobster (Thư pháp)</option>
                      <option value="charm">Charm (Uốn lượn)</option>
                      <option value="serif">Playfair Display (Cổ điển)</option>
                      <option value="merriweather">Merriweather (Trang trọng)</option>
                      <option value="sans">Be Vietnam Pro (Dễ đọc)</option>
                    </select>
                  </div>

                  {/* Cỡ chữ Lời chào */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Cỡ chữ:
                    </label>
                    <select
                      value={siteData.descSize || "24px"}
                      onChange={(e) => updateSiteData({ descSize: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                    >
                      <option value="16px">Nhỏ (16px)</option>
                      <option value="18px">Vừa (18px)</option>
                      <option value="20px">Chuẩn (20px)</option>
                      <option value="22px">Lớn (22px)</option>
                      <option value="24px">Thư pháp chuẩn (24px)</option>
                      <option value="26px">Rất lớn (26px)</option>
                    </select>
                  </div>

                  {/* Màu chữ Lời chào */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Màu chữ:
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={siteData.descColor || "#0F2942"}
                        onChange={(e) => updateSiteData({ descColor: e.target.value })}
                        className="w-8 h-8 rounded border border-gray-300 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={siteData.descColor || "#0F2942"}
                        onChange={(e) => updateSiteData({ descColor: e.target.value })}
                        className="flex-1 px-2 py-1 rounded border border-gray-300 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Màu nền trang / khối */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Màu Nền Toàn Trang (Page Background)
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { id: "#F7F3E8", name: "Giấy Cổ" },
                    { id: "#FFFFFF", name: "Trắng Sáng" },
                    { id: "#FAF5EE", name: "Giấy Dó" },
                    { id: "#F4EFE6", name: "Kem Nhạt" }
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => updateSiteData({ pageBgColor: bg.id })}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition flex items-center gap-1.5 ${
                        siteData.pageBgColor === bg.id
                          ? "border-[#8B1A1A] ring-2 ring-[#8B1A1A]/30 bg-white"
                          : "border-stone-300 bg-stone-50"
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-stone-300" style={{ backgroundColor: bg.id }} />
                      <span>{bg.name}</span>
                    </button>
                  ))}
                  <input
                    type="color"
                    value={siteData.pageBgColor || "#F7F3E8"}
                    onChange={(e) => updateSiteData({ pageBgColor: e.target.value })}
                    className="w-8 h-8 rounded border border-gray-300 p-0.5 cursor-pointer ml-auto"
                    title="Chọn màu nền tùy ý"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================= 4. SỬA THẺ CẢI CÁCH ================= */}
          {type === "reform" && currentReform && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Tên Nhân vật / Cải cách
                  </label>
                  <input
                    type="text"
                    value={currentReform.title}
                    onChange={(e) => updateReform(currentReform.id, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-bold text-[#8B1A1A] uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Niên đại / Thế kỷ
                  </label>
                  <input
                    type="text"
                    value={currentReform.period}
                    onChange={(e) => updateReform(currentReform.id, { period: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Đường dẫn Ảnh đại diện
                </label>
                <input
                  type="text"
                  value={currentReform.imageUrl}
                  onChange={(e) => updateReform(currentReform.id, { imageUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Tóm tắt Nội dung
                </label>
                <textarea
                  rows="3"
                  value={currentReform.summary}
                  onChange={(e) => updateReform(currentReform.id, { summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">Trạng thái Bài học:</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentReform.isReady}
                    onChange={(e) => updateReform(currentReform.id, { isReady: e.target.checked })}
                    className="w-4 h-4 text-green-600 rounded"
                  />
                  <span className="text-xs font-bold text-green-700">
                    {currentReform.isReady ? "🟢 Đang mở cho học sinh" : "🔒 Khóa học liệu"}
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* ================= 5. SỬA KHỐI FAQ (GÓC TƯ DUY & CÂU HỎI GỢI MỞ) ================= */}
          {type === "block" && currentBlock?.type === "faq" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-stone-200">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tiêu đề khối</label>
                  <input
                    type="text"
                    value={currentBlock.title}
                    onChange={(e) => updateCustomBlock(currentBlock.id, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Phụ đề</label>
                  <input
                    type="text"
                    value={currentBlock.subtitle || ""}
                    onChange={(e) => updateCustomBlock(currentBlock.id, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold uppercase text-[#0F2942]">
                    Danh Sách Câu Hỏi Thảo Luận ({currentBlock.items?.length || 0})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addFaqItem(currentBlock.id, {
                        q: "Câu hỏi gợi mở mới?",
                        a: "Gợi ý trả lời cho học sinh thảo luận..."
                      })
                    }
                    className="px-3 py-1.5 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-sm transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Thêm Câu Hỏi Mới</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(currentBlock.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-stone-300 bg-stone-50 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                          Câu hỏi #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteFaqItem(currentBlock.id, idx)}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 text-xs flex items-center gap-1"
                          title="Xóa câu hỏi này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-600 mb-0.5">
                          Nội dung câu hỏi:
                        </label>
                        <input
                          type="text"
                          value={item.q}
                          onChange={(e) => updateFaqItem(currentBlock.id, idx, { q: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-600 mb-0.5">
                          Gợi ý trả lời / Giải thích:
                        </label>
                        <textarea
                          rows="2"
                          value={item.a}
                          onChange={(e) => updateFaqItem(currentBlock.id, idx, { a: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs leading-relaxed"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= 6. SỬA KHỐI KHO HỌC LIỆU & TÀI LIỆU ================= */}
          {type === "block" && currentBlock?.type === "resources" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-stone-200">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tiêu đề khối</label>
                  <input
                    type="text"
                    value={currentBlock.title}
                    onChange={(e) => updateCustomBlock(currentBlock.id, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Phụ đề</label>
                  <input
                    type="text"
                    value={currentBlock.subtitle || ""}
                    onChange={(e) => updateCustomBlock(currentBlock.id, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold uppercase text-[#0F2942]">
                    Danh Mục Tài Liệu Số Hóa ({currentBlock.links?.length || 0})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addResourceItem(currentBlock.id, {
                        name: "Tài liệu học tập mới",
                        type: "PDF",
                        url: "#",
                        tag: "Tài liệu"
                      })
                    }
                    className="px-3 py-1.5 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-sm transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Thêm Tài Liệu Mới</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(currentBlock.links || []).map((link, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-stone-300 bg-stone-50 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded">
                          Tài liệu #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteResourceItem(currentBlock.id, idx)}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 text-xs flex items-center gap-1"
                          title="Xóa tài liệu này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-600 mb-0.5">
                            Tên tài liệu:
                          </label>
                          <input
                            type="text"
                            value={link.name}
                            onChange={(e) => updateResourceItem(currentBlock.id, idx, { name: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-gray-600 mb-0.5">
                            Nhãn / Định dạng:
                          </label>
                          <input
                            type="text"
                            value={link.tag || link.type}
                            onChange={(e) => updateResourceItem(currentBlock.id, idx, { tag: e.target.value, type: e.target.value })}
                            placeholder="VD: PDF, Bản đồ số"
                            className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-600 mb-0.5">
                          Đường dẫn liên kết / Tải về (URL):
                        </label>
                        <input
                          type="text"
                          value={link.url}
                          onChange={(e) => updateResourceItem(currentBlock.id, idx, { url: e.target.value })}
                          placeholder="https://... hoặc #"
                          className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-mono"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= 7. SỬA CÁC KHỐI KHÁC (NOTICE, VIDEO, QUOTE) ================= */}
          {type === "block" && currentBlock?.type === "notice" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tiêu đề thông báo</label>
                <input
                  type="text"
                  value={currentBlock.title}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Huy hiệu</label>
                <input
                  type="text"
                  value={currentBlock.badge || "Dặn dò"}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { badge: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Nội dung thông báo</label>
                <textarea
                  rows="3"
                  value={currentBlock.content}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { content: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>
            </div>
          )}

          {type === "block" && currentBlock?.type === "video" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tiêu đề video</label>
                <input
                  type="text"
                  value={currentBlock.title}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Đường dẫn nhúng YouTube</label>
                <input
                  type="text"
                  value={currentBlock.videoUrl}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/embed/..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Mô tả bài giảng</label>
                <textarea
                  rows="2"
                  value={currentBlock.description}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>
            </div>
          )}

          {type === "block" && currentBlock?.type === "quote" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Lời trích dẫn</label>
                <textarea
                  rows="3"
                  value={currentBlock.quote}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { quote: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-serif italic"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tác giả / Nguồn trích</label>
                <input
                  type="text"
                  value={currentBlock.author}
                  onChange={(e) => updateCustomBlock(currentBlock.id, { author: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="bg-stone-100 px-6 py-3.5 border-t border-stone-200 flex items-center justify-between">
          <span className="text-[11px] text-green-700 font-bold flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            <span>Mọi thay đổi cập nhật tức thì trên trang!</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#0F2942] hover:bg-[#1a3d5e] text-white text-xs font-bold shadow transition"
          >
            Hoàn Tất Chỉnh Sửa
          </button>
        </div>
      </div>
    </div>
  );
}
