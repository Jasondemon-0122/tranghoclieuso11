import React, { useEffect, useRef, useState } from "react";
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
 * - Hỗ trợ bôi đen đoạn văn bản -> Chuột phải để hiện menu đổi Phông chữ, Cỡ chữ, Màu sắc & B/I/U.
 * - Nếu chuột phải khi không bôi đen -> Đổi Phông chữ, Cỡ chữ, Màu sắc cho toàn bộ khối.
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
    activeColor: blockColor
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

  const handleContextMenu = (e) => {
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

    // Chỉ mở menu format riêng khi bôi đen text HOẶC khi có hỗ trợ đổi font/cỡ/màu khối
    const canFormatBlock = Boolean(onBlockFontChange || onBlockSizeChange || onBlockColorChange);
    if (!hasValidSelection && !canFormatBlock) return;

    e.preventDefault();
    e.stopPropagation();

    let detectedFont = blockFont;
    let detectedSize = blockSize;
    let detectedColor = blockColor;

    if (hasValidSelection) {
      const range = sel.getRangeAt(0);
      savedRangeRef.current = range.cloneRange();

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
    } else {
      savedRangeRef.current = null;
    }

    setMenuState({
      isOpen: true,
      position: { x: e.clientX, y: e.clientY },
      selectedText: hasValidSelection ? sel.toString() : "",
      isSelectionMode: Boolean(hasValidSelection),
      activeFont: detectedFont,
      activeSize: detectedSize,
      activeColor: detectedColor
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

  const handleSelectFont = (fontObj) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ fontFamily: fontObj.css });
      setMenuState((prev) => ({ ...prev, activeFont: fontObj.id }));
    } else {
      onBlockFontChange?.(fontObj.id);
      setMenuState((prev) => ({ ...prev, activeFont: fontObj.id }));
    }
  };

  const handleSelectSize = (sz) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ fontSize: sz });
      setMenuState((prev) => ({ ...prev, activeSize: sz }));
    } else {
      onBlockSizeChange?.(sz);
      setMenuState((prev) => ({ ...prev, activeSize: sz }));
    }
  };

  const handleSelectColor = (hex) => {
    if (menuState.isSelectionMode && savedRangeRef.current) {
      applyStyleToSelection({ color: hex });
      setMenuState((prev) => ({ ...prev, activeColor: hex }));
    } else {
      onBlockColorChange?.(hex);
      setMenuState((prev) => ({ ...prev, activeColor: hex }));
    }
  };

  const handleApplyToWholeBlock = () => {
    const { activeFont, activeSize, activeColor } = menuState;
    if (activeFont && onBlockFontChange) {
      const matched = AVAILABLE_FONTS.find(
        (f) => f.id === activeFont || f.css === activeFont
      );
      onBlockFontChange(matched ? matched.id : activeFont);
    }
    if (activeSize && onBlockSizeChange) onBlockSizeChange(activeSize);
    if (activeColor && onBlockColorChange) onBlockColorChange(activeColor);
    setMenuState((prev) => ({ ...prev, isOpen: false }));
  };

  const isEmpty = !stripRichHtml(value || "").trim();
  const minHeightPx = Math.max(2, rows) * 24 + 16;

  return (
    <div className="relative">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onPaste={handlePaste}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onContextMenu={handleContextMenu}
        className={`w-full px-3 py-2 rounded-lg border border-gray-300 bg-white leading-relaxed focus:outline-none focus:border-[#8B1A1A] focus:ring-2 focus:ring-[#8B1A1A]/15 whitespace-pre-wrap break-words transition-shadow ${className}`}
        style={{
          minHeight: `${minHeightPx}px`,
          ...style
        }}
      />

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
        sizeOptions={sizeOptions}
        onSelectFont={handleSelectFont}
        onSelectSize={handleSelectSize}
        onSelectColor={handleSelectColor}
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
 * Hỗ trợ chuột phải để đổi nhanh Phông chữ, Cỡ chữ & Màu chữ của tiêu đề đó.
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
  const [menuPos, setMenuPos] = useState(null);

  const handleContextMenu = (e) => {
    if (!onFontChange && !onSizeChange && !onColorChange) return;
    e.preventDefault();
    e.stopPropagation();
    setMenuPos({ x: e.clientX, y: e.clientY });
  };

  return (
    <>
      <input
        type="text"
        value={value}
        onChange={onChange}
        onContextMenu={handleContextMenu}
        placeholder={placeholder}
        className={className}
        style={{
          ...(fontValue ? { fontFamily: getFontFamilyCss(fontValue) } : {}),
          ...(colorValue ? { color: colorValue } : {}),
          ...style
        }}
      />

      <TextFormatContextMenu
        isOpen={Boolean(menuPos)}
        position={menuPos || { x: 0, y: 0 }}
        isSelectionMode={false}
        currentFont={fontValue}
        currentSize={sizeValue}
        currentColor={colorValue}
        sizeOptions={sizeOptions}
        onSelectFont={onFontChange ? (f) => onFontChange(f.id) : undefined}
        onSelectSize={onSizeChange}
        onSelectColor={onColorChange}
        onClose={() => setMenuPos(null)}
      />
    </>
  );
}
