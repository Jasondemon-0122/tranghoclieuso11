import React, { useState, useRef, useEffect } from "react";
import "@google/model-viewer";
import { ModelViewerElement } from "@google/model-viewer";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  RotateCw,
  RotateCcw,
  Smartphone,
  Link2,
  Sparkles,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { MODEL_SIZE_PRESETS, getSafeGlbUrl } from "../../utils/glbUtils";

// Cấu hình decoder cho mô hình GLB nén Draco / Meshopt (hỗ trợ cả file Blender/Tripo/Sketchfab)
if (typeof window !== "undefined" && ModelViewerElement) {
  ModelViewerElement.dracoDecoderLocation =
    "https://www.gstatic.com/draco/versioned/decoders/1.5.7/";
  ModelViewerElement.meshoptDecoderLocation =
    "https://cdn.jsdelivr.net/npm/meshoptimizer@0.21.0/meshopt_decoder.js";
}

function dataUrlToBlobUrl(dataUrl) {
  try {
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) return dataUrl;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "model/gltf-binary" });
    return URL.createObjectURL(blob);
  } catch {
    return dataUrl;
  }
}

/**
 * Trình xem mô hình 3D (.glb) tương tác cho cả CMS (xem trước) & Trang Học Sinh:
 * - Xoay 360 độ, phóng to/thu nhỏ, tự động xoay
 * - Chiếu AR trực tiếp lên bàn (WebXR / Scene Viewer / Quick Look)
 * - Chuyển đổi nhiều mô hình bằng nút mũi tên hoặc vuốt (touch swipe)
 * - Chế độ Đối sánh 2 mô hình song song (tùy chọn đồng bộ góc xoay)
 */
function SingleModelViewport({
  model,
  heightClass = "h-[360px] sm:h-[420px]",
  heightPx = 380,
  autoRotate = true,
  viewerRefExternal = null,
  onCameraChange = null,
  compactBadge = false
}) {
  const internalRef = useRef(null);
  const viewerRef = viewerRefExternal || internalRef;
  const [arSupportedHint, setArSupportedHint] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [showSlowRetry, setShowSlowRetry] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [resolvedSrc, setResolvedSrc] = useState("");

  const rawSafeSrc = getSafeGlbUrl(model?.url || "");
  const scaleVal = model?.scale || 1;
  const scaleStr = `${scaleVal} ${scaleVal} ${scaleVal}`;

  // Chuyển DataURL dung lượng lớn thành Blob URL để trình duyệt nạp nhị phân cực nhanh
  useEffect(() => {
    setLoadError(false);
    setIsLoaded(false);
    setLoadProgress(0);
    setShowSlowRetry(false);
    setArSupportedHint("");

    if (!rawSafeSrc) {
      setResolvedSrc("");
      return;
    }

    let createdBlobUrl = null;
    if (rawSafeSrc.startsWith("data:")) {
      createdBlobUrl = dataUrlToBlobUrl(rawSafeSrc);
      setResolvedSrc(createdBlobUrl);
    } else {
      setResolvedSrc(rawSafeSrc);
    }

    return () => {
      if (createdBlobUrl && createdBlobUrl.startsWith("blob:")) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [rawSafeSrc, reloadNonce]);

  // Theo dõi tiến trình tải % và sự kiện load/error thực tế từ <model-viewer>
  useEffect(() => {
    const el = viewerRef.current;
    if (!el || !resolvedSrc) return;

    const onProgress = (ev) => {
      const pct = Math.round((ev?.detail?.totalProgress || 0) * 100);
      setLoadProgress(pct);
      if (pct >= 100) {
        setShowSlowRetry(false);
      }
    };
    const onLoad = () => {
      setLoadProgress(100);
      setIsLoaded(true);
      setLoadError(false);
      setShowSlowRetry(false);
    };
    const onError = () => {
      setLoadError(true);
      setIsLoaded(false);
    };

    el.addEventListener("progress", onProgress);
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onError);

    const slowTimer = setTimeout(() => {
      setShowSlowRetry(true);
    }, 15000);

    return () => {
      el.removeEventListener("progress", onProgress);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onError);
      clearTimeout(slowTimer);
    };
  }, [viewerRef, resolvedSrc, reloadNonce]);

  useEffect(() => {
    const el = viewerRef.current;
    if (!el || !onCameraChange) return;
    const handler = (ev) => {
      if (ev?.detail?.source === "user-interaction") {
        onCameraChange(el.getCameraOrbit());
      }
    };
    el.addEventListener("camera-change", handler);
    return () => el.removeEventListener("camera-change", handler);
  }, [viewerRef, onCameraChange]);

  const handleTriggerAr = () => {
    const el = viewerRef.current;
    if (!el) return;
    if (el.canActivateAR) {
      el.activateAR();
    } else {
      setArSupportedHint(
        "Thiết bị hoặc trình duyệt hiện tại chưa hỗ trợ AR trực tiếp. Hãy mở trang này bằng điện thoại (Chrome/Safari) để chiếu mô hình lên bàn!"
      );
      setTimeout(() => setArSupportedHint(""), 5500);
    }
  };

  const handleResetCamera = () => {
    const el = viewerRef.current;
    if (!el) return;
    el.cameraOrbit = "auto auto auto";
    el.fieldOfView = "auto";
  };

  if (!rawSafeSrc) {
    return (
      <div className={`${heightClass} w-full rounded-2xl bg-stone-100 border-2 border-dashed border-stone-300 flex flex-col items-center justify-center text-stone-500 p-6 text-center gap-2`}>
        <Box className="w-10 h-10 text-stone-400" />
        <p className="text-xs font-bold uppercase tracking-wider">Chưa có file mô hình .glb</p>
        <p className="text-[11px] text-stone-400">Hãy tải lên file .glb hoặc dán đường dẫn mô hình 3D.</p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 via-[#0F2942] to-slate-950 border border-stone-300 shadow-lg group`}
      style={{ minHeight: `${heightPx}px` }}
    >
      {resolvedSrc && (
        <model-viewer
          key={`${resolvedSrc}-${reloadNonce}`}
          ref={viewerRef}
          src={resolvedSrc}
          alt={model?.name || "Mô hình 3D lịch sử"}
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-scale="auto"
          camera-controls
          touch-action="pan-y"
          auto-rotate={autoRotate ? "" : undefined}
          rotation-per-second="18deg"
          environment-image="neutral"
          shadow-intensity="1"
          exposure="1.05"
          scale={scaleStr}
          loading="eager"
          style={{ width: "100%", height: "100%", minHeight: `${heightPx}px`, display: "block", backgroundColor: "transparent" }}
        >
          <button slot="ar-button" className="hidden" aria-hidden="true" />
        </model-viewer>
      )}

      {/* Overlay tiến trình tải % mượt mà */}
      {!isLoaded && !loadError && (
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center text-center p-5 gap-3 z-10 pointer-events-auto">
          <Box className="w-9 h-9 animate-pulse text-amber-300" />
          <div className="w-48 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-200">
              <span>Đang nạp mô hình 3D...</span>
              <span className="font-mono">{loadProgress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-200 rounded-full"
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
          </div>
          {showSlowRetry && (
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1.5 border border-white/20 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tải lại mô hình</span>
            </button>
          )}
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-center p-5 gap-2.5 text-amber-200 z-10">
          <AlertCircle className="w-8 h-8 text-red-400" />
          <p className="text-xs font-bold">Không thể tải mô hình 3D từ đường dẫn này</p>
          <p className="text-[11px] text-stone-300 max-w-sm">
            Kiểm tra lại file .glb hợp lệ hoặc quyền truy cập công khai (CORS) của liên kết.
          </p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử tải lại</span>
          </button>
        </div>
      )}

      {/* Nhãn tên mô hình & thông số nhỏ gọn góc trên trái */}
      {!compactBadge && (
        <div className="absolute top-3 left-3 max-w-[65%] pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold shadow-sm">
            <Box className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">{model?.name || "Mô hình 3D"}</span>
            {model?.fileInfo?.fileSizeFormatted && (
              <span className="text-[10px] font-mono text-amber-200/90 shrink-0">
                · {model.fileInfo.fileSizeFormatted}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Nút điều khiển góc trên phải: Reset góc nhìn + Chiếu AR lên bàn */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={handleResetCamera}
          title="Đưa góc nhìn về mặc định"
          className="p-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-white transition-colors duration-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={handleTriggerAr}
          title="Chiếu mô hình 3D thực tế tăng cường (AR) lên bàn học"
          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2942] font-bold text-[11px] flex items-center gap-1.5 shadow-md transition-colors duration-200 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Chiếu AR lên bàn</span>
        </button>
      </div>

      {/* Gợi ý tương tác ở đáy */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
        <span className="px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] text-stone-200 border border-white/10 whitespace-nowrap">
          Kéo để xoay 360° · Cuộn để thu phóng
        </span>
      </div>

      {arSupportedHint && (
        <div className="absolute bottom-10 left-3 right-3 p-2.5 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-[11px] font-medium shadow-lg text-center z-20">
          {arSupportedHint}
        </div>
      )}
    </div>
  );
}

export default function Model3DViewer({
  models = [],
  sizePreset = "medium",
  allowCompare = true,
  isPreview = false
}) {
  const validModels = Array.isArray(models) && models.length > 0 ? models : [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(1);
  const [syncOrbit, setSyncOrbit] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);

  const touchStartXRef = useRef(null);
  const leftViewerRef = useRef(null);
  const rightViewerRef = useRef(null);

  useEffect(() => {
    if (activeIdx >= validModels.length) setActiveIdx(0);
    if (leftIdx >= validModels.length) setLeftIdx(0);
    if (rightIdx >= validModels.length) setRightIdx(Math.min(1, Math.max(0, validModels.length - 1)));
  }, [validModels.length, activeIdx, leftIdx, rightIdx]);

  const sizeMeta = MODEL_SIZE_PRESETS.find((s) => s.id === sizePreset) || MODEL_SIZE_PRESETS[1];
  const canCompare = allowCompare && validModels.length >= 2;
  const activeModel = validModels[activeIdx] || validModels[0];

  // Nạp trước ngầm mô hình kế tiếp (nếu là URL mạng) để chuyển qua lại mượt mà
  useEffect(() => {
    if (validModels.length <= 1) return;
    const nextModel = validModels[(activeIdx + 1) % validModels.length];
    const nextUrl = getSafeGlbUrl(nextModel?.url || "");
    if (nextUrl && nextUrl.startsWith("http")) {
      fetch(nextUrl, { mode: "cors" }).catch(() => {});
    }
  }, [activeIdx, validModels]);

  const handlePrev = () => {
    if (validModels.length <= 1) return;
    setActiveIdx((prev) => (prev - 1 + validModels.length) % validModels.length);
  };

  const handleNext = () => {
    if (validModels.length <= 1) return;
    setActiveIdx((prev) => (prev + 1) % validModels.length);
  };

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 48 && validModels.length > 1) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const handleSyncFromLeft = (orbit) => {
    if (!syncOrbit || !rightViewerRef.current || !orbit) return;
    rightViewerRef.current.cameraOrbit = `${orbit.theta}rad ${orbit.phi}rad ${orbit.radius}m`;
  };

  const handleSyncFromRight = (orbit) => {
    if (!syncOrbit || !leftViewerRef.current || !orbit) return;
    leftViewerRef.current.cameraOrbit = `${orbit.theta}rad ${orbit.phi}rad ${orbit.radius}m`;
  };

  if (validModels.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-stone-50 border-2 border-dashed border-stone-300 text-center space-y-2">
        <Box className="w-8 h-8 text-stone-400 mx-auto" />
        <p className="text-xs font-bold text-stone-600">Chưa có mô hình 3D (.glb) nào</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Thanh điều khiển trên cùng: Chuyển đổi chế độ Đối sánh + Tự động xoay */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {validModels.length > 1 && !compareMode && (
            <span className="text-xs font-bold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full border border-stone-200">
              Mô hình {activeIdx + 1} / {validModels.length}
            </span>
          )}

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors duration-200 cursor-pointer ${
              autoRotate
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? "text-amber-700" : "text-stone-400"}`} />
            <span>Tự xoay</span>
          </button>

          {compareMode && (
            <button
              type="button"
              onClick={() => setSyncOrbit((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                syncOrbit
                  ? "bg-sky-50 border-sky-300 text-sky-900"
                  : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Đồng bộ góc xoay</span>
            </button>
          )}
        </div>

        {canCompare && (
          <button
            type="button"
            onClick={() => setCompareMode((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors duration-200 cursor-pointer shadow-xs ${
              compareMode
                ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                : "bg-white hover:bg-amber-50 text-[#0F2942] border-stone-300 hover:border-amber-400"
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>{compareMode ? "Thoát đối sánh" : "Đối sánh 2 mô hình"}</span>
          </button>
        )}
      </div>

      {/* Chế độ xem đơn (có mũi tên trái/phải & vuốt chuyển mô hình) */}
      {!compareMode ? (
        <div className="space-y-2.5">
          <div
            className="relative"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <SingleModelViewport
              model={activeModel}
              heightClass={isPreview ? "h-[280px] sm:h-[320px]" : sizeMeta.heightClass}
              heightPx={isPreview ? 300 : sizeMeta.heightPx}
              autoRotate={autoRotate}
            />

            {validModels.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Mô hình trước"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 flex items-center justify-center shadow-lg transition-colors duration-200 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Mô hình tiếp theo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 flex items-center justify-center shadow-lg transition-colors duration-200 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Mô tả ngắn của mô hình đang xem */}
          {activeModel?.caption && (
            <p className="text-xs sm:text-sm text-stone-700 bg-stone-50 px-3.5 py-2 rounded-xl border border-stone-200">
              {activeModel.caption}
            </p>
          )}

          {/* Thanh chọn nhanh các mô hình song song */}
          {validModels.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {validModels.map((m, idx) => (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors duration-200 cursor-pointer ${
                    activeIdx === idx
                      ? "bg-[#0F2942] text-white border-[#0F2942] shadow-xs"
                      : "bg-white text-stone-700 border-stone-200 hover:border-amber-400 hover:bg-amber-50/50"
                  }`}
                >
                  <Sparkles className={`w-3 h-3 ${activeIdx === idx ? "text-amber-300" : "text-stone-400"}`} />
                  <span className="max-w-[160px] truncate">{m.name || `Mô hình ${idx + 1}`}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Chế độ đối sánh 2 mô hình song song */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[
            { side: "A", idx: leftIdx, setIdx: setLeftIdx, ref: leftViewerRef, onCam: handleSyncFromLeft },
            { side: "B", idx: rightIdx, setIdx: setRightIdx, ref: rightViewerRef, onCam: handleSyncFromRight }
          ].map((slot) => {
            const selectedModel = validModels[slot.idx] || validModels[0];
            return (
              <div key={slot.side} className="space-y-2 p-3 rounded-2xl bg-stone-50 border border-stone-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#0F2942] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
                    Mô hình {slot.side}
                  </span>
                  <select
                    value={slot.idx}
                    onChange={(e) => slot.setIdx(Number(e.target.value))}
                    className="flex-1 px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A] cursor-pointer"
                  >
                    {validModels.map((m, mIdx) => (
                      <option key={m.id || mIdx} value={mIdx}>
                        {mIdx + 1}. {m.name || `Mô hình ${mIdx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <SingleModelViewport
                  model={selectedModel}
                  heightClass="h-[280px] sm:h-[340px]"
                  heightPx={310}
                  autoRotate={autoRotate}
                  viewerRefExternal={slot.ref}
                  onCameraChange={slot.onCam}
                  compactBadge={true}
                />

                {selectedModel?.caption && (
                  <p className="text-[11px] text-stone-600 line-clamp-2 px-1">
                    {selectedModel.caption}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
