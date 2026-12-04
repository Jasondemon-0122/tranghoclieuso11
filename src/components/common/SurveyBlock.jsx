import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Send,
  ClipboardCheck
} from "lucide-react";
import { getFontFamilyCss } from "../../data/fontsData";
import { FormattedText } from "../../utils/richTextUtils";
import { moderateStudentAnswer } from "../../utils/contentFilterUtils";

const TONE_STYLES = {
  green: {
    active: "bg-emerald-700 text-white border-emerald-700 shadow-sm",
    dot: "bg-emerald-500"
  },
  amber: {
    active: "bg-amber-600 text-white border-amber-600 shadow-sm",
    dot: "bg-amber-400"
  },
  red: {
    active: "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-sm",
    dot: "bg-red-500"
  },
  blue: {
    active: "bg-[#0F2942] text-white border-[#0F2942] shadow-sm",
    dot: "bg-sky-500"
  }
};

export default function SurveyBlock({
  block,
  reformTitle = "",
  tabTypo,
  onSubmitSurvey,
  isPreview = false,
  isAlreadySubmitted = false
}) {
  const options =
    Array.isArray(block?.ratingOptions) && block.ratingOptions.length > 0
      ? block.ratingOptions
      : [
          { id: "high", label: "Đã nắm ý chính", tone: "green" },
          { id: "medium", label: "Còn mơ hồ", tone: "amber" },
          { id: "low", label: "Cần giảng lại", tone: "red" }
        ];

  const [selectedId, setSelectedId] = useState(options[0]?.id || "high");
  const [note, setNote] = useState("");
  const [warning, setWarning] = useState("");
  const [submitted, setSubmitted] = useState(Boolean(isAlreadySubmitted));
  const [submitting, setSubmitting] = useState(false);

  const showRating = block?.showRating !== false;
  const selectedOption = options.find((o) => o.id === selectedId) || options[0];

  const handleNoteChange = (e) => {
    const val = e.target.value;
    const mod = moderateStudentAnswer(val);
    if (mod.hasViolation) {
      setNote(mod.cleanedText);
      setWarning(mod.warningMessage);
    } else {
      setNote(val);
      if (warning) setWarning("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const mod = moderateStudentAnswer(note);
    if (mod.hasViolation) {
      setNote(mod.cleanedText);
      setWarning(mod.warningMessage);
      return;
    }

    const cleanNote = note.trim();
    if (block?.requireQuestion !== false && !cleanNote) {
      setWarning("Em vui lòng nhập câu hỏi hoặc ý kiến trao đổi trước khi gửi.");
      return;
    }

    if (isPreview) {
      setSubmitted(true);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitSurvey?.({
        confidence: selectedOption?.id || "medium",
        status: selectedOption?.label || "Đã phản hồi",
        question: cleanNote || `(Đánh giá: ${selectedOption?.label || "Đã phản hồi"})`
      });
      setSubmitted(true);
      setWarning("");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2.5">
        <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
        <h4 className="font-bold text-emerald-950 text-base">
          Đã Gửi Thành Công Tới Thầy/Cô!
        </h4>
        <p className="text-xs text-emerald-800 max-w-md mx-auto">
          Cảm ơn em đã gửi phản hồi. Thầy/Cô đã nhận được kết quả và sẽ giải đáp chi tiết trong tiết học tới!
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setNote("");
          }}
          className="mt-1 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
        >
          Gửi phản hồi khác
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {block?.title && (
        <div className="flex items-center justify-between gap-2.5 border-b border-stone-200 pb-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-orange-100 border border-orange-200 text-orange-800 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </span>
            <h4
              className="font-bold text-base sm:text-lg uppercase"
              style={{
                fontFamily: getFontFamilyCss(block?.headingFont || tabTypo?.headingFont),
                ...(block?.headingSize ? { fontSize: block.headingSize } : {}),
                color: block?.headingColor || tabTypo?.headingColor || "#8B1A1A"
              }}
            >
              <FormattedText as="span" text={block.title} />
            </h4>
          </div>
          {block?.requireSurveyForCompletion && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
              <AlertTriangle className="w-3 h-3 text-amber-700" />
              <span>Bắt buộc hoàn thành</span>
            </span>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {showRating && (
          <div className="space-y-2">
            <FormattedText
              as="div"
              text={
                block?.ratingLabel ||
                `1. Em tự đánh giá mức độ hiểu bài về chuyên đề ${reformTitle || "này"}:`
              }
              className="text-xs font-bold uppercase text-stone-700"
            />
            <div
              className={`grid gap-2.5 text-xs font-bold ${
                options.length <= 2
                  ? "grid-cols-1 sm:grid-cols-2"
                  : options.length === 4
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  : "grid-cols-1 sm:grid-cols-3"
              }`}
            >
              {options.map((opt) => {
                const isSelected = selectedId === opt.id;
                const tone = TONE_STYLES[opt.tone] || TONE_STYLES.amber;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedId(opt.id)}
                    className={`py-2.5 px-3 rounded-xl border transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                      isSelected
                        ? tone.active
                        : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isSelected ? "bg-white" : tone.dot
                      }`}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <FormattedText
            as="div"
            text={
              block?.questionLabel ||
              "2. Câu hỏi hoặc phần kiến thức em muốn trao đổi sâu hơn:"
            }
            className="text-xs font-bold uppercase text-stone-700"
          />
          <textarea
            rows={3}
            value={note}
            onChange={handleNoteChange}
            placeholder={
              block?.placeholder ||
              `Ví dụ: Em muốn tìm hiểu rõ hơn về tính thực tiễn trong cải cách${reformTitle ? ` của ${reformTitle}` : ""}...`
            }
            className={`w-full rounded-xl border p-3 text-xs sm:text-sm focus:outline-none transition-colors ${
              warning
                ? "border-red-400 focus:border-red-600 ring-2 ring-red-100"
                : "border-stone-300 focus:border-[#8B1A1A] bg-white"
            }`}
          />
        </div>

        {warning && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{warning}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl bg-[#8B1A1A] hover:bg-red-800 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{block?.submitLabel || "Gửi câu hỏi cho Thầy/Cô"}</span>
        </button>
      </form>
    </div>
  );
}
