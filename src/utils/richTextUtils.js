import React from "react";

const ALLOWED_TAGS = new Set(["SPAN", "B", "STRONG", "I", "EM", "U", "BR", "P", "DIV"]);
const ALLOWED_STYLES = new Set([
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-decoration",
  "background-color"
]);

/**
 * Kiểm tra chuỗi có chứa thẻ HTML định dạng hay chỉ là văn bản thuần.
 */
export function containsRichHtml(text) {
  if (!text || typeof text !== "string") return false;
  return /<(span|b|strong|i|em|u|br|p|div)\b[^>]*>/i.test(text);
}

/**
 * Chuyển văn bản thuần thành HTML an toàn để nạp vào contentEditable.
 */
export function escapePlainTextToHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r\n|\r|\n/g, "\n");
}

/**
 * Làm sạch HTML inline, chỉ giữ các thẻ và thuộc tính style an toàn (font, size, color, B/I/U).
 */
export function sanitizeRichHtml(html) {
  if (!html || typeof html !== "string") return "";
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return escapePlainTextToHtml(html.replace(/<[^>]+>/g, ""));
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, "text/html");
    const root = doc.body.firstChild;
    if (!root) return "";

    const cleanNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
      }

      if (node.nodeType !== Node.ELEMENT_NODE) {
        return "";
      }

      const tag = node.tagName.toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME" || tag === "OBJECT") {
        return "";
      }

      const childrenHtml = Array.from(node.childNodes).map(cleanNode).join("");

      if (!ALLOWED_TAGS.has(tag)) {
        return childrenHtml;
      }

      if (tag === "BR") {
        return "<br>";
      }

      // Lọc thuộc tính style an toàn
      const stylePairs = [];
      if (node.hasAttribute("style")) {
        const rawStyle = node.getAttribute("style") || "";
        rawStyle.split(";").forEach((decl) => {
          const idx = decl.indexOf(":");
          if (idx === -1) return;
          const prop = decl.slice(0, idx).trim().toLowerCase();
          const val = decl.slice(idx + 1).trim();
          if (
            ALLOWED_STYLES.has(prop) &&
            val &&
            !/expression\s*\(|javascript:|url\s*\(/i.test(val)
          ) {
            stylePairs.push(`${prop}: ${val}`);
          }
        });
      }

      const lowerTag = tag.toLowerCase();
      const styleAttr = stylePairs.length > 0 ? ` style="${stylePairs.join("; ").replace(/"/g, "'")}"` : "";
      return `<${lowerTag}${styleAttr}>${childrenHtml}</${lowerTag}>`;
    };

    return Array.from(root.childNodes).map(cleanNode).join("");
  } catch {
    return escapePlainTextToHtml(html);
  }
}

/**
 * Trích xuất văn bản thuần từ HTML (dùng cho tìm kiếm hoặc kiểm tra rỗng).
 */
export function stripRichHtml(text) {
  if (!text || typeof text !== "string") return "";
  if (!containsRichHtml(text)) return text;
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(text, "text/html");
      return doc.body.textContent || "";
    } catch {
      return text.replace(/<[^>]+>/g, "");
    }
  }
  return text.replace(/<[^>]+>/g, "");
}

/**
 * Component hiển thị an toàn cả văn bản thuần lẫn văn bản đã định dạng màu/font/cỡ từng đoạn.
 */
export function FormattedText({ text, className = "", style = {}, as: Component = "div" }) {
  if (!text) return null;
  if (containsRichHtml(text)) {
    const safeHtml = sanitizeRichHtml(text);
    return React.createElement(Component, {
      className,
      style,
      dangerouslySetInnerHTML: { __html: safeHtml }
    });
  }
  return React.createElement(Component, { className, style }, text);
}
