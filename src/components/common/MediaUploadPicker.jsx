import React, { useState, useEffect, useRef } from "react";
import ImageCropModal from "./ImageCropModal";
import UiTooltip from "./Tooltip";
import {
  Upload,
  Crop,
  Link2,
  Image as ImageIcon,
  Video,
  Film,
  Layers,
  Layout,
  Check,
  FolderOpen,
  Info,
  HelpCircle,
  ArrowUp,
  ArrowDown,
  Crosshair
} from "lucide-react";
import {
  convertGoogleDriveUrl,
  detectMediaType,
  getSafeMediaUrl,
  PRESET_LIBRARY_IMAGES
} from "../../utils/mediaUtils";

export default function MediaUploadPicker({
  mediaUrl = "",
  onMediaUrlChange,
  mediaType = "image",
  onMediaTypeChange,
  displayMode = "standard",
  onDisplayModeChange,
  overlayText = "",
  onOverlayTextChange,
  objectPosition = "50% 50%",
  onObjectPositionChange,
  onAspectModeChange,
  title = "Tùy Chỉnh Media",
  showDisplayMode = true,
  className = ""
}) {
  const [activeSourceTab, setActiveSourceTab] = useState("upload"); // 'upload' | 'link' | 'library'
  const [inputUrl, setInputUrl] = useState(mediaUrl || "");
  const [urlMessage, setUrlMessage] = useState(null);
  const [uploadFileName, setUploadFileName] = useState("");
  const [showCropModal, setShowCropModal] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (mediaUrl && !mediaUrl.startsWith("data:")) {
      setInputUrl(mediaUrl);
    } else if (!mediaUrl) {
      setInputUrl("");
    }
  }, [mediaUrl]);

  const processSelectedFile = (file) => {
    if (!file) return;

    setUploadFileName(file.name);
    const isVideo = file.type.startsWith("video/");
    const isGif = file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (typeof dataUrl === "string") {
        onMediaUrlChange(dataUrl);
        setInputUrl(dataUrl.slice(0, 40) + "...");
        if (isVideo && onMediaTypeChange) {
          onMediaTypeChange("video");
        } else if (isGif && onMediaTypeChange) {
          onMediaTypeChange("gif");
        } else if (onMediaTypeChange) {
          onMediaTypeChange("image");
        }
        setUrlMessage({
          type: "success",
          text: `Đã tải: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e) => {
    processSelectedFile(e.target.files?.[0]);
  };

  const handleDropFile = (e) => {
    e.preventDefault();
    processSelectedFile(e.dataTransfer.files?.[0]);
  };

  const handleApplyUrl = (overrideUrl) => {
    const targetUrl = (overrideUrl !== undefined ? overrideUrl : inputUrl).trim();
    if (!targetUrl) return;

    let finalUrl = targetUrl;
    const detected = detectMediaType(targetUrl);

    if (targetUrl.includes("drive.google.com") || targetUrl.includes("docs.google.com")) {
      const isVideoMode = mediaType === "video" || detected === "video";
      finalUrl = convertGoogleDriveUrl(targetUrl, isVideoMode);
      setUrlMessage({
        type: "success",
        text: "Đã tối ưu link Google Drive tương thích hiển thị."
      });
    } else if (targetUrl.includes("youtube.com") || targetUrl.includes("youtu.be")) {
      if (onMediaTypeChange) onMediaTypeChange("video");
      setUrlMessage({
        type: "success",
        text: "Đã nhận diện video YouTube."
      });
    } else if (targetUrl.toLowerCase().endsWith(".gif")) {
      if (onMediaTypeChange) onMediaTypeChange("gif");
      setUrlMessage({
        type: "success",
        text: "Đã nhận diện ảnh động GIF."
      });
    } else {
      setUrlMessage({
        type: "info",
        text: "Đã áp dụng liên kết media."
      });
    }

    onMediaUrlChange(finalUrl);
  };

  const handleSelectPreset = (preset) => {
    onMediaUrlChange(preset.url);
    setInputUrl(preset.url);
    if (onMediaTypeChange) onMediaTypeChange(preset.type || "image");
    setUrlMessage({
      type: "success",
      text: `Đã chọn: ${preset.name}`
    });
  };

  const safeUrl = getSafeMediaUrl(mediaUrl, mediaType === "video");

  return (
    <div className={`p-3.5 rounded-2xl bg-white border border-stone-200/90 shadow-sm space-y-3 ${className}`}>
      {/* Header gọn + Chế độ hiển thị */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <ImageIcon className="w-4 h-4 text-[#8B1A1A] shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] truncate">
            {title}
          </h4>
          <UiTooltip
            content={
              showDisplayMode
                ? "Tải ảnh/video từ máy, dán link Google Drive/YouTube và chọn kiểu khung hiển thị."
                : "Tải ảnh từ máy, dán link Google Drive/Web hoặc chọn ảnh từ kho tư liệu."
            }
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-100 hover:bg-amber-100 text-stone-500 cursor-help">
              <Info className="w-3 h-3" />
            </span>
          </UiTooltip>
        </div>

        {showDisplayMode && onDisplayModeChange && (
          <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-xl border border-stone-200 shrink-0">
            {[
              { id: "standard", label: "Chuẩn", icon: Layout, tip: "Khung chân dung chuẩn bên cạnh nội dung" },
              { id: "banner", label: "Banner", icon: Layers, tip: "Ảnh bìa khổ rộng toàn chiều ngang trang" },
              { id: "overlay", label: "Kèm chữ", icon: Film, tip: "Ảnh nền toàn khung kèm chữ khẩu hiệu nổi bật" }
            ].map((dm) => {
              const ModeIcon = dm.icon;
              const isActive = (displayMode || "standard") === dm.id;
              return (
                <UiTooltip key={dm.id} content={dm.tip}>
                  <button
                    type="button"
                    onClick={() => onDisplayModeChange(dm.id)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#8B1A1A] text-white shadow-xs"
                        : "text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    <ModeIcon className="w-3 h-3" />
                    <span>{dm.label}</span>
                  </button>
                </UiTooltip>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabs chọn nguồn Media */}
      <div className="flex flex-wrap items-center gap-1.5">
        <UiTooltip content="Chọn hoặc kéo thả file ảnh (JPG, PNG, GIF) hoặc video (MP4) từ máy tính">
          <button
            type="button"
            onClick={() => setActiveSourceTab("upload")}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSourceTab === "upload"
                ? "bg-amber-100 text-amber-950 border border-amber-300"
                : "bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200"
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-amber-700" />
            <span>Tải từ máy</span>
          </button>
        </UiTooltip>

        <UiTooltip content="Dán đường dẫn ảnh Web, Google Drive (tự động chuyển đổi) hoặc YouTube">
          <button
            type="button"
            onClick={() => setActiveSourceTab("link")}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSourceTab === "link"
                ? "bg-amber-100 text-amber-950 border border-amber-300"
                : "bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200"
            }`}
          >
            <Link2 className="w-3.5 h-3.5 text-amber-700" />
            <span>Link Web / Drive</span>
          </button>
        </UiTooltip>

        <UiTooltip content="Chọn nhanh ảnh tư liệu lịch sử Đại Việt có sẵn">
          <button
            type="button"
            onClick={() => setActiveSourceTab("library")}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSourceTab === "library"
                ? "bg-amber-100 text-amber-950 border border-amber-300"
                : "bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-700" />
            <span>Kho ảnh mẫu</span>
          </button>
        </UiTooltip>
      </div>

      {/* 1. TAB TẢI FILE TỪ MÁY */}
      {activeSourceTab === "upload" && (
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*,video/mp4,video/webm,.gif"
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropFile}
            className="border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/30 hover:bg-amber-50/60 rounded-xl p-3.5 text-center cursor-pointer transition-colors flex items-center justify-center gap-3 group"
          >
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="text-left">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <span>Bấm chọn tệp hoặc kéo thả vào đây</span>
                <UiTooltip content="Hỗ trợ ảnh JPG, PNG, WebP, GIF động và video MP4/WebM">
                  <HelpCircle className="w-3.5 h-3.5 text-stone-400 hover:text-amber-700" />
                </UiTooltip>
              </span>
              {uploadFileName && (
                <span className="text-[11px] font-mono text-green-700 block mt-0.5">
                  Đã tải: {uploadFileName}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. TAB LIÊN KẾT WEB / GOOGLE DRIVE / YOUTUBE */}
      {activeSourceTab === "link" && (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleApplyUrl();
              }
            }}
            placeholder="Dán link ảnh, Google Drive hoặc YouTube..."
            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-gray-300 font-mono focus:outline-none focus:border-amber-500"
          />
          <UiTooltip content="Tự động chuyển đổi link chia sẻ Google Drive & YouTube sang dạng nhúng trực tiếp">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-stone-100 text-stone-500 cursor-help shrink-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </span>
          </UiTooltip>
          <button
            type="button"
            onClick={() => handleApplyUrl()}
            className="px-3 py-1.5 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Áp dụng</span>
          </button>
        </div>
      )}

      {/* 3. TAB THƯ VIỆN ẢNH MẪU ĐẠI VIỆT */}
      {activeSourceTab === "library" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PRESET_LIBRARY_IMAGES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className="p-1.5 rounded-xl border border-stone-200 hover:border-amber-400 bg-stone-50 hover:bg-amber-50/50 text-left transition-colors flex items-center gap-2 group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-stone-800 shrink-0 border border-stone-300">
                <img
                  src={preset.url}
                  alt={preset.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="overflow-hidden">
                <span className="text-[11px] font-bold text-stone-800 block truncate">
                  {preset.name}
                </span>
                <span className="text-[10px] text-stone-500 block truncate">
                  {preset.period}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Phản hồi ngắn */}
      {urlMessage && (
        <div
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 ${
            urlMessage.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{urlMessage.text}</span>
        </div>
      )}

      {/* Khẩu hiệu trên Banner / Kèm chữ */}
      {(displayMode === "banner" || displayMode === "overlay") && onOverlayTextChange && (
        <div className="pt-2 border-t border-stone-100">
          <input
            type="text"
            value={overlayText || ""}
            onChange={(e) => onOverlayTextChange(e.target.value)}
            placeholder="Nhập chữ khẩu hiệu hiển thị trên Banner..."
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 font-semibold text-amber-900 bg-amber-50/30 focus:outline-none focus:border-amber-500"
          />
        </div>
      )}

      {/* Thanh công cụ nhanh: Định dạng + Căn vị trí + Cắt ảnh */}
      {(onMediaTypeChange || (mediaType !== "video" && mediaUrl)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
          {onMediaTypeChange && (
            <div className="flex items-center gap-1">
              {[
                { id: "image", label: "Ảnh", icon: ImageIcon, tip: "Định dạng ảnh tĩnh" },
                { id: "gif", label: "GIF", icon: Film, tip: "Ảnh động GIF" },
                { id: "video", label: "Video", icon: Video, tip: "Video MP4 hoặc YouTube" }
              ].map((mt) => {
                const Icon = mt.icon;
                const isSelected = (mediaType || "image") === mt.id;
                return (
                  <UiTooltip key={mt.id} content={mt.tip}>
                    <button
                      type="button"
                      onClick={() => onMediaTypeChange(mt.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#0F2942] text-white border-[#0F2942]"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{mt.label}</span>
                    </button>
                  </UiTooltip>
                );
              })}
            </div>
          )}

          {mediaType !== "video" && mediaUrl && (
            <div className="flex items-center gap-1.5">
              {onObjectPositionChange && (
                <div className="flex items-center gap-0.5 bg-stone-100 p-0.5 rounded-lg border border-stone-200">
                  <UiTooltip content="Căn lấy phần trên (gương mặt / tiêu đề)">
                    <button
                      type="button"
                      onClick={() => onObjectPositionChange("50% 15%")}
                      aria-label="Căn phần trên"
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        objectPosition === "50% 15%"
                          ? "bg-white text-[#8B1A1A] shadow-xs"
                          : "text-stone-600 hover:bg-white/70"
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  </UiTooltip>
                  <UiTooltip content="Căn chính giữa khung hình">
                    <button
                      type="button"
                      onClick={() => onObjectPositionChange("50% 50%")}
                      aria-label="Căn giữa"
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        !objectPosition || objectPosition === "50% 50%"
                          ? "bg-white text-[#8B1A1A] shadow-xs"
                          : "text-stone-600 hover:bg-white/70"
                      }`}
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                    </button>
                  </UiTooltip>
                  <UiTooltip content="Căn lấy phần dưới khung hình">
                    <button
                      type="button"
                      onClick={() => onObjectPositionChange("50% 85%")}
                      aria-label="Căn phần dưới"
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        objectPosition === "50% 85%"
                          ? "bg-white text-[#8B1A1A] shadow-xs"
                          : "text-stone-600 hover:bg-white/70"
                      }`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </UiTooltip>
                </div>
              )}

              <UiTooltip content="Mở Studio cắt ảnh & kéo chọn vùng hiển thị vừa khung">
                <button
                  type="button"
                  onClick={() => setShowCropModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#8B1A1A] hover:bg-red-800 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5 text-amber-300" />
                  <span>Cắt / Chỉnh ảnh</span>
                </button>
              </UiTooltip>
            </div>
          )}
        </div>
      )}

      {/* Modal Cắt & Kéo Chỉnh Ảnh */}
      <ImageCropModal
        isOpen={showCropModal}
        onClose={() => setShowCropModal(false)}
        imageUrl={safeUrl}
        currentObjectPosition={objectPosition || "50% 50%"}
        onApplyPosition={(pos) => {
          if (onObjectPositionChange) onObjectPositionChange(pos);
          setUrlMessage({
            type: "success",
            text: `Đã căn khung (${pos})`
          });
        }}
        onApplyCroppedImage={(croppedDataUrl) => {
          onMediaUrlChange(croppedDataUrl);
          setUrlMessage({
            type: "success",
            text: "Đã cắt và lưu ảnh vừa khung!"
          });
        }}
        onApplyAspectMode={(mode) => {
          if (onAspectModeChange) onAspectModeChange(mode);
        }}
      />
    </div>
  );
}
