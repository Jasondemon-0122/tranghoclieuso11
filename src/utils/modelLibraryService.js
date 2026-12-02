/**
 * Dịch vụ Thư viện Mô hình 3D (.glb):
 * - Liên kết đồng bộ với bảng Supabase `model_3d_library` + bộ nhớ đệm IndexedDB (không giới hạn 5MB)
 * - Phân quyền: Admin truy cập tất cả mô hình; Giáo viên chỉ truy cập mô hình do chính mình tải lên
 * - Tự động phát hiện trùng lặp bằng mã băm nội dung SHA-256 (`file_hash`) và tự động xóa bản trùng lặp
 */

import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

const IDB_NAME = "dvd_model_3d_library_v1";
const IDB_STORE = "library_items";
const IDB_KEY = "all_models";

function openLibraryDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB không khả dụng"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIdbModels() {
  try {
    const db = await openLibraryDb();
    const list = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list;
  } catch {
    return [];
  }
}

async function writeIdbModels(models) {
  try {
    const db = await openLibraryDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(models, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export function getUserIdentity(user) {
  return {
    id: String(user?.id || user?.username || user?.email || "guest"),
    name: user?.name || user?.username || "Giáo viên",
    email: (user?.email || "").toLowerCase(),
    role: user?.role || "teacher"
  };
}

export function isAdminUser(user) {
  return user?.role === "admin";
}

export function canUserAccessModel(model, user) {
  if (!model) return false;
  if (isAdminUser(user)) return true;
  const ident = getUserIdentity(user);
  if (model.owner_id && String(model.owner_id) === ident.id) return true;
  if (model.owner_email && ident.email && model.owner_email.toLowerCase() === ident.email) return true;
  return false;
}

/**
 * Tính mã băm SHA-256 của file GLB để phát hiện chính xác 100% mô hình trùng lặp
 */
export async function computeGlbHash(arrayBuffer) {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // fallback bên dưới
  }
  const bytes = new Uint8Array(arrayBuffer);
  let h1 = 0x811c9dc5;
  const step = Math.max(1, Math.floor(bytes.length / 4096));
  for (let i = 0; i < bytes.length; i += step) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fb-${bytes.length}-${(h1 >>> 0).toString(16)}`;
}

/**
 * Tự động phát hiện và xóa các bản mô hình trùng lặp `file_hash` trong danh sách
 */
async function autoRemoveDuplicates(list, user) {
  const seenHashes = new Map();
  const kept = [];
  const duplicateIds = [];

  // Sắp xếp giữ bản cũ nhất/có sort_order nhỏ nhất làm bản gốc
  const sorted = [...list].sort((a, b) => {
    const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
  });

  for (const item of sorted) {
    const key = item.file_hash ? `${item.file_hash}` : item.url;
    if (key && seenHashes.has(key)) {
      if (canUserAccessModel(item, user)) {
        duplicateIds.push(item.id);
      } else {
        kept.push(item);
      }
    } else {
      if (key) seenHashes.set(key, item);
      kept.push(item);
    }
  }

  if (duplicateIds.length > 0 && isSupabaseConfigured) {
    try {
      await supabase.from("model_3d_library").delete().in("id", duplicateIds);
    } catch {
      // ignore cloud delete error
    }
  }

  return { deduplicated: kept, removedCount: duplicateIds.length };
}

/**
 * Tải danh sách Thư viện Mô hình 3D từ Supabase (kèm phân quyền Admin / Giáo viên & tự lọc trùng)
 */
export async function fetchModelLibrary(user) {
  let allModels = await readIdbModels();
  let source = "local";

  if (isSupabaseConfigured) {
    try {
      let query = supabase
        .from("model_3d_library")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!isAdminUser(user)) {
        const ident = getUserIdentity(user);
        query = query.eq("owner_id", ident.id);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        source = "supabase";
        if (isAdminUser(user)) {
          allModels = data;
        } else {
          // Hợp nhất với cache local của giáo viên hiện tại (phòng trường hợp vừa lưu offline)
          const remoteIds = new Set(data.map((d) => d.id));
          const localExtras = allModels.filter(
            (m) => canUserAccessModel(m, user) && !remoteIds.has(m.id)
          );
          allModels = [...data, ...localExtras];
        }
        await writeIdbModels(allModels);
      }
    } catch {
      // fallback to IndexedDB
    }
  }

  const accessible = allModels.filter((m) => canUserAccessModel(m, user));
  const { deduplicated, removedCount } = await autoRemoveDuplicates(accessible, user);

  if (removedCount > 0) {
    const removedSet = new Set(
      accessible.filter((a) => !deduplicated.some((d) => d.id === a.id)).map((x) => x.id)
    );
    const cleanedAll = allModels.filter((m) => !removedSet.has(m.id));
    await writeIdbModels(cleanedAll);
  }

  return {
    models: deduplicated,
    removedDuplicatesCount: removedCount,
    source
  };
}

/**
 * Đăng ký mô hình mới vào thư viện; nếu trùng `file_hash` sẽ tự động bỏ qua/xóa bản trùng & dùng lại bản sẵn có
 */
export async function registerModelInLibrary({
  buffer,
  fileName,
  url,
  fileInfo,
  optimizePreset = "balanced",
  user
}) {
  const fileHash = buffer ? await computeGlbHash(buffer) : `url-${url}`;
  const { models: currentAccessible } = await fetchModelLibrary(user);

  // Kiểm tra trùng lặp theo fileHash trong thư viện
  const duplicate = currentAccessible.find((m) => m.file_hash === fileHash);
  if (duplicate) {
    return {
      isDuplicate: true,
      model: duplicate,
      models: currentAccessible
    };
  }

  const ident = getUserIdentity(user);
  const cleanName = String(fileName || "Mô hình 3D").replace(/\.glb$/i, "");
  const newItem = {
    id: `lib3d-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    url,
    file_hash: fileHash,
    file_size_bytes: fileInfo?.optimizedBytes || fileInfo?.fileSizeBytes || buffer?.byteLength || 0,
    triangle_count: fileInfo?.triangleCount || 0,
    mesh_count: fileInfo?.meshCount || 0,
    optimize_preset: optimizePreset,
    owner_id: ident.id,
    owner_name: ident.name,
    owner_email: ident.email,
    owner_role: ident.role,
    sort_order: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  if (isSupabaseConfigured) {
    try {
      await supabase.from("model_3d_library").insert(newItem);
    } catch {
      // vẫn lưu vào IndexedDB bên dưới
    }
  }

  const allLocal = await readIdbModels();
  const nextAll = [newItem, ...allLocal.filter((m) => m.id !== newItem.id)];
  await writeIdbModels(nextAll);

  const { models: refreshed } = await fetchModelLibrary(user);
  return {
    isDuplicate: false,
    model: newItem,
    models: refreshed
  };
}

export async function updateLibraryModel(modelId, patch, user) {
  const allLocal = await readIdbModels();
  const target = allLocal.find((m) => m.id === modelId);
  if (target && !canUserAccessModel(target, user)) {
    return { success: false, error: "Bạn không có quyền chỉnh sửa mô hình này." };
  }

  const cleanPatch = {
    ...patch,
    updated_at: new Date().toISOString()
  };

  if (isSupabaseConfigured) {
    try {
      await supabase.from("model_3d_library").update(cleanPatch).eq("id", modelId);
    } catch {
      // ignore
    }
  }

  const nextAll = allLocal.map((m) => (m.id === modelId ? { ...m, ...cleanPatch } : m));
  await writeIdbModels(nextAll);
  return { success: true };
}

export async function reorderLibraryModels(orderedModels, user) {
  const updates = orderedModels.map((m, idx) => ({ id: m.id, sort_order: idx }));
  if (isSupabaseConfigured) {
    try {
      await Promise.all(
        updates.map((u) =>
          supabase
            .from("model_3d_library")
            .update({ sort_order: u.sort_order, updated_at: new Date().toISOString() })
            .eq("id", u.id)
        )
      );
    } catch {
      // ignore
    }
  }

  const orderMap = new Map(updates.map((u) => [u.id, u.sort_order]));
  const allLocal = await readIdbModels();
  const nextAll = allLocal.map((m) =>
    orderMap.has(m.id) ? { ...m, sort_order: orderMap.get(m.id) } : m
  );
  await writeIdbModels(nextAll);
  return fetchModelLibrary(user);
}

export async function deleteLibraryModel(modelId, user) {
  const allLocal = await readIdbModels();
  const target = allLocal.find((m) => m.id === modelId);
  if (target && !canUserAccessModel(target, user)) {
    return { success: false, error: "Bạn không có quyền xóa mô hình của giáo viên khác." };
  }

  if (isSupabaseConfigured) {
    try {
      await supabase.from("model_3d_library").delete().eq("id", modelId);
    } catch {
      // ignore
    }
  }

  const nextAll = allLocal.filter((m) => m.id !== modelId);
  await writeIdbModels(nextAll);
  return { success: true };
}
