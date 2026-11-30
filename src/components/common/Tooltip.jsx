import React from "react";

/**
 * Tooltip chuẩn Tailwind Design System:
 * Hiện diễn giải ngắn mượt mà khi giáo viên rê chuột hoặc focus bàn phím vào icon/nút.
 */
export default function Tooltip({
  content,
  children,
  position = "top",
  align = "center",
  className = "",
  maxWidth = "max-w-[240px]"
}) {
  if (!content) return children;

  const horizontalAlign =
    align === "right"
      ? "right-0"
      : align === "left"
      ? "left-0"
      : "left-1/2 -translate-x-1/2";

  const arrowAlign =
    align === "right"
      ? "right-3"
      : align === "left"
      ? "left-3"
      : "left-1/2 -translate-x-1/2";

  const posClasses = {
    top: `bottom-full ${horizontalAlign} mb-2`,
    bottom: `top-full ${horizontalAlign} mt-2`,
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2"
  };

  const arrowClasses = {
    top: `top-full ${arrowAlign} border-t-[#0F2942] border-x-transparent border-b-transparent`,
    bottom: `bottom-full ${arrowAlign} border-b-[#0F2942] border-x-transparent border-t-transparent`,
    left: "left-full top-1/2 -translate-y-1/2 border-l-[#0F2942] border-y-transparent border-r-transparent",
    right: "right-full top-1/2 -translate-y-1/2 border-r-[#0F2942] border-y-transparent border-l-transparent"
  };

  return (
    <span className={`relative inline-flex items-center group/tooltip ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${posClasses[position] || posClasses.top} z-[80] w-max ${maxWidth} px-2.5 py-1.5 rounded-lg bg-[#0F2942] text-white text-[11px] font-medium leading-snug shadow-xl border border-white/15 opacity-0 scale-95 group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:scale-100 transition-all duration-150 ease-out text-center whitespace-normal`}
      >
        {content}
        <span
          className={`absolute w-0 h-0 border-4 ${arrowClasses[position] || arrowClasses.top}`}
        />
      </span>
    </span>
  );
}
