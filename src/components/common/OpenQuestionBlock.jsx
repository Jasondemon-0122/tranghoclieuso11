import React, { useState, useEffect } from "react";
import {
  HelpCircle,
  AlertTriangle,
  CheckCircle2,
  Send,
  ShieldCheck,
  Lightbulb,
  Edit3
} from "lucide-react";
import { moderateStudentAnswer } from "../../utils/contentFilterUtils";
import { FormattedText } from "../../utils/richTextUtils";

const STORAGE_ANSWERS_KEY = "dvd_open_question_answers_v1";

function loadSavedAnswer(storageId) {
  try {
    const raw = localStorage.getItem(STORAGE_ANSWERS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[storageId] || null;
  } catch {
    return null;
  }
}

function saveAnswerLocally(storageId, payload) {
  try {
    const raw = localStorage.getItem(STORAGE_ANSWERS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[storageId] = payload;
    localStorage.setItem(STORAGE_ANSWERS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

export default function OpenQuestionBlock({
  block,
  studentKey = "guest",
  tabTypo,
  onSubmitAnswer,
  isPreview = false
}) {
  const storageId = `${studentKey}::${block?.id || "openq"}`;
  const [answer, setAnswer] = useState("");
  const [warningMsg, setWarningMsg] = useState("");
  const [violationCount, setViolationCount] = useState(0);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const customBlockedList = String(block?.customBlockedWords || "")
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

  useEffect(() => {
    if (isPreview) return;
    const saved = loadSavedAnswer(storageId);
    if (saved) {
      setAnswer(saved.answer || "");
      setSubmittedAt(saved.submittedAt || null);
    } else {
      setAnswer("");
      setSubmittedAt(null);
    }
    setWarningMsg("");
  }, [storageId, isPreview]);

  const handleTextChange = (e) => {
    const rawVal = e.target.value;
    const mod = moderateStudentAnswer(rawVal, customBlockedList);
    if (mod.hasViolation) {
      setAnswer(mod.cleanedText);
      setWarningMsg(mod.warningMessage);
      setViolationCount((c) => c + 1);
    } else {
      setAnswer(rawVal);
      if (warningMsg) setWarningMsg("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const mod = moderateStudentAnswer(answer, customBlockedList);
    if (mod.hasViolation) {
      setAnswer(mod.cleanedText);
      setWarningMsg(mod.warningMessage);
      setViolationCount((c) => c + 1);
      return;
    }

    const clean = answer.trim();
    if (!clean) {
      setWarningMsg("Em vui lòng nhập câu trả lời của mình trước khi gửi nhé.");
      return;
    }

    if (isPreview) {
      setSubmittedAt(new Date().toISOString());
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitAnswer?.(clean);
      const nowIso = new Date().toISOString();
      saveAnswerLocally(storageId, { answer: clean, submittedAt: nowIso });
      setSubmittedAt(nowIso);
      setWarningMsg("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tiêu đề & Câu hỏi mở rộng */}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-teal-100 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
          <HelpCircle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5 flex-1 min-w-0">
          <h4
            className="font-bold text-base sm:text-lg uppercase"
            style={{
              fontFamily: getFontFamilyCssSafe(block?.headingFont || tabTypo?.headingFont),
              ...(block?.headingSize ? { fontSize: block.headingSize } : {}),
              color: block?.headingColor || tabTypo?.headingColor || "#0F2942"
            }}
          >
            {block?.title || "Câu Hỏi Mở Rộng"}
          </h4>

          <FormattedText
            as="div"
            text={block?.question || "Em hãy trình bày suy nghĩ của bản thân về nội dung trên."}
            className="text-sm sm:text-base font-medium text-stone-800 leading-relaxed whitespace-pre-line"
          />

          {block?.hint && (
            <div className="inline-flex items-start gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 mt-1">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{block.hint}</span>
            </div>
          )}
        </div>
      </div>

      {/* Form trả lời của học sinh */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <textarea
            rows={4}
            value={answer}
            onChange={handleTextChange}
            placeholder={block?.placeholder || "Nhập câu trả lời theo suy nghĩ của em..."}
            className={`w-full px-4 py-3 rounded-xl border text-sm leading-relaxed focus:outline-none transition-colors bg-stone-50/50 focus:bg-white ${
              warningMsg
                ? "border-red-400 focus:border-red-600 ring-2 ring-red-100"
                : "border-stone-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            }`}
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1 text-teal-800 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Hệ thống tự động kiểm duyệt ngôn từ chuẩn mực học đường</span>
            </span>
            <span className="font-mono">{answer.length} ký tự</span>
          </div>
        </div>

        {/* Cảnh báo vi phạm từ khóa thô tục / xúc phạm */}
        {warningMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">{warningMsg}</p>
              {violationCount > 0 && (
                <p className="text-[11px] text-red-700">
                  Số lần hệ thống tự động lọc từ không phù hợp: <strong className="font-mono">{violationCount}</strong>
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {submittedAt ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đã gửi câu trả lời cho Thầy/Cô</span>
            </span>
          ) : (
            <span className="text-[11px] text-stone-400">
              Câu trả lời sẽ được gửi tới giáo viên để theo dõi
            </span>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            {submittedAt ? <Edit3 className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
            <span>{submittedAt ? "Cập nhật câu trả lời" : "Gửi câu trả lời"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

function getFontFamilyCssSafe(fontKey) {
  if (!fontKey) return undefined;
  const map = {
    sans: "'Be Vietnam Pro', sans-serif",
    montserrat: "'Montserrat', sans-serif",
    inter: "'Inter', sans-serif",
    roboto: "'Roboto', sans-serif",
    opensans: "'Open Sans', sans-serif",
    lexend: "'Lexend', sans-serif",
    serif: "'Playfair Display', serif",
    notoserif: "'Noto Serif', serif",
    merriweather: "'Merriweather', serif",
    lora: "'Lora', serif"
  };
  return map[String(fontKey).toLowerCase()] || undefined;
}
