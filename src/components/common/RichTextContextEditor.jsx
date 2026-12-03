import React, { useEffect, useRef, useState } from "react";
import { Palette } from "lucide-react";
import { AVAILABLE_FONTS, getFontFamilyCss } from "../../data/fontsData";
import {
  containsRichHtml,
  escapePlainTextToHtml,
  sanitizeRichHtml,
  stripRichHtml
} from "../../utils/richTextUtils";
import TextFormatContextMenu from "./TextFormatContextMenu";

/**
 * Trình soạn thảo văn bản thông minh:
 * - Bôi đen đoạn văn bản -> Tự động hiện thanh định dạng nổi (không trùng menu chuột phải trình duyệt).
 * - Bấm icon Bảng màu ở góc trên phải -> Đổi Phông chữ, Cỡ chữ, Màu sắc cho toàn bộ khối.
 * - Tương thích ngược 100% với dữ liệu plain text cũ.
 */
export function RichTextContextEditor({
  value = "",
  onChange,
  placeholder = "Nhập nội dung...",
  rows = 4,
  className = "",
  style = {},
  // Các callback cấp độ toàn khối (khi chuột phải không bôi đen hoặc nhấn "Cả khối")
  blockFont,
  blockSize,
  blockColor,
  onBlockFontChange,
  onBlockSizeChange,
  onBlockColorChange,
  sizeOptions
}) {
  const editorRef = useRef(null);
  const lastEmittedRef = useRef(null);
  const savedRangeRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);

  const [menuState, setMenuState] = useState({
    isOpen: false,
    position: { x: 0, y: 0 },
    selectedText: "",
    isSelectionMode: false,
    activeFont: blockFont,
    activeSize: blockSize,
    activeColor: blockColor,
    activeBgColor: ""
  });

  // Đồng bộ giá trị từ props vào DOM chỉ khi thay đổi từ bên ngoài (tránh nhảy con trỏ)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalizedVal = value || "";
    if (normalizedVal === lastEmittedRef.current) return;

    const targetHtml = containsRichHtml(normalizedVal)
      ? sanitizeRichHtml(normalizedVal)
      : escapePlainTextToHtml(normalizedVal);

    if (el.innerHTML !== targetHtml) {
      el.innerHTML = targetHtml;
    }
    lastEmittedRef.current = normalizedVal;
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;

    const rawHtml = el.innerHTML;
    // Nếu không có định dạng inline (span/b/i/u), lưu dưới dạng plain text sạch để nhẹ dữ liệu
    const hasInlineFormatting = /<(span|b|strong|i|em|u)\b[^>]*>/i.test(rawHtml);

    let nextValue;
    if (!hasInlineFormatting) {
      nextValue = el.innerText.replace(/\r\n/g, "\n");
      // Xóa ký tự xuống dòng đơn dư thừa của contentEditable khi trống
      if (nextValue === "\n") nextValue = "";
    } else {
      nextValue = sanitizeRichHtml(rawHtml);
    }

    lastEmittedRef.current = nextValue;
    onChange?.(nextValue);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const html = e.clipboardData?.getData("text/html");
    const text = e.clipboardData?.getData("text/plain") || "";

    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();

    if (html && containsRichHtml(html)) {
      const clean = sanitizeRichHtml(html);
      const temp = document.createElement("div");
      temp.innerHTML = clean;
      const frag = document.createDocumentFragment();
      let lastNode = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else {
      const textNode = document.createTextNode(text);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    emitChange();
  };

  const openMenuFromSelection = () => {
    const el = editorRef.current;
    if (!el) return;

    const sel = window.getSelection();
    const hasValidSelection =
      sel &&
      sel.rangeCount > 0 &&
      !sel.isCollapsed &&
      el.contains(sel.anchorNode) &&
      el.contains(sel.focusNode) &&
      sel.toString().trim().length > 0;

    if (!hasValidSelection) return;

    const range = sel.getRangeAt(0);
    savedRangeRef.current = range.cloneRange();

    let detectedFont = blockFont;
    let detectedSize = blockSize;
    let detectedColor = blockColor;

    const anchorEl =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;

    if (anchorEl && el.contains(anchorEl)) {
      const inlineStyle = anchorEl.style;
      if (inlineStyle?.fontFamily) detectedFont = inlineStyle.fontFamily;
      if (inlineStyle?.fontSize) detectedSize = inlineStyle.fontSize;
      if (inlineStyle?.color) detectedColor = anchorEl.style.color;
    }

    const rect = range.getBoundingClientRect();
    const anchorX = rect.left > 0 ? rect.left : el.getBoundingClientRect().left + 12;
    const anchorY = rect.bottom > 0 ? rect.bottom + 8 : el.getBoundingClientRect().top + 36;

    setMenuState({
      isOpen: true,
      position: { x: anchorX, y: anchorY },
      selectedText: sel.toString(),
      isSelectionMode: true,
      activeFont: detectedFont,
      activeSize: detectedSize,
      activeColor: detectedColor
    });
  };

  const handleOpenBlockFormatMenu = (e) => {
    const canFormatBlock = Boolean(onBlockFontChange || onBlockSizeChange || onBlockColorChange);
    if (!canFormatBlock) return;
    const rect = e.currentTarget.getBoundingClientRect();
    savedRangeRef.current = null;
    setMenuState({
      isOpen: true,
      position: { x: rect.left - 260, y: rect.bottom + 6 },
      selectedText: "",
      isSelectionMode: false,
      activeFont: blockFont,
      activeSize: blockSize,
      activeColor: blockColor
    });
  };

  /**
   * Áp dụng CSS inline vào đúng đoạn text đang được bôi đen, không làm mất selection.
   */
  const applyStyleToSelection = (styleUpdates, toggleKey = null) => {
    const el = editorRef.current;
    const range = savedRangeRef.current;
    if (!el || !range) return;

    const sel = window.getSelection();
    if (!sel) return;

    // Kiểm tra nếu range nằm trọn trong 1 thẻ <span> duy nhất có text trùng khớp -> sửa trực tiếp thẻ đó
    let targetSpan = null;
    const startParent =
      range.startContainer.nodeType === Node.ELEMENT_NODE
        ? range.startContainer
        : range.startContainer.parentElement;

    if (
      startParent &&
      startParent.tagName === "SPAN" &&
      el.contains(startParent) &&
      startParent !== el &&
      startParent.textContent === range.toString()
    ) {
      targetSpan = startParent;
    }

    if (targetSpan) {
      if (toggleKey === "bold") {
        targetSpan.style.fontWeight =
          targetSpan.style.fontWeight === "700" || targetSpan.style.fontWeight === "bold"
            ? "normal"
            : "700";
      } else if (toggleKey === "italic") {
        targetSpan.style.fontStyle =
          targetSpan.style.fontStyle === "italic" ? "normal" : "italic";
      } else if (toggleKey === "underline") {
        targetSpan.style.textDecoration =
          targetSpan.style.textDecoration === "underline" ? "none" : "underline";
      } else {
        Object.entries(styleUpdates).forEach(([k, v]) => {
          targetSpan.style[k] = v;
        });
      }
    } else {
      const span = document.createElement("span");
      if (toggleKey === "bold") {
        span.style.fontWeight = "700";
      } else if (toggleKey === "italic") {
        span.style.fontStyle = "italic";
      } else if (toggleKey === "underline") {
        span.style.textDecoration = "underline";
      } else {
        Object.entries(styleUpdates).forEach(([k, v]) => {
          span.style[k] = v;
        });
      }

      try {
        const extracted = range.extractContents();
        // Gỡ bớt style trùng ở span con bên trong để style mới có hiệu lực ngay lập tức
        const overrideKeys = Object.keys(styleUpdates);
        if (toggleKey === "bold") overrideKeys.push("fontWeight");
        if (toggleKey === "italic") overrideKeys.push("fontStyle");
        if (toggleKey === "underline") overrideKeys.push("textDecoration");

        extracted.querySelectorAll?.("span").forEach((innerSpan) => {
          overrideKeys.forEach((k) => {
            innerSpan.style[k] = "";
          });
        });

        span.appendChild(extracted);
        range.insertNode(span);
        targetSpan = span;
      } catch {
        return;
      }
    }

    // Chọn lại chính xác thẻ span vừa cập nhật để có thể bấm tiếp Font/Size/Color mà không mất vùng chọn
    if (targetSpan) {
      const nextRange = document.createRange();
      nextRange.selectNodeContents(targetSpan);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }

    emitChange();
  };

  const handleClearSelectionFormatting = () => {
    const el = editorRef.current;
    const range = savedRangeRef.current;
    if (!el || !range) return;

    const plain = range.toString();
    const sel = window.getSelection();
    range.deleteContents();
    const textNode = document.createTextNode(plain);
    range.insertNode(textNode);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(textNode);
    sel?.removeAllRanges();
    sel?.addRange(nextRange);
    savedRangeRef.current = nextRange.cloneRange();

    emitChange();
    setMenuState((prev) => ({
      ...prev,
      activeFont: blockFont,
      activeSize: blockSize,
      activeColor: blockColor
    }));
  };

  const stripInlineStyleFromEditor = (cssProps) => {
    const el = editorRef.current;
    if (!el) return;
    const props = Array.isArray(cssProps) ? cssProps : [cssProps];
    let changed = false;
    el.querySelectorAll("span").forEach((span) => {
      props.forEach((prop) => {
        if (span.style?.[prop]) {
          span.style[prop] = "";
          changed = true;
        }
      });
      if (!span.getAttribute("style") || !span.getAttribute("style").trim()) {
        span.removeAttribute("style");
      }
    });
    if (changed) emitChange();
  };

  const handleSelectFont = (fontObj) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ fontFamily: fontObj.css });
      setMenuState((prev) => ({ ...prev, activeFont: fontObj.id }));
    } else {
      stripInlineStyleFromEditor("fontFamily");
      onBlockFontChange?.(fontObj.id);
      setMenuState((prev) => ({ ...prev, activeFont: fontObj.id }));
    }
  };

  const handleSelectSize = (sz) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ fontSize: sz });
      setMenuState((prev) => ({ ...prev, activeSize: sz }));
    } else {
      stripInlineStyleFromEditor("fontSize");
      onBlockSizeChange?.(sz);
      setMenuState((prev) => ({ ...prev, activeSize: sz }));
    }
  };

  const handleSelectColor = (hex) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ color: hex });
      setMenuState((prev) => ({ ...prev, activeColor: hex }));
    } else {
      stripInlineStyleFromEditor("color");
      onBlockColorChange?.(hex);
      setMenuState((prev) => ({ ...prev, activeColor: hex }));
    }
  };

  const handleSelectBgColor = (hex) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ backgroundColor: hex === "transparent" ? "" : hex });
      setMenuState((prev) => ({ ...prev, activeBgColor: hex === "transparent" ? "" : hex }));
    }
  };

  const handleApplyToWholeBlock = () => {
    const { activeFont, activeSize, activeColor } = menuState;
    const propsToStrip = [];
    if (activeFont && onBlockFontChange) {
      const matched = AVAILABLE_FONTS.find(
        (f) => f.id === activeFont || f.css === activeFont
      );
      onBlockFontChange(matched ? matched.id : activeFont);
      propsToStrip.push("fontFamily");
    }
    if (activeSize && onBlockSizeChange) {
      onBlockSizeChange(activeSize);
      propsToStrip.push("fontSize");
    }
    if (activeColor && onBlockColorChange) {
      onBlockColorChange(activeColor);
      propsToStrip.push("color");
    }
    if (propsToStrip.length > 0) {
      stripInlineStyleFromEditor(propsToStrip);
    }
    setMenuState((prev) => ({ ...prev, isOpen: false }));
  };

  const isEmpty = !stripRichHtml(value || "").trim();
  const minHeightPx = Math.max(2, rows) * 24 + 16;
  const canFormatBlock = Boolean(onBlockFontChange || onBlockSizeChange || onBlockColorChange);

  return (
    <div className="relative group/rte">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onPaste={handlePaste}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onMouseUp={() => setTimeout(openMenuFromSelection, 10)}
        onKeyUp={(e) => {
          if (e.shiftKey || e.key === "Shift") {
            setTimeout(openMenuFromSelection, 10);
          }
        }}
        className={`w-full px-3 py-2 ${canFormatBlock ? "pr-9" : ""} rounded-lg border border-gray-300 bg-white leading-relaxed focus:outline-none focus:border-[#8B1A1A] focus:ring-2 focus:ring-[#8B1A1A]/15 whitespace-pre-wrap break-words transition-shadow ${className}`}
        style={{
          minHeight: `${minHeightPx}px`,
          ...(blockFont ? { fontFamily: getFontFamilyCss(blockFont) } : {}),
          ...(blockColor ? { color: blockColor } : {}),
          ...style
        }}
      />

      {canFormatBlock && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleOpenBlockFormatMenu}
          title="Đổi Phông chữ, Cỡ chữ & Màu sắc toàn khối (hoặc bôi đen chữ để chỉnh từng đoạn)"
          aria-label="Định dạng chữ"
          className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-stone-100/90 hover:bg-amber-100 border border-stone-200/80 hover:border-amber-300 text-stone-500 hover:text-[#8B1A1A] transition-colors cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5" />
        </button>
      )}

      {isEmpty && !isFocused && (
        <span className="pointer-events-none absolute top-2 left-3 text-xs text-gray-400 select-none">
          {placeholder}
        </span>
      )}

      <TextFormatContextMenu
        isOpen={menuState.isOpen}
        position={menuState.position}
        selectedText={menuState.selectedText}
        isSelectionMode={menuState.isSelectionMode}
        currentFont={menuState.activeFont}
        currentSize={menuState.activeSize}
        currentColor={menuState.activeColor}
        currentBgColor={menuState.activeBgColor}
        sizeOptions={sizeOptions}
        onSelectFont={handleSelectFont}
        onSelectSize={handleSelectSize}
        onSelectColor={handleSelectColor}
        onSelectBgColor={menuState.isSelectionMode ? handleSelectBgColor : undefined}
        onToggleStyle={
          menuState.isSelectionMode
            ? (styleKey) => applyStyleToSelection({}, styleKey)
            : undefined
        }
        onClearFormatting={
          menuState.isSelectionMode ? handleClearSelectionFormatting : undefined
        }
        onApplyToWholeBlock={
          menuState.isSelectionMode &&
          (onBlockFontChange || onBlockSizeChange || onBlockColorChange)
            ? handleApplyToWholeBlock
            : undefined
        }
        onClose={() => setMenuState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

/**
 * Ô nhập liệu 1 dòng (dùng cho Tiêu đề khối / Tiêu đề đoạn văn)
 * - Bôi đen chữ trong ô tiêu đề -> Tự động hiện thanh định dạng kiểu Microsoft Word (không đè chuột phải trình duyệt).
 * - Hoặc bấm nút bảng màu bên phải ô nhập để đổi nhanh Phông chữ, Cỡ chữ & Màu chữ.
 */
export function ContextEditableInput({
  value = "",
  onChange,
  placeholder = "",
  className = "",
  style = {},
  fontValue,
  sizeValue,
  colorValue,
  onFontChange,
  onSizeChange,
  onColorChange,
  sizeOptions = ["16px", "18px", "20px", "24px", "28px", "32px", "36px"]
}) {
  const inputRef = useRef(null);
  const [menuState, setMenuState] = useState({ open: false, pos: { x: 0, y: 0 }, snippet: "" });
  const canFormat = Boolean(onFontChange || onSizeChange || onColorChange);

  const openFromSelection = () => {
    const el = inputRef.current;
    if (!el || !canFormat) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      const selected = String(value || "").slice(start, end).trim();
      if (!selected) return;
      const rect = el.getBoundingClientRect();
      setMenuState({
        open: true,
        pos: { x: rect.left, y: rect.bottom + 6 },
        snippet: selected
      });
    }
  };

  const handleOpenFormatMenu = (e) => {
    if (!canFormat) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuState({
      open: true,
      pos: { x: rect.left - 240, y: rect.bottom + 6 },
      snippet: ""
    });
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onMouseUp={() => setTimeout(openFromSelection, 10)}
        onKeyUp={(e) => {
          if (e.shiftKey || e.key === "Shift") {
            setTimeout(openFromSelection, 10);
          }
        }}
        placeholder={placeholder}
        className={`${className} ${canFormat ? "pr-8" : ""}`}
        style={{
          ...(fontValue ? { fontFamily: getFontFamilyCss(fontValue) } : {}),
          ...(colorValue ? { color: colorValue } : {}),
          ...style
        }}
      />

      {canFormat && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleOpenFormatMenu}
          title="Bôi đen tiêu đề hoặc bấm vào đây để đổi Phông, Cỡ & Màu chữ"
          aria-label="Định dạng tiêu đề"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md bg-stone-100 hover:bg-amber-100 text-stone-500 hover:text-[#8B1A1A] border border-stone-200/70 transition-colors cursor-pointer"
        >
          <Palette className="w-3 h-3" />
        </button>
      )}

      <TextFormatContextMenu
        isOpen={menuState.open}
        position={menuState.pos}
        selectedText={menuState.snippet}
        isSelectionMode={false}
        currentFont={fontValue}
        currentSize={sizeValue}
        currentColor={colorValue}
        sizeOptions={sizeOptions}
        onSelectFont={onFontChange ? (f) => onFontChange(f.id) : undefined}
        onSelectSize={onSizeChange}
        onSelectColor={onColorChange}
        onClose={() => setMenuState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
