import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Type } from "lucide-react";
import { AVAILABLE_FONTS, getFontFamilyCss, getFontDisplayName } from "../../data/fontsData";

export default function FontPickerDropdown({
  value,
  onChange,
  onHover,
  size = "md",
  className = "",
  placeholder = "Chọn phông chữ..."
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef(null);

  // Xử lý đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        if (isOpen) {
          setIsOpen(false);
          if (onHover) onHover(null);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onHover]);

  const filteredFonts = AVAILABLE_FONTS.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentDisplayName = getFontDisplayName(value);
  const currentCss = getFontFamilyCss(value);

  const isSmall = size === "sm";

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Nút bấm hiển thị phông chữ hiện tại */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-white border border-gray-300 rounded-lg text-left font-bold text-gray-800 flex items-center justify-between transition shadow-sm hover:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 ${
          isSmall ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
        }`}
        title={`Phông chữ: ${currentDisplayName}`}
      >
        <div className="flex items-center gap-2 truncate">
          <Type className={`${isSmall ? "w-3 h-3 text-amber-700" : "w-3.5 h-3.5 text-amber-700"} shrink-0`} />
          <span
            className="truncate"
            style={{ fontFamily: currentCss, fontSize: isSmall ? "12px" : "13px" }}
          >
            {currentDisplayName || placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 shrink-0 ml-1 ${
            isOpen ? "rotate-180 text-amber-600" : ""
          }`}
        />
      </button>

      {/* Menu thả xuống với tính năng Hover Preview */}
      {isOpen && (
        <div
          className="absolute z-50 mt-1 w-64 max-w-[90vw] bg-white rounded-xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          style={{ maxHeight: "320px" }}
          onMouseLeave={() => {
            if (onHover) onHover(null);
          }}
        >
          {/* Ô tìm kiếm phông chữ nếu cần */}
          <div className="p-2 border-b border-stone-100 bg-stone-50/80 sticky top-0 z-10">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh tên font..."
              className="w-full px-2.5 py-1 text-[11px] rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-amber-500 font-medium"
              autoFocus
            />
          </div>

          {/* Danh sách font chữ - CHỈ HIỂN THỊ TÊN FONT */}
          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5 scrollbar-thin">
            {filteredFonts.length === 0 ? (
              <div className="p-3 text-center text-xs text-stone-400">Không tìm thấy phông chữ</div>
            ) : (
              filteredFonts.map((font) => {
                const isSelected =
                  String(value || "").toLowerCase() === font.id.toLowerCase() ||
                  (font.id === "montserrat" && !value);

                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onChange(font.id);
                      if (onHover) onHover(null);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => {
                      if (onHover) onHover(font.id);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer group ${
                      isSelected
                        ? "bg-amber-100/90 text-amber-950 font-bold"
                        : "text-stone-800 hover:bg-amber-50 hover:text-amber-900"
                    }`}
                  >
                    <span
                      className="truncate text-[13px] leading-tight group-hover:scale-105 transition-transform origin-left"
                      style={{ fontFamily: font.css }}
                    >
                      {font.name}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-amber-700 shrink-0 ml-1.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Chú thích phía dưới menu */}
          <div className="px-3 py-1.5 bg-stone-100 border-t border-stone-200 text-[10px] text-stone-500 flex items-center justify-between">
            <span>💡 Rê chuột để xem trước thực tế</span>
            <span className="font-mono text-[9px] text-stone-400">{filteredFonts.length} font</span>
          </div>
        </div>
      )}
    </div>
  );
}

