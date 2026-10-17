// Bộ công cụ chuyển đổi & xử lý liên kết đa phương tiện (Ảnh, GIF, Video, Google Drive)

/**
 * Chuyển đổi link Google Drive thông thường sang CDN link trực tiếp hiển thị được trên thẻ <img> và <video>
 * Hỗ trợ các định dạng:
 * - https://drive.google.com/file/d/FILE_ID/view...
 * - https://drive.google.com/open?id=FILE_ID
 * - https://drive.google.com/uc?id=FILE_ID
 * - https://drive.google.com/file/d/FILE_ID/preview
 */
export function convertGoogleDriveUrl(url, forVideo = false) {
  if (!url || typeof url !== "string") return url || "";
  const trimmed = url.trim();

  // Kiểm tra link Google Drive
  const driveRegex = /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=|file\/u\/\d+\/d\/)|docs\.google\.com\/file\/d\/)([a-zA-Z0-9_-]+)/;
  const match = trimmed.match(driveRegex);

  if (match && match[1]) {
    const fileId = match[1];
    if (forVideo) {
      // Google Drive video player iframe
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    // Googleusercontent direct image CDN
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  return trimmed;
}

/**
 * Tự động nhận diện loại Media dựa vào URL hoặc chuỗi Data URL
 * Trả về: 'youtube' | 'video' | 'gif' | 'drive' | 'image'
 */
export function detectMediaType(url) {
  if (!url || typeof url !== "string") return "image";
  const lower = url.toLowerCase().trim();

  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "youtube";
  }

  if (lower.includes("drive.google.com") || lower.includes("docs.google.com")) {
    return "drive";
  }

  if (lower.endsWith(".gif") || lower.startsWith("data:image/gif")) {
    return "gif";
  }

  if (
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".ogg") ||
    lower.startsWith("data:video/")
  ) {
    return "video";
  }

  return "image";
}

/**
 * Chuẩn hóa URL hiển thị an toàn cho thẻ img hoặc video/iframe
 */
export function getSafeMediaUrl(url, isVideo = false) {
  if (!url || typeof url !== "string") return "/images/ho-quy-ly.jpg";
  const trimmed = url.trim();

  // Nếu là Google Drive
  if (trimmed.includes("drive.google.com") || trimmed.includes("docs.google.com")) {
    return convertGoogleDriveUrl(trimmed, isVideo);
  }

  // Nếu là YouTube
  if (trimmed.includes("youtube.com") || trimmed.includes("youtu.be")) {
    const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([\w-]{11})/);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}`;
    }
  }

  return trimmed;
}

/**
 * Thư viện hình ảnh lịch sử có sẵn trong hệ thống
 */
export const PRESET_LIBRARY_IMAGES = [
  {
    name: "Cải cách Hồ Quý Ly",
    period: "Thế kỷ XIV - XV",
    url: "/images/ho-quy-ly.jpg",
    type: "image",
    desc: "Khát vọng canh tân toàn diện thời Đại Ngu"
  },
  {
    name: "Cải cách Lê Thánh Tông",
    period: "Thế kỷ XV",
    url: "/images/le-thanh-tong.jpg",
    type: "image",
    desc: "Đỉnh cao thiết chế quân chủ & Luật Hồng Đức"
  },
  {
    name: "Cải cách Minh Mạng",
    period: "Thế kỷ XIX",
    url: "/images/minh-mang.jpg",
    type: "image",
    desc: "Thống nhất hành chính & 30 tỉnh - 1 phủ Thừa Thiên"
  },
  {
    name: "Ảnh Bìa Thư Pháp Hero Banner",
    period: "Toàn cảnh",
    url: "/images/banner-bia.jpg",
    type: "image",
    desc: "Bản đồ di sản & Tinh hoa Đại Việt"
  },
  {
    name: "Logo Đại Việt Duy Tân",
    period: "Biểu tượng",
    url: "/images/Logo.jpg",
    type: "image",
    desc: "Biểu trưng không gian học liệu số"
  }
];

