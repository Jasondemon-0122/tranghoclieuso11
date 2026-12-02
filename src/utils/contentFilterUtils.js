/**
 * Bộ lọc từ khóa bậy, thô tục, xúc phạm cho câu trả lời mở rộng của học sinh.
 * Hỗ trợ:
 * - Chuẩn hóa tiếng Việt (bỏ dấu, xóa ký tự chèn giữa như d.m, v*c*l, khoảng trắng thừa)
 * - Tự động loại bỏ từ vi phạm khỏi nội dung và trả về cảnh báo để học sinh chỉnh sửa.
 */

const BUILTIN_BLOCKED_PATTERNS = [
  // Từ ngữ thô tục / chửi thề tiếng Việt phổ biến (dạng không dấu sau chuẩn hóa)
  "dm", "dmm", "dkm", "dcm", "dit", "ditme", "dume", "du ma", "du me",
  "vl", "vcl", "vkl", "cc", "cl", "clm", "cmm", "cmn", "cdm", "ml",
  "lon", "buoi", "cac", "duoi", "cho de", "suc vat", "con cho", "thang cho",
  "do ngu", "ngu nhu", "óc chó", "oc cho", "oc lon", "mat day", "vo hoc",
  "khon nan", "mat net", "do dien", "con dien", "thang dien", "me may", "cha may",
  "bo may", "dit con", "bai nao", "phe vat", "rac ruoi", "do rac", "cut di",
  "bien di", "chetdi", "chet me", "chet cha", "deo", "đéo", "vãi", "vai lon",
  "vai dai", "vai cut", "an cut", "bo lao", "lao toet", "ngao da", "tam than",
  // Tiếng Anh thô tục
  "fuck", "fucking", "fucker", "shit", "bitch", "asshole", "bastard",
  "dick", "pussy", "slut", "whore", "idiot", "stupid", "moron", "retard"
];

function stripVietnameseTones(str = "") {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function normalizeForMatch(token = "") {
  return stripVietnameseTones(token).replace(/[^a-z0-9]/g, "");
}

function escapeRegExp(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Kiểm tra và tự động loại bỏ các từ khóa thô tục/xúc phạm khỏi câu trả lời.
 * @param {string} rawText - Nội dung học sinh nhập
 * @param {string[]} customBlockedWords - Danh sách từ khóa cấm bổ sung do giáo viên nhập
 */
export function moderateStudentAnswer(rawText = "", customBlockedWords = []) {
  const text = String(rawText || "");
  if (!text.trim()) {
    return {
      hasViolation: false,
      matchedWords: [],
      cleanedText: text,
      warningMessage: ""
    };
  }

  const customList = (Array.isArray(customBlockedWords) ? customBlockedWords : [])
    .map((w) => String(w || "").trim())
    .filter(Boolean);

  const allRules = [...BUILTIN_BLOCKED_PATTERNS, ...customList];
  const matchedSet = new Set();
  let cleanedText = text;

  // 1. Kiểm tra theo cụm từ có dấu/không dấu nguyên vẹn ranh giới từ
  for (const rule of allRules) {
    const cleanRule = stripVietnameseTones(rule).trim();
    if (!cleanRule) continue;

    // Tạo regex khớp trên văn bản đã bỏ dấu từng ký tự tương ứng
    const tokens = text.split(/(\s+)/);
    const nextTokens = [];

    // Khớp cụm từ nhiều chữ trên chuỗi chuẩn hóa
    const normalizedFull = stripVietnameseTones(text);
    const wordBoundaryRegex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(cleanRule)}([^a-z0-9]|$)`, "gi");
    if (wordBoundaryRegex.test(normalizedFull)) {
      matchedSet.add(rule);
    }

    // Xóa từng từ đơn vi phạm (kể cả chèn dấu chấm/gạch như d.m, v.c.l)
    const compactRule = normalizeForMatch(rule);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (/^\s+$/.test(tok)) {
        nextTokens.push(tok);
        continue;
      }
      const normTok = normalizeForMatch(tok);
      const plainTok = stripVietnameseTones(tok).replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, "");
      if (
        normTok &&
        ((compactRule.length >= 2 && normTok === compactRule) ||
          (cleanRule.indexOf(" ") === -1 && plainTok === cleanRule))
      ) {
        matchedSet.add(tok.trim());
        // Loại bỏ từ vi phạm khỏi chuỗi sạch
      } else {
        nextTokens.push(tok);
      }
    }
    cleanedText = nextTokens.join("");
  }

  // Loại bỏ cụm từ nhiều chữ vi phạm nếu còn sót
  if (matchedSet.size > 0) {
    for (const rule of allRules) {
      if (!rule.includes(" ")) continue;
      const parts = rule.trim().split(/\s+/).map((p) => escapeRegExp(stripVietnameseTones(p)));
      if (parts.length > 1) {
        const phraseRegex = new RegExp(`\\b${parts.join("\\s+")}\\b`, "gi");
        const norm = stripVietnameseTones(cleanedText);
        if (phraseRegex.test(norm)) {
          // Xóa từng từ trong cụm trên cleanedText theo vị trí tương đối
          const words = cleanedText.split(/\s+/);
          const normWords = words.map((w) => normalizeForMatch(w));
          const ruleNormWords = rule.trim().split(/\s+/).map((w) => normalizeForMatch(w));
          for (let i = 0; i <= normWords.length - ruleNormWords.length; i++) {
            const sliceMatch = ruleNormWords.every((rw, offset) => normWords[i + offset] === rw);
            if (sliceMatch) {
              for (let k = 0; k < ruleNormWords.length; k++) {
                words[i + k] = "";
              }
            }
          }
          cleanedText = words.filter(Boolean).join(" ");
        }
      }
    }
  }

  cleanedText = cleanedText.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();

  const hasViolation = matchedSet.size > 0;
  return {
    hasViolation,
    matchedWords: Array.from(matchedSet),
    cleanedText,
    warningMessage: hasViolation
      ? "Cảnh cáo: Hệ thống phát hiện ngôn từ không phù hợp / thô tục hoặc xúc phạm và đã tự động loại bỏ. Vui lòng chỉnh sửa lại câu trả lời văn minh, lịch sự trước khi gửi!"
      : ""
  };
}
