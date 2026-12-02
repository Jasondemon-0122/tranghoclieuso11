import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  X,
  Upload,
  Search,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit3,
  Check,
  Sparkles,
  Shield,
  User,
  Database,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import UiTooltip from "./Tooltip";
import {
  fetchModelLibrary,
  registerModelInLibrary,
  updateLibraryModel,
  reorderLibraryModels,
  deleteLibraryModel,
  isAdminUser
} from "../../utils/modelLibraryService";
import {
  inspectGlbArrayBuffer,
  optimizeGlbArrayBuffer,
  arrayBufferToDataUrl,
  formatBytes
} from "../../utils/glbUtils";
import { uploadMediaToSupabaseStorage } from "../../lib/supabaseClient";

export default function Model3DLibraryModal({
  isOpen,
  onClose,
  currentUser,
  onSelectModel
}) {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataSource, setDataSource] = useState("local");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("custom"); // 'custom' | 'newest' | 'name' | 'size'
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [notice, setNotice] = useState(null); // { type: 'success' | 'warn' | 'error', text }

  const adminMode = isAdminUser(currentUser);

  const loadLibrary = async (showDedupNotice = false) => {
    setLoading(true);
    try {
      const res = await fetchModelLibrary(currentUser);
      setModels(res.models || []);
      setDataSource(res.source || "local");
      if (res.removedDuplicatesCount > 0) {
        setNotice({
          type: "warn",
          text: `Đã tự động phát hiện và xóa ${res.removedDuplicatesCount} mô hình 3D trùng lặp khỏi thư viện.`
        });
      } else if (showDedupNotice) {
        setNotice({
          type: "success",
          text: "Thư viện sạch — không phát hiện mô hình trùng lặp nào."
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setNotice(null);
      loadLibrary(false);
    }
  }, [isOpen, currentUser?.id, currentUser?.role]);

  const handleUploadNewToLibrary = async (file) => {
    if (!file) return;
    setLoading(true);
    setNotice(null);
    try {
      const buffer = await file.arrayBuffer();
      const info = inspectGlbArrayBuffer(buffer, file.name);
      if (!info.isValidGlb) {
        setNotice({ type: "error", text: info.error || "File không phải định dạng .glb hợp lệ." });
        return;
      }

      const preset = info.recommendedPreset || "balanced";
      const optResult = await optimizeGlbArrayBuffer(buffer, preset);

      let finalUrl = "";
      const cloudRes = await uploadMediaToSupabaseStorage(
        optResult.optimizedBuffer,
        file.name,
        "model/gltf-binary",
        "models-3d"
      );
      if (cloudRes?.publicUrl) {
        finalUrl = cloudRes.publicUrl;
      } else {
        finalUrl = arrayBufferToDataUrl(optResult.optimizedBuffer);
      }

      const finalInfo = {
        ...info,
        optimizedBytes: optResult.optimizedBytes,
        optimizedFormatted: formatBytes(optResult.optimizedBytes),
        savedPercent: optResult.savedPercent
      };

      const reg = await registerModelInLibrary({
        buffer,
        fileName: file.name,
        url: finalUrl,
        fileInfo: finalInfo,
        optimizePreset: preset,
        user: currentUser
      });

      setModels(reg.models || []);
      if (reg.isDuplicate) {
        setNotice({
          type: "warn",
          text: `Phát hiện trùng lặp với "${reg.model.name}" đã có sẵn — đã tự động bỏ bản trùng và giữ nguyên mô hình gốc.`
        });
      } else {
        setNotice({
          type: "success",
          text: `Đã thêm "${reg.model.name}" (${formatBytes(reg.model.file_size_bytes)}) vào Thư viện.`
        });
      }
    } catch (err) {
      setNotice({ type: "error", text: err?.message || "Lỗi khi tải mô hình vào thư viện." });
    } finally {
      setLoading(false);
    }
  };

  const handleMove = async (idx, delta) => {
    if (sortBy !== "custom") setSortBy("custom");
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= models.length) return;
    const next = [...models];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setModels(next);
    const refreshed = await reorderLibraryModels(next, currentUser);
    if (refreshed?.models) setModels(refreshed.models);
  };

  const handleSaveRename = async (modelId) => {
    const clean = editingName.trim();
    if (!clean) return;
    await updateLibraryModel(modelId, { name: clean }, currentUser);
    setModels((prev) => prev.map((m) => (m.id === modelId ? { ...m, name: clean } : m)));
    setEditingId(null);
  };

  const handleDelete = async (model) => {
    const res = await deleteLibraryModel(model.id, currentUser);
    if (res.success) {
      setModels((prev) => prev.filter((m) => m.id !== model.id));
      setNotice({ type: "success", text: `Đã xóa "${model.name}" khỏi thư viện.` });
    } else if (res.error) {
      setNotice({ type: "error", text: res.error });
    }
  };

  const displayedModels = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = q
      ? models.filter(
          (m) =>
            (m.name || "").toLowerCase().includes(q) ||
            (m.owner_name || "").toLowerCase().includes(q)
        )
      : [...models];

    if (sortBy === "newest") {
      list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } else if (sortBy === "name") {
      list.sort((a, b) => (a.name || "").localeCompare(b.name || "", "vi"));
    } else if (sortBy === "size") {
      list.sort((a, b) => (a.file_size_bytes || 0) - (b.file_size_bytes || 0));
    }
    return list;
  }, [models, searchTerm, sortBy]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/25 backdrop-blur-[1px] flex justify-end animate-in fade-in" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white shadow-2xl border-l border-stone-200 w-full max-w-md h-full flex flex-col overflow-hidden"
      >
        {/* Header tinh gọn */}
        <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/95 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-100 border border-cyan-200 text-cyan-800 flex items-center justify-center shrink-0">
              <Box className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-montserrat font-bold text-sm text-[#0F2942] truncate">
                  Thư Viện 3D
                </h3>
                <UiTooltip
                  content={
                    adminMode
                      ? "Quyền Admin: Xem và quản lý tất cả mô hình 3D trên hệ thống"
                      : "Quyền Giáo viên: Chỉ xem và quản lý mô hình do bạn tải lên"
                  }
                  position="bottom"
                >
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold border cursor-help ${
                      adminMode
                        ? "bg-amber-100 text-amber-900 border-amber-300"
                        : "bg-sky-100 text-sky-900 border-sky-200"
                    }`}
                  >
                    {adminMode ? <Shield className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                    <span>{adminMode ? "Admin" : "Cá nhân"}</span>
                  </span>
                </UiTooltip>
                <UiTooltip
                  content={dataSource === "supabase" ? "Đang đồng bộ Supabase Cloud" : "Đang lưu cục bộ trên trình duyệt"}
                  position="bottom"
                >
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-help">
                    <Database className="w-3 h-3" />
                  </span>
                </UiTooltip>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <UiTooltip content="Tải file .GLB mới vào thư viện (tự động tối ưu & lọc trùng)" position="bottom" align="right">
              <label className="px-2.5 py-1.5 rounded-xl bg-[#8B1A1A] hover:bg-red-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Thêm .GLB</span>
                <input
                  type="file"
                  accept=".glb,model/gltf-binary"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadNewToLibrary(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </UiTooltip>
            <button
              type="button"
              onClick={onClose}
              title="Đóng thư viện"
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm & sắp xếp gọn 1 hàng */}
        <div className="px-4 py-2.5 border-b border-stone-200 bg-slate-50/80 flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mô hình..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs focus:outline-none focus:border-[#8B1A1A]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            title="Sắp xếp thư viện"
            className="px-2 py-1.5 rounded-xl border border-stone-300 bg-white text-[11px] font-bold text-[#0F2942] focus:outline-none cursor-pointer max-w-[115px]"
          >
            <option value="custom">Tùy chỉnh</option>
            <option value="newest">Mới nhất</option>
            <option value="name">Tên A → Z</option>
            <option value="size">Nhẹ nhất</option>
          </select>

          <UiTooltip content="Quét & tự động xóa mô hình trùng lặp" position="bottom" align="right">
            <button
              type="button"
              onClick={() => loadLibrary(true)}
              aria-label="Lọc trùng lặp"
              className="p-1.5 rounded-xl bg-white hover:bg-amber-50 border border-stone-300 hover:border-amber-400 text-amber-700 transition-colors cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </UiTooltip>
        </div>

        {/* Thông báo trạng thái */}
        {notice && (
          <div
            className={`mx-4 mt-2.5 px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${
              notice.type === "error"
                ? "bg-red-50 border-red-200 text-red-800"
                : notice.type === "warn"
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            {notice.type === "error" || notice.type === "warn" ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Danh sách mô hình gọn nhẹ */}
        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          {loading ? (
            <div className="py-10 text-center text-xs font-bold text-stone-500">
              Đang tải thư viện 3D...
            </div>
          ) : displayedModels.length === 0 ? (
            <div className="py-8 px-4 text-center bg-stone-50 rounded-2xl border-2 border-dashed border-stone-300 space-y-1.5">
              <Box className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-xs font-bold text-stone-600">
                {searchTerm ? "Không tìm thấy mô hình" : "Chưa có mô hình nào"}
              </p>
              <p className="text-[11px] text-stone-500">
                Bấm <strong>Thêm .GLB</strong> ở trên để lưu mô hình dùng chung cho nhiều bài học.
              </p>
            </div>
          ) : (
            displayedModels.map((m, idx) => (
              <div
                key={m.id}
                className="p-2.5 rounded-xl bg-white border border-stone-200 hover:border-cyan-400 shadow-xs space-y-2 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Box className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {editingId === m.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSaveRename(m.id)}
                            autoFocus
                            className="flex-1 min-w-0 px-2 py-0.5 rounded border border-cyan-400 text-xs font-bold text-[#0F2942] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRename(m.id)}
                            className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <h4 className="font-bold text-xs text-[#0F2942] truncate">{m.name}</h4>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(m.id);
                              setEditingName(m.name || "");
                            }}
                            title="Đổi tên mô hình"
                            className="p-0.5 rounded text-stone-400 hover:text-[#8B1A1A] cursor-pointer shrink-0"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-stone-500 mt-0.5">
                        <span className="font-mono font-semibold text-stone-700">
                          {formatBytes(m.file_size_bytes)}
                        </span>
                        {m.triangle_count > 0 && (
                          <>
                            <span>·</span>
                            <span>{Number(m.triangle_count).toLocaleString()} tam giác</span>
                          </>
                        )}
                        {adminMode && m.owner_name && (
                          <>
                            <span>·</span>
                            <span className="px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 font-semibold truncate max-w-[110px]">
                              {m.owner_name}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(m)}
                    title="Xóa khỏi thư viện"
                    className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-100">
                  <div className="flex items-center gap-1">
                    {sortBy === "custom" && !searchTerm && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          title="Đưa lên"
                          className={`p-1 rounded-md border ${
                            idx === 0
                              ? "border-stone-200 text-stone-300 cursor-not-allowed"
                              : "border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer"
                          }`}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === displayedModels.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          title="Đưa xuống"
                          className={`p-1 rounded-md border ${
                            idx === displayedModels.length - 1
                              ? "border-stone-200 text-stone-300 cursor-not-allowed"
                              : "border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer"
                          }`}
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>

                  {onSelectModel && (
                    <button
                      type="button"
                      onClick={() => onSelectModel(m)}
                      className="px-3 py-1 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Dùng mô hình</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
