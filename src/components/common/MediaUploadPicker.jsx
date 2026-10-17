import React, { useState, useEffect, useRef } from "react";
import ImageCropModal from "./ImageCropModal";
import {
  Upload,
  Crop,
  Move,
  Link2,
  Image as ImageIcon,
  Video,
  Film,
  Sparkles,
  Layers,
  Layout,
  Check,
  AlertCircle,
  FolderOpen,
  Eye,
  RefreshCw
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
  title = "Tùy Biến Khung Media & Dạng Hiển Thị",
  showDisplayMode = true,
  className = ""
}) {
  const [activeSourceTab, setActiveSourceTab] = useState("upload"); // 'upload' | 'link' | 'library'
  const [inputUrl, setInputUrl] = useState(mediaUrl || "");
  const [urlMessage, setUrlMessage] = useState(null);
  const [uploadFileName, setUploadFileName] = useState("");
  const [showCropModal, setShowCropModal] = useState(false);
  const fileInputRef = useRef(null);

  // Đồng bộ inputUrl khi mediaUrl bên ngoài thay đổi
  useEffect(() => {
    if (mediaUrl && !mediaUrl.startsWith("data:")) {
      setInputUrl(mediaUrl);
    } else if (!mediaUrl) {
      setInputUrl("");
    }
  }, [mediaUrl]);

  // Xử lý tệp được chọn hoặc kéo thả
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
          text: `✓ Đã tải lên thành công: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`
        });
      }
    };
    reader.readAsDataURL(file);
  };

  // Xử lý upload file từ input máy tính
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    processSelectedFile(file);
  };

  // Xử lý kéo thả file từ ngoài desktop vào
  const handleDropFile = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    processSelectedFile(file);
  };

  // Xử lý áp dụng URL từ Web / Google Drive / YouTube
  const handleApplyUrl = (overrideUrl) => {
    const targetUrl = (overrideUrl !== undefined ? overrideUrl : inputUrl).trim();
    if (!targetUrl) return;

    let finalUrl = targetUrl;
    const detected = detectMediaType(targetUrl);

    // Chuyển đổi link Google Drive nếu có
    if (targetUrl.includes("drive.google.com") || targetUrl.includes("docs.google.com")) {
      const isVideoMode = mediaType === "video" || detected === "video";
      finalUrl = convertGoogleDriveUrl(targetUrl, isVideoMode);
      setUrlMessage({
        type: "success",
        text: "✓ Đã tự động nhận diện & tối ưu hóa link Google Drive tương thích hiển thị 100%!"
      });
    } else if (targetUrl.includes("youtube.com") || targetUrl.includes("youtu.be")) {
      if (onMediaTypeChange) onMediaTypeChange("video");
      setUrlMessage({
        type: "success",
        text: "✓ Đã nhận diện link video YouTube và thiết lập chế độ phát video nhúng!"
      });
    } else if (targetUrl.toLowerCase().endsWith(".gif")) {
      if (onMediaTypeChange) onMediaTypeChange("gif");
      setUrlMessage({
        type: "success",
        text: "✓ Đã nhận diện ảnh động GIF lịch sử sống động!"
      });
    } else {
      setUrlMessage({
        type: "info",
        text: "✓ Đã áp dụng liên kết hình ảnh web."
      });
    }

    onMediaUrlChange(finalUrl);
  };

  // Chọn từ thư viện mẫu
  const handleSelectPreset = (preset) => {
    onMediaUrlChange(preset.url);
    setInputUrl(preset.url);
    if (onMediaTypeChange) onMediaTypeChange(preset.type || "image");
    setUrlMessage({
      type: "success",
      text: `✓ Đã chọn ảnh mẫu: ${preset.name}`
    });
  };

  const safeUrl = getSafeMediaUrl(mediaUrl, mediaType === "video");
  const isVideo = mediaType === "video" || safeUrl.includes("youtube.com/embed") || safeUrl.startsWith("data:video");
  const isGif = mediaType === "gif" || safeUrl.toLowerCase().endsWith(".gif");

  return (
    <div className={`p-4 rounded-2xl bg-white border border-stone-200/90 shadow-sm space-y-4 ${className}`}>
      {/* Tiêu đề & Chọn Dạng Hiển Thị (Display Mode) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>{title}</span>
          </h4>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {showDisplayMode ? (
              <span>Tùy biến khung ảnh thành <b>Banner khổ rộng</b>, <b>Video YouTube</b>, <b>Ảnh động GIF</b> hoặc <b>Khung ảnh kèm chữ</b>.</span>
            ) : (
              <span>Tải ảnh từ máy tính, dán liên kết Google Drive hoặc chọn ảnh tư liệu lịch sử Đại Việt.</span>
            )}
          </p>
        </div>

        {/* Nút chuyển chế độ hiển thị Display Mode */}
        {showDisplayMode && onDisplayModeChange && (
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200 shrink-0">
            {[
              { id: "standard", label: "Khung Chuẩn", icon: Layout },
              { id: "banner", label: "Banner Rộng", icon: Layers },
              { id: "overlay", label: "Kèm Chữ Nổi Bật", icon: Film }
            ].map((dm) => {
              const ModeIcon = dm.icon;
              const isActive = (displayMode || "standard") === dm.id;
              return (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => onDisplayModeChange(dm.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg flex items-center gap-1 transition ${
                    isActive
                      ? "bg-[#8B1A1A] text-white shadow-xs"
                      : "text-stone-700 hover:bg-stone-200"
                  }`}
                  title={`Chuyển sang chế độ ${dm.label}`}
                >
                  <ModeIcon className="w-3.5 h-3.5" />
                  <span>{dm.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabs chọn nguồn Media: Upload • Dán Link • Thư viện */}
      <div className="flex items-center gap-1.5 border-b border-stone-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSourceTab("upload")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
            activeSourceTab === "upload"
              ? "bg-amber-100 text-amber-950 border border-amber-300"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Upload className="w-3.5 h-3.5 text-amber-700" />
          <span>Tải File Từ Máy (Ảnh / Video / GIF)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSourceTab("link")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
            activeSourceTab === "link"
              ? "bg-amber-100 text-amber-950 border border-amber-300"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Link2 className="w-3.5 h-3.5 text-amber-700" />
          <span>Liên Kết Web / Google Drive / YouTube</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSourceTab("library")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
            activeSourceTab === "library"
              ? "bg-amber-100 text-amber-950 border border-amber-300"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-700" />
          <span>Thư Viện Ảnh Mẫu</span>
        </button>
      </div>

      {/* 1. TAB TẢI FILE TỪ MÁY */}
      {activeSourceTab === "upload" && (
        <div className="space-y-3">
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
            className="border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/40 hover:bg-amber-50/70 rounded-xl p-5 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center group-hover:scale-110 transition shadow-sm">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-stone-800 block">
                Bấm vào đây để chọn tệp hoặc kéo thả ảnh trực tiếp từ máy tính
              </span>
              <span className="text-[11px] text-stone-500">
                Hỗ trợ ảnh JPG, PNG, WebP; ảnh động GIF; hoặc video bài học MP4 / WebM
              </span>
            </div>
            {uploadFileName && (
              <span className="text-[11px] font-mono text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200 font-bold">
                ✓ Đã tải: {uploadFileName}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 2. TAB LIÊN KẾT WEB / GOOGLE DRIVE / YOUTUBE */}
      {activeSourceTab === "link" && (
        <div className="space-y-2.5">
          <div className="flex gap-2">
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
              placeholder="Dán liên kết ảnh, Google Drive (drive.google.com/...) hoặc link YouTube..."
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-gray-300 font-mono focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => handleApplyUrl()}
              className="px-3.5 py-2 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-sm transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Áp Dụng</span>
            </button>
          </div>

          <div className="text-[11px] text-stone-500 space-y-0.5">
            <p>💡 <b>Hỗ trợ link Google Drive:</b> Tự động đổi link chia sẻ Drive sang ảnh/video trực tiếp không bị chặn (Hệ thống tự động chuyển đổi khi bấm Áp Dụng hoặc phím Enter).</p>
            <p>💡 <b>Hỗ trợ link YouTube:</b> Tự động nhúng video tư liệu bài học vào khung bài học.</p>
          </div>
        </div>
      )}

      {/* 3. TAB THƯ VIỆN ẢNH MẪU ĐẠI VIỆT */}
      {activeSourceTab === "library" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PRESET_LIBRARY_IMAGES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className="p-2 rounded-xl border border-stone-200 hover:border-amber-400 bg-stone-50 hover:bg-amber-50/50 text-left transition flex items-center gap-2.5 group"
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-800 shrink-0 border border-stone-300">
                <img
                  src={preset.url}
                  alt={preset.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="overflow-hidden">
                <span className="text-xs font-bold text-stone-800 block truncate group-hover:text-amber-950">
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

      {/* Thông báo phản hồi nếu có */}
      {urlMessage && (
        <div
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
            urlMessage.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{urlMessage.text}</span>
        </div>
      )}

      {/* Tùy chọn chữ mô tả / Slogan cho chế độ Banner hoặc Kèm Chữ */}
      {(displayMode === "banner" || displayMode === "overlay") && onOverlayTextChange && (
        <div className="pt-2 border-t border-stone-200">
          <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">
            Chữ khẩu hiệu / Lời tựa hiển thị trên Banner hoặc Khung Kèm Chữ
          </label>
          <input
            type="text"
            value={overlayText || ""}
            onChange={(e) => onOverlayTextChange(e.target.value)}
            placeholder="Ví dụ: Đột phá tiền tệ & Cải cách văn hóa thời Đại Ngu..."
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 font-bold text-amber-900 bg-amber-50/30 focus:outline-none focus:border-amber-500"
          />
        </div>
      )}

      {/* Chọn loại Media thủ công nếu cần */}
      {onMediaTypeChange && (
        <div className="flex items-center justify-between pt-2 border-t border-stone-200 text-xs">
          <span className="font-semibold text-stone-600">Định dạng Media:</span>
          <div className="flex items-center gap-1.5">
            {[
              { id: "image", label: "Ảnh Tĩnh", icon: ImageIcon },
              { id: "gif", label: "Ảnh Động GIF", icon: Film },
              { id: "video", label: "Video", icon: Video }
            ].map((mt) => {
              const Icon = mt.icon;
              const isSelected = (mediaType || "image") === mt.id;
              return (
                <button
                  key={mt.id}
                  type="button"
                  onClick={() => onMediaTypeChange(mt.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 border transition ${
                    isSelected
                      ? "bg-[#0F2942] text-white border-[#0F2942]"
                      : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{mt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. CHỨC NĂNG CROP & KÉO CHỈNH ẢNH CHO VỪA KHUNG (STUDIO CROP TOOL) */}
      {mediaType !== "video" && mediaUrl && (
        <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-amber-400 bg-stone-900 shrink-0 relative shadow-sm">
              <img
                src={safeUrl}
                alt="Thumbnail preview"
                className="w-full h-full object-cover select-none"
                style={{ objectPosition: objectPosition || "50% 50%" }}
              />
            </div>
            <div>
              <span className="text-xs font-bold text-[#0F2942] flex items-center gap-1.5">
                <Crop className="w-4 h-4 text-amber-700" />
                <span>Cắt & Kéo Chỉnh Khung Hình</span>
              </span>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                Vị trí: <strong>{objectPosition || "50% 50%"}</strong> • Kéo chỉnh để không bị khuất ảnh
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {/* Phím tắt căn vị trí nhanh */}
            {onObjectPositionChange && (
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-amber-200 text-[10px] font-bold shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    onObjectPositionChange("50% 15%");
                    setUrlMessage({ type: "info", text: "✓ Đã căn lấy phần trên (đầu người/tiêu đề)" });
                  }}
                  className="px-2 py-1 rounded-lg hover:bg-amber-100 text-stone-700 transition"
                  title="Căn phần trên (thường là gương mặt hoặc tiêu đề)"
                >
                  Trên ⬆️
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onObjectPositionChange("50% 50%");
                    setUrlMessage({ type: "info", text: "✓ Đã căn chính giữa khung hình" });
                  }}
                  className="px-2 py-1 rounded-lg hover:bg-amber-100 text-stone-700 transition"
                  title="Căn chính giữa"
                >
                  Giữa ⏺️
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onObjectPositionChange("50% 85%");
                    setUrlMessage({ type: "info", text: "✓ Đã căn lấy phần dưới" });
                  }}
                  className="px-2 py-1 rounded-lg hover:bg-amber-100 text-stone-700 transition"
                  title="Căn phần dưới"
                >
                  Dưới ⬇️
                </button>
              </div>
            )}

            {/* Nút mở Studio Crop Modal */}
            <button
              type="button"
              onClick={() => setShowCropModal(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B1A1A] to-red-800 hover:from-red-800 hover:to-red-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-md hover:shadow-lg transition active:scale-95 cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5 text-amber-300" />
              <span>✂️ Mở Studio Cắt / Kéo Ảnh</span>
            </button>
          </div>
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
            text: `✓ Đã lưu vị trí căn chỉnh khung hình (${pos})!`
          });
        }}
        onApplyCroppedImage={(croppedDataUrl) => {
          onMediaUrlChange(croppedDataUrl);
          setUrlMessage({
            type: "success",
            text: "✓ Đã cắt và lưu ảnh vừa vặn với khung hình thành công!"
          });
        }}
      />
    </div>
  );
}

