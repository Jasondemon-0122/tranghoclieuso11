import React, { useState, useEffect } from "react";
import { useAppStore } from "../../store/useAppStore";

export default function DaiVietLogo({ className = "w-full h-full", customSrc = null, alt = "Biểu tượng Đại Việt Duy Tân" }) {
  const { siteData } = useAppStore();
  const primarySrc = customSrc || siteData?.logoUrl || "/images/Logo.jpg";

  const [currentSrcIndex, setCurrentSrcIndex] = useState(0);
  const [hasError, setHasError] = useState(false);

  // Danh sách các đường dẫn dự phòng để đảm bảo 100% hiển thị thành công
  const candidatePaths = [
    primarySrc,
    "/images/Logo.jpg",
    "/images/logo.png",
    "/images/logo.jpg",
    "/logo.png",
    "/logo.jpg"
  ];

  // Khi siteData.logoUrl hoặc customSrc thay đổi từ CMS, reset lại index
  useEffect(() => {
    setCurrentSrcIndex(0);
    setHasError(false);
  }, [primarySrc]);

  const handleImageError = () => {
    if (currentSrcIndex < candidatePaths.length - 1) {
      setCurrentSrcIndex((prev) => prev + 1);
    } else {
      setHasError(true);
    }
  };

  if (!hasError) {
    return (
      <img
        src={candidatePaths[currentSrcIndex]}
        alt={alt}
        onError={handleImageError}
        className={`${className} object-contain select-none`}
        loading="eager"
      />
    );
  }

  // Bản vẽ Vector SVG dự phòng chuẩn tỷ lệ nếu file ảnh trên ổ đĩa bị mất
  return (
    <svg
      viewBox="0 0 300 300"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={alt}
    >
      <rect x="6" y="6" width="288" height="288" rx="8" fill="#FBF8F1" stroke="#0F2942" strokeWidth="10" />
      <rect x="20" y="20" width="260" height="260" rx="4" fill="none" stroke="#C59B27" strokeWidth="4" />

      {/* Cây bút lông vàng đồng */}
      <g fill="#C59B27">
        <path d="M72 48 C72 43, 80 43, 80 48 L80 62 L72 62 Z" />
        <rect x="67" y="65" width="18" height="90" rx="2" />
        <path d="M64 160 L88 160 L91 198 L61 198 Z" />
        <rect x="66" y="168" width="3" height="22" fill="#FBF8F1" />
        <path d="M62 204 C54 225, 62 246, 76 262 C90 246, 98 225, 90 204 L84 224 L79 208 L72 222 Z" />
      </g>

      {/* Mái đình & Ngôi sao trung tâm */}
      <g>
        <path
          d="M126 75 Q140 75 148 62 L212 62 Q220 75 234 75 Q225 90 205 90 L155 90 Q135 90 126 75 Z"
          fill="#0F2942"
        />
        <path
          d="M110 112 Q125 112 138 95 L222 95 Q235 112 250 112 Q242 135 215 135 L145 135 Q118 135 110 112 Z"
          fill="#0F2942"
        />
        <circle cx="180" cy="112" r="24" fill="#FBF8F1" />
        <path
          d="M180 74 L187 105 L218 112 L187 119 L180 150 L173 119 L142 112 L173 105 Z"
          fill="#C59B27"
        />
      </g>

      {/* Cổng thành đá Thành Tây Đô */}
      <g fill="#0F2942">
        <path d="M122 172 L238 172 L244 242 L216 242 L216 218 A36 36 0 0 0 144 218 L144 242 L116 242 Z" />
        <path
          d="M136 242 L136 218 A44 44 0 0 1 224 218 L224 242"
          fill="none"
          stroke="#FBF8F1"
          strokeWidth="4"
        />
        <rect x="115" y="246" width="24" height="12" />
        <rect x="221" y="246" width="24" height="12" />
      </g>
    </svg>
  );
}

