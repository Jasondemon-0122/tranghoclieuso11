import React, { useState } from "react";
import {
  Box,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  Eye,
  GitCompare,
  Maximize2,
  CheckCircle2,
  AlertTriangle,
  Link as LinkIcon,
  Zap,
  FolderOpen
} from "lucide-react";
import UiTooltip from "./Tooltip";
import Model3DViewer from "./Model3DViewer";
import Model3DLibraryModal from "./Model3DLibraryModal";
import { RichTextContextEditor, ContextEditableInput } from "./RichTextContextEditor";
import { uploadMediaToSupabaseStorage } from "../../lib/supabaseClient";
import { useAuthStore } from "../../store/useAuthStore";
import { registerModelInLibrary } from "../../utils/modelLibraryService";
import {
  MODEL_OPTIMIZE_PRESETS,
  MODEL_SIZE_PRESETS,
  inspectGlbArrayBuffer,
  optimizeGlbArrayBuffer,
  arrayBufferToDataUrl,
  formatBytes
} from "../../utils/glbUtils";

export default function Model3DBlockEditor({ block, onUpdateBlock }) {
  const { currentUser } = useAuthStore();
  const models = Array.isArray(block.models) && block.models.length > 0 ? block.models : [];
  const [rawBuffers, setRawBuffers] = useState({});
  const [statusMap, setStatusMap] = useState({});
  const [libraryTargetIdx, setLibraryTargetIdx] = useState(null); // null | number | "append"

  const updateModelAt = (idx, patch) => {
    const next = models.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    onUpdateBlock({ models: next });
  };

  const addModelSlot = () => {
    const nextIdx = models.length + 1;
    const next = [
      ...models,
      {
        id: `m3d-${Date.now()}-${nextIdx}`,
        name: `Mô hình 3D #${nextIdx}`,
        url: "",
        caption: "",
        scale: 1,
        optimizePreset: "balanced",
        fileInfo: null
      }
    ];
    onUpdateBlock({ models: next });
  };

  const removeModelAt = (idx) => {
    if (models.length <= 1) return;
    onUpdateBlock({ models: models.filter((_, i) => i !== idx) });
  };

  const processBufferForSlot = async (idx, arrayBuffer, fileName, chosenPreset = null) => {
    const slotId = models[idx]?.id || idx;
    setStatusMap((prev) => ({ ...prev, [slotId]: { loading: true, message: "Đang nhận diện & tối ưu file .glb..." } }));

    const info = inspectGlbArrayBuffer(arrayBuffer, fileName);
    if (!info.isValidGlb) {
      setStatusMap((prev) => ({
        ...prev,
        [slotId]: { loading: false, error: info.error || "File .glb không hợp lệ" }
      }));
      return;
    }

    setRawBuffers((prev) => ({ ...prev, [slotId]: { buffer: arrayBuffer, fileName } }));

    const targetPreset = chosenPreset || info.recommendedPreset || "balanced";
    try {
      const optResult = await optimizeGlbArrayBuffer(arrayBuffer, targetPreset);

      // Ưu tiên đẩy file .glb lên Supabase Storage (tránh phình JSON & localStorage); nếu chưa bật bucket thì lưu DataURL vào IndexedDB
      let finalUrl = "";
      let uploadedToCloud = false;
      const cloudRes = await uploadMediaToSupabaseStorage(
        optResult.optimizedBuffer,
        fileName,
        "model/gltf-binary",
        "models-3d"
      );
      if (cloudRes?.publicUrl) {
        finalUrl = cloudRes.publicUrl;
        uploadedToCloud = true;
      } else {
        finalUrl = arrayBufferToDataUrl(optResult.optimizedBuffer);
      }

      const finalInfo = {
        ...info,
        optimizedBytes: optResult.optimizedBytes,
        optimizedFormatted: formatBytes(optResult.optimizedBytes),
        savedPercent: optResult.savedPercent,
        resizedTexturesCount: optResult.resizedTexturesCount,
        uploadedToCloud
      };

      const reg = await registerModelInLibrary({
        buffer: arrayBuffer,
        fileName,
        url: finalUrl,
        fileInfo: finalInfo,
        optimizePreset: targetPreset,
        user: currentUser
      });

      const resolvedModelUrl = reg?.model?.url || finalUrl;
      const cleanBaseName = (reg?.model?.name || fileName).replace(/\.glb$/i, "");
      const currentName = models[idx]?.name || "";
      const shouldAutoName = !currentName || /^Mô hình 3D #\d+$/i.test(currentName);

      updateModelAt(idx, {
        url: resolvedModelUrl,
        name: shouldAutoName ? cleanBaseName : currentName,
        optimizePreset: targetPreset,
        fileInfo: finalInfo
      });

      const cloudNote = reg?.isDuplicate
        ? ` · Phát hiện trùng lặp với "${reg.model.name}" — đã tự bỏ bản trùng & dùng lại từ Thư viện`
        : uploadedToCloud
        ? " · Đã lưu lên Supabase & Thư viện 3D"
        : " · Đã lưu vào Thư viện 3D";

      setStatusMap((prev) => ({
        ...prev,
        [slotId]: {
          loading: false,
          success:
            (optResult.savedPercent > 0
              ? `Đã tối ưu nhẹ hơn ${optResult.savedPercent}% (${formatBytes(optResult.originalBytes)} → ${formatBytes(optResult.optimizedBytes)})`
              : `Đã nhận diện chuẩn GLB (${info.fileSizeFormatted} · ${info.triangleCount.toLocaleString()} tam giác)`) +
            cloudNote
        }
      }));
    } catch (err) {
      setStatusMap((prev) => ({
        ...prev,
        [slotId]: { loading: false, error: err?.message || "Lỗi xử lý file GLB" }
      }));
    }
  };

  const handleFileUpload = async (idx, file) => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    await processBufferForSlot(idx, buffer, file.name, null);
  };

  const handleReoptimize = async (idx, presetId) => {
    const slot = models[idx];
    const slotId = slot?.id || idx;
    const cached = rawBuffers[slotId];
    if (cached?.buffer) {
      await processBufferForSlot(idx, cached.buffer, cached.fileName, presetId);
    } else {
      updateModelAt(idx, { optimizePreset: presetId });
    }
  };

  return (
    <div className="space-y-4">
      {/* Tiêu đề & Gợi ý quan sát (Hỗ trợ bôi đen / bấm bảng màu chỉnh Font, Cỡ, Màu) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Tiêu Đề Khối Mô Hình 3D
          </label>
          <ContextEditableInput
            value={block.title || ""}
            onChange={(e) => onUpdateBlock({ title: e.target.value })}
            placeholder="Ví dụ: Súng thần cơ & Thành Tây Đô..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
            fontValue={block.headingFont}
            sizeValue={block.headingSize || "18px"}
            colorValue={block.headingColor || "#8B1A1A"}
            onFontChange={(f) => onUpdateBlock({ headingFont: f })}
            onSizeChange={(sz) => onUpdateBlock({ headingSize: sz })}
            onColorChange={(c) => onUpdateBlock({ headingColor: c })}
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
            Hướng Dẫn Quan Sát Cho Học Sinh
          </label>
          <RichTextContextEditor
            rows={2}
            value={block.description || ""}
            onChange={(val) => onUpdateBlock({ description: val })}
            placeholder="Ví dụ: Xoay 360° hoặc bấm Chiếu AR lên bàn để quan sát..."
            className="text-xs text-stone-700"
            blockFont={block.descFont}
            blockSize={block.fontSize || "13px"}
            blockColor={block.textColor || "#475569"}
            onBlockFontChange={(f) => onUpdateBlock({ descFont: f })}
            onBlockSizeChange={(sz) => onUpdateBlock({ fontSize: sz })}
            onBlockColorChange={(c) => onUpdateBlock({ textColor: c })}
          />
        </div>
      </div>

      {/* Thanh cấu hình chung: Kích thước khung + Bật/tắt Đối sánh */}
      <div className="p-3 rounded-xl bg-slate-100/80 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <UiTooltip content="Chọn chiều cao khung hiển thị mô hình 3D trên trang học sinh">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-slate-700 cursor-help">
              <Maximize2 className="w-3.5 h-3.5 text-cyan-700" />
              <span>Kích thước khung:</span>
            </span>
          </UiTooltip>
          <div className="flex items-center gap-1">
            {MODEL_SIZE_PRESETS.map((sz) => (
              <UiTooltip key={sz.id} content={sz.tip}>
                <button
                  type="button"
                  onClick={() => onUpdateBlock({ sizePreset: sz.id })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    (block.sizePreset || "medium") === sz.id
                      ? "bg-[#0F2942] text-white shadow-xs"
                      : "bg-white text-stone-700 border border-stone-300 hover:bg-stone-50"
                  }`}
                >
                  {sz.label}
                </button>
              </UiTooltip>
            ))}
          </div>
        </div>

        <UiTooltip content="Khi có từ 2 mô hình trở lên, học sinh có thể bật chế độ đối sánh 2 mô hình song song">
          <button
            type="button"
            onClick={() => onUpdateBlock({ allowCompare: block.allowCompare === false })}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              block.allowCompare !== false
                ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                : "bg-white border-stone-300 text-stone-500"
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>{block.allowCompare !== false ? "Cho phép đối sánh 2 mô hình" : "Đang tắt đối sánh"}</span>
          </button>
        </UiTooltip>
      </div>

      {/* Danh sách các mô hình 3D song song */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-cyan-700" />
            <span>Danh sách mô hình GLB ({models.length})</span>
          </span>
          <div className="flex items-center gap-2">
            <UiTooltip content="Mở Thư viện Mô hình 3D để chọn lại, quản lý, sắp xếp hoặc xóa mô hình đã tải">
              <button
                type="button"
                onClick={() => setLibraryTargetIdx("append")}
                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Thư viện 3D</span>
              </button>
            </UiTooltip>
            <UiTooltip content="Thêm mô hình 3D song song để học sinh vuốt chuyển hoặc đối sánh">
              <button
                type="button"
                onClick={addModelSlot}
                className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 text-cyan-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm mô hình song song</span>
              </button>
            </UiTooltip>
          </div>
        </div>

        {/* Thư viện 3D hiển thị inline ngay tại khối đang soạn (không che trang web) */}
        <Model3DLibraryModal
          isOpen={libraryTargetIdx !== null}
          onClose={() => setLibraryTargetIdx(null)}
          currentUser={currentUser}
          targetLabel={
            typeof libraryTargetIdx === "number"
              ? `Chọn cho mô hình #${libraryTargetIdx + 1}`
              : "Thêm vào danh sách"
          }
          onSelectModel={(libModel) => {
            const pickedPatch = {
              name: libModel.name || "Mô hình 3D",
              url: libModel.url,
              optimizePreset: libModel.optimize_preset || "balanced",
              fileInfo: {
                isValidGlb: true,
                fileSizeBytes: libModel.file_size_bytes || 0,
                fileSizeFormatted: formatBytes(libModel.file_size_bytes || 0),
                optimizedBytes: libModel.file_size_bytes || 0,
                optimizedFormatted: formatBytes(libModel.file_size_bytes || 0),
                triangleCount: libModel.triangle_count || 0,
                meshCount: libModel.mesh_count || 0,
                performanceLevel: "fast",
                performanceLabel: "Từ Thư viện"
              }
            };

            if (libraryTargetIdx === "append") {
              const emptyIdx = models.findIndex((m) => !m.url);
              if (emptyIdx !== -1) {
                updateModelAt(emptyIdx, pickedPatch);
              } else {
                onUpdateBlock({
                  models: [
                    ...models,
                    {
                      id: `m3d-${Date.now()}-${models.length + 1}`,
                      caption: "",
                      scale: 1,
                      ...pickedPatch
                    }
                  ]
                });
              }
            } else if (typeof libraryTargetIdx === "number") {
              updateModelAt(libraryTargetIdx, pickedPatch);
            }
            setLibraryTargetIdx(null);
          }}
        />

        {models.map((m, idx) => {
          const slotId = m.id || idx;
          const st = statusMap[slotId];
          const info = m.fileInfo;
          return (
            <div
              key={slotId}
              className="p-3.5 rounded-xl bg-stone-50/90 border border-stone-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <span className="px-2 py-0.5 rounded-md bg-cyan-700 text-white text-[10px] font-bold shrink-0">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={m.name || ""}
                    onChange={(e) => updateModelAt(idx, { name: e.target.value })}
                    placeholder={`Tên mô hình #${idx + 1}...`}
                    className="flex-1 px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <UiTooltip content="Chọn mô hình có sẵn trong Thư viện 3D (không cần tải lại)">
                    <button
                      type="button"
                      onClick={() => setLibraryTargetIdx(idx)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Thư viện</span>
                    </button>
                  </UiTooltip>
                  <label className="px-2.5 py-1 rounded-lg bg-[#8B1A1A] hover:bg-red-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải file .GLB</span>
                    <input
                      type="file"
                      accept=".glb,model/gltf-binary"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(idx, file);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  {models.length > 1 && (
                    <UiTooltip content="Xóa mô hình này khỏi khối">
                      <button
                        type="button"
                        onClick={() => removeModelAt(idx)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </UiTooltip>
                  )}
                </div>
              </div>

              {/* Dán URL GLB trực tiếp */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={m.url?.startsWith("data:") ? "" : m.url || ""}
                    onChange={(e) => updateModelAt(idx, { url: e.target.value })}
                    placeholder={
                      m.url?.startsWith("data:")
                        ? `Đã nạp file .glb trực tiếp (${info?.optimizedFormatted || info?.fileSizeFormatted || "OK"}) — hoặc dán link .glb mới`
                        : "Hoặc dán link file .glb (Web / GitHub / Google Drive)..."
                    }
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>
              </div>

              {/* Tối ưu dung lượng & chọn tỉ lệ phóng to mô hình */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <UiTooltip content="Tự động nén texture nhúng trong file .glb để chạy mượt trên điện thoại">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-stone-600 cursor-help">
                      <Zap className="w-3 h-3 text-amber-600" />
                      <span>Tối ưu:</span>
                    </span>
                  </UiTooltip>
                  {MODEL_OPTIMIZE_PRESETS.map((p) => (
                    <UiTooltip key={p.id} content={p.tip}>
                      <button
                        type="button"
                        onClick={() => handleReoptimize(idx, p.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          (m.optimizePreset || "balanced") === p.id
                            ? "bg-amber-100 border-amber-400 text-amber-950"
                            : "bg-white border-stone-200 text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        {p.label}
                      </button>
                    </UiTooltip>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase text-stone-500">Tỉ lệ:</span>
                  {[0.5, 1, 1.5, 2].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => updateModelAt(idx, { scale: sc })}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                        (m.scale || 1) === sc
                          ? "bg-[#0F2942] text-white border-[#0F2942]"
                          : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      {sc}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Chú thích riêng của từng mô hình */}
              <input
                type="text"
                value={m.caption || ""}
                onChange={(e) => updateModelAt(idx, { caption: e.target.value })}
                placeholder="Chú thích ngắn cho mô hình này (tùy chọn)..."
                className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#8B1A1A]"
              />

              {/* Thông số nhận diện GLB */}
              {info?.isValidGlb && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Chuẩn GLB</span>
                  </span>
                  <span className="text-stone-400">·</span>
                  <span className="font-mono text-stone-700">
                    {info.optimizedFormatted || info.fileSizeFormatted}
                  </span>
                  <span className="text-stone-400">·</span>
                  <span className="text-stone-600">{info.meshCount} mesh</span>
                  <span className="text-stone-400">·</span>
                  <span className="text-stone-600">{info.triangleCount?.toLocaleString()} tam giác</span>
                  <span
                    className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      info.performanceLevel === "fast"
                        ? "bg-emerald-100 text-emerald-800"
                        : info.performanceLevel === "medium"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {info.performanceLabel}
                  </span>
                </div>
              )}

              {st?.loading && (
                <p className="text-[11px] text-cyan-800 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>{st.message}</span>
                </p>
              )}
              {st?.error && (
                <p className="text-[11px] text-red-700 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{st.error}</span>
                </p>
              )}
              {st?.success && !st?.loading && (
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{st.success}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Vùng Demo Hiển Thị mô hình 3D trực tiếp trong CMS */}
      {models.some((m) => Boolean(m.url)) && (
        <div className="p-3.5 rounded-2xl bg-emerald-50/45 border-2 border-dashed border-emerald-400/75 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
              <Eye className="w-3 h-3" />
              <span>Xem Trước Mô Hình 3D (Demo)</span>
            </span>
            <span className="text-[11px] text-emerald-800 font-semibold">
              Thử xoay, AR & đối sánh trực tiếp
            </span>
          </div>
          <Model3DViewer
            models={models}
            sizePreset={block.sizePreset || "medium"}
            allowCompare={block.allowCompare !== false}
            isPreview={true}
          />
        </div>
      )}
    </div>
  );
}
