import { create } from "zustand";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import { saveSiteDataToIdb, loadSiteDataFromIdb, clearSiteDataFromIdb } from "../utils/localSiteDb";
import {
  LANDING_PAGE_DATA,
  DEFAULT_CUSTOM_BLOCKS,
  DEFAULT_TABS_CONFIG,
  DEFAULT_MAIN_TABS,
  DEFAULT_CLASSES,
  parseRosterText
} from "../data/lessonsData";
import {
  normalizeVietnameseText,
  normalizeClassInput,
  reconcileClassAndStudent
} from "../utils/classEnrollmentUtils";

const STORAGE_SITE_DATA_KEY = "dvd_cms_site_data_v2";
const STORAGE_STUDENT_LOGS_KEY = "dvd_student_logs_v2";
const STORAGE_CLASSES_KEY = "dvd_cms_classes_v2";
const STORAGE_STUDENT_PROGRESS_KEY = "dvd_student_progress_v2";

// Lưu siteData an toàn: luôn lưu bản đầy đủ vào IndexedDB (không giới hạn 5MB),
// còn localStorage chỉ lưu bản dự phòng và tự bắt lỗi QuotaExceededError.
const persistSiteDataLocally = (nextSiteData) => {
  saveSiteDataToIdb(nextSiteData);
  try {
    localStorage.setItem(STORAGE_SITE_DATA_KEY, JSON.stringify(nextSiteData));
  } catch (err) {
    console.warn("localStorage vượt quá 5MB, đã chuyển sang lưu bản đầy đủ trong IndexedDB:", err?.message);
    try {
      // Lưu bản rút gọn (lược bỏ chuỗi data: base64 quá lớn) vào localStorage để giữ cấu trúc text/link
      const compactJson = JSON.stringify(nextSiteData, (key, val) => {
        if (typeof val === "string" && val.startsWith("data:") && val.length > 80000) {
          return "";
        }
        return val;
      });
      localStorage.setItem(STORAGE_SITE_DATA_KEY, compactJson);
    } catch {
      // Nếu vẫn đầy thì bỏ qua localStorage vì IndexedDB đã lưu đủ
    }
  }
};

const loadStudentProgressFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENT_PROGRESS_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn("Lỗi đọc studentProgress từ localStorage:", e);
  }
  return {};
};

const loadSiteDataFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_SITE_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Đảm bảo các phân mục của cuộc cải cách có đầy đủ các khối linh hoạt
      const mergedReforms = (parsed.reformsList || LANDING_PAGE_DATA.reformsList || []).map((ref) => {
        if (!ref) return null;
        const defaultRef = (LANDING_PAGE_DATA.reformsList || []).find((r) => r && r.id === ref.id);
        if (!defaultRef) return ref;
        const mergedSections = (ref.sections || defaultRef.sections || [])
          .filter(Boolean)
          .map((sec, idx) => {
            const defSec = defaultRef.sections?.[idx];
            if ((!sec?.blocks || sec.blocks.length === 0) && defSec?.blocks) {
              return { ...sec, id: sec?.id || defSec?.id, blocks: defSec.blocks };
            }
            return sec;
          });
        return {
          ...defaultRef,
          ...ref,
          sections: mergedSections
        };
      }).filter(Boolean);

      return {
        ...LANDING_PAGE_DATA,
        ...parsed,
        enableQuickDemoLogin: false,
        isProductionMode: true,
        mainTabs: parsed.mainTabs || LANDING_PAGE_DATA.mainTabs || DEFAULT_MAIN_TABS,
        tabsConfig: parsed.tabsConfig || LANDING_PAGE_DATA.tabsConfig || DEFAULT_TABS_CONFIG,
        reformsList: mergedReforms,
        customBlocks: parsed.customBlocks || DEFAULT_CUSTOM_BLOCKS,
        headingFont: parsed.headingFont || LANDING_PAGE_DATA.headingFont || "montserrat",
        headingSize: parsed.headingSize || LANDING_PAGE_DATA.headingSize || "28px",
        headingColor: parsed.headingColor || LANDING_PAGE_DATA.headingColor || "#8B1A1A",
        descFont: parsed.descFont || LANDING_PAGE_DATA.descFont || "lobster",
        descSize: parsed.descSize || LANDING_PAGE_DATA.descSize || "24px",
        descColor: parsed.descColor || LANDING_PAGE_DATA.descColor || "#0F2942",
        pageBgColor: parsed.pageBgColor || LANDING_PAGE_DATA.pageBgColor || "#F7F3E8"
      };
    }
  } catch (e) {
    console.warn("Lỗi đọc siteData từ localStorage:", e);
  }
  return {
    ...LANDING_PAGE_DATA,
    mainTabs: DEFAULT_MAIN_TABS
  };
};

const MOCK_TEACHERS = new Set([
  "Cô Nguyễn Thu Hương",
  "Thầy Trần Hoàng Nam",
  "Cô Lê Thị Mai",
  "Thầy Hoàng Văn Đức"
]);

const isMockClass = (cls) => {
  if (!cls) return true;
  if (MOCK_TEACHERS.has(cls.teacherName)) return true;
  // Giữ lại tất cả các lớp tự động tạo hoặc lớp có GV hoặc có học sinh
  if (cls.autoCreated || cls.teacherId) return false;
  const hasMockStudents = (cls.students || []).some(
    (s) => s.email?.includes("@daiviet.edu.vn") || String(s.id || "").includes("demo")
  );
  if (hasMockStudents && (!cls.students || cls.students.length <= 4)) return true;
  return false;
};

const loadClassesFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_CLASSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Lọc bỏ các lớp demo mẫu cũ, bảo tồn lớp học thực tế và học sinh
        const cleaned = parsed
          .filter((cls) => !isMockClass(cls))
          .map((cls) => {
            const realStudents = (cls.students || []).filter(
              (s) => !s.email?.includes("@daiviet.edu.vn") && !String(s.id || "").includes("demo")
            );
            return { ...cls, students: realStudents };
          });
        localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(cleaned));
        return cleaned;
      }
    }
  } catch (e) {
    console.warn("Lỗi đọc classesList từ localStorage:", e);
  }
  return [];
};

export const ensureLogHotspots = (log) => {
  if (log.hotspots && log.hotspots.length > 0) return log;
  const isHigh = log.confidence === "high";
  const isLow = log.confidence === "low";
  return {
    ...log,
    timeSpent: log.timeSpent || "04 phút 30s",
    submissionDate: log.submissionDate || `2026-10-16 ${log.updatedAt || "12:00"}`,
    hotspots: [
      {
        section: "Bối cảnh lịch sử",
        timeSpent: "01 phút 10s",
        dwellScore: 35,
        note: "Đọc tổng quan bối cảnh thời đại"
      },
      {
        section: log.reformTitle ? `Nội dung cải cách ${log.reformTitle}` : "Nội dung trọng tâm",
        timeSpent: "02 phút 40s",
        dwellScore: 85,
        isBottleneck: isLow || !isHigh,
        note: isLow
          ? "Dừng lại đọc kỹ 3 lần, gặp khó khăn khi hiểu các chính sách kinh tế/hành chính"
          : "Tập trung phân tích các điều luật và chính sách trọng tâm"
      },
      {
        section: "Ý nghĩa & Bài học lịch sử",
        timeSpent: "01 phút 00s",
        dwellScore: 40,
        note: "Đọc phần di sản và bài học để lại cho hậu thế"
      }
    ],
    interactions: log.interactions || {
      videoWatched: isHigh ? "100%" : isLow ? "40%" : "70%",
      quizScore: isHigh ? "9/10" : isLow ? "4/10" : "7/10",
      docsDownloaded: isHigh ? 2 : 1,
      scrollDepth: isHigh ? "95%" : "75%"
    },
    teacherReply: log.teacherReply || null
  };
};

export const isSystemActivityMessage = (text) => {
  if (!text || typeof text !== "string") return false;
  const norm = text.trim().toLowerCase();
  return (
    norm.startsWith("học sinh đăng ký tài khoản mới") ||
    norm.startsWith("học sinh đã đăng nhập") ||
    norm.startsWith("học sinh vừa đăng nhập") ||
    norm.startsWith("đã đọc & xác nhận hoàn thành") ||
    norm.includes("xác nhận hoàn thành khối:") ||
    norm.includes("(tự động khởi tạo lớp mới)") ||
    norm.includes("(tự động xếp vào sĩ số") ||
    norm.includes("(đã đối chiếu khớp danh sách")
  );
};

export const compareVietnameseStudentNames = (nameA, nameB) => {
  const splitParts = (val) =>
    String(val || "")
      .replace(/[–—-]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const partsA = splitParts(nameA);
  const partsB = splitParts(nameB);
  const givenA = partsA[partsA.length - 1] || "";
  const givenB = partsB[partsB.length - 1] || "";
  const cmpGiven = givenA.localeCompare(givenB, "vi", { sensitivity: "base" });
  if (cmpGiven !== 0) return cmpGiven;
  const restA = partsA.slice(0, -1).join(" ");
  const restB = partsB.slice(0, -1).join(" ");
  return restA.localeCompare(restB, "vi", { sensitivity: "base" });
};

export const DEFAULT_STUDENT_LOGS = [];

const loadStudentLogsFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENT_LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Loại bỏ toàn bộ log mẫu cũ và tách thông báo hệ thống khỏi câu hỏi thắc mắc
        const realLogs = parsed
          .filter((p) => p && !String(p.id).startsWith("log-") && !String(p.id).startsWith("demo-"))
          .map((p) => {
            const isSys = isSystemActivityMessage(p.question);
            return ensureLogHotspots({
              ...p,
              activityNote: p.activityNote || (isSys ? p.question : ""),
              question: isSys ? "" : (p.question || "")
            });
          });
        return realLogs;
      }
    }
  } catch (e) {
    console.warn("Lỗi đọc studentLogs từ localStorage:", e);
  }
  return [];
};

export const useAppStore = create((set, get) => ({
  siteData: loadSiteDataFromStorage(),
  studentLogs: loadStudentLogsFromStorage(),
  studentProgress: loadStudentProgressFromStorage(),
  classesList: loadClassesFromStorage(),
  isSaveSuccess: false,
  isLiveEditMode: false,
  bypassLockMode: false,
  activeMainTabId: "home",

  // Trạng thái đồng bộ Supabase Cloud (phục vụ triển khai Vercel)
  cloudSyncStatus: "idle", // 'idle' | 'syncing' | 'synced' | 'pending_setup' | 'offline' | 'error'
  lastSyncedAt: null,
  cloudSyncError: null,
  _syncTimer: null,
  _lastFetchCheckAt: 0,
  _syncSubscribers: 0,
  _syncCleanup: null,

  setIsLiveEditMode: (val) => set({ isLiveEditMode: val }),
  setActiveMainTabId: (tabId) => set({ activeMainTabId: tabId }),

  // ================= 1. QUẢN LÝ COMPONENT & GIAO DIỆN (GOOGLE SITES CMS) =================

  // Cập nhật thông tin chung của trang (Tiêu đề, Header, Banner, Typography, Tabs...)
  updateSiteData: (partial) => {
    const nextSiteData = { ...get().siteData, ...partial };
    persistSiteDataLocally(nextSiteData);
    set({ siteData: nextSiteData, isSaveSuccess: true });

    // Tự động đồng bộ ngầm lên Supabase Cloud với Debounce nhẹ
    if (get()._syncTimer) {
      clearTimeout(get()._syncTimer);
    }
    const timer = setTimeout(() => {
      get().syncToSupabase(false);
    }, 1000);
    set({ _syncTimer: timer });

    setTimeout(() => set({ isSaveSuccess: false }), 2500);
  },

  // Đồng bộ toàn bộ dữ liệu CMS & Nguồn học liệu lên Supabase Cloud
  syncToSupabase: async (isManual = false) => {
    if (get()._syncTimer) {
      clearTimeout(get()._syncTimer);
      set({ _syncTimer: null });
    }
    if (!isSupabaseConfigured) {
      set({
        cloudSyncStatus: "offline",
        cloudSyncError: "Chưa cấu hình VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY."
      });
      return { success: false, error: "Supabase chưa được cấu hình" };
    }
    set({ cloudSyncStatus: "syncing", cloudSyncError: null });
    const currentSiteData = get().siteData;
    const nowIso = new Date().toISOString();

    const fullPayload = {
      id: 1,
      site_title: currentSiteData.projectTitle || "ĐẠI VIỆT DUY TÂN",
      logo_url: currentSiteData.logoUrl || "/images/logo.png",
      hero_banner_url: currentSiteData.heroBannerUrl || "/images/banner-bia.jpg",
      site_data: {
        ...currentSiteData,
        classesList: get().classesList
      },
      updated_at: nowIso
    };

    try {
      // 1. Cố gắng upsert toàn bộ payload (bao gồm JSONB site_data)
      const { data, error } = await supabase
        .from("site_settings")
        .upsert(fullPayload, { onConflict: "id" })
        .select();

      if (error) {
        // Nếu database chưa có cột site_data (mã PGRST204)
        if (error.code === "PGRST204" || (error.message && error.message.includes("site_data"))) {
          console.warn("Supabase thiếu cột site_data. Đang lưu dự phòng các cột cơ bản...");
          const basicPayload = {
            id: 1,
            site_title: currentSiteData.projectTitle || "ĐẠI VIỆT DUY TÂN",
            logo_url: currentSiteData.logoUrl || "/images/logo.png",
            hero_banner_url: currentSiteData.heroBannerUrl || "/images/banner-bia.jpg",
            updated_at: nowIso
          };
          await supabase.from("site_settings").upsert(basicPayload, { onConflict: "id" });
          set({
            cloudSyncStatus: "pending_setup",
            cloudSyncError: "Supabase chưa kích hoạt cột 'site_data'. Hãy mở SQL Editor và chạy supabase_setup.sql để lưu học liệu toàn diện!",
            lastSyncedAt: nowIso
          });
          return { success: false, pendingSetup: true, error: error.message };
        }

        // Lỗi phân quyền RLS hoặc khác
        set({
          cloudSyncStatus: "error",
          cloudSyncError: error.message
        });
        return { success: false, error: error.message };
      }

      const persistedUpdatedAt = data?.[0]?.updated_at || nowIso;
      set({
        cloudSyncStatus: "synced",
        lastSyncedAt: persistedUpdatedAt,
        cloudSyncError: null
      });
      return { success: true };
    } catch (err) {
      console.warn("Lỗi kết nối Supabase sync:", err);
      set({
        cloudSyncStatus: "offline",
        cloudSyncError: err.message
      });
      return { success: false, error: err.message };
    }
  },

  // Áp dụng dữ liệu bản ghi site_settings mới nhất từ Supabase vào store local
  _applyRemoteSiteSettingsRow: (data) => {
    if (!data || typeof data !== "object") return;
    if (data.site_data && typeof data.site_data === "object") {
      const remote = data.site_data;
      const mergedReforms = (remote.reformsList || LANDING_PAGE_DATA.reformsList).map((ref) => {
        const defaultRef = LANDING_PAGE_DATA.reformsList.find((r) => r.id === ref.id);
        if (!defaultRef) return ref;
        const mergedSections = (ref.sections || defaultRef.sections || []).map((sec, idx) => {
          const defSec = defaultRef.sections?.[idx];
          if ((!sec.blocks || sec.blocks.length === 0) && defSec?.blocks) {
            return { ...sec, id: sec.id || defSec.id, blocks: defSec.blocks };
          }
          return sec;
        });
        return {
          ...defaultRef,
          ...ref,
          sections: mergedSections
        };
      });

      const merged = {
        ...LANDING_PAGE_DATA,
        ...remote,
        projectTitle: data.site_title || remote.projectTitle || LANDING_PAGE_DATA.projectTitle,
        logoUrl: data.logo_url || remote.logoUrl || LANDING_PAGE_DATA.logoUrl,
        heroBannerUrl: data.hero_banner_url || remote.heroBannerUrl || LANDING_PAGE_DATA.heroBannerUrl,
        mainTabs: remote.mainTabs || LANDING_PAGE_DATA.mainTabs || DEFAULT_MAIN_TABS,
        tabsConfig: remote.tabsConfig || LANDING_PAGE_DATA.tabsConfig || DEFAULT_TABS_CONFIG,
        reformsList: mergedReforms,
        customBlocks: remote.customBlocks || DEFAULT_CUSTOM_BLOCKS
      };

      if (remote.classesList && Array.isArray(remote.classesList)) {
        const cleanedClasses = remote.classesList
          .filter((cls) => !isMockClass(cls))
          .map((cls) => ({
            ...cls,
            students: (cls.students || []).filter(
              (s) => !s.email?.includes("@daiviet.edu.vn") && !String(s.id || "").includes("demo")
            )
          }));
        localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(cleanedClasses));
        set({ classesList: cleanedClasses });
      } else {
        const localClean = loadClassesFromStorage();
        set({ classesList: localClean });
      }
      persistSiteDataLocally(merged);
      set({
        siteData: merged,
        cloudSyncStatus: "synced",
        lastSyncedAt: data.updated_at || new Date().toISOString(),
        cloudSyncError: null
      });
    } else {
      // data.site_data chưa có giá trị, chỉ cập nhật 3 trường cơ bản nếu khác
      const current = get().siteData;
      const partial = {};
      if (data.site_title && data.site_title !== current.projectTitle) partial.projectTitle = data.site_title;
      if (data.logo_url && data.logo_url !== current.logoUrl) partial.logoUrl = data.logo_url;
      if (data.hero_banner_url && data.hero_banner_url !== current.heroBannerUrl) partial.heroBannerUrl = data.hero_banner_url;

      if (Object.keys(partial).length > 0) {
        const updated = { ...current, ...partial };
        set({ siteData: updated });
        persistSiteDataLocally(updated);
      }

      set({
        cloudSyncStatus: "pending_setup",
        lastSyncedAt: data.updated_at || new Date().toISOString()
      });
    }
  },

  // Tải cấu hình & nguồn học liệu mới nhất từ Supabase Cloud về khi mở trang hoặc khi có thay đổi
  fetchSiteDataFromSupabase: async ({ silent = false, checkTimestampOnly = false } = {}) => {
    // Khôi phục bản đầy đủ từ IndexedDB trước ở lần tải đầu tiên (nếu có mô hình 3D hoặc ảnh lớn vượt 5MB localStorage)
    if (!silent && get().cloudSyncStatus === "idle") {
      const idbSiteData = await loadSiteDataFromIdb();
      if (idbSiteData && typeof idbSiteData === "object") {
        set({ siteData: { ...LANDING_PAGE_DATA, ...idbSiteData } });
      }
    }

    if (!isSupabaseConfigured) {
      set({ cloudSyncStatus: "offline" });
      return;
    }

    // Nếu đang có thay đổi local chờ debounce lên cloud, không ghi đè mất công chỉnh sửa hiện tại
    if (get()._syncTimer) {
      return;
    }

    set({ _lastFetchCheckAt: Date.now() });

    try {
      if (checkTimestampOnly && get().lastSyncedAt) {
        const { data: meta, error: metaErr } = await supabase
          .from("site_settings")
          .select("updated_at")
          .eq("id", 1)
          .maybeSingle();

        if (!metaErr && meta?.updated_at && meta.updated_at === get().lastSyncedAt) {
          return;
        }
      }

      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        console.warn("Không thể fetch site_settings từ Supabase Cloud:", error.message);
        if (!silent) set({ cloudSyncStatus: "offline" });
        return;
      }

      if (data) {
        if (get()._syncTimer) return;
        get()._applyRemoteSiteSettingsRow(data);
      }
    } catch (err) {
      console.warn("Lỗi fetch siteData từ Supabase:", err);
      if (!silent) set({ cloudSyncStatus: "offline" });
    }
  },

  // Đăng ký đồng bộ tự động đa thiết bị (Realtime + Tab Focus + Polling nhẹ 25s + Flush khi đóng tab)
  subscribeToSiteDataSync: () => {
    const nextCount = (get()._syncSubscribers || 0) + 1;
    set({ _syncSubscribers: nextCount });

    if (nextCount === 1 && typeof window !== "undefined") {
      let channel = null;
      if (isSupabaseConfigured && typeof supabase.channel === "function") {
        channel = supabase
          .channel("site_settings_live_sync")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "site_settings", filter: "id=eq.1" },
            (payload) => {
              const row = payload?.new;
              if (!row || get()._syncTimer) return;
              if (row.updated_at && row.updated_at === get().lastSyncedAt) return;
              get()._applyRemoteSiteSettingsRow(row);
            }
          )
          .subscribe();
      }

      const triggerSilentCheck = () => {
        if (Date.now() - (get()._lastFetchCheckAt || 0) < 3000) return;
        get().fetchSiteDataFromSupabase({ silent: true, checkTimestampOnly: true });
      };

      const handleVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
          if (get()._syncTimer) {
            get().syncToSupabase(false);
          }
        } else if (document.visibilityState === "visible") {
          triggerSilentCheck();
        }
      };

      const handleFocus = () => {
        triggerSilentCheck();
      };

      const handleBeforeUnload = () => {
        if (get()._syncTimer) {
          get().syncToSupabase(false);
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      window.addEventListener("focus", handleFocus);
      window.addEventListener("beforeunload", handleBeforeUnload);

      const pollTimer = setInterval(() => {
        if (document.visibilityState === "visible") {
          get().fetchSiteDataFromSupabase({ silent: true, checkTimestampOnly: true });
        }
      }, 25000);

      set({
        _syncCleanup: () => {
          document.removeEventListener("visibilitychange", handleVisibilityChange);
          window.removeEventListener("focus", handleFocus);
          window.removeEventListener("beforeunload", handleBeforeUnload);
          clearInterval(pollTimer);
          if (channel && typeof supabase.removeChannel === "function") {
            supabase.removeChannel(channel);
          }
        }
      });
    }

    return () => {
      const remaining = Math.max(0, (get()._syncSubscribers || 1) - 1);
      set({ _syncSubscribers: remaining });
      if (remaining === 0 && typeof get()._syncCleanup === "function") {
        get()._syncCleanup();
        set({ _syncCleanup: null });
      }
    };
  },

  // ================= 2. QUẢN LÝ CÁC TAB NỘI DUNG CHÍNH (MAIN TABS: HOME, HỒ QUÝ LY, LÊ THÁNH TÔNG...) =================

  updateMainTab: (tabId, partial) => {
    const currentTabs = get().siteData.mainTabs || DEFAULT_MAIN_TABS;
    const nextTabs = currentTabs.map((t) => (t.id === tabId ? { ...t, ...partial } : t));
    get().updateSiteData({ mainTabs: nextTabs });
  },

  moveMainTab: (tabId, direction) => {
    const currentTabs = [...(get().siteData.mainTabs || DEFAULT_MAIN_TABS)];
    const idx = currentTabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;
    if (direction === "up" && idx > 0) {
      const temp = currentTabs[idx - 1];
      currentTabs[idx - 1] = currentTabs[idx];
      currentTabs[idx] = temp;
    } else if (direction === "down" && idx < currentTabs.length - 1) {
      const temp = currentTabs[idx + 1];
      currentTabs[idx + 1] = currentTabs[idx];
      currentTabs[idx] = temp;
    }
    get().updateSiteData({ mainTabs: currentTabs });
  },

  addMainTab: (newTab) => {
    const currentTabs = [...(get().siteData.mainTabs || DEFAULT_MAIN_TABS)];
    get().updateSiteData({ mainTabs: [...currentTabs, newTab] });
  },

  deleteMainTab: (tabId) => {
    const currentTabs = (get().siteData.mainTabs || DEFAULT_MAIN_TABS).filter((t) => t.id !== tabId);
    get().updateSiteData({ mainTabs: currentTabs });
  },

  // Cập nhật cấu trúc phân mục con của riêng từng Tab
  updateTabSectionsConfig: (tabId, sectionsConfig) => {
    const currentTabs = get().siteData.mainTabs || DEFAULT_MAIN_TABS;
    const nextTabs = currentTabs.map((t) => (t.id === tabId ? { ...t, sectionsConfig } : t));
    get().updateSiteData({ mainTabs: nextTabs });

    // Nếu là tab home thì đồng bộ luôn với tabsConfig
    if (tabId === "home") {
      get().updateSiteData({ tabsConfig: sectionsConfig });
    }
  },

  // Cập nhật phông chữ và màu sắc của riêng từng Tab
  updateTabTypography: (tabId, typographyPartial) => {
    const currentTabs = get().siteData.mainTabs || DEFAULT_MAIN_TABS;
    const nextTabs = currentTabs.map((t) => {
      if (t.id === tabId) {
        return {
          ...t,
          typography: {
            ...(t.typography || {}),
            ...typographyPartial
          }
        };
      }
      return t;
    });
    get().updateSiteData({ mainTabs: nextTabs });

    // Nếu là tab home thì đồng bộ luôn với các thuộc tính headingFont, descFont của siteData
    if (tabId === "home") {
      get().updateSiteData(typographyPartial);
    }
  },

  // Cập nhật phân mục con của Tab Home (Tương thích ngược)
  updateTabConfig: (tabId, partial) => {
    const currentTabs = get().siteData.tabsConfig || DEFAULT_TABS_CONFIG;
    const nextTabs = currentTabs.map((t) => (t.id === tabId ? { ...t, ...partial } : t));
    get().updateSiteData({ tabsConfig: nextTabs });

    const mainTabs = (get().siteData.mainTabs || DEFAULT_MAIN_TABS).map((t) =>
      t.id === "home" ? { ...t, sectionsConfig: nextTabs } : t
    );
    get().updateSiteData({ mainTabs });
  },

  moveTabConfig: (tabId, direction) => {
    const currentTabs = [...(get().siteData.tabsConfig || DEFAULT_TABS_CONFIG)];
    const idx = currentTabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;
    if (direction === "up" && idx > 0) {
      const temp = currentTabs[idx - 1];
      currentTabs[idx - 1] = currentTabs[idx];
      currentTabs[idx] = temp;
    } else if (direction === "down" && idx < currentTabs.length - 1) {
      const temp = currentTabs[idx + 1];
      currentTabs[idx + 1] = currentTabs[idx];
      currentTabs[idx] = temp;
    }
    get().updateSiteData({ tabsConfig: currentTabs });

    const mainTabs = (get().siteData.mainTabs || DEFAULT_MAIN_TABS).map((t) =>
      t.id === "home" ? { ...t, sectionsConfig: currentTabs } : t
    );
    get().updateSiteData({ mainTabs });
  },

  addTabConfig: (newTab) => {
    const currentTabs = [...(get().siteData.tabsConfig || DEFAULT_TABS_CONFIG)];
    get().updateSiteData({ tabsConfig: [...currentTabs, newTab] });
  },

  deleteTabConfig: (tabId) => {
    const currentTabs = (get().siteData.tabsConfig || DEFAULT_TABS_CONFIG).filter((t) => t.id !== tabId);
    get().updateSiteData({ tabsConfig: currentTabs });
  },

  // Cập nhật một cuộc cải cách
  updateReform: (reformId, updatedFields) => {
    const list = get().siteData.reformsList.map((r) =>
      r.id === reformId ? { ...r, ...updatedFields } : r
    );
    get().updateSiteData({ reformsList: list });
  },

  // Thêm một cuộc cải cách mới
  addReform: (newReform) => {
    const list = [...get().siteData.reformsList, newReform];
    get().updateSiteData({ reformsList: list });
  },

  // Xóa một cuộc cải cách
  deleteReform: (reformId) => {
    const list = get().siteData.reformsList.filter((r) => r.id !== reformId);
    get().updateSiteData({ reformsList: list });
  },

  // ================= QUẢN LÝ PHÂN MỤC & CÁC KHỐI LINH HOẠT TRONG TAB CHUYÊN ĐỀ =================
  updateReformSection: (reformId, sectionIdx, partial) => {
    const list = (get().siteData.reformsList || []).map((r) => {
      if (r.id !== reformId) return r;
      const nextSecs = [...(r.sections || [])];
      const validIdx = typeof sectionIdx === "number" && sectionIdx >= 0 && sectionIdx < nextSecs.length ? sectionIdx : -1;
      if (validIdx === -1) {
        nextSecs.push({ title: "Phân mục", content: "", blocks: [], ...partial });
      } else {
        nextSecs[validIdx] = { ...(nextSecs[validIdx] || {}), ...partial };
      }
      return { ...r, sections: nextSecs };
    });
    get().updateSiteData({ reformsList: list });
  },

  addReformSectionBlock: (reformId, sectionIdx, block, insertAtIndex = null, fallbackMeta = null) => {
    const list = (get().siteData.reformsList || []).map((r) => {
      if (r.id !== reformId) return r;
      const nextSecs = [...(r.sections || [])];
      const validIdx = typeof sectionIdx === "number" && sectionIdx >= 0 && sectionIdx < nextSecs.length ? sectionIdx : -1;
      if (validIdx === -1) {
        nextSecs.push({
          id: fallbackMeta?.id || `sec-${Date.now()}`,
          title: fallbackMeta?.title || "Phân mục mới",
          content: "",
          blocks: [block]
        });
      } else {
        const curSec = nextSecs[validIdx] || { title: "", content: "", blocks: [] };
        const curBlocks = Array.isArray(curSec.blocks) ? curSec.blocks : [];
        let nextBlocks;
        if (typeof insertAtIndex === "number" && insertAtIndex >= 0 && insertAtIndex <= curBlocks.length) {
          nextBlocks = [
            ...curBlocks.slice(0, insertAtIndex),
            block,
            ...curBlocks.slice(insertAtIndex)
          ];
        } else {
          nextBlocks = [...curBlocks, block];
        }
        nextSecs[validIdx] = { ...curSec, blocks: nextBlocks };
      }
      return { ...r, sections: nextSecs };
    });
    get().updateSiteData({ reformsList: list });
  },

  updateReformSectionBlock: (reformId, sectionIdx, blockId, partial) => {
    const list = (get().siteData.reformsList || []).map((r) => {
      if (r.id !== reformId) return r;
      const nextSecs = [...(r.sections || [])];
      let targetIdx = typeof sectionIdx === "number" && sectionIdx >= 0 && sectionIdx < nextSecs.length ? sectionIdx : -1;
      if (targetIdx === -1) {
        targetIdx = nextSecs.findIndex((s) => (s?.blocks || []).some((b) => b?.id === blockId));
      }
      if (targetIdx !== -1 && nextSecs[targetIdx]) {
        const curSec = nextSecs[targetIdx];
        const curBlocks = (curSec.blocks || []).map((b) => (b.id === blockId ? { ...b, ...partial } : b));
        nextSecs[targetIdx] = { ...curSec, blocks: curBlocks };
      }
      return { ...r, sections: nextSecs };
    });
    get().updateSiteData({ reformsList: list });
  },

  deleteReformSectionBlock: (reformId, sectionIdx, blockId) => {
    const list = (get().siteData.reformsList || []).map((r) => {
      if (r.id !== reformId) return r;
      const nextSecs = [...(r.sections || [])];
      let targetIdx = typeof sectionIdx === "number" && sectionIdx >= 0 && sectionIdx < nextSecs.length ? sectionIdx : -1;
      if (targetIdx === -1) {
        targetIdx = nextSecs.findIndex((s) => (s?.blocks || []).some((b) => b?.id === blockId));
      }
      if (targetIdx !== -1 && nextSecs[targetIdx]) {
        const curSec = nextSecs[targetIdx];
        const curBlocks = (curSec.blocks || []).filter((b) => b.id !== blockId);
        nextSecs[targetIdx] = { ...curSec, blocks: curBlocks };
      }
      return { ...r, sections: nextSecs };
    });
    get().updateSiteData({ reformsList: list });
  },

  moveReformSectionBlock: (reformId, sectionIdx, blockId, direction) => {
    const list = (get().siteData.reformsList || []).map((r) => {
      if (r.id !== reformId) return r;
      const nextSecs = [...(r.sections || [])];
      let targetIdx = typeof sectionIdx === "number" && sectionIdx >= 0 && sectionIdx < nextSecs.length ? sectionIdx : -1;
      if (targetIdx === -1) {
        targetIdx = nextSecs.findIndex((s) => (s?.blocks || []).some((b) => b?.id === blockId));
      }
      if (targetIdx !== -1 && nextSecs[targetIdx]) {
        const curSec = nextSecs[targetIdx];
        const curBlocks = [...(curSec.blocks || [])];
        const bIdx = curBlocks.findIndex((b) => b.id === blockId);
        if (bIdx !== -1) {
          if (direction === "up" && bIdx > 0) {
            const temp = curBlocks[bIdx - 1];
            curBlocks[bIdx - 1] = curBlocks[bIdx];
            curBlocks[bIdx] = temp;
          } else if (direction === "down" && bIdx < curBlocks.length - 1) {
            const temp = curBlocks[bIdx + 1];
            curBlocks[bIdx + 1] = curBlocks[bIdx];
            curBlocks[bIdx] = temp;
          }
          nextSecs[targetIdx] = { ...curSec, blocks: curBlocks };
        }
      }
      return { ...r, sections: nextSecs };
    });
    get().updateSiteData({ reformsList: list });
  },

  // ================= 3. QUẢN LÝ KHỐI TUỲ BIẾN (CUSTOM BLOCKS - GOOGLE SITES) =================

  addCustomBlock: (newBlock) => {
    const blocks = [...(get().siteData.customBlocks || []), newBlock];
    get().updateSiteData({ customBlocks: blocks });
  },

  updateCustomBlock: (blockId, updatedFields) => {
    const blocks = (get().siteData.customBlocks || []).map((b) =>
      b.id === blockId ? { ...b, ...updatedFields } : b
    );
    get().updateSiteData({ customBlocks: blocks });
  },

  deleteCustomBlock: (blockId) => {
    const blocks = (get().siteData.customBlocks || []).filter((b) => b.id !== blockId);
    get().updateSiteData({ customBlocks: blocks });
  },

  moveCustomBlock: (blockId, direction) => {
    const blocks = [...(get().siteData.customBlocks || [])];
    const index = blocks.findIndex((b) => b.id === blockId);
    if (index === -1) return;

    if (direction === "up" && index > 0) {
      const temp = blocks[index - 1];
      blocks[index - 1] = blocks[index];
      blocks[index] = temp;
    } else if (direction === "down" && index < blocks.length - 1) {
      const temp = blocks[index + 1];
      blocks[index + 1] = blocks[index];
      blocks[index] = temp;
    }
    get().updateSiteData({ customBlocks: blocks });
  },

  // ================= 4. QUẢN LÝ NỘI DUNG CHI TIẾT FAQ & TÀI LIỆU (TỪNG MỤC) =================

  addFaqItem: (blockId, newItem) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block) return;
    const items = [...(block.items || []), newItem];
    get().updateCustomBlock(blockId, { items });
  },

  updateFaqItem: (blockId, itemIndex, updatedItem) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block || !block.items) return;
    const items = block.items.map((it, idx) => (idx === itemIndex ? { ...it, ...updatedItem } : it));
    get().updateCustomBlock(blockId, { items });
  },

  deleteFaqItem: (blockId, itemIndex) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block || !block.items) return;
    const items = block.items.filter((_, idx) => idx !== itemIndex);
    get().updateCustomBlock(blockId, { items });
  },

  addResourceItem: (blockId, newLink) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block) return;
    const links = [...(block.links || []), newLink];
    get().updateCustomBlock(blockId, { links });
  },

  updateResourceItem: (blockId, linkIndex, updatedLink) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block || !block.links) return;
    const links = block.links.map((it, idx) => (idx === linkIndex ? { ...it, ...updatedLink } : it));
    get().updateCustomBlock(blockId, { links });
  },

  deleteResourceItem: (blockId, linkIndex) => {
    const block = (get().siteData.customBlocks || []).find((b) => b.id === blockId);
    if (!block || !block.links) return;
    const links = block.links.filter((_, idx) => idx !== linkIndex);
    get().updateCustomBlock(blockId, { links });
  },

  // Khôi phục cài đặt gốc của trang
  resetSiteData: () => {
    clearSiteDataFromIdb();
    try {
      localStorage.removeItem(STORAGE_SITE_DATA_KEY);
    } catch {
      // ignore
    }
    set({ siteData: LANDING_PAGE_DATA, isSaveSuccess: true });
    get().syncToSupabase(false);
    setTimeout(() => set({ isSaveSuccess: false }), 2500);
  },

  // ================= 5. QUẢN LÝ PHẢN HỒI HỌC SINH (LMS FEEDBACK & HOTSPOT TRACKING) =================

  fetchStudentLogs: async () => {
    try {
      const { data, error } = await supabase
        .from("student_feedback")
        .select("*")
        .order("created_at", { ascending: false });

      let mappedFeedback = [];
      if (!error && Array.isArray(data)) {
        mappedFeedback = data.map((item) => {
          const isSys = isSystemActivityMessage(item.question_text);
          return ensureLogHotspots({
            id: String(item.id),
            studentName: item.student_name,
            className: item.class_name || "11A1",
            reformId: item.reform_id,
            reformTitle: item.reform_title,
            timeSpent: item.time_spent || "04 phút 20s",
            status: item.status_text || "Đã nộp bài",
            confidence: item.confidence_level || "medium",
            activityNote: isSys ? item.question_text : "",
            question: isSys ? "" : (item.question_text || ""),
            surveyCompleted: !isSys,
            updatedAt: new Date(item.created_at).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit"
            }),
            submissionDate: new Date(item.created_at).toLocaleString("vi-VN")
          });
        });
      }

      // Đồng thời đồng bộ các lượt học sinh đăng nhập thực tế từ student_activity_logs vào phần theo dõi tiến trình (không lồng vào câu hỏi)
      const { data: actData } = await supabase
        .from("student_activity_logs")
        .select("*")
        .eq("role", "student")
        .order("created_at", { ascending: false });

      const activityLogs = [];
      if (actData && actData.length > 0) {
        const feedbackNames = new Set(mappedFeedback.map((m) => (m.studentName || "").trim().toLowerCase()));
        for (const act of actData) {
          const normName = (act.user_name || "").trim().toLowerCase();
          if (normName && !feedbackNames.has(normName)) {
            feedbackNames.add(normName);
            activityLogs.push(
              ensureLogHotspots({
                id: `act-${act.id}`,
                studentName: act.user_name,
                className: act.user_class || "11A1",
                reformId: "ho-quy-ly",
                reformTitle: "Học liệu Lịch sử 11",
                timeSpent: "Vừa tham gia",
                status: "Đang học trực tuyến",
                confidence: "medium",
                activityNote: act.details || "Học sinh đã đăng nhập học",
                question: "",
                surveyCompleted: false,
                updatedAt: new Date(act.created_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
                submissionDate: new Date(act.created_at).toLocaleString("vi-VN")
              })
            );
          }
        }
      }

      // Chỉ lưu phản hồi và đăng nhập thực tế, KHÔNG lưu mẫu demo
      const realLogs = [...mappedFeedback, ...activityLogs];
      set({ studentLogs: realLogs });
      localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(realLogs));
    } catch (e) {
      console.warn("Lỗi fetch Supabase student_feedback/activity:", e);
    }
  },

  addStudentLog: async (newLog) => {
    try {
      await supabase.from("student_feedback").insert([
        {
          student_name: newLog.studentName,
          class_name: newLog.className || "11A1",
          reform_id: newLog.reformId,
          reform_title: newLog.reformTitle,
          confidence_level: newLog.confidence,
          status_text: newLog.status,
          question_text: newLog.question
        }
      ]);
    } catch (e) {
      console.warn("Supabase insert feedback skipped/failed:", e);
    }

    const logItem = ensureLogHotspots({
      id: "log-" + Date.now(),
      updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      submissionDate: new Date().toLocaleString("vi-VN"),
      surveyCompleted:
        newLog.surveyCompleted !== undefined
          ? newLog.surveyCompleted
          : Boolean(newLog.question && !isSystemActivityMessage(newLog.question) && !newLog.activityNote),
      ...newLog
    });

    const updated = [logItem, ...get().studentLogs];
    localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(updated));
    set({ studentLogs: updated });
  },

  // Giáo viên phản hồi trực tiếp cho câu hỏi của học sinh
  replyToStudentLog: (logId, replyText) => {
    const updated = get().studentLogs.map((log) => {
      if (log.id === logId) {
        return { ...log, teacherReply: replyText };
      }
      return log;
    });
    localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(updated));
    set({ studentLogs: updated });
  },

  // ================= 5.1. QUẢN LÝ TIẾN TRÌNH & THEO DÕI GIỜ HỌC BẮT BUỘC (LMS SEQUENTIAL TRACKING) =================
  toggleBypassLockMode: () => {
    set((state) => ({ bypassLockMode: !state.bypassLockMode }));
  },

  markBlockCompleted: (studentKey, blockId, timeSpent, metadata = {}) => {
    if (!studentKey || !blockId) return;
    const currentProgress = get().studentProgress || {};
    const studentData = currentProgress[studentKey] || {};

    const nextStudentData = {
      ...studentData,
      [blockId]: {
        completed: true,
        timeSpent: Number(timeSpent) || 0,
        completedAt: new Date().toISOString(),
        blockTitle: metadata.blockTitle || blockId,
        sectionTitle: metadata.sectionTitle || "",
        reformId: metadata.reformId || "",
        reformTitle: metadata.reformTitle || ""
      }
    };

    const nextProgress = {
      ...currentProgress,
      [studentKey]: nextStudentData
    };

    try {
      localStorage.setItem(STORAGE_STUDENT_PROGRESS_KEY, JSON.stringify(nextProgress));
    } catch (e) {
      console.warn("Lỗi lưu studentProgress vào localStorage:", e);
    }
    set({ studentProgress: nextProgress });

    // Tự động ghi nhận log hoàn thành nội dung vào Theo dõi tiến trình (không lồng vào câu hỏi thắc mắc)
    if (metadata.studentName) {
      get().addStudentLog({
        studentName: metadata.studentName,
        className: metadata.className || "11A1",
        reformId: metadata.reformId || "cai-cach",
        reformTitle: metadata.reformTitle || "Bài học Lịch sử",
        confidence: "high",
        status: "Đã hoàn thành nội dung bắt buộc",
        activityNote: `Đã đọc & xác nhận hoàn thành khối: "${metadata.blockTitle || blockId}". Thời gian: ${timeSpent}s (yêu cầu: ${metadata.minStudyTime || 30}s).`,
        question: "",
        timeSpent: `${timeSpent}s`
      });
    }
  },

  resetStudentProgress: (studentKey, blockId = null) => {
    if (!studentKey) return;
    const currentProgress = get().studentProgress || {};
    let nextProgress = { ...currentProgress };

    if (blockId) {
      const studentData = { ...(nextProgress[studentKey] || {}) };
      delete studentData[blockId];
      nextProgress[studentKey] = studentData;
    } else {
      delete nextProgress[studentKey];
    }

    try {
      localStorage.setItem(STORAGE_STUDENT_PROGRESS_KEY, JSON.stringify(nextProgress));
    } catch (e) {
      console.warn("Lỗi cập nhật studentProgress:", e);
    }
    set({ studentProgress: nextProgress });
  },

  // ================= 6. QUẢN LÝ LỚP HỌC & DANH SÁCH HỌC SINH (CLASS ROSTER MANAGEMENT) =================

  addClass: (newClass) => {
    const cleanId = (newClass.id || newClass.name || "").trim().toUpperCase().replace(/[\s\W]+/g, "");
    if (!cleanId) return { success: false, message: "Mã lớp không được để trống!" };

    const currentClasses = get().classesList || [];
    if (currentClasses.some((c) => c.id.toUpperCase() === cleanId)) {
      return { success: false, message: `Lớp ${cleanId} đã tồn tại trong hệ thống!` };
    }

    let rawName = (newClass.name || "").trim();
    let cleanName = rawName;
    if (!cleanName) {
      cleanName = `Lớp ${cleanId}`;
    } else if (!cleanName.toLowerCase().startsWith("lớp")) {
      cleanName = `Lớp ${cleanName}`;
    }

    const classItem = {
      id: cleanId,
      name: cleanName,
      grade: newClass.grade || "11",
      academicYear: newClass.academicYear || "2025-2026",
      teacherId: newClass.teacherId || null,
      teacherName: newClass.teacherName || "Chưa phân công",
      teacherEmail: newClass.teacherEmail || "",
      students: newClass.students || []
    };

    const updated = [...currentClasses, classItem];
    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(updated));
    set({ classesList: updated, isSaveSuccess: true });
    get().syncToSupabase(false);
    return { success: true, class: classItem };
  },

  updateClass: (classId, partial) => {
    let cleanPartial = { ...partial };
    if (cleanPartial.name) {
      let rawName = cleanPartial.name.trim();
      if (!rawName.toLowerCase().startsWith("lớp")) {
        cleanPartial.name = `Lớp ${rawName}`;
      }
    }
    const updated = (get().classesList || []).map((cls) =>
      cls.id === classId ? { ...cls, ...cleanPartial } : cls
    );
    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(updated));
    set({ classesList: updated, isSaveSuccess: true });
    get().syncToSupabase(false);
    return { success: true };
  },

  deleteClass: (classId) => {
    const updated = (get().classesList || []).filter((cls) => cls.id !== classId);
    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(updated));
    set({ classesList: updated, isSaveSuccess: true });
    get().syncToSupabase(false);
  },

  // Tải lên / Cập nhật danh sách học sinh của lớp (hỗ trợ dán danh sách 50+ học sinh)
  uploadClassRoster: (classId, rosterInput) => {
    let studentList = [];
    if (typeof rosterInput === "string") {
      studentList = parseRosterText(rosterInput, classId);
    } else if (Array.isArray(rosterInput)) {
      studentList = rosterInput;
    }

    if (!studentList || studentList.length === 0) {
      return { success: false, message: "Không tìm thấy học sinh hợp lệ nào từ danh sách đã nhập!" };
    }

    const updated = (get().classesList || []).map((cls) => {
      if (cls.id === classId) {
        const existingStudents = cls.students || [];
        // Bảo lưu các học sinh đã tự đăng ký mà chưa có trong danh sách tải lên
        const rosterNormalizedNames = new Set(
          studentList.map((s) => normalizeVietnameseText(s.name))
        );

        const retainedSelfRegistered = existingStudents.filter((s) => {
          if (!s.selfRegistered) return false;
          const sNorm = normalizeVietnameseText(s.name);
          return !rosterNormalizedNames.has(sNorm);
        });

        const mergedStudents = [...studentList, ...retainedSelfRegistered];

        return {
          ...cls,
          students: mergedStudents
        };
      }
      return cls;
    });

    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(updated));
    set({ classesList: updated, isSaveSuccess: true });
    get().syncToSupabase(false);
    return { success: true, count: studentList.length };
  },

  // Tự động xếp học sinh vào lớp và đối chiếu với danh sách giáo viên tải lên
  enrollStudentToClass: (studentUser, rawClassName) => {
    if (!studentUser) return { success: false, message: "Thiếu thông tin học sinh" };

    const norm = normalizeClassInput(rawClassName);
    const currentClasses = get().classesList || [];
    const normStudentName = normalizeVietnameseText(studentUser.name);
    const normStudentEmail = (studentUser.email || "").trim().toLowerCase();

    // 1. Tìm kiếm lớp tương ứng trong hệ thống
    const targetClass = currentClasses.find((c) => {
      if (!c) return false;
      const cId = (c.id || "").trim().toUpperCase();
      const cNameClean = (c.name || "").replace(/^(lớp|lop)\s*/i, "").trim().toUpperCase();
      const cIdNoSpecial = cId.replace(/[^a-zA-Z0-9]/g, "");
      const targetClean = norm.cleanId.replace(/[^a-zA-Z0-9]/g, "");

      return (
        cId === norm.cleanId ||
        cIdNoSpecial === targetClean ||
        cNameClean === norm.cleanId ||
        (c.name && c.name.trim().toLowerCase() === norm.displayName.toLowerCase())
      );
    });

    let updatedClasses = [...currentClasses];
    let isRosterMatched = false;
    let enrolledClassId = norm.cleanId;
    let enrolledClassName = norm.displayName;
    let matchedStudentInfo = null;

    if (targetClass) {
      enrolledClassId = targetClass.id;
      enrolledClassName = targetClass.name || `Lớp ${targetClass.id}`;
      const existingStudents = Array.isArray(targetClass.students) ? targetClass.students : [];

      // Đối chiếu với danh sách giáo viên đã tải lên
      const rosterIdx = existingStudents.findIndex((s) => {
        const sNorm = normalizeVietnameseText(s.name);
        const isNameMatch = sNorm && normStudentName && (sNorm === normStudentName || sNorm.includes(normStudentName) || normStudentName.includes(sNorm));
        const isEmailMatch = s.email && normStudentEmail && s.email.trim().toLowerCase() === normStudentEmail;
        return isNameMatch || isEmailMatch;
      });

      let nextStudents = [...existingStudents];
      if (rosterIdx !== -1) {
        // Khớp họ tên trong danh sách do Giáo viên tải lên
        isRosterMatched = true;
        matchedStudentInfo = nextStudents[rosterIdx];
        nextStudents[rosterIdx] = {
          ...nextStudents[rosterIdx],
          studentUserId: studentUser.id,
          name: studentUser.name || nextStudents[rosterIdx].name,
          email: studentUser.email || nextStudents[rosterIdx].email,
          username: studentUser.username,
          isVerified: true,
          matchedRoster: true,
          joinedAt: new Date().toISOString(),
          status: "active"
        };
      } else {
        // Lớp đã tồn tại nhưng chưa có tên trong danh sách giáo viên up -> Tự động thêm vào lớp
        const newStudentEntry = {
          id: `HS${targetClass.id}-${Date.now().toString().slice(-4)}`,
          studentUserId: studentUser.id,
          name: studentUser.name,
          email: studentUser.email,
          username: studentUser.username,
          isVerified: true,
          selfRegistered: true,
          matchedRoster: false,
          joinedAt: new Date().toISOString(),
          status: "active"
        };
        nextStudents.push(newStudentEntry);
      }

      updatedClasses = updatedClasses.map((c) =>
        c.id === targetClass.id ? { ...c, students: nextStudents } : c
      );
    } else {
      // 2. Lớp chưa có trên hệ thống -> Tự động khởi tạo lớp mới và xếp học sinh vào
      const newClassItem = {
        id: norm.cleanId,
        name: norm.displayName,
        grade: norm.grade,
        academicYear: "2025-2026",
        teacherId: null,
        teacherName: "Chưa phân công (Tự động tạo)",
        teacherEmail: "",
        autoCreated: true,
        createdAt: new Date().toISOString(),
        students: [
          {
            id: `HS${norm.cleanId}-01`,
            studentUserId: studentUser.id,
            name: studentUser.name,
            email: studentUser.email,
            username: studentUser.username,
            isVerified: true,
            selfRegistered: true,
            matchedRoster: false,
            joinedAt: new Date().toISOString(),
            status: "active"
          }
        ]
      };
      updatedClasses.push(newClassItem);
      enrolledClassId = norm.cleanId;
      enrolledClassName = norm.displayName;
    }

    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(updatedClasses));
    set({ classesList: updatedClasses, isSaveSuccess: true });
    get().syncToSupabase(false);

    return {
      success: true,
      enrolledClassId,
      enrolledClassName,
      isRosterMatched,
      isNewClass: !targetClass,
      matchedStudent: matchedStudentInfo,
      targetClass: targetClass || updatedClasses[updatedClasses.length - 1]
    };
  },

  // Dọn dẹp dữ liệu học sinh mẫu khi chuyển sang Chế độ Xuất bản chính thức (Publish)
  clearDemoLogs: () => {
    const defaultIds = new Set(DEFAULT_STUDENT_LOGS.map((d) => d.id));
    const realLogsOnly = (get().studentLogs || []).filter(
      (log) => !defaultIds.has(log.id) && !log.id.startsWith("demo-")
    );
    localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(realLogsOnly));
    set({ studentLogs: realLogsOnly });
    return { success: true, remaining: realLogsOnly.length };
  },

  // Khôi phục nạp lại dữ liệu học sinh mẫu để giáo viên tiện kiểm thử và xem biểu đồ
  loadDemoLogs: () => {
    const existing = get().studentLogs || [];
    const existingIds = new Set(existing.map((e) => e.id));
    const merged = [
      ...existing,
      ...DEFAULT_STUDENT_LOGS.filter((d) => !existingIds.has(d.id))
    ];
    localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(merged));
    set({ studentLogs: merged });
    return { success: true, count: merged.length };
  },

  // Cập nhật thông tin học sinh & xếp/chuyển lớp (Chỉ Admin & Giáo viên)
  updateStudentInfoAndClass: ({
    oldClassId,
    studentId,
    oldName,
    oldEmail,
    nextName,
    nextEmail,
    nextClassId,
    nextStudentCode
  }) => {
    const cleanNextName = (nextName || "").trim();
    const cleanNextEmail = (nextEmail || "").trim();
    const normTarget = normalizeClassInput(nextClassId || oldClassId || "11A1");
    const targetClassId = normTarget.cleanId || oldClassId || "11A1";
    const normOldName = normalizeVietnameseText(oldName);
    const normOldEmail = (oldEmail || "").trim().toLowerCase();

    const currentClasses = get().classesList || [];
    let extractedStudent = null;

    // 1. Tìm và trích xuất/cập nhật học sinh khỏi lớp cũ
    let nextClasses = currentClasses.map((cls) => {
      if (cls.id !== oldClassId) return cls;
      const students = Array.isArray(cls.students) ? cls.students : [];
      const foundIdx = students.findIndex(
        (st) =>
          (studentId && st.id === studentId) ||
          (normOldEmail && st.email && st.email.trim().toLowerCase() === normOldEmail) ||
          (normOldName && normalizeVietnameseText(st.name) === normOldName)
      );
      if (foundIdx === -1) return cls;

      const base = students[foundIdx];
      extractedStudent = {
        ...base,
        id: (nextStudentCode || "").trim() || base.id,
        name: cleanNextName || base.name,
        email: cleanNextEmail || base.email
      };

      if (targetClassId === oldClassId) {
        const updatedRoster = [...students];
        updatedRoster[foundIdx] = extractedStudent;
        updatedRoster.sort((a, b) => compareVietnameseStudentNames(a.name, b.name));
        return { ...cls, students: updatedRoster };
      }

      return {
        ...cls,
        students: students.filter((_, idx) => idx !== foundIdx)
      };
    });

    const studentRecord = extractedStudent || {
      id: (nextStudentCode || "").trim() || studentId || `HS${targetClassId}-${Date.now().toString().slice(-4)}`,
      name: cleanNextName || oldName || "Học sinh",
      email: cleanNextEmail || oldEmail || "",
      isVerified: true,
      status: "active"
    };

    // 2. Nếu chuyển lớp hoặc học sinh chưa từng có trong danh sách lớp -> đưa vào lớp mới (gộp nếu trùng tên/email & sắp xếp ABC)
    if (targetClassId !== oldClassId || !extractedStudent) {
      const targetExists = nextClasses.some((c) => c.id === targetClassId);
      if (targetExists) {
        nextClasses = nextClasses.map((cls) => {
          if (cls.id !== targetClassId) return cls;
          const students = Array.isArray(cls.students) ? cls.students : [];
          const normRecName = normalizeVietnameseText(studentRecord.name);
          const dupIdx = students.findIndex(
            (st) =>
              (studentRecord.id && st.id === studentRecord.id) ||
              (studentRecord.email && st.email && st.email.toLowerCase() === studentRecord.email.toLowerCase()) ||
              (normRecName && normalizeVietnameseText(st.name) === normRecName)
          );
          if (dupIdx !== -1) {
            const merged = [...students];
            merged[dupIdx] = { ...merged[dupIdx], ...studentRecord };
            merged.sort((a, b) => compareVietnameseStudentNames(a.name, b.name));
            return { ...cls, students: merged };
          }
          const added = [...students, studentRecord];
          added.sort((a, b) => compareVietnameseStudentNames(a.name, b.name));
          return { ...cls, students: added };
        });
      } else {
        nextClasses = [
          ...nextClasses,
          {
            id: targetClassId,
            name: normTarget.displayName,
            grade: normTarget.grade,
            teacherName: "Chưa phân công",
            students: [studentRecord]
          }
        ];
      }
    }

    localStorage.setItem(STORAGE_CLASSES_KEY, JSON.stringify(nextClasses));

    // 3. Đồng bộ lại tên/lớp trong studentLogs để nhật ký hiển thị khớp ngay lập tức
    const updatedLogs = (get().studentLogs || []).map((log) => {
      const logNormName = normalizeVietnameseText(log.studentName);
      const matchesLog =
        (normOldName && logNormName === normOldName && (!oldClassId || log.className === oldClassId)) ||
        (normOldName && logNormName === normOldName);
      if (!matchesLog) return log;
      return {
        ...log,
        studentName: studentRecord.name,
        className: targetClassId
      };
    });
    localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(updatedLogs));

    set({ classesList: nextClasses, studentLogs: updatedLogs });
    get().syncToSupabase(false);
    return { success: true, targetClassId, student: studentRecord };
  },

  // Ghi nhận học sinh đã đăng nhập vào hệ thống để đối chiếu với danh sách lớp
  trackStudentLogin: (user) => {
    if (!user || user.role !== "student") return;
    const currentLogs = get().studentLogs || [];
    const normalizedName = (user.name || "").trim().toLowerCase();
    const hasLog = currentLogs.some(
      (l) => (l.studentName || "").trim().toLowerCase() === normalizedName
    );

    if (!hasLog) {
      const initialLog = ensureLogHotspots({
        id: "active-" + Date.now(),
        studentName: user.name,
        className: user.className || "11A1",
        reformId: "ho-quy-ly",
        reformTitle: "HỒ QUÝ LY",
        timeSpent: "Vừa tham gia",
        status: "Đang học trực tuyến",
        confidence: "medium",
        activityNote: "Học sinh vừa đăng nhập vào hệ thống bài học.",
        question: "",
        updatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        submissionDate: new Date().toLocaleString("vi-VN")
      });
      const updated = [initialLog, ...currentLogs];
      localStorage.setItem(STORAGE_STUDENT_LOGS_KEY, JSON.stringify(updated));
      set({ studentLogs: updated });
    }
  }
}));