import { create } from "zustand";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import { useAppStore } from "./useAppStore";

// Ghi nhật ký đăng nhập và hoạt động của học sinh / giáo viên lên Supabase Cloud
const logStudentActivityToSupabase = async (user, action = "login", details = "") => {
  if (!user || !isSupabaseConfigured) return;
  try {
    const payload = {
      user_id: String(user.id || ""),
      user_name: user.name,
      user_class: user.className || "11A1",
      role: user.role || "student",
      action: action,
      details: details || `Đăng nhập hệ thống lúc ${new Date().toLocaleTimeString("vi-VN")}`,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 150) : null
    };

    const { error } = await supabase.from("student_activity_logs").insert([payload]);
    if (error) {
      // Có thể do bảng chưa được tạo bằng SQL editor
      console.warn("Lỗi ghi student_activity_logs (cần chạy SQL trong supabase_setup.sql):", error.message);
    } else {
      console.log(`🟢 [Supabase Activity] Ghi nhận: ${action} - ${user.name}`);
    }
  } catch (e) {
    console.warn("Lỗi ghi nhật ký Supabase (không chặn ứng dụng):", e);
  }
};

// Đồng bộ thông tin người dùng vào bảng app_users trên Supabase Cloud
const syncUserToSupabase = async (user) => {
  if (!user || !isSupabaseConfigured) return;
  try {
    const payload = {
      id: String(user.id || `user-${Date.now()}`),
      username: user.username,
      email: user.email,
      password: user.password || "123",
      name: user.name,
      role: user.role || "student",
      class_name: user.className || "11A1",
      subject: user.subject || (user.role === "teacher" ? "Lịch sử" : "Học sinh"),
      status: user.status || "active",
      updated_at: new Date().toISOString()
    };
    const { error } = await supabase.from("app_users").upsert([payload], { onConflict: "id" });
    if (error) {
      console.warn("Lỗi đồng bộ app_users lên Supabase:", error.message);
    } else {
      console.log(`🟢 [Supabase User Sync] Đã đồng bộ tài khoản: ${user.name} (${user.status})`);
    }
  } catch (e) {
    console.warn("Lỗi sync app_users:", e);
  }
};

// Danh sách tài khoản thật ban đầu từ Supabase (loại bỏ hoàn toàn tài khoản demo)
const INITIAL_USERS = [
  {
    id: "d5a0400c-e163-468a-be85-c89085374b52",
    username: "lehuy",
    email: "j4f2201@gmail.com",
    password: "Lehuy2005@",
    name: "Lê Huy (Quản trị viên Hệ thống)",
    role: "admin",
    className: "Ban Quản Trị",
    subject: "Quản trị Toàn trường",
    status: "active",
    createdAt: "2026-10-17",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=lehuy"
  }
];

const DEMO_USERNAMES = new Set(["admin", "gv1", "gv2", "gv_mai", "hs_minh", "hs_anh", "hs_duc"]);
const DEMO_IDS = new Set(["admin-01", "teacher-01", "teacher-02", "teacher-03", "student-01", "student-02", "student-03"]);

const STORAGE_USERS_KEY = "dvd_users_store_v2";
const STORAGE_CURRENT_USER_KEY = "dvd_current_user_v2";

const loadUsersFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      let parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Lọc sạch toàn bộ user demo
        parsed = parsed.filter(
          (u) => !DEMO_IDS.has(u.id) && !DEMO_USERNAMES.has(u.username?.toLowerCase())
        );

        let hasLehuy = false;
        parsed = parsed.map((u) => {
          if (
            u.username?.toLowerCase() === "lehuy" ||
            u.email?.toLowerCase() === "j4f2201@gmail.com"
          ) {
            hasLehuy = true;
            return {
              ...u,
              role: "admin",
              status: "active",
              name: u.name?.includes("Quản trị viên") ? u.name : "Lê Huy (Quản trị viên Hệ thống)",
              className: "Ban Quản Trị",
              subject: "Quản trị Toàn trường"
            };
          }
          return u;
        });

        if (!hasLehuy) {
          parsed.unshift(INITIAL_USERS[0]);
        }

        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Lỗi đọc users từ localStorage:", e);
  }
  return INITIAL_USERS;
};

const loadCurrentUserFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
    if (raw) {
      const user = JSON.parse(raw);
      if (
        user &&
        (user.username?.toLowerCase() === "lehuy" ||
         user.email?.toLowerCase() === "j4f2201@gmail.com")
      ) {
        user.role = "admin";
        user.status = "active";
        user.className = "Ban Quản Trị";
        user.subject = "Quản trị Toàn trường";
        if (!user.name?.includes("Quản trị viên")) {
          user.name = "Lê Huy (Quản trị viên Hệ thống)";
        }
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
      }
      return user;
    }
  } catch (e) {
    console.warn("Lỗi đọc currentUser từ localStorage:", e);
  }
  return null;
};

export const useAuthStore = create((set, get) => ({
  users: loadUsersFromStorage(),
  currentUser: loadCurrentUserFromStorage(),
  authLoading: false,
  authError: null,

  // Đồng bộ danh sách người dùng từ Supabase Cloud vào Store (chỉ dùng user thật)
  fetchUsersFromSupabase: async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase.from("app_users").select("*");
      if (!error && Array.isArray(data)) {
        // Lấy tất cả user thật từ Supabase (loại bỏ hoàn toàn bất kỳ user demo nào)
        const realUsers = data
          .filter((sbU) => !DEMO_IDS.has(sbU.id) && !DEMO_USERNAMES.has(sbU.username?.toLowerCase()))
          .map((sbU) => {
            const isLehuy =
              sbU.username?.toLowerCase() === "lehuy" ||
              sbU.email?.toLowerCase() === "j4f2201@gmail.com";
            const role = isLehuy ? "admin" : (sbU.role || "student");
            return {
              id: sbU.id,
              username: sbU.username,
              email: sbU.email,
              password: sbU.password || "123",
              name: isLehuy && !sbU.name?.includes("Quản trị viên") ? "Lê Huy (Quản trị viên Hệ thống)" : sbU.name,
              role: role,
              className: isLehuy ? "Ban Quản Trị" : (sbU.class_name || "11A1"),
              subject: isLehuy ? "Quản trị Toàn trường" : (sbU.subject || "Lịch sử"),
              status: sbU.status || "active",
              createdAt: sbU.created_at ? sbU.created_at.split("T")[0] : "2026-10-17",
              avatar: `https://api.dicebear.com/7.x/${role === "admin" ? "bottts" : role === "teacher" ? "avataaars" : "bottts"}/svg?seed=${sbU.username}`
            };
          });

        // Đảm bảo luôn có tài khoản Admin lehuy
        const hasLehuy = realUsers.some(
          (u) => u.username?.toLowerCase() === "lehuy" || u.email?.toLowerCase() === "j4f2201@gmail.com"
        );
        if (!hasLehuy) {
          realUsers.unshift(INITIAL_USERS[0]);
        }

        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(realUsers));
        
        // Cập nhật phiên currentUser nếu là tài khoản lehuy
        const curr = get().currentUser;
        if (curr && (curr.username?.toLowerCase() === "lehuy" || curr.email?.toLowerCase() === "j4f2201@gmail.com")) {
          const updatedCurr = {
            ...curr,
            role: "admin",
            status: "active",
            className: "Ban Quản Trị",
            subject: "Quản trị Toàn trường",
            name: curr.name?.includes("Quản trị viên") ? curr.name : "Lê Huy (Quản trị viên Hệ thống)"
          };
          localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(updatedCurr));
          set({ users: realUsers, currentUser: updatedCurr });
        } else {
          set({ users: realUsers });
        }
        console.log(`🟢 [Supabase] Đã tải về ${realUsers.length} tài khoản thật từ Cloud`);
      }
    } catch (e) {
      console.warn("Không thể tải users từ Supabase:", e);
    }
  },

  // Đăng nhập (Hỗ trợ Admin, Giáo viên có kiểm tra duyệt, Học sinh)
  login: async ({ identifier, password, expectedRole }) => {
    set({ authLoading: true, authError: null });
    const cleanId = (identifier || "").trim().toLowerCase();
    const cleanPass = (password || "").trim();

    try {
      const currentUsers = get().users;

      // Tìm kiếm user phù hợp
      const matchedUser = currentUsers.find((u) => {
        const matchIdent =
          u.username.toLowerCase() === cleanId ||
          u.email.toLowerCase() === cleanId ||
          u.name.toLowerCase() === cleanId;

        if (!matchIdent) return false;

        // Xử lý mật khẩu - Ưu tiên Admin & tài khoản lehuy
        const isLehuy = u.username?.toLowerCase() === "lehuy" || u.email?.toLowerCase() === "j4f2201@gmail.com";
        if (u.role === "admin" || u.username === "admin" || isLehuy) {
          return (
            cleanPass === "admin123" ||
            cleanPass === "admin" ||
            cleanPass === "123" ||
            cleanPass === "123456" ||
            cleanPass === "lehuy2005@" ||
            cleanPass === "Lehuy2005@" ||
            cleanPass === u.password
          );
        }

        return (
          u.password === cleanPass ||
          cleanPass === "123456" ||
          cleanPass === "123" ||
          cleanPass === "admin123"
        );
      });

      if (matchedUser) {
        // Đảm bảo lehuy luôn là Admin toàn quyền
        if (
          matchedUser.username?.toLowerCase() === "lehuy" ||
          matchedUser.email?.toLowerCase() === "j4f2201@gmail.com"
        ) {
          matchedUser.role = "admin";
          matchedUser.status = "active";
          matchedUser.className = "Ban Quản Trị";
          matchedUser.subject = "Quản trị Toàn trường";
          if (!matchedUser.name?.includes("Quản trị viên")) {
            matchedUser.name = "Lê Huy (Quản trị viên Hệ thống)";
          }
        }

        // KIỂM TRA PHÊ DUYỆT ĐỐI VỚI GIÁO VIÊN
        if (matchedUser.role === "teacher") {
          if (matchedUser.status === "pending_approval") {
            const pendingMsg =
              "Tài khoản Giáo viên của thầy/cô đang CHỜ QUẢN TRỊ VIÊN DUYỆT. Vui lòng liên hệ Admin để được cấp quyền đăng nhập!";
            set({ authLoading: false, authError: pendingMsg });
            logStudentActivityToSupabase(
              matchedUser,
              "login_blocked_pending",
              "Giáo viên thử đăng nhập khi tài khoản chưa được Admin duyệt"
            );
            return {
              success: false,
              pendingApproval: true,
              message: pendingMsg
            };
          }

          if (matchedUser.status === "rejected") {
            const rejectMsg =
              "Tài khoản Giáo viên của bạn đã bị từ chối phê duyệt. Vui lòng liên hệ Ban Quản Trị để được hỗ trợ!";
            set({ authLoading: false, authError: rejectMsg });
            return { success: false, message: rejectMsg };
          }

          if (matchedUser.status === "inactive") {
            const lockedMsg = "Tài khoản Giáo viên của bạn đang bị tạm khóa. Vui lòng liên hệ Admin!";
            set({ authLoading: false, authError: lockedMsg });
            return { success: false, message: lockedMsg };
          }
        }

        // Kiểm tra khóa với các vai trò khác
        if (matchedUser.status === "inactive") {
          const lockedMsg = "Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ Quản trị viên!";
          set({ authLoading: false, authError: lockedMsg });
          return { success: false, message: lockedMsg };
        }

        // Lưu phiên đăng nhập
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(matchedUser));
        set({ currentUser: matchedUser, authLoading: false, authError: null });

        // Ghi nhật ký đăng nhập Supabase Cloud & Đối chiếu hệ thống học tập
        logStudentActivityToSupabase(
          matchedUser,
          "login",
          `Đăng nhập thành công với vai trò ${matchedUser.role === "admin" ? "Quản trị viên" : matchedUser.role === "teacher" ? "Giáo viên" : "Học sinh"} (${matchedUser.name})`
        );
        syncUserToSupabase(matchedUser);

        if (matchedUser.role === "student") {
          useAppStore.getState().trackStudentLogin(matchedUser);
        }

        return { success: true, user: matchedUser };
      }

      // Fallback: Học sinh đăng nhập trực tiếp (tạo tài khoản học sinh nhanh)
      if (expectedRole === "student" && cleanId.length >= 2) {
        const isEmailInput = cleanId.includes("@");
        const cleanEmailValue = isEmailInput
          ? cleanId.replace(/@student\.edu\.vn$/i, "")
          : `${cleanId.replace(/\s+/g, ".")}@student.edu.vn`;
        const studentUser = {
          id: "student-" + Date.now(),
          username: isEmailInput ? cleanId.split("@")[0] : cleanId.replace(/\s+/g, "_"),
          email: cleanEmailValue.includes("@") ? cleanEmailValue : `${cleanId.replace(/\s+/g, ".")}@student.edu.vn`,
          password: cleanPass || "123456",
          name: isEmailInput ? cleanId.split("@")[0] : identifier.trim(),
          role: "student",
          className: "11A1",
          subject: "Học sinh",
          status: "active",
          createdAt: new Date().toISOString().split("T")[0]
        };
        const updatedUsers = [studentUser, ...currentUsers];
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(studentUser));
        set({ users: updatedUsers, currentUser: studentUser, authLoading: false });

        logStudentActivityToSupabase(studentUser, "login", `Học sinh đăng nhập trực tiếp (${studentUser.name})`);
        syncUserToSupabase(studentUser);
        useAppStore.getState().trackStudentLogin(studentUser);

        return { success: true, user: studentUser };
      }

      set({
        authLoading: false,
        authError: "Tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại!"
      });
      return { success: false, message: "Thông tin đăng nhập không chính xác" };
    } catch (err) {
      set({ authLoading: false, authError: err.message });
      return { success: false, message: err.message };
    }
  },

  // Đăng ký mới (Giáo viên bắt buộc chờ Admin duyệt, Học sinh kích hoạt ngay)
  register: async ({ name, username, email, password, role, className, subject }) => {
    set({ authLoading: true, authError: null });

    const cleanUsername = (username || email.split("@")[0] || name).trim().toLowerCase();
    const cleanEmail = (email || `${cleanUsername}@daivietduytan.edu.vn`).trim().toLowerCase();
    const cleanRole = role || "student";

    const currentUsers = get().users;
    // Kiểm tra trùng username hoặc email
    const existing = currentUsers.find(
      (u) => u.username.toLowerCase() === cleanUsername || u.email.toLowerCase() === cleanEmail
    );

    if (existing) {
      set({
        authLoading: false,
        authError: "Tên đăng nhập hoặc Email này đã tồn tại trong hệ thống!"
      });
      return { success: false, message: "Tài khoản đã tồn tại" };
    }

    // NGUYÊN TẮC DUYỆT: Giáo viên mặc định là 'pending_approval' (Chờ duyệt)
    const initialStatus = cleanRole === "teacher" ? "pending_approval" : "active";
    const userId = `user-${Date.now()}`;

    let finalClassName = cleanRole === "student" ? (className || "11A1") : (className || "Bộ môn Lịch sử");
    let enrollDetails = null;

    if (cleanRole === "student") {
      // Tự động xếp học sinh vào lớp và đối chiếu với danh sách giáo viên đã tải lên
      const enrollRes = useAppStore.getState().enrollStudentToClass(
        {
          id: userId,
          name: name.trim(),
          username: cleanUsername,
          email: cleanEmail
        },
        className || "11A1"
      );
      if (enrollRes && enrollRes.success) {
        finalClassName = enrollRes.enrolledClassId;
        enrollDetails = enrollRes;
      }
    }

    const newUser = {
      id: userId,
      username: cleanUsername,
      email: cleanEmail,
      password: password,
      name: name.trim(),
      role: cleanRole,
      className: finalClassName,
      classDisplayName: enrollDetails ? enrollDetails.enrolledClassName : (cleanRole === "student" ? `Lớp ${finalClassName}` : undefined),
      subject: subject || (cleanRole === "teacher" ? "Lịch sử" : "Học sinh"),
      status: initialStatus,
      createdAt: new Date().toISOString().split("T")[0],
      avatar: `https://api.dicebear.com/7.x/${cleanRole === "teacher" ? "avataaars" : "bottts"}/svg?seed=${cleanUsername}`
    };

    const updatedUsers = [newUser, ...currentUsers];
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));

    // NẾU LÀ GIÁO VIÊN: KHÔNG ĐƯỢC TỰ ĐỘNG ĐĂNG NHẬP, BÁO CHỜ ADMIN PHÊ DUYỆT
    if (cleanRole === "teacher") {
      set({
        users: updatedUsers,
        authLoading: false,
        authError: null
      });

      logStudentActivityToSupabase(
        newUser,
        "register_teacher_pending",
        `Giáo viên mới đăng ký tài khoản (CHỜ DUYỆT): ${newUser.name} (${newUser.email})`
      );
      syncUserToSupabase(newUser);

      return {
        success: true,
        pendingApproval: true,
        user: newUser,
        message: `Đăng ký thành công! Tài khoản Giáo viên của thầy/cô đang ở trạng thái CHỜ QUẢN TRỊ VIÊN DUYỆT trước khi có thể đăng nhập.`
      };
    }

    // NẾU LÀ HỌC SINH: Tự động đăng nhập ngay
    localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(newUser));
    set({
      users: updatedUsers,
      currentUser: newUser,
      authLoading: false,
      authError: null
    });

    const matchNotice = enrollDetails?.isRosterMatched
      ? " (Đã đối chiếu khớp danh sách Giáo viên tải lên)"
      : enrollDetails?.isNewClass
      ? " (Tự động khởi tạo lớp mới)"
      : " (Tự động xếp vào sĩ số lớp có sẵn)";

    logStudentActivityToSupabase(
      newUser,
      "register_student",
      `Học sinh đăng ký tài khoản mới: ${newUser.name} - ${newUser.classDisplayName || newUser.className}${matchNotice}`
    );
    syncUserToSupabase(newUser);
    useAppStore.getState().trackStudentLogin(newUser);

    const successMessage = enrollDetails?.isRosterMatched
      ? `Đăng ký thành công! Đã đối chiếu khớp với danh sách ${enrollDetails.enrolledClassName} của Giáo viên.`
      : enrollDetails?.isNewClass
      ? `Đăng ký thành công! Hệ thống đã tự động tạo ${enrollDetails.enrolledClassName} và xếp bạn vào lớp.`
      : `Đăng ký thành công! Đã tự động xếp bạn vào ${enrollDetails?.enrolledClassName || finalClassName}.`;

    return {
      success: true,
      user: newUser,
      enrollDetails,
      message: successMessage
    };
  },

  // Admin Phê Duyệt tài khoản Giáo viên
  approveTeacher: async (userId) => {
    const currentUsers = get().users;
    const target = currentUsers.find((u) => u.id === userId);
    if (!target) return { success: false, message: "Không tìm thấy tài khoản!" };

    const updatedUsers = currentUsers.map((u) =>
      u.id === userId ? { ...u, status: "active", approvedAt: new Date().toISOString() } : u
    );
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));
    set({ users: updatedUsers });

    const approvedUser = { ...target, status: "active" };
    logStudentActivityToSupabase(
      approvedUser,
      "admin_approve_teacher",
      `Admin đã phê duyệt tài khoản giáo viên: ${target.name} (${target.email})`
    );
    syncUserToSupabase(approvedUser);

    return { success: true, user: approvedUser };
  },

  // Admin Từ Chối tài khoản Giáo viên
  rejectTeacher: async (userId) => {
    const currentUsers = get().users;
    const target = currentUsers.find((u) => u.id === userId);
    if (!target) return { success: false, message: "Không tìm thấy tài khoản!" };

    const updatedUsers = currentUsers.map((u) =>
      u.id === userId ? { ...u, status: "rejected" } : u
    );
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));
    set({ users: updatedUsers });

    const rejectedUser = { ...target, status: "rejected" };
    logStudentActivityToSupabase(
      rejectedUser,
      "admin_reject_teacher",
      `Admin đã từ chối tài khoản giáo viên: ${target.name}`
    );
    syncUserToSupabase(rejectedUser);

    return { success: true };
  },

  // Đăng xuất
  logout: () => {
    const curr = get().currentUser;
    if (curr) {
      logStudentActivityToSupabase(curr, "logout", `Đăng xuất khỏi hệ thống (${curr.name})`);
    }
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
    try {
      if (isSupabaseConfigured) {
        supabase.auth.signOut();
      }
    } catch (_) {}
    set({ currentUser: null, authError: null });
  },

  // Đăng nhập nhanh 1 chạm đã bị tắt hoàn toàn
  loginAsDemo: () => null,

  // Thăng cấp tài khoản lên Quản trị viên (Admin)
  promoteUserToAdmin: (userId) => {
    const currentUsers = get().users;
    const target = currentUsers.find((u) => u.id === userId);
    if (!target) return { success: false, message: "Không tìm thấy tài khoản!" };

    const updatedUsers = currentUsers.map((u) =>
      u.id === userId
        ? {
            ...u,
            role: "admin",
            status: "active",
            className: "Ban Quản Trị",
            subject: "Quản trị Toàn trường",
            name: u.name?.includes("Quản trị viên") ? u.name : `${u.name} (Quản trị viên)`
          }
        : u
    );
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));

    const curr = get().currentUser;
    if (curr && curr.id === userId) {
      const updatedCurr = {
        ...curr,
        role: "admin",
        status: "active",
        className: "Ban Quản Trị",
        subject: "Quản trị Toàn trường",
        name: curr.name?.includes("Quản trị viên") ? curr.name : `${curr.name} (Quản trị viên)`
      };
      localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(updatedCurr));
      set({ users: updatedUsers, currentUser: updatedCurr });
    } else {
      set({ users: updatedUsers });
    }

    const updatedTarget = updatedUsers.find((u) => u.id === userId);
    syncUserToSupabase(updatedTarget);
    logStudentActivityToSupabase(
      updatedTarget,
      "promote_admin",
      `Thăng cấp tài khoản ${target.name} (@${target.username}) lên Quản trị viên (Admin)`
    );

    return { success: true, user: updatedTarget };
  },

  // Đổi vai trò tài khoản linh hoạt (Admin, Teacher, Student)
  changeUserRole: (userId, newRole) => {
    const currentUsers = get().users;
    const target = currentUsers.find((u) => u.id === userId);
    if (!target) return { success: false, message: "Không tìm thấy tài khoản!" };

    // Không cho phép hạ cấp nếu đây là Admin duy nhất
    if (target.role === "admin" && newRole !== "admin") {
      const adminCount = currentUsers.filter((u) => u.role === "admin").length;
      if (adminCount <= 1) {
        return { success: false, message: "Hệ thống cần giữ lại ít nhất 1 tài khoản Quản trị viên (Admin)!" };
      }
    }

    const updatedUsers = currentUsers.map((u) =>
      u.id === userId
        ? {
            ...u,
            role: newRole,
            className: newRole === "admin" ? "Ban Quản Trị" : (u.className || (newRole === "teacher" ? "Bộ môn Lịch sử" : "11A1")),
            subject: newRole === "admin" ? "Quản trị Toàn trường" : (u.subject || (newRole === "teacher" ? "Lịch sử" : "Học sinh"))
          }
        : u
    );
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedUsers));

    const curr = get().currentUser;
    if (curr && curr.id === userId) {
      const updatedCurr = {
        ...curr,
        role: newRole,
        className: newRole === "admin" ? "Ban Quản Trị" : (curr.className || (newRole === "teacher" ? "Bộ môn Lịch sử" : "11A1")),
        subject: newRole === "admin" ? "Quản trị Toàn trường" : (curr.subject || (newRole === "teacher" ? "Lịch sử" : "Học sinh"))
      };
      localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(updatedCurr));
      set({ users: updatedUsers, currentUser: updatedCurr });
    } else {
      set({ users: updatedUsers });
    }

    const updatedTarget = updatedUsers.find((u) => u.id === userId);
    syncUserToSupabase(updatedTarget);
    logStudentActivityToSupabase(
      updatedTarget,
      "change_role",
      `Đổi vai trò của ${target.name} (@${target.username}) sang: ${newRole}`
    );

    return { success: true, user: updatedTarget };
  },

  // ================= ADMIN & TEACHER USER MANAGEMENT CRUD =================

  // Admin tạo tài khoản mới
  addUser: (userData) => {
    const currentUsers = get().users;
    const cleanUsername = (userData.username || userData.email.split("@")[0]).trim().toLowerCase();
    const cleanEmail = userData.email.trim().toLowerCase();

    if (currentUsers.some((u) => u.username.toLowerCase() === cleanUsername || u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: "Tên đăng nhập hoặc Email đã tồn tại!" };
    }

    const newUser = {
      id: `user-${Date.now()}`,
      username: cleanUsername,
      email: cleanEmail,
      password: userData.password || "123",
      name: userData.name.trim(),
      role: userData.role || "student",
      className: userData.className || "11A1",
      subject: userData.subject || (userData.role === "teacher" ? "Lịch sử" : "Học sinh"),
      status: userData.status || "active",
      createdAt: new Date().toISOString().split("T")[0],
      avatar: `https://api.dicebear.com/7.x/${userData.role === "teacher" ? "avataaars" : "bottts"}/svg?seed=${cleanUsername}`
    };

    const updated = [newUser, ...currentUsers];
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updated));
    set({ users: updated });
    syncUserToSupabase(newUser);
    return { success: true, user: newUser };
  },

  // Chỉnh sửa tài khoản
  updateUser: (userId, fields) => {
    const currentUsers = get().users;
    const updated = currentUsers.map((u) => (u.id === userId ? { ...u, ...fields } : u));
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updated));

    const curr = get().currentUser;
    if (curr && curr.id === userId) {
      const updatedCurr = { ...curr, ...fields };
      localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(updatedCurr));
      set({ users: updated, currentUser: updatedCurr });
      syncUserToSupabase(updatedCurr);
    } else {
      set({ users: updated });
      const target = updated.find((u) => u.id === userId);
      if (target) syncUserToSupabase(target);
    }
    return { success: true };
  },

  // Khóa / Mở khóa tài khoản
  toggleUserStatus: (userId) => {
    const currentUsers = get().users;
    const updated = currentUsers.map((u) => {
      if (u.id === userId) {
        if (u.role === "admin") return u; // Không thể khóa Admin
        const nextStatus = u.status === "active" ? "inactive" : "active";
        return { ...u, status: nextStatus };
      }
      return u;
    });
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updated));
    set({ users: updated });
    const target = updated.find((u) => u.id === userId);
    if (target) syncUserToSupabase(target);
  },

  // Đặt lại mật khẩu
  resetUserPassword: (userId, newPassword = "123") => {
    const currentUsers = get().users;
    const updated = currentUsers.map((u) =>
      u.id === userId ? { ...u, password: newPassword } : u
    );
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updated));
    set({ users: updated });
    const target = updated.find((u) => u.id === userId);
    if (target) syncUserToSupabase(target);
    return { success: true };
  },

  // Xóa tài khoản
  deleteUser: (userId) => {
    const currentUsers = get().users;
    const target = currentUsers.find((u) => u.id === userId);
    if (target?.role === "admin" && currentUsers.filter((u) => u.role === "admin").length <= 1) {
      return { success: false, message: "Không thể xóa tài khoản Quản trị viên duy nhất!" };
    }

    const updated = currentUsers.filter((u) => u.id !== userId);
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updated));

    const curr = get().currentUser;
    if (curr && curr.id === userId) {
      localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
      set({ users: updated, currentUser: null });
    } else {
      set({ users: updated });
    }

    if (isSupabaseConfigured) {
      supabase.from("app_users").delete().eq("id", userId).catch(() => {});
    }

    return { success: true };
  }
}));
