import { createClient } from '@supabase/supabase-js';

// Đọc thông tin từ biến môi trường Vite (.env.local khi chạy local hoặc Environment Variables trên Vercel)
// Tuyệt đối KHÔNG hardcode URL và Anon Key vào mã nguồn để bảo mật khi commit git
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  !supabaseUrl.includes('your-project-id')
);

// Fallback client an toàn chống crash ứng dụng khi chưa cấu hình biến môi trường
const createSafeFallbackClient = () => {
  const notConfiguredMsg = "Supabase chưa được cấu hình. Vui lòng thiết lập biến môi trường VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong file .env.local hoặc trên Vercel.";
  return {
    from: () => ({
      select: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      insert: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      update: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      upsert: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      delete: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
    }),
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      signUp: () => Promise.resolve({ data: null, error: { message: notConfiguredMsg } }),
      signOut: () => Promise.resolve({ error: null })
    }
  };
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : createSafeFallbackClient();

// Helper kiểm tra trạng thái kết nối tới Supabase Cloud
export const checkSupabaseConnection = async () => {
  if (!isSupabaseConfigured) {
    return {
      connected: false,
      error: "Chưa cấu hình biến môi trường VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY"
    };
  }
  try {
    const { data, error } = await supabase.from('site_settings').select('id, site_title').limit(1);
    if (error) {
      return { connected: false, error: error.message };
    }
    return { connected: true, data };
  } catch (err) {
    return { connected: false, error: err.message };
  }
};

// Chẩn đoán toàn diện hệ thống Supabase & Vercel
export const checkSupabaseFullDiagnostics = async () => {
  const result = {
    configured: isSupabaseConfigured,
    connected: false,
    hasSiteSettingsTable: false,
    hasSiteDataColumn: false,
    hasStudentFeedbackTable: false,
    hasActivityLogsTable: false,
    hasAppUsersTable: false,
    error: isSupabaseConfigured ? null : "Chưa cấu hình biến môi trường VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY"
  };

  if (!isSupabaseConfigured) {
    return result;
  }

  try {
    const { error: e1 } = await supabase.from('site_settings').select('id, site_title').limit(1);
    if (!e1) {
      result.connected = true;
      result.hasSiteSettingsTable = true;
    } else {
      result.error = e1.message;
    }
  } catch (err) {
    result.error = err.message;
  }

  if (result.hasSiteSettingsTable) {
    try {
      const { error: e2 } = await supabase.from('site_settings').select('site_data').limit(1);
      if (!e2) {
        result.hasSiteDataColumn = true;
      }
    } catch (_) {}
  }

  try {
    const { error: e3 } = await supabase.from('student_feedback').select('id').limit(1);
    if (!e3) {
      result.hasStudentFeedbackTable = true;
    }
  } catch (_) {}

  try {
    const { error: e4 } = await supabase.from('student_activity_logs').select('id').limit(1);
    if (!e4) {
      result.hasActivityLogsTable = true;
    }
  } catch (_) {}

  try {
    const { error: e5 } = await supabase.from('app_users').select('id').limit(1);
    if (!e5) {
      result.hasAppUsersTable = true;
    }
  } catch (_) {}

  return result;
};

// Tải file nhị phân (.glb / ảnh) lên Supabase Storage bucket 'cms-media' (nếu đã kích hoạt)
export const uploadMediaToSupabaseStorage = async (
  arrayBufferOrBlob,
  fileName = "model.glb",
  contentType = "model/gltf-binary",
  folder = "models-3d"
) => {
  if (!isSupabaseConfigured || !supabase?.storage) {
    return { error: "Supabase Storage chưa được cấu hình" };
  }
  try {
    const safeName = String(fileName || "file.glb")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${folder}/${Date.now()}-${safeName}`;
    const blob =
      arrayBufferOrBlob instanceof Blob
        ? arrayBufferOrBlob
        : new Blob([arrayBufferOrBlob], { type: contentType });

    const { error: uploadErr } = await supabase.storage
      .from("cms-media")
      .upload(objectPath, blob, {
        contentType,
        cacheControl: "31536000",
        upsert: false
      });

    if (uploadErr) {
      return { error: uploadErr.message };
    }

    const { data: pubData } = supabase.storage
      .from("cms-media")
      .getPublicUrl(objectPath);

    if (!pubData?.publicUrl) {
      return { error: "Không lấy được đường dẫn công khai từ Supabase Storage" };
    }
    return { publicUrl: pubData.publicUrl };
  } catch (err) {
    return { error: err?.message || "Lỗi tải tệp lên Supabase Storage" };
  }
};