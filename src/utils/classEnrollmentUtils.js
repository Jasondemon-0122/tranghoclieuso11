/**
 * Module xử lý chuẩn hóa và tự động xếp lớp, đối chiếu học sinh với danh sách của giáo viên
 * Phục vụ hệ thống quản lý học tập Đại Việt Duy Tân
 */

/**
 * Chuẩn hóa chuỗi tiếng Việt để so sánh họ tên không phân biệt dấu, viết hoa, khoảng trắng
 * VD: "Nguyễn Văn An" -> "nguyen van an"
 */
export const normalizeVietnameseText = (str) => {
  if (!str || typeof str !== "string") return "";
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Chuẩn hóa thông tin lớp học từ input người dùng tự gõ
 * VD: "11a1" -> { cleanId: "11A1", displayName: "Lớp 11A1", grade: "11" }
 *     "Lớp 10 Chuyên Sử" -> { cleanId: "10CHUYENSU", displayName: "Lớp 10 Chuyên Sử", grade: "10" }
 */
export const normalizeClassInput = (rawInput) => {
  if (!rawInput || typeof rawInput !== "string") {
    return {
      raw: "",
      cleanId: "11A1",
      displayName: "Lớp 11A1",
      grade: "11"
    };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      raw: "",
      cleanId: "11A1",
      displayName: "Lớp 11A1",
      grade: "11"
    };
  }

  // Loại bỏ các tiền tố "Lớp ", "Lop ", "Class " ở đầu
  const withoutPrefix = trimmed.replace(/^(lớp|lop|class)[\s\:\-]+/i, "").trim() || trimmed;

  // Tạo cleanId viết hoa, loại bỏ ký tự đặc biệt thừa
  const cleanId = withoutPrefix.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1EA0-\u1EF9]/g, "").toUpperCase() || "11A1";

  // Xác định khối lớp (10, 11, 12 nếu có)
  const gradeMatch = withoutPrefix.match(/^(10|11|12)/);
  const grade = gradeMatch ? gradeMatch[1] : "11";

  // Tạo tên hiển thị có tiền tố "Lớp "
  let displayName = trimmed;
  if (!displayName.toLowerCase().startsWith("lớp ") && !displayName.toLowerCase().startsWith("lớp")) {
    displayName = `Lớp ${withoutPrefix.toUpperCase()}`;
  } else if (!displayName.toLowerCase().startsWith("lớp ")) {
    displayName = displayName.replace(/^lớp/i, "Lớp ");
  }

  return {
    raw: trimmed,
    cleanId,
    displayName,
    grade
  };
};

/**
 * Đối chiếu theo thời gian thực họ tên học sinh và lớp với danh sách trong hệ thống
 * @param {string} fullName - Họ và tên học sinh đang nhập
 * @param {string} rawClassInput - Tên lớp học sinh tự điền
 * @param {Array} classesList - Danh sách các lớp hiện có trong store
 * @param {string} email - Email học sinh (nếu có)
 * @returns {Object} Kết quả đối chiếu chi tiết
 */
export const reconcileClassAndStudent = (fullName, rawClassInput, classesList = [], email = "") => {
  const normClass = normalizeClassInput(rawClassInput);
  const normName = normalizeVietnameseText(fullName);
  const normEmail = (email || "").trim().toLowerCase();

  if (!rawClassInput || !rawClassInput.trim()) {
    return {
      status: "empty",
      classInfo: normClass,
      matchedClass: null,
      matchedStudent: null,
      message: "Vui lòng nhập tên lớp học của bạn"
    };
  }

  // 1. Tìm kiếm lớp trong classesList
  const matchedClass = (classesList || []).find((c) => {
    if (!c) return false;
    const cId = (c.id || "").trim().toUpperCase();
    const cNameClean = (c.name || "").replace(/^(lớp|lop)\s*/i, "").trim().toUpperCase();
    const cIdNoSpecial = cId.replace(/[^a-zA-Z0-9]/g, "");
    const targetClean = normClass.cleanId.replace(/[^a-zA-Z0-9]/g, "");

    return (
      cId === normClass.cleanId ||
      cIdNoSpecial === targetClean ||
      cNameClean === normClass.cleanId ||
      (c.name && c.name.trim().toLowerCase() === normClass.displayName.toLowerCase())
    );
  });

  // 2. Nếu lớp ĐÃ TỒN TẠI trên hệ thống
  if (matchedClass) {
    const students = Array.isArray(matchedClass.students) ? matchedClass.students : [];
    
    // Tìm học sinh trong danh sách (roster) của lớp
    let matchedStudent = null;
    if (normName.length >= 2) {
      matchedStudent = students.find((s) => {
        const sNameNorm = normalizeVietnameseText(s.name);
        const isNameMatch = sNameNorm && normName && (sNameNorm === normName || sNameNorm.includes(normName) || normName.includes(sNameNorm));
        const isEmailMatch = s.email && normEmail && s.email.trim().toLowerCase() === normEmail;
        return isNameMatch || isEmailMatch;
      });
    }

    if (matchedStudent) {
      return {
        status: "matched_roster",
        classInfo: normClass,
        matchedClass,
        matchedStudent,
        teacherName: matchedClass.teacherName || "Chưa phân công",
        message: `Khớp với danh sách ${matchedClass.name || matchedClass.id} do Giáo viên ${matchedClass.teacherName || "Bộ môn"} tải lên!`
      };
    }

    return {
      status: "matched_class_only",
      classInfo: normClass,
      matchedClass,
      matchedStudent: null,
      teacherName: matchedClass.teacherName || "Chưa phân công",
      message: `Lớp ${matchedClass.name || matchedClass.id} đã có trên hệ thống (${matchedClass.teacherName || "GV Phụ trách"}). Bạn sẽ được tự động xếp vào lớp này!`
    };
  }

  // 3. Nếu lớp CHƯA TỒN TẠI
  return {
    status: "new_class",
    classInfo: normClass,
    matchedClass: null,
    matchedStudent: null,
    teacherName: null,
    message: `Lớp mới: Hệ thống sẽ tự động tạo "${normClass.displayName}" và xếp bạn vào lớp phù hợp!`
  };
};

