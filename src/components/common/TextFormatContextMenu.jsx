import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bold,
  Italic,
  Underline,
  Eraser,
  Highlighter,
  X,
  Check,
  Sparkles,
  Plus,
  Minus
} from "lucide-react";
import { AVAILABLE_FONTS, getFontFamilyCss } from "../../data/fontsData";

const WORD_TEXT_COLORS = [
  { name: "Đen than", hex: "#1E293B" },
  { name: "Xám đậm", hex: "#475569" },
  { name: "Đỏ đô (Chủ đạo)", hex: "#8B1A1A" },
  { name: "Đỏ tươi", hex: "#DC2626" },
  { name: "Cam đất", hex: "#C2410C" },
  { name: "Vàng đồng", hex: "#B45309" },
  { name: "Xanh rêu", hex: "#14532D" },
  { name: "Xanh ngọc", hex: "#0F766E" },
  { name: "Xanh lam", hex: "#0F2942" },
  { name: "Xanh dương", hex: "#2563EB" },
  { name: "Tím nhã", hex: "#7E22CE" },
  { name: "Trắng", hex: "#FFFFFF" }
];

const WORD_HIGHLIGHT_COLORS = [
  { name: "Vàng nhấn", hex: "#FEF08A" },
  { name: "Xanh ngọc nhạt", hex: "#A7F3D0" },
  { name: "Xanh trời nhạt", hex: "#BAE6FD" },
  { name: "Hồng phấn", hex: "#FBCFE8" },
  { name: "Cam kem", hex: "#FED7AA" }
];

const WORD_FONT_SIZES = [
  "11px", "12px", "13px", "14px", "15px", "16px", "18px",
  "20px", "22px", "24px", "26px", "28px", "32px", "36px",
  "42px", "48px", "56px", "64px", "72px"
];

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
 * Thanh công cụ định dạng nổi gọn kiểu Microsoft Word:
 * - Hàng 1: Chọn Phông chữ thuần Việt + Cỡ chữ (Dropdown + tăng/giảm A+/A-)
 * - Hàng 2: B / I / U + Màu chữ (A) + Màu tô nền (Highlight) + Xóa định dạng
 */
export default function TextFormatContextMenu({
  isOpen,
  position,
  selectedText = "",
  isSelectionMode = false,
  currentFont,
  currentSize,
  currentColor,
  currentBgColor,
  sizeOptions,
  onSelectFont,
  onSelectSize,
  onSelectColor,
  onSelectBgColor,
  onToggleStyle,
  onClearFormatting,
  onApplyToWholeBlock,
  onClose
}) {
  const menuRef = useRef(null);
  const [coords, setCoords] = useState({ left: position?.x || 0, top: position?.y || 0 });
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'color' | 'highlight'

  useEffect(() => {
    if (!isOpen) setActiveDrawer(null);
  }, [isOpen]);

  // Tự động căn tọa độ để thanh nổi không bị tràn khỏi khung nhìn trình duyệt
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
  }, [isOpen, position, activeDrawer]);

  // Đóng khi nhấn Escape hoặc click bên ngoài
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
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

  const normalizedHexColor = normalizeColorToHex(currentColor) || "#1e293b";
  const normalizedBgHex = normalizeColorToHex(currentBgColor);

  const mergedSizes = Array.from(
    new Set([...(sizeOptions || []), ...WORD_FONT_SIZES])
  ).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

  const currentSizeNum = parseInt(currentSize, 10) || 16;

  const normalizeFontStr = (val) => String(val || "").replace(/['"\s]/g, "").toLowerCase();
  const targetFontNorm = normalizeFontStr(currentFont);
  const resolvedFontNorm = currentFont ? normalizeFontStr(getFontFamilyCss(currentFont)) : "";

  const matchedFont = AVAILABLE_FONTS.find((f) => {
    if (!currentFont) return false;
    const fIdNorm = normalizeFontStr(f.id);
    const fCssNorm = normalizeFontStr(f.css);
    return (
      fIdNorm === targetFontNorm ||
      fCssNorm === targetFontNorm ||
      (resolvedFontNorm && fCssNorm === resolvedFontNorm)
    );
  });
  const selectedFontId = matchedFont?.id || AVAILABLE_FONTS[0].id;

  const fontGroups = Array.from(new Set(AVAILABLE_FONTS.map((f) => f.group)));

  const stepSize = (delta) => {
    if (!onSelectSize) return;
    const next = Math.max(10, Math.min(72, currentSizeNum + delta));
    onSelectSize(`${next}px`);
  };

  const previewSnippet =
    selectedText && selectedText.trim().length > 24
      ? `${selectedText.trim().slice(0, 24)}…`
      : selectedText?.trim();

  return createPortal(
    <div
      ref={menuRef}
      onMouseDown={(e) => {
        const tag = e.target.tagName;
        if (tag !== "INPUT" && tag !== "SELECT" && tag !== "OPTION") {
          e.preventDefault();
        }
      }}
      style={{ left: `${coords.left}px`, top: `${coords.top}px` }}
      className="fixed z-[9999] w-[328px] sm:w-[364px] bg-white/98 backdrop-blur-md rounded-xl shadow-2xl border border-stone-200 p-2.5 space-y-2 animate-in fade-in zoom-in-95 duration-150 select-none"
      role="dialog"
      aria-label="Thanh định dạng văn bản kiểu Microsoft Word"
    >
      {/* Header siêu gọn */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-100">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isSelectionMode ? "bg-amber-500" : "bg-[#0F2942]"
            }`}
          />
          <span className="text-[11px] font-bold text-[#0F2942] truncate">
            {isSelectionMode && previewSnippet
              ? `"${previewSnippet}"`
              : "Định dạng toàn ô"}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onApplyToWholeBlock && isSelectionMode && (
            <button
              type="button"
              onClick={onApplyToWholeBlock}
              title="Áp dụng font/cỡ/màu hiện tại cho cả khối"
              className="px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[10px] font-bold text-amber-900 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Cả khối</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Đóng (Esc)"
            className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Hàng 1: Phông chữ + Cỡ chữ kiểu Microsoft Word */}
      {(onSelectFont || onSelectSize) && (
        <div className="flex items-center gap-1.5">
          {onSelectFont && (
            <select
              value={selectedFontId}
              onChange={(e) => {
                const found = AVAILABLE_FONTS.find((f) => f.id === e.target.value);
                if (found) onSelectFont(found);
              }}
              title="Chọn phông chữ thuần Việt"
              className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-stone-300 bg-white hover:border-[#8B1A1A] text-xs font-semibold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A] cursor-pointer"
              style={{ fontFamily: matchedFont?.css }}
            >
              {fontGroups.map((grp) => (
                <optgroup key={grp} label={grp}>
                  {AVAILABLE_FONTS.filter((f) => f.group === grp).map((f) => (
                    <option key={f.id} value={f.id} style={{ fontFamily: f.css }}>
                      {f.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}

          {onSelectSize && (
            <div className="flex items-center shrink-0">
              <select
                value={mergedSizes.includes(`${currentSizeNum}px`) ? `${currentSizeNum}px` : "16px"}
                onChange={(e) => onSelectSize(e.target.value)}
                title="Chọn cỡ chữ (px)"
                className="w-[64px] h-8 px-1.5 rounded-l-lg border border-stone-300 bg-white text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A] cursor-pointer"
              >
                {mergedSizes.map((sz) => (
                  <option key={sz} value={sz}>
                    {parseInt(sz, 10)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => stepSize(-2)}
                title="Giảm cỡ chữ"
                className="h-8 w-7 border-y border-r border-stone-300 bg-stone-50 hover:bg-amber-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => stepSize(2)}
                title="Tăng cỡ chữ"
                className="h-8 w-7 rounded-r-lg border-y border-r border-stone-300 bg-stone-50 hover:bg-amber-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Hàng 2: Thanh công cụ B / I / U + Màu chữ (A) + Màu tô nền + Xóa định dạng */}
      <div className="flex items-center justify-between gap-1 bg-stone-50 p-1 rounded-lg border border-stone-200/80">
        <div className="flex items-center gap-1">
          {onToggleStyle && (
            <>
              <button
                type="button"
                onClick={() => onToggleStyle("bold")}
                title="In đậm (B)"
                className="w-8 h-7 rounded-md bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleStyle("italic")}
                title="In nghiêng (I)"
                className="w-8 h-7 rounded-md bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleStyle("underline")}
                title="Gạch chân (U)"
                className="w-8 h-7 rounded-md bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-5 bg-stone-300 mx-0.5" />
            </>
          )}

          {/* Nút Màu chữ kiểu Word: chữ A + vạch màu */}
          {onSelectColor && (
            <button
              type="button"
              onClick={() => setActiveDrawer((d) => (d === "color" ? null : "color"))}
              title="Màu chữ"
              className={`h-7 px-2 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                activeDrawer === "color"
                  ? "bg-amber-50 border-amber-400"
                  : "bg-white hover:bg-stone-100 border-stone-200"
              }`}
            >
              <span className="text-[11px] font-extrabold leading-none text-[#0F2942]">A</span>
              <span
                className="w-4 h-1 rounded-xs mt-0.5 border border-stone-300/60"
                style={{ backgroundColor: normalizedHexColor }}
              />
            </button>
          )}

          {/* Nút Màu tô nền chữ (Highlight) kiểu Word */}
          {onSelectBgColor && (
            <button
              type="button"
              onClick={() => setActiveDrawer((d) => (d === "highlight" ? null : "highlight"))}
              title="Tô màu nền chữ (Highlight)"
              className={`h-7 px-2 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                activeDrawer === "highlight"
                  ? "bg-amber-50 border-amber-400"
                  : "bg-white hover:bg-stone-100 border-stone-200"
              }`}
            >
              <Highlighter className="w-3 h-3 text-stone-700" />
              <span
                className="w-4 h-1 rounded-xs mt-0.5 border border-stone-300/60"
                style={{ backgroundColor: normalizedBgHex || "#FEF08A" }}
              />
            </button>
          )}
        </div>

        {onClearFormatting && isSelectionMode && (
          <button
            type="button"
            onClick={onClearFormatting}
            title="Xóa định dạng đoạn đang chọn"
            className="h-7 px-2 rounded-md bg-white hover:bg-red-50 border border-stone-200 hover:border-red-300 text-stone-600 hover:text-red-600 flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bảng chọn màu chữ mở rộng khi bấm nút A */}
      {activeDrawer === "color" && onSelectColor && (
        <div className="p-2 rounded-lg bg-stone-50 border border-stone-200 space-y-2 animate-in fade-in duration-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {WORD_TEXT_COLORS.map((c) => {
              const isSelected = normalizedHexColor === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onSelectColor(c.hex)}
                  title={c.name}
                  className={`w-6 h-6 rounded-md border transition-colors cursor-pointer flex items-center justify-center ${
                    isSelected ? "ring-2 ring-[#8B1A1A] border-white" : "border-stone-300 hover:border-stone-500"
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {isSelected && (
                    <Check className={`w-3 h-3 ${c.hex === "#FFFFFF" ? "text-stone-800" : "text-white"}`} />
                  )}
                </button>
              );
            })}

            <label
              title="Tự chọn màu bất kỳ"
              className="w-6 h-6 rounded-md border border-dashed border-stone-400 hover:border-[#8B1A1A] flex items-center justify-center cursor-pointer overflow-hidden bg-gradient-to-tr from-amber-300 via-rose-400 to-indigo-500"
            >
              <input
                type="color"
                value={normalizedHexColor}
                onChange={(e) => onSelectColor(e.target.value)}
                className="opacity-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* Bảng chọn màu tô nền (Highlight) mở rộng */}
      {activeDrawer === "highlight" && onSelectBgColor && (
        <div className="p-2 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-between gap-1.5 animate-in fade-in duration-100">
          <div className="flex items-center gap-1.5">
            {WORD_HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => onSelectBgColor(c.hex)}
                title={c.name}
                className={`w-6 h-6 rounded-md border transition-colors cursor-pointer flex items-center justify-center ${
                  normalizedBgHex === c.hex.toLowerCase()
                    ? "ring-2 ring-[#8B1A1A] border-white"
                    : "border-stone-300 hover:border-stone-500"
                }`}
                style={{ backgroundColor: c.hex }}
              >
                {normalizedBgHex === c.hex.toLowerCase() && <Check className="w-3 h-3 text-stone-800" />}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onSelectBgColor("transparent")}
            className="px-2 py-1 rounded-md bg-white hover:bg-stone-100 border border-stone-300 text-[10px] font-bold text-stone-600 cursor-pointer"
          >
            Bỏ nền
          </button>
        </div>
      )}
    </div>,
    document.body
  );
}
