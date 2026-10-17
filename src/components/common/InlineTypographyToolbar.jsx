import React, { useState } from "react";
import { Type, Palette, ChevronDown, Sparkles } from "lucide-react";
import FontPickerDropdown from "./FontPickerDropdown";

const PRESET_COLORS = [
  { name: "Đỏ Đô", hex: "#8B1A1A" },
  { name: "Xanh Lam", hex: "#0F2942" },
  { name: "Vàng Đồng", hex: "#B45309" },
  { name: "Xanh Rêu", hex: "#14532D" },
  { name: "Đen Than", hex: "#1E293B" },
  { name: "Xám Đậm", hex: "#475569" }
];

export default function InlineTypographyToolbar({
  title = "Định Dạng Phông & Màu Sắc",
  headingFont,
  onHeadingFontChange,
  onHeadingFontHover,
  headingColor,
  onHeadingColorChange,
  descFont,
  onDescFontChange,
  onDescFontHover,
  descColor,
  onDescColorChange,
  fontSize,
  onFontSizeChange,
  fontSizes = ["14px", "16px", "18px", "20px", "24px", "28px"],
  className = "",
  defaultOpen = false
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`rounded-xl border border-amber-200/80 bg-amber-50/50 overflow-hidden transition-all shadow-xs ${className}`}>
      {/* Header bar / Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-gradient-to-r from-amber-100/70 to-orange-50/60 hover:from-amber-200/70 hover:to-orange-100/70 flex items-center justify-between text-left transition"
      >
        <div className="flex items-center gap-2">
          <Palette className="w-3.5 h-3.5 text-amber-700" />
          <span className="text-xs font-bold text-amber-950 uppercase tracking-wide">
            {title}
          </span>
          <span className="text-[10px] bg-amber-200/80 text-amber-900 font-semibold px-2 py-0.5 rounded-full">
            Inline Typography
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-800">
          <span>{isOpen ? "Thu gọn" : "Tùy chỉnh nhanh"}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Nội dung điều khiển */}
      {isOpen && (
        <div className="p-3 bg-white/90 space-y-3 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Phông tiêu đề / phông chính */}
            {onHeadingFontChange && (
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-stone-700 flex items-center justify-between">
                  <span>Phông chữ tiêu đề</span>
                </label>
                <FontPickerDropdown
                  value={headingFont || "montserrat"}
                  onChange={onHeadingFontChange}
                  onHover={onHeadingFontHover}
                  size="sm"
                />
              </div>
            )}

            {/* Màu tiêu đề */}
            {onHeadingColorChange && (
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-stone-700">Màu chữ tiêu đề</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={headingColor || "#8B1A1A"}
                    onChange={(e) => onHeadingColorChange(e.target.value)}
                    className="w-7 h-7 rounded border border-gray-300 cursor-pointer p-0.5 shrink-0"
                  />
                  <div className="flex flex-wrap gap-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => onHeadingColorChange(c.hex)}
                        title={c.name}
                        className="w-5 h-5 rounded-full border border-stone-300 hover:scale-110 transition shadow-xs"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Cỡ chữ */}
            {onFontSizeChange && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-stone-700">Cỡ chữ</label>
                  <span className="text-[10px] font-mono font-bold text-amber-800">{fontSize || "16px"}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {fontSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onFontSizeChange(sz)}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded border transition ${
                        (fontSize || "16px") === sz
                          ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                          : "bg-white text-stone-700 border-stone-300 hover:bg-stone-100"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Phông nội dung (Body / Desc) nếu có */}
            {onDescFontChange && (
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-stone-700">Phông chữ nội dung</label>
                <FontPickerDropdown
                  value={descFont || "sans"}
                  onChange={onDescFontChange}
                  onHover={onDescFontHover}
                  size="sm"
                />
              </div>
            )}

            {/* Màu nội dung nếu có */}
            {onDescColorChange && (
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-stone-700">Màu chữ nội dung</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={descColor || "#1E293B"}
                    onChange={(e) => onDescColorChange(e.target.value)}
                    className="w-7 h-7 rounded border border-gray-300 cursor-pointer p-0.5 shrink-0"
                  />
                  <div className="flex flex-wrap gap-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => onDescColorChange(c.hex)}
                        title={c.name}
                        className="w-5 h-5 rounded-full border border-stone-300 hover:scale-110 transition shadow-xs"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

