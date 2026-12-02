/**
 * Tiện ích nhận diện, phân tích thông số & tối ưu trực tiếp file 3D (.glb) trên trình duyệt.
 * Hỗ trợ:
 * - Kiểm tra cấu trúc chuẩn glTF Binary (.glb)
 * - Đọc số lượng Mesh, Tam giác (Triangles), Vật liệu, Texture, Animation
 * - Tự động nén/giảm kích thước texture nhúng trong file GLB để chạy mượt trên web & di động
 */

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

export const MODEL_OPTIMIZE_PRESETS = [
  {
    id: "original",
    label: "Nguyên bản",
    maxTexSize: null,
    quality: 1,
    tip: "Giữ nguyên chất lượng gốc của file GLB"
  },
  {
    id: "balanced",
    label: "Cân bằng (Khuyên dùng)",
    maxTexSize: 1024,
    quality: 0.82,
    tip: "Giảm texture vượt quá 1024px — chạy mượt trên cả laptop và điện thoại"
  },
  {
    id: "light",
    label: "Siêu nhẹ",
    maxTexSize: 512,
    quality: 0.68,
    tip: "Nén texture về tối đa 512px — tối ưu cho mạng yếu & tải tức thì"
  }
];

export const MODEL_SIZE_PRESETS = [
  { id: "compact", label: "Nhỏ", heightClass: "h-[280px] sm:h-[320px]", heightPx: 300, tip: "Khung gọn (300px) — phù hợp hiện vật nhỏ" },
  { id: "medium", label: "Vừa (Chuẩn)", heightClass: "h-[360px] sm:h-[420px]", heightPx: 400, tip: "Khung chuẩn (400px) — cân đối bài học" },
  { id: "large", label: "Lớn", heightClass: "h-[460px] sm:h-[540px]", heightPx: 520, tip: "Khung lớn (520px) — chi tiết kiến trúc/di tích" }
];

export function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getSafeGlbUrl(url) {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("/")) {
    return trimmed;
  }
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/i) ||
    trimmed.match(/drive\.google\.com\/open\?id=([^&]+)/i) ||
    trimmed.match(/drive\.google\.com\/uc\?.*id=([^&]+)/i);
  if (driveMatch && driveMatch[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  return trimmed;
}

function parseGlbChunks(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 20) {
    throw new Error("Tệp quá nhỏ, không phải định dạng .glb hợp lệ.");
  }
  const view = new DataView(arrayBuffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const totalLength = view.getUint32(8, true);

  if (magic !== GLB_MAGIC) {
    throw new Error("Không nhận diện được chữ ký glTF Binary (.glb).");
  }
  if (version !== 2) {
    throw new Error(`Phiên bản GLB (${version}) chưa được hỗ trợ, cần GLB v2.`);
  }

  let offset = 12;
  let jsonChunk = null;
  let binChunk = null;

  while (offset + 8 <= arrayBuffer.byteLength && offset < totalLength) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = Math.min(dataStart + chunkLen, arrayBuffer.byteLength);

    if (chunkType === CHUNK_JSON && !jsonChunk) {
      const jsonBytes = new Uint8Array(arrayBuffer, dataStart, dataEnd - dataStart);
      const jsonText = new TextDecoder("utf-8").decode(jsonBytes);
      jsonChunk = JSON.parse(jsonText);
    } else if (chunkType === CHUNK_BIN && !binChunk) {
      binChunk = new Uint8Array(arrayBuffer, dataStart, dataEnd - dataStart);
    }
    offset = dataStart + chunkLen;
  }

  if (!jsonChunk) {
    throw new Error("File GLB thiếu dữ liệu JSON cấu trúc mô hình.");
  }

  return { json: jsonChunk, bin: binChunk || new Uint8Array(0) };
}

/**
 * Nhận diện & phân tích nhanh thông số file GLB
 */
export function inspectGlbArrayBuffer(arrayBuffer, fileName = "model.glb") {
  try {
    const { json } = parseGlbChunks(arrayBuffer);
    const meshes = Array.isArray(json.meshes) ? json.meshes : [];
    const nodes = Array.isArray(json.nodes) ? json.nodes : [];
    const materials = Array.isArray(json.materials) ? json.materials : [];
    const images = Array.isArray(json.images) ? json.images : [];
    const animations = Array.isArray(json.animations) ? json.animations : [];
    const accessors = Array.isArray(json.accessors) ? json.accessors : [];

    let triangleCount = 0;
    for (const mesh of meshes) {
      for (const prim of mesh.primitives || []) {
        if (typeof prim.indices === "number" && accessors[prim.indices]) {
          triangleCount += Math.floor((accessors[prim.indices].count || 0) / 3);
        } else if (prim.attributes && typeof prim.attributes.POSITION === "number" && accessors[prim.attributes.POSITION]) {
          triangleCount += Math.floor((accessors[prim.attributes.POSITION].count || 0) / 3);
        }
      }
    }

    const extensions = [...(json.extensionsUsed || []), ...(json.extensionsRequired || [])];
    const usesDraco = extensions.includes("KHR_draco_mesh_compression");
    const fileSizeBytes = arrayBuffer.byteLength;

    let recommendedPreset = "original";
    let performanceLabel = "Rất mượt";
    let performanceLevel = "fast";

    if (fileSizeBytes > 7 * 1024 * 1024 || triangleCount > 150000) {
      recommendedPreset = "light";
      performanceLabel = "Nặng (nên tối ưu)";
      performanceLevel = "heavy";
    } else if (fileSizeBytes > 2 * 1024 * 1024 || triangleCount > 50000) {
      recommendedPreset = "balanced";
      performanceLabel = "Trung bình (nên cân bằng)";
      performanceLevel = "medium";
    }

    return {
      isValidGlb: true,
      fileName,
      fileSizeBytes,
      fileSizeFormatted: formatBytes(fileSizeBytes),
      meshCount: meshes.length,
      nodeCount: nodes.length,
      materialCount: materials.length,
      imageCount: images.length,
      animationCount: animations.length,
      triangleCount,
      usesDraco,
      recommendedPreset,
      performanceLabel,
      performanceLevel
    };
  } catch (err) {
    return {
      isValidGlb: false,
      fileName,
      fileSizeBytes: arrayBuffer?.byteLength || 0,
      fileSizeFormatted: formatBytes(arrayBuffer?.byteLength || 0),
      error: err.message || "Không thể đọc file GLB"
    };
  }
}

function hasAlphaTransparency(ctx, w, h) {
  try {
    const stepX = Math.max(1, Math.floor(w / 32));
    const stepY = Math.max(1, Math.floor(h / 32));
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y += stepY) {
      for (let x = 0; x < w; x += stepX) {
        if (data[(y * w + x) * 4 + 3] < 250) return true;
      }
    }
  } catch {
    // ignore
  }
  return false;
}

async function recompressImageBytes(bytes, mimeType, maxTexSize, quality) {
  const blob = new Blob([bytes], { type: mimeType || "image/png" });
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;

  const scale = Math.min(1, maxTexSize / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  if (typeof bitmap.close === "function") bitmap.close();

  // Dùng chuẩn glTF 2.0 gốc: PNG nếu có nền trong suốt, JPEG cho mọi ảnh đục để tải nhanh & tương thích 100%
  const needsAlpha = mimeType === "image/png" && hasAlphaTransparency(ctx, targetW, targetH);
  const targetMime = needsAlpha ? "image/png" : "image/jpeg";
  const outBlob = await new Promise((resolve) =>
    canvas.toBlob(resolve, targetMime, needsAlpha ? undefined : quality)
  );
  if (!outBlob) return null;

  const outBuf = new Uint8Array(await outBlob.arrayBuffer());
  if (outBuf.byteLength >= bytes.byteLength && scale === 1) {
    return null; // Không nhỏ hơn thì giữ nguyên bản
  }
  return { bytes: outBuf, mimeType: targetMime };
}

/**
 * Tự động tối ưu file GLB bằng cách nén lại texture nhúng vượt kích thước chuẩn
 */
export async function optimizeGlbArrayBuffer(arrayBuffer, presetId = "balanced") {
  const preset = MODEL_OPTIMIZE_PRESETS.find((p) => p.id === presetId) || MODEL_OPTIMIZE_PRESETS[1];
  const originalBytes = arrayBuffer.byteLength;

  if (!preset.maxTexSize) {
    return {
      optimizedBuffer: arrayBuffer,
      originalBytes,
      optimizedBytes: originalBytes,
      savedBytes: 0,
      savedPercent: 0,
      resizedTexturesCount: 0
    };
  }

  const { json, bin } = parseGlbChunks(arrayBuffer);
  const bufferViews = Array.isArray(json.bufferViews) ? json.bufferViews : [];
  const images = Array.isArray(json.images) ? json.images : [];

  if (images.length === 0 || bufferViews.length === 0 || bin.byteLength === 0) {
    return {
      optimizedBuffer: arrayBuffer,
      originalBytes,
      optimizedBytes: originalBytes,
      savedBytes: 0,
      savedPercent: 0,
      resizedTexturesCount: 0
    };
  }

  // Map bufferViewIndex -> new { bytes, mimeType }
  const replacedViews = new Map();
  let resizedTexturesCount = 0;

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (typeof img.bufferView !== "number") continue;
    const bvIdx = img.bufferView;
    if (replacedViews.has(bvIdx)) continue;

    const bv = bufferViews[bvIdx];
    if (!bv) continue;
    const byteOffset = bv.byteOffset || 0;
    const byteLength = bv.byteLength || 0;
    if (byteLength <= 0 || byteOffset + byteLength > bin.byteLength) continue;

    const rawBytes = bin.subarray(byteOffset, byteOffset + byteLength);
    try {
      const result = await recompressImageBytes(rawBytes, img.mimeType, preset.maxTexSize, preset.quality);
      if (result) {
        replacedViews.set(bvIdx, result);
        img.mimeType = result.mimeType;
        resizedTexturesCount++;
      }
    } catch {
      // Bỏ qua ảnh không decode được trên trình duyệt
    }
  }

  if (resizedTexturesCount === 0) {
    return {
      optimizedBuffer: arrayBuffer,
      originalBytes,
      optimizedBytes: originalBytes,
      savedBytes: 0,
      savedPercent: 0,
      resizedTexturesCount: 0
    };
  }

  // Xây dựng lại BIN chunk với căn chỉnh 4-byte cho mỗi bufferView
  const newViewSlices = [];
  let currentBinLength = 0;

  for (let idx = 0; idx < bufferViews.length; idx++) {
    const bv = bufferViews[idx];
    const oldOffset = bv.byteOffset || 0;
    const oldLength = bv.byteLength || 0;
    const replacement = replacedViews.get(idx);
    const sliceBytes = replacement ? replacement.bytes : bin.subarray(oldOffset, oldOffset + oldLength);

    const pad = (4 - (currentBinLength % 4)) % 4;
    currentBinLength += pad;

    bv.byteOffset = currentBinLength;
    bv.byteLength = sliceBytes.byteLength;

    newViewSlices.push({ pad, bytes: sliceBytes });
    currentBinLength += sliceBytes.byteLength;
  }

  const binPadEnd = (4 - (currentBinLength % 4)) % 4;
  const finalBinLen = currentBinLength + binPadEnd;
  const finalBin = new Uint8Array(finalBinLen);
  let writePos = 0;
  for (const item of newViewSlices) {
    writePos += item.pad;
    finalBin.set(item.bytes, writePos);
    writePos += item.bytes.byteLength;
  }

  if (Array.isArray(json.buffers) && json.buffers[0]) {
    json.buffers[0].byteLength = finalBinLen;
  }

  const jsonBytesRaw = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (jsonBytesRaw.byteLength % 4)) % 4;
  const finalJsonLen = jsonBytesRaw.byteLength + jsonPad;

  const totalGlbLen = 12 + 8 + finalJsonLen + 8 + finalBinLen;
  const outBuffer = new ArrayBuffer(totalGlbLen);
  const outView = new DataView(outBuffer);
  const outBytes = new Uint8Array(outBuffer);

  // Header
  outView.setUint32(0, GLB_MAGIC, true);
  outView.setUint32(4, 2, true);
  outView.setUint32(8, totalGlbLen, true);

  // JSON Chunk
  outView.setUint32(12, finalJsonLen, true);
  outView.setUint32(16, CHUNK_JSON, true);
  outBytes.set(jsonBytesRaw, 20);
  for (let p = 0; p < jsonPad; p++) {
    outBytes[20 + jsonBytesRaw.byteLength + p] = 0x20; // Space padding
  }

  // BIN Chunk
  const binChunkHeaderPos = 20 + finalJsonLen;
  outView.setUint32(binChunkHeaderPos, finalBinLen, true);
  outView.setUint32(binChunkHeaderPos + 4, CHUNK_BIN, true);
  outBytes.set(finalBin, binChunkHeaderPos + 8);

  const savedBytes = Math.max(0, originalBytes - totalGlbLen);
  const savedPercent = originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 100) : 0;

  return {
    optimizedBuffer: outBuffer,
    originalBytes,
    optimizedBytes: totalGlbLen,
    savedBytes,
    savedPercent,
    resizedTexturesCount
  };
}

export function arrayBufferToDataUrl(arrayBuffer, mimeType = "model/gltf-binary") {
  const bytes = new Uint8Array(arrayBuffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}
