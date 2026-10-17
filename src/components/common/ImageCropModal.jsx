import React, { useState, useRef, useEffect } from "react";
import {
  Crop,
  Move,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Check,
  X,
  Sparkles,
  Maximize2,
  Sliders,
  Grid
} from "lucide-react";

export default function ImageCropModal({
  isOpen,
  onClose,
  imageUrl,
  currentObjectPosition = "50% 50%",
  onApplyPosition,
  onApplyCroppedImage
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

  const [aspectRatio, setAspectRatio] = useState("16:9"); // '16:9' | '21:9' | '3:4' | '1:1'
  const [posX, setPosX] = useState(initialPos.x); // 0 -> 100%
  const [posY, setPosY] = useState(initialPos.y); // 0 -> 100%
  const [zoom, setZoom] = useState(1); // 1 -> 3x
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
        let targetW = 1200;
        let targetH = 675; // 16:9

        if (aspectRatio === "21:9") {
          targetW = 1260;
          targetH = 540;
        } else if (aspectRatio === "3:4") {
          targetW = 600;
          targetH = 800;
        } else if (aspectRatio === "1:1") {
          targetW = 800;
          targetH = 800;
        }

        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");

        const srcW = img.naturalWidth;
        const srcH = img.naturalHeight;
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
        const croppedUrl = canvas.toDataURL("image/webp", 0.92);

        if (onApplyCroppedImage) {
          onApplyCroppedImage(croppedUrl);
        }
        if (onApplyPosition) {
          onApplyPosition("50% 50%");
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
    onClose();
  };

  // Xác định tỉ lệ khung nhìn trong giao diện
  const getContainerAspectClass = () => {
    switch (aspectRatio) {
      case "21:9":
        return "aspect-[21/9]";
      case "16:9":
        return "aspect-video";
      case "3:4":
        return "aspect-[3/4] max-w-sm mx-auto";
      case "1:1":
        return "aspect-square max-w-sm mx-auto";
      default:
        return "aspect-video";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] animate-scale-in">
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <Crop className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 className="font-montserrat font-bold text-base sm:text-lg text-[#0F2942]">
                Studio Cắt & Kéo Chỉnh Khung Hình
              </h3>
              <p className="text-xs text-stone-500">
                Kéo chuột trên ảnh để căn vị trí, phóng to hoặc cắt khung chuẩn hiển thị trên Website
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thân Modal */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Thanh chọn tỉ lệ khung hình (Aspect Ratio) */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-100 p-2 rounded-2xl border border-stone-200">
            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
              <Maximize2 className="w-4 h-4 text-amber-600" />
              <span>Khung Tỉ Lệ:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "21:9", label: "Banner Toàn Cảnh (21:9)" },
                { id: "16:9", label: "Banner Rộng (16:9)" },
                { id: "3:4", label: "Khung Chân Dung (3:4)" },
                { id: "1:1", label: "Khung Vuông (1:1)" }
              ].map((ratio) => (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    aspectRatio === ratio.id
                      ? "bg-[#8B1A1A] text-white shadow-sm"
                      : "bg-white text-stone-700 hover:bg-stone-200 border border-stone-300"
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowGrid(!showGrid)}
              className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${
                showGrid
                  ? "bg-amber-100 text-amber-900 border-amber-300"
                  : "bg-white text-stone-600 border-stone-300"
              }`}
              title="Bật/Tắt lưới tỉ lệ 1/3 hỗ trợ căn khung"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="text-[11px]">Lưới</span>
            </button>
          </div>

          {/* Vùng xem trước tương tác (Interactive Canvas Box) */}
          <div className="relative bg-stone-900 rounded-2xl overflow-hidden border-4 border-amber-300 shadow-2xl flex items-center justify-center p-2 select-none">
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
                className="w-full h-full object-cover transition-transform duration-75 select-none"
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
                <span>Kéo giữ chuột để dịch chuyển vị trí ảnh</span>
              </div>

              {/* Tọa độ hiện tại */}
              <div className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-amber-300 font-mono px-2 py-0.5 rounded text-[10px] pointer-events-none border border-white/20">
                X: {posX}% • Y: {posY}% • Zoom: {zoom}x
              </div>
            </div>
          </div>

          {/* Thanh trượt điều khiển: Zoom • Căn Ngang X • Căn Dọc Y */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
            {/* 1. Thu phóng (Zoom) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span className="flex items-center gap-1">
                  <ZoomIn className="w-3.5 h-3.5 text-amber-600" />
                  <span>Thu Phóng (Zoom)</span>
                </span>
                <span className="text-amber-800 font-mono">{zoom.toFixed(1)}x</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom(Math.max(1, +(zoom - 0.2).toFixed(1)))}
                  className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center font-bold text-stone-700"
                >
                  -
                </button>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#8B1A1A] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setZoom(Math.min(3, +(zoom + 0.2).toFixed(1)))}
                  className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center font-bold text-stone-700"
                >
                  +
                </button>
              </div>
            </div>

            {/* 2. Dịch chuyển ngang (X) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span>↔️ Vị Trí Ngang (Trục X)</span>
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
                <button type="button" onClick={() => setPosX(0)} className="hover:text-stone-800">Trái (0%)</button>
                <button type="button" onClick={() => setPosX(50)} className="hover:text-stone-800 font-bold">Giữa (50%)</button>
                <button type="button" onClick={() => setPosX(100)} className="hover:text-stone-800">Phải (100%)</button>
              </div>
            </div>

            {/* 3. Dịch chuyển dọc (Y) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span>↕️ Vị Trí Dọc (Trục Y)</span>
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
                <button type="button" onClick={() => setPosY(10)} className="hover:text-stone-800">Trên đỉnh (10%)</button>
                <button type="button" onClick={() => setPosY(50)} className="hover:text-stone-800 font-bold">Giữa (50%)</button>
                <button type="button" onClick={() => setPosY(90)} className="hover:text-stone-800">Dưới đáy (90%)</button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-stone-200 bg-stone-50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-stone-500 italic text-center sm:text-left">
            💡 Thầy cô có thể chọn <strong>Cắt & Lưu Thành Ảnh Mới</strong> để tạo ảnh đúng khung hoặc <strong>Lưu Vị Trí Căn Chỉnh</strong> để giữ nguyên ảnh gốc.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-200 transition"
            >
              Hủy
            </button>

            <button
              type="button"
              onClick={handleApplyPositionOnly}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F2942] font-bold text-xs transition flex items-center gap-1.5 shadow-sm"
              title="Lưu vị trí căn chỉnh CSS mà không thay đổi tệp ảnh gốc"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Lưu Vị Trí Căn Chỉnh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCanvasCrop}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8B1A1A] to-red-800 hover:from-red-800 hover:to-red-900 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-md active:scale-95"
              title="Cắt lấy đúng khung hình chữ nhật hiển thị và lưu thành ảnh bài học"
            >
              <Crop className="w-3.5 h-3.5 text-amber-300" />
              <span>✂️ Cắt & Lưu Thành Ảnh Mới</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

