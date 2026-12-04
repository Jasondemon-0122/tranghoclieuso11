import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, ClipboardCheck } from "lucide-react";
import { ContextEditableInput, RichTextContextEditor } from "./RichTextContextEditor";

export default function SurveyBlockEditor({ block, tabTypography, onUpdateBlock }) {
  const options =
    Array.isArray(block.ratingOptions) && block.ratingOptions.length > 0
      ? block.ratingOptions
      : [
          { id: "high", label: "Đã nắm ý chính", tone: "green" },
          { id: "medium", label: "Còn mơ hồ", tone: "amber" },
          { id: "low", label: "Cần giảng lại", tone: "red" }
        ];

  const updateOption = (idx, patch) => {
    const next = options.map((opt, i) => (i === idx ? { ...opt, ...patch } : opt));
    onUpdateBlock({ ratingOptions: next });
  };

  const addOption = () => {
    const next = [
      ...options,
      {
        id: `opt-${Date.now()}`,
        label: `Mức độ ${options.length + 1}`,
        tone: "blue"
      }
    ];
    onUpdateBlock({ ratingOptions: next });
  };

  const removeOption = (idx) => {
    if (options.length <= 1) return;
    onUpdateBlock({ ratingOptions: options.filter((_, i) => i !== idx) });
  };

  const moveOption = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= options.length) return;
    const next = [...options];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdateBlock({ ratingOptions: next });
  };

  return (
    <div className="space-y-3.5">
      {/* Tiêu đề & bật/tắt phần tự đánh giá */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Tiêu Đề Khối Khảo Sát
          </label>
          <ContextEditableInput
            value={block.title || ""}
            onChange={(e) => onUpdateBlock({ title: e.target.value })}
            placeholder="Ví dụ: Khảo sát mức độ hiểu bài & Trao đổi..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
            fontValue={block.headingFont || tabTypography?.headingFont}
            sizeValue={block.headingSize || "18px"}
            colorValue={block.headingColor || tabTypography?.headingColor || "#8B1A1A"}
            onFontChange={(f) => onUpdateBlock({ headingFont: f })}
            onSizeChange={(sz) => onUpdateBlock({ headingSize: sz })}
            onColorChange={(c) => onUpdateBlock({ headingColor: c })}
          />
        </div>

        <button
          type="button"
          onClick={() => onUpdateBlock({ showRating: block.showRating === false })}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            block.showRating !== false
              ? "bg-orange-50 border-orange-300 text-orange-900"
              : "bg-white border-stone-300 text-stone-500"
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>{block.showRating !== false ? "Hiện nút đánh giá" : "Đang ẩn nút đánh giá"}</span>
        </button>
      </div>

      {/* Phần 1: Câu hỏi & các nút đánh giá */}
      {block.showRating !== false && (
        <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
          <div>
            <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
              Nội Dung Câu Hỏi Đánh Giá (Mục 1)
            </label>
            <RichTextContextEditor
              rows={1}
              value={block.ratingLabel || ""}
              onChange={(val) => onUpdateBlock({ ratingLabel: val })}
              placeholder="1. Em tự đánh giá mức độ hiểu bài về chuyên đề này:"
              className="text-xs font-bold text-stone-800"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-stone-600">
                Các Mức Độ Lựa Chọn ({options.length})
              </span>
              <button
                type="button"
                onClick={addOption}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 border border-orange-300 text-orange-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Thêm lựa chọn</span>
              </button>
            </div>

            {options.map((opt, idx) => (
              <div key={opt.id || idx} className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  value={opt.label || ""}
                  onChange={(e) => updateOption(idx, { label: e.target.value })}
                  placeholder={`Lựa chọn #${idx + 1}`}
                  className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A]"
                />
                <select
                  value={opt.tone || "amber"}
                  onChange={(e) => updateOption(idx, { tone: e.target.value })}
                  className="px-2 py-1 rounded-lg border border-stone-300 bg-white text-xs font-semibold cursor-pointer"
                >
                  <option value="green">Màu Xanh lá</option>
                  <option value="amber">Màu Vàng cam</option>
                  <option value="red">Màu Đỏ son</option>
                  <option value="blue">Màu Xanh lam</option>
                </select>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveOption(idx, -1)}
                  className={`p-1 rounded-md border ${
                    idx === 0 ? "text-stone-300 border-stone-200" : "text-stone-600 border-stone-300 hover:bg-white cursor-pointer"
                  }`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === options.length - 1}
                  onClick={() => moveOption(idx, 1)}
                  className={`p-1 rounded-md border ${
                    idx === options.length - 1 ? "text-stone-300 border-stone-200" : "text-stone-600 border-stone-300 hover:bg-white cursor-pointer"
                  }`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {options.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="p-1 rounded-md bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Phần 2: Câu hỏi trao đổi & nút gửi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Nội Dung Ô Trao Đổi (Mục 2)
          </label>
          <RichTextContextEditor
            rows={1}
            value={block.questionLabel || ""}
            onChange={(val) => onUpdateBlock({ questionLabel: val })}
            placeholder="2. Câu hỏi hoặc phần kiến thức em muốn trao đổi sâu hơn:"
            className="text-xs font-bold text-stone-800"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Chữ Trên Nút Gửi
          </label>
          <input
            type="text"
            value={block.submitLabel || ""}
            onChange={(e) => onUpdateBlock({ submitLabel: e.target.value })}
            placeholder="Gửi câu hỏi cho Thầy/Cô"
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <div>
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Gợi Ý Trong Ô Nhập (Placeholder)
          </label>
          <input
            type="text"
            value={block.placeholder || ""}
            onChange={(e) => onUpdateBlock({ placeholder: e.target.value })}
            placeholder="Ví dụ: Em muốn tìm hiểu rõ hơn..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white focus:outline-none focus:border-[#8B1A1A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer p-2.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-stone-300">
            <input
              type="checkbox"
              checked={block.requireQuestion !== false}
              onChange={(e) => onUpdateBlock({ requireQuestion: e.target.checked })}
              className="accent-[#8B1A1A] w-4 h-4 cursor-pointer shrink-0"
            />
            <span>Bắt buộc nhập câu hỏi/ý kiến trước khi gửi</span>
          </label>

          <label className="flex items-start gap-2 text-xs font-semibold text-amber-950 cursor-pointer p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 hover:border-amber-400">
            <input
              type="checkbox"
              checked={Boolean(block.requireSurveyForCompletion)}
              onChange={(e) =>
                onUpdateBlock({
                  requireSurveyForCompletion: e.target.checked,
                  ...(e.target.checked ? { isRequired: true } : {})
                })
              }
              className="accent-[#8B1A1A] w-4 h-4 cursor-pointer shrink-0 mt-0.5"
            />
            <div>
              <span className="block font-bold">Bắt buộc làm khảo sát để tính Hoàn thành</span>
              <span className="block text-[11px] font-normal text-amber-800 mt-0.5">
                Nếu chưa làm, hệ thống sẽ báo cho Giáo viên trong LMS.
              </span>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}
