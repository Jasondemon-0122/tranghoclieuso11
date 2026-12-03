import React, { useState, useRef, useEffect } from "react";
import {
  Crop,
  Move,
  MoveHorizontal,
  MoveVertical,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  X,
  Maximize2,
  Grid,
  Info,
  Scan
} from "lucide-react";
import UiTooltip from "./Tooltip";

export default function ImageCropModal({
  isOpen,
  onClose,
  imageUrl,
  currentObjectPosition = "50% 50%",
  onApplyPosition,
  onApplyCroppedImage,
  onApplyAspectMode
}) {
  if (!isOpen || !imageUrl) return null;

  // Phân tích vị trí ban đầu (ví dụ: "50% 50%")
  const initialPos = (() => {
    try {
      const parts = currentObjectPosition.split(" ");
      const x = parseFloat(parts[0]) || 50;
      const y = parseFloat(parts[1]) || 50;
      return { x, y };
    } catch (e) {
      return { x: 50, y: 50 };
    }
  })();

  const [aspectRatio, setAspectRatio] = useState("fit"); // 'fit' | '21:9' | '16:9' | '4:3' | '3:4' | '9:16' | '1:1'
  const [naturalDims, setNaturalDims] = useState(null); // { w, h, label }
  const [posX, setPosX] = useState(initialPos.x); // 0 -> 100%
  const [posY, setPosY] = useState(initialPos.y); // 0 -> 100%
  const [zoom, setZoom] = useState(1); // 0.5 -> 3x
  const [showGrid, setShowGrid] = useState(true);

  // Kéo thả chuột để căn chỉnh vị trí (Drag to pan)
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, posX: 50, posY: 50 });
  const containerRef = useRef(null);

  const handleMouseDown = (e) => {
    e.preventDefault();
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      posX,
      posY
    };
  };

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    const container = containerRef.current;
    if (!container) return;

    // Tỉ lệ phần trăm di chuyển
    const percentChangeX = -(dx / container.clientWidth) * 100;
    const percentChangeY = -(dy / container.clientHeight) * 100;

    const nextX = Math.min(100, Math.max(0, dragStartRef.current.posX + percentChangeX));
    const nextY = Math.min(100, Math.max(0, dragStartRef.current.posY + percentChangeY));

    setPosX(Math.round(nextX));
    setPosY(Math.round(nextY));
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Cắt ảnh bằng HTML5 Canvas
  const handleExportCanvasCrop = () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const srcW = img.naturalWidth;
        const srcH = img.naturalHeight;
        let targetW = 1200;
        let targetH = 675; // 16:9

        if (aspectRatio === "fit") {
          const maxEdge = 1600;
          const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
          targetW = Math.max(1, Math.round(srcW * scale));
          targetH = Math.max(1, Math.round(srcH * scale));
        } else if (aspectRatio === "21:9") {
          targetW = 1260;
          targetH = 540;
        } else if (aspectRatio === "4:3") {
          targetW = 1200;
          targetH = 900;
        } else if (aspectRatio === "3:4") {
          targetW = 900;
          targetH = 1200;
        } else if (aspectRatio === "9:16") {
          targetW = 720;
          targetH = 1280;
        } else if (aspectRatio === "1:1") {
          targetW = 900;
          targetH = 900;
        }

        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");

        if (aspectRatio === "fit") {
          ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, targetW, targetH);
        } else {
          const targetAspect = targetW / targetH;
          const srcAspect = srcW / srcH;

          let drawW, drawH;
          if (srcAspect > targetAspect) {
            drawH = srcH / zoom;
            drawW = drawH * targetAspect;
          } else {
            drawW = srcW / zoom;
            drawH = drawW / targetAspect;
          }

          const maxSX = Math.max(0, srcW - drawW);
          const maxSY = Math.max(0, srcH - drawH);
          const sX = maxSX * (posX / 100);
          const sY = maxSY * (posY / 100);

          ctx.drawImage(img, sX, sY, drawW, drawH, 0, 0, targetW, targetH);
        }

        const croppedUrl = canvas.toDataURL("image/webp", 0.92);

        if (onApplyCroppedImage) {
          onApplyCroppedImage(croppedUrl);
        }
        if (onApplyPosition) {
          onApplyPosition("50% 50%");
        }
        if (onApplyAspectMode) {
          onApplyAspectMode(aspectRatio);
        }
        onClose();
      } catch (err) {
        console.warn("CORS issue when exporting canvas, saving objectPosition instead:", err);
        if (onApplyPosition) {
          onApplyPosition(`${posX}% ${posY}%`);
        }
        onClose();
      }
    };
    img.onerror = () => {
      if (onApplyPosition) {
        onApplyPosition(`${posX}% ${posY}%`);
      }
      onClose();
    };
    img.src = imageUrl;
  };

  const handleApplyPositionOnly = () => {
    if (onApplyPosition) {
      onApplyPosition(`${posX}% ${posY}%`);
    }
    if (onApplyAspectMode) {
      onApplyAspectMode(aspectRatio);
    }
    onClose();
  };

  const handleAutoDetectWorksheet = () => {
    setAspectRatio("fit");
    setPosX(50);
    setPosY(50);
    setZoom(1);
  };

  // Xác định tỉ lệ khung nhìn trong giao diện (hỗ trợ cả ngang & dọc nhiều kích thước)
  const getContainerAspectClass = () => {
    switch (aspectRatio) {
      case "fit":
        return "h-[360px] sm:h-[420px] max-w-full mx-auto";
      case "21:9":
        return "aspect-[21/9]";
      case "16:9":
        return "aspect-video";
      case "4:3":
        return "aspect-[4/3] max-w-xl mx-auto";
      case "3:4":
        return "aspect-[3/4] max-w-xs mx-auto";
      case "9:16":
        return "aspect-[9/16] max-w-[240px] mx-auto";
      case "1:1":
        return "aspect-square max-w-xs mx-auto";
      default:
        return "aspect-video";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] animate-scale-in">
        {/* Header Modal */}
        <div className="px-4 py-3.5 sm:px-5 border-b border-stone-200 flex items-center justify-between bg-stone-50/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Crop className="w-4 h-4 text-amber-700" />
            </div>
            <div className="flex items-center gap-2">
              <h3 className="font-montserrat font-bold text-sm sm:text-base text-[#0F2942]">
                Studio Cắt & Kéo Chỉnh Khung Hình
              </h3>
              <UiTooltip
                content="Kéo trực tiếp trên ảnh để căn vị trí, phóng to hoặc cắt khung chuẩn hiển thị trên Website"
                position="bottom"
                align="left"
                maxWidth="max-w-[280px]"
              >
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-200/80 text-stone-600 hover:bg-amber-100 hover:text-amber-800 cursor-help transition-colors duration-200">
                  <Info className="w-3.5 h-3.5" />
                </span>
              </UiTooltip>
            </div>
          </div>
          <UiTooltip content="Đóng studio" position="bottom" align="right">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors duration-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </UiTooltip>
        </div>

        {/* Thân Modal */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Thanh chọn tỉ lệ khung hình (Aspect Ratio) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-100 px-3 py-2 rounded-2xl border border-stone-200">
            <div className="flex items-center gap-2 flex-wrap">
              <UiTooltip content="Chọn tỉ lệ khung hình phù hợp phiếu học tập ngang/dọc" position="bottom" align="left">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-stone-200 text-amber-700 cursor-help">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </UiTooltip>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "fit", label: "Toàn phiếu", tip: "Lấy hết 100% nội dung phiếu học tập (tự giữ tỉ lệ ngang/dọc gốc, không cắt xén)" },
                  { id: "21:9", label: "21:9", tip: "Banner toàn cảnh (21:9)" },
                  { id: "16:9", label: "16:9", tip: "Khung ngang rộng (16:9)" },
                  { id: "4:3", label: "4:3", tip: "Phiếu học tập ngang / Slide (4:3)" },
                  { id: "3:4", label: "3:4", tip: "Phiếu học tập dọc / Khổ A4 (3:4)" },
                  { id: "9:16", label: "9:16", tip: "Phiếu dọc dài / Điện thoại (9:16)" },
                  { id: "1:1", label: "1:1", tip: "Khung vuông (1:1)" }
                ].map((ratio) => (
                  <UiTooltip key={ratio.id} content={ratio.tip} position="bottom">
                    <button
                      type="button"
                      onClick={() => setAspectRatio(ratio.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                        aspectRatio === ratio.id
                          ? "bg-[#8B1A1A] text-white shadow-sm"
                          : "bg-white text-stone-700 hover:bg-stone-200 border border-stone-300"
                      }`}
                    >
                      {ratio.label}
                    </button>
                  </UiTooltip>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {naturalDims && (
                <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-lg bg-white border border-stone-200 text-[10px] font-mono font-bold text-stone-600">
                  {naturalDims.w}×{naturalDims.h} · {naturalDims.label}
                </span>
              )}
              <UiTooltip content="Tự động nhận diện lấy trọn vẹn 100% phiếu học tập không mất chữ" position="bottom" align="right">
                <button
                  type="button"
                  onClick={handleAutoDetectWorksheet}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-[11px] font-bold flex items-center gap-1 transition-colors duration-200 cursor-pointer"
                >
                  <Scan className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tự lấy hết phiếu</span>
                </button>
              </UiTooltip>
              <UiTooltip content="Đặt lại vị trí giữa (50%, 50%) và Zoom 1x" position="bottom" align="right">
                <button
                  type="button"
                  onClick={() => {
                    setPosX(50);
                    setPosY(50);
                    setZoom(1);
                  }}
                  className="p-1.5 rounded-lg border border-stone-300 bg-white text-stone-600 hover:text-[#8B1A1A] hover:border-stone-400 transition-colors duration-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </UiTooltip>
              <UiTooltip content="Bật/Tắt lưới tỉ lệ 1/3 hỗ trợ căn bố cục" position="bottom" align="right">
                <button
                  type="button"
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-colors duration-200 cursor-pointer ${
                    showGrid
                      ? "bg-amber-100 text-amber-900 border-amber-300"
                      : "bg-white text-stone-600 border-stone-300 hover:bg-stone-50"
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
              </UiTooltip>
            </div>
          </div>

          {/* Vùng xem trước tương tác (Interactive Canvas Box) */}
          <div className="relative bg-stone-900 rounded-2xl overflow-hidden border-2 border-amber-400/80 shadow-xl flex items-center justify-center p-2 select-none">
            <div
              ref={containerRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className={`relative w-full overflow-hidden rounded-xl cursor-grab active:cursor-grabbing bg-stone-950 ${getContainerAspectClass()}`}
            >
              <img
                src={imageUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const w = e.currentTarget.naturalWidth || 0;
                  const h = e.currentTarget.naturalHeight || 0;
                  if (w && h) {
                    const label = w > h * 1.1 ? "Ngang" : h > w * 1.1 ? "Dọc" : "Vuông";
                    setNaturalDims({ w, h, label });
                  }
                }}
                className={`w-full h-full transition-transform duration-75 select-none ${
                  aspectRatio === "fit" || zoom < 1 ? "object-contain" : "object-cover"
                }`}
                style={{
                  objectPosition: `${posX}% ${posY}%`,
                  transform: `scale(${zoom})`,
                  transformOrigin: `${posX}% ${posY}%`
                }}
              />

              {/* Lưới chia tỉ lệ 1/3 (Rule of thirds grid) */}
              {showGrid && (
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/20">
                  <div className="border-r border-b border-white/30 border-dashed" />
                  <div className="border-r border-b border-white/30 border-dashed" />
                  <div className="border-b border-white/30 border-dashed" />
                  <div className="border-r border-b border-white/30 border-dashed" />
                  <div className="border-r border-b border-white/30 border-dashed" />
                  <div className="border-b border-white/30 border-dashed" />
                  <div className="border-r border-white/30 border-dashed" />
                  <div className="border-r border-white/30 border-dashed" />
                  <div />
                </div>
              )}

              {/* Badge hướng dẫn kéo chuột */}
              <div className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 pointer-events-none border border-white/20">
                <Move className="w-3 h-3 text-amber-300" />
                <span>Kéo ảnh</span>
              </div>

              {/* Tọa độ hiện tại */}
              <div className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-amber-300 font-mono px-2 py-0.5 rounded text-[10px] pointer-events-none border border-white/20">
                X {posX}% · Y {posY}% · {zoom}x
              </div>
            </div>
          </div>

          {/* Thanh trượt điều khiển: Zoom • Căn Ngang X • Căn Dọc Y */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
            {/* 1. Thu phóng (Zoom) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <UiTooltip content="Phóng to / thu nhỏ vùng ảnh hiển thị (1.0x - 3.0x)" position="top" align="left">
                  <span className="flex items-center gap-1.5 cursor-help">
                    <ZoomIn className="w-3.5 h-3.5 text-amber-600" />
                    <span>Zoom</span>
                  </span>
                </UiTooltip>
                <span className="text-amber-800 font-mono">{zoom.toFixed(1)}x</span>
              </div>
              <div className="flex items-center gap-2">
                <UiTooltip content="Thu nhỏ">
                  <button
                    type="button"
                    onClick={() => setZoom(Math.max(0.5, +(zoom - 0.1).toFixed(1)))}
                    className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center text-stone-700 cursor-pointer transition-colors duration-200"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                </UiTooltip>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#8B1A1A] cursor-pointer"
                />
                <UiTooltip content="Phóng to" position="top">
                  <button
                    type="button"
                    onClick={() => setZoom(Math.min(3, +(zoom + 0.2).toFixed(1)))}
                    className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center text-stone-700 cursor-pointer transition-colors duration-200"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </UiTooltip>
              </div>
            </div>

            {/* 2. Dịch chuyển ngang (X) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <UiTooltip content="Điều chỉnh trọng tâm ảnh theo chiều ngang (Trái - Giữa - Phải)" position="top">
                  <span className="flex items-center gap-1.5 cursor-help">
                    <MoveHorizontal className="w-3.5 h-3.5 text-sky-600" />
                    <span>Ngang (X)</span>
                  </span>
                </UiTooltip>
                <span className="text-stone-500 font-mono">{posX}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={posX}
                onChange={(e) => setPosX(parseInt(e.target.value))}
                className="w-full accent-[#8B1A1A] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-400">
                <button type="button" onClick={() => setPosX(0)} className="hover:text-stone-800 cursor-pointer">Trái</button>
                <button type="button" onClick={() => setPosX(50)} className="hover:text-stone-800 font-bold cursor-pointer">Giữa</button>
                <button type="button" onClick={() => setPosX(100)} className="hover:text-stone-800 cursor-pointer">Phải</button>
              </div>
            </div>

            {/* 3. Dịch chuyển dọc (Y) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <UiTooltip content="Điều chỉnh trọng tâm ảnh theo chiều dọc (Trên - Giữa - Dưới)" position="top" align="right">
                  <span className="flex items-center gap-1.5 cursor-help">
                    <MoveVertical className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Dọc (Y)</span>
                  </span>
                </UiTooltip>
                <span className="text-stone-500 font-mono">{posY}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={posY}
                onChange={(e) => setPosY(parseInt(e.target.value))}
                className="w-full accent-[#8B1A1A] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-400">
                <button type="button" onClick={() => setPosY(10)} className="hover:text-stone-800 cursor-pointer">Trên</button>
                <button type="button" onClick={() => setPosY(50)} className="hover:text-stone-800 font-bold cursor-pointer">Giữa</button>
                <button type="button" onClick={() => setPosY(90)} className="hover:text-stone-800 cursor-pointer">Dưới</button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-5 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3">
          <UiTooltip
            content="Cắt & Lưu ảnh: Tạo tệp ảnh mới đúng khung hình đã chọn. Lưu vị trí: Chỉ lưu tọa độ căn chỉnh CSS, giữ nguyên ảnh gốc."
            position="top"
            align="left"
            maxWidth="max-w-[300px]"
          >
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-200/70 text-stone-600 text-[11px] font-semibold cursor-help">
              <Info className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Hướng dẫn lưu</span>
            </div>
          </UiTooltip>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-200 transition-colors duration-200 cursor-pointer"
            >
              Hủy
            </button>

            <UiTooltip content="Lưu tọa độ căn chỉnh CSS, không thay đổi tệp ảnh gốc" position="top">
              <button
                type="button"
                onClick={handleApplyPositionOnly}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F2942] font-bold text-xs transition-colors duration-200 flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Lưu vị trí</span>
              </button>
            </UiTooltip>

            <UiTooltip content="Cắt đúng khung hình đang xem và lưu thành ảnh mới" position="top" align="right">
              <button
                type="button"
                onClick={handleExportCanvasCrop}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B1A1A] to-red-800 hover:from-red-800 hover:to-red-900 text-white font-bold text-xs transition-colors duration-200 flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5 text-amber-300" />
                <span>Cắt & Lưu ảnh</span>
              </button>
            </UiTooltip>
          </div>
        </div>
      </div>
    </div>
  );
}

