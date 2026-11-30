import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bold,
  Italic,
  Underline,
  Eraser,
  Type,
  Palette,
  X,
  Check,
  Sparkles
} from "lucide-react";
import { AVAILABLE_FONTS } from "../../data/fontsData";

const PRESET_COLORS = [
  { name: "Đen than", hex: "#1E293B" },
  { name: "Xám đậm", hex: "#475569" },
  { name: "Đỏ đô", hex: "#8B1A1A" },
  { name: "Đỏ tươi", hex: "#DC2626" },
  { name: "Vàng đồng", hex: "#B45309" },
  { name: "Cam đất", hex: "#C2410C" },
  { name: "Xanh rêu", hex: "#14532D" },
  { name: "Xanh lam", hex: "#0F2942" },
  { name: "Xanh dương", hex: "#2563EB" },
  { name: "Tím nhã", hex: "#7E22CE" }
];

const DEFAULT_SIZES = ["13px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"];

function normalizeColorToHex(color) {
  if (!color || typeof color !== "string") return "";
  const trimmed = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return (
      "#" +
      trimmed[1] + trimmed[1] +
      trimmed[2] + trimmed[2] +
      trimmed[3] + trimmed[3]
    ).toLowerCase();
  }
  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const toHex = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toLowerCase();
  }
  return "";
}

/**
 * Menu nổi khi chuột phải sau khi bôi đen đoạn text (hoặc chuột phải vào ô nhập liệu).
 * Cho phép thay đổi nhanh Phông chữ, Cỡ chữ, Màu chữ và Kiểu chữ (Đậm/Nghiêng/Gạch chân).
 */
export default function TextFormatContextMenu({
  isOpen,
  position,
  selectedText = "",
  isSelectionMode = false,
  currentFont,
  currentSize,
  currentColor,
  sizeOptions = DEFAULT_SIZES,
  onSelectFont,
  onSelectSize,
  onSelectColor,
  onToggleStyle,
  onClearFormatting,
  onApplyToWholeBlock,
  onClose
}) {
  const menuRef = useRef(null);
  const [coords, setCoords] = useState({ left: position?.x || 0, top: position?.y || 0 });
  const [showAllFonts, setShowAllFonts] = useState(false);

  // Tự động căn tọa độ để menu không bị tràn ra ngoài khung nhìn trình duyệt
  useLayoutEffect(() => {
    if (!isOpen || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 12;
    let left = position?.x ?? 20;
    let top = position?.y ?? 20;

    if (left + rect.width > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - rect.width - pad);
    }
    if (top + rect.height > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    setCoords({ left, top });
  }, [isOpen, position, showAllFonts]);

  // Đóng khi nhấn Escape hoặc click bên ngoài menu
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    const handleOutsideMouseDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const normalizedHexColor = normalizeColorToHex(currentColor);
  const fontsToDisplay = showAllFonts ? AVAILABLE_FONTS : AVAILABLE_FONTS.slice(0, 10);
  const previewSnippet =
    selectedText && selectedText.trim().length > 26
      ? `${selectedText.trim().slice(0, 26)}…`
      : selectedText?.trim();

  return createPortal(
    <div
      ref={menuRef}
      onMouseDown={(e) => {
        // Giữ nguyên vùng text đang bôi đen khi click các nút trong menu (trừ input color)
        if (e.target.tagName !== "INPUT") {
          e.preventDefault();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: `${coords.left}px`, top: `${coords.top}px` }}
      className="fixed z-[9999] w-[310px] sm:w-[332px] bg-white/98 backdrop-blur-md rounded-2xl shadow-2xl border border-stone-200 p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-150 select-none"
      role="dialog"
      aria-label="Menu chỉnh phông chữ, cỡ chữ và màu sắc"
    >
      {/* Header trạng thái vùng chọn */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isSelectionMode ? "bg-amber-500" : "bg-[#0F2942]"
            }`}
          />
          <span className="text-[11px] font-bold text-[#0F2942] truncate">
            {isSelectionMode && previewSnippet
              ? `Đoạn chọn: "${previewSnippet}"`
              : "Định dạng toàn ô nội dung"}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Đóng menu (Esc)"
          className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hàng 1: Kiểu chữ nhanh (B / I / U / Xóa định dạng) khi đang ở RichText */}
      {onToggleStyle && (
        <div className="flex items-center justify-between gap-1.5 bg-stone-50 p-1.5 rounded-xl border border-stone-200/80">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleStyle("bold")}
              title="In đậm đoạn chọn"
              className="w-8 h-7 rounded-lg bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-700 flex items-center justify-center transition cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleStyle("italic")}
              title="In nghiêng đoạn chọn"
              className="w-8 h-7 rounded-lg bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-700 flex items-center justify-center transition cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleStyle("underline")}
              title="Gạch chân đoạn chọn"
              className="w-8 h-7 rounded-lg bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-700 flex items-center justify-center transition cursor-pointer"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            {onClearFormatting && isSelectionMode && (
              <button
                type="button"
                onClick={onClearFormatting}
                title="Xóa định dạng riêng của đoạn đang chọn"
                className="w-8 h-7 rounded-lg bg-white hover:bg-red-50 border border-stone-200 hover:border-red-300 text-stone-500 hover:text-red-600 flex items-center justify-center transition cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {onApplyToWholeBlock && isSelectionMode && (
            <button
              type="button"
              onClick={onApplyToWholeBlock}
              title="Áp dụng font/màu/cỡ hiện tại cho cả khối văn bản"
              className="px-2 py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-[#0F2942] flex items-center gap-1 transition cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-amber-600" />
              <span>Cả khối</span>
            </button>
          )}
        </div>
      )}

      {/* Hàng 2: Màu chữ */}
      {onSelectColor && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-500">
            <span className="flex items-center gap-1">
              <Palette className="w-3 h-3 text-[#8B1A1A]" />
              Màu chữ
            </span>
            {currentColor && (
              <span className="font-mono text-stone-600">{currentColor}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_COLORS.map((c) => {
              const isSelected = normalizedHexColor === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onSelectColor(c.hex)}
                  title={c.name}
                  className={`w-6 h-6 rounded-full border transition cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? "ring-2 ring-amber-400 border-white scale-110 shadow-sm"
                      : "border-stone-300 hover:scale-110"
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {isSelected && <Check className="w-3 h-3 text-white drop-shadow" />}
                </button>
              );
            })}

            <label
              title="Chọn màu tùy ý"
              className="w-6 h-6 rounded-full border border-dashed border-stone-400 hover:border-[#8B1A1A] flex items-center justify-center cursor-pointer overflow-hidden bg-gradient-to-tr from-amber-300 via-rose-400 to-indigo-500"
            >
              <input
                type="color"
                value={normalizedHexColor || "#1e293b"}
                onChange={(e) => onSelectColor(e.target.value)}
                className="opacity-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* Hàng 3: Cỡ chữ */}
      {onSelectSize && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-500">
            <span className="flex items-center gap-1">
              <Type className="w-3 h-3 text-amber-700" />
              Cỡ chữ
            </span>
            {currentSize && <span className="font-mono text-[#8B1A1A]">{currentSize}</span>}
          </div>

          <div className="grid grid-cols-4 gap-1">
            {sizeOptions.map((sz) => {
              const isSelected = currentSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onSelectSize(sz)}
                  className={`py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    isSelected
                      ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-xs"
                      : "bg-stone-50 hover:bg-amber-50 text-stone-700 border-stone-200 hover:border-amber-300"
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Hàng 4: Phông chữ */}
      {onSelectFont && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-500">
            <span>Phông chữ</span>
            <button
              type="button"
              onClick={() => setShowAllFonts((prev) => !prev)}
              className="text-[10px] font-bold text-[#8B1A1A] hover:underline normal-case cursor-pointer"
            >
              {showAllFonts ? "Thu gọn" : `Xem tất cả (${AVAILABLE_FONTS.length})`}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-0.5 scrollbar-thin">
            {fontsToDisplay.map((f) => {
              const isSelected = currentFont === f.id || currentFont === f.css;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFont(f)}
                  style={{ fontFamily: f.css }}
                  title={`Đổi sang phông ${f.name}`}
                  className={`px-2 py-1.5 rounded-lg text-xs text-left truncate border transition cursor-pointer ${
                    isSelected
                      ? "bg-amber-100 text-[#0F2942] border-amber-400 font-bold"
                      : "bg-white hover:bg-stone-50 text-stone-700 border-stone-200"
                  }`}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
