// File: src/pages/LandingPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import { useAuthStore } from "../store/useAuthStore";
import DaiVietLogo from "../components/common/DaiVietLogo";
import TeacherDashboard from "./TeacherDashboard";
import AuthModal from "../components/common/AuthModal";
import UserAvatarMenu from "../components/common/UserAvatarMenu";
import ComponentEditorModal from "../components/common/ComponentEditorModal";
import GoogleSitesLiveToolbar from "../components/common/GoogleSitesLiveToolbar";
import { FormattedText, stripRichHtml } from "../utils/richTextUtils";
import { initVersionTracker, checkHasNewAppVersion } from "../utils/versionCheck";
import { DEFAULT_TABS_CONFIG, DEFAULT_MAIN_TABS, getEmbedYoutubeUrl, getEmbedUrl, getEmbedPlatformInfo, extractIframeSrc } from "../data/lessonsData";
import {
  Lock,
  Unlock,
  X,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Bell,
  Quote,
  Video,
  HelpCircle,
  FileText,
  ExternalLink,
  Edit3,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  Plus,
  Sparkles,
  Sliders,
  ArrowLeft,
  Home,
  Crown,
  Scroll,
  Landmark,
  Box,
  BookOpen,
  MessageSquare,
  Folder,
  RefreshCw,
  Image as ImageIcon,
  Download,
  AlertCircle
} from "lucide-react";
import Model3DViewer from "../components/common/Model3DViewer";
import OpenQuestionBlock from "../components/common/OpenQuestionBlock";
import SurveyBlock from "../components/common/SurveyBlock";
import { getFontFamilyCss } from "../data/fontsData";
import { getSafeMediaUrl, detectMediaType } from "../utils/mediaUtils";

/* ============================================================================
   1. HOOK HIỆU ỨNG CUỘN TRANG (SCROLL REVEAL ANIMATION)
   ============================================================================ */
function RevealSection({ children, id, className = "" }) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`transition-all duration-700 ease-cinematic transform will-change-transform ${
        isVisible ? "opacity-100 translate-y-0 scale-100 blur-0" : "opacity-0 translate-y-8 scale-[0.99] blur-[1px]"
      } ${className}`}
    >
      {children}
    </section>
  );
}

/* ============================================================================
   1.1. THÀNH PHẦN THEO DÕI NỘI DUNG BẮT BUỘC & KHÓA TUẦN TỰ (LMS PROGRESS TRACKER)
   ============================================================================ */
function StudyBlockTracker({
  block,
  bIdx,
  isLocked,
  blockingBlock,
  isCompleted,
  completedData,
  onConfirmComplete,
  requireSurveyPending = false,
  children
}) {
  const minTime = Number(block.minStudyTime) || 30;
  const [timeSpent, setTimeSpent] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const blockRef = useRef(null);

  // Intersection Observer để phát hiện học sinh đang cuộn tới khối này
  useEffect(() => {
    if (isLocked || isCompleted || !block.isRequired) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry && entry.isIntersecting) {
          setIsInView(true);
        } else {
          setIsInView(false);
        }
      },
      { threshold: 0.1 }
    );

    if (blockRef.current) {
      observer.observe(blockRef.current);
    }

    return () => observer.disconnect();
  }, [isLocked, isCompleted, block.isRequired]);

  // Bộ đếm thời gian đọc thực tế
  useEffect(() => {
    if (isLocked || isCompleted || !block.isRequired) return;

    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && (isInView || window.scrollY > 0)) {
        setTimeSpent((prev) => prev + 1);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isLocked, isCompleted, block.isRequired, isInView]);

  const isTimeFinished = timeSpent >= minTime;
  const progressPercent = Math.min(100, Math.round((timeSpent / minTime) * 100));

  const handleScrollToBlocking = () => {
    if (!blockingBlock) return;
    const el =
      (blockingBlock.id && document.getElementById(`study-block-${blockingBlock.id}`)) ||
      (blockingBlock.effectiveId && document.getElementById(`study-block-${blockingBlock.effectiveId}`));
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Trạng thái BỊ KHÓA: Không render nội dung bên trong cho tới khi mở khóa
  if (isLocked) {
    return (
      <div
        ref={blockRef}
        id={`study-block-${block.id || bIdx}`}
        className="relative rounded-2xl border border-stone-200/90 bg-stone-100/80 shadow-xs my-5 p-3 sm:p-4 overflow-hidden"
      >
        <div className="relative z-10 w-full bg-white rounded-xl px-4 py-4 sm:px-6 sm:py-5 shadow-xs border border-stone-200/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-amber-700" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200/80 shrink-0">
                  <Lock className="w-3 h-3" />
                  <span>Đang khóa</span>
                </span>
                <h4 className="font-bold text-sm sm:text-base text-[#0F2942] break-words">
                  Hãy hoàn thành nội dung học tập trước để mở khóa
                </h4>
              </div>

              <div className="flex items-start gap-1.5 text-xs sm:text-[13px] text-stone-600 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="break-words">
                  Lưu ý: Nếu đã hoàn thành nội dung trước, em hãy bấm nút <strong className="text-[#8B1A1A]">Xác nhận hoàn thành</strong> ở khối đó để tiếp tục mở khóa khối tiếp theo.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleScrollToBlocking}
            title="Quay lại khối học trước để hoàn thành"
            className="w-full md:w-auto shrink-0 py-2.5 px-4 rounded-xl bg-[#8B1A1A] hover:bg-red-800 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Quay lại khối trước</span>
          </button>
        </div>
      </div>
    );
  }

  // Khối BẮT BUỘC HỌC TẬP (Đã mở khóa)
  if (block.isRequired) {
    return (
      <div
        ref={blockRef}
        id={`study-block-${block.id || bIdx}`}
        className="relative rounded-2xl border border-stone-200/95 border-l-4 border-l-[#8B1A1A] bg-white p-5 sm:p-7 shadow-md my-6 space-y-4 transition-all"
      >
        {/* Banner trạng thái khối học */}
        {isCompleted ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                ✓
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Đã hoàn thành nội dung bắt buộc
                </span>
                <span className="text-[11px] text-emerald-700 block sm:inline sm:ml-2">
                  (Đã học: {completedData?.timeSpent || minTime}s)
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-full border border-emerald-300 self-start sm:self-auto">
              ✓ Đã mở khóa nội dung tiếp theo
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-red-50 to-amber-50 border border-red-200 shadow-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-red-950">
                  Khối Học Tập Bắt Buộc (Hệ Thống Đang Đếm Giờ Đọc)
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8B1A1A]">
                <Clock className="w-3.5 h-3.5 text-red-600" />
                <span>{timeSpent}s / {minTime}s</span>
                {isTimeFinished && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-sans font-bold">
                    Đã đủ thời gian!
                  </span>
                )}
              </div>
            </div>

            {/* Thanh tiến trình thời gian đọc */}
            <div className="w-full h-2 rounded-full bg-stone-200 overflow-hidden relative">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  isTimeFinished
                    ? "bg-gradient-to-r from-emerald-500 to-green-600"
                    : "bg-gradient-to-r from-amber-500 via-orange-500 to-red-600"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-stone-600">
              <span>
                {isInView
                  ? "🟢 Đang ghi nhận thời gian đọc thực tế..."
                  : "⏸️ Tạm dừng: Vui lòng cuộn màn hình đến khối này để tiếp tục học..."}
              </span>
              <span>Yêu cầu tối thiểu: {minTime} giây</span>
            </div>
          </div>
        )}

        {/* Nội dung khối */}
        <div className="py-1">{children}</div>

        {/* Nút xác nhận hoàn thành */}
        {!isCompleted && (
          <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-stone-500 italic text-center sm:text-left">
              {requireSurveyPending
                ? "Em cần hoàn thành & gửi khảo sát ở trên trước khi được tính Hoàn thành học tập!"
                : isTimeFinished
                  ? "Bạn đã theo dõi đủ thời gian! Hãy bấm xác nhận bên phải để mở khóa nội dung tiếp theo."
                  : `Vui lòng đọc kỹ nội dung bài học thêm ${minTime - timeSpent} giây nữa.`}
            </p>

            <button
              type="button"
              disabled={!isTimeFinished || requireSurveyPending}
              onClick={() => onConfirmComplete(timeSpent)}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-md active:scale-95 ${
                isTimeFinished && !requireSurveyPending
                  ? "bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white shadow-emerald-200 ring-4 ring-emerald-400/20"
                  : "bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300"
              }`}
            >
              {requireSurveyPending ? (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Cần gửi khảo sát trước</span>
                </>
              ) : isTimeFinished ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                  <span>Xác Nhận Đã Đọc & Hoàn Thành (Mở Tiếp)</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 text-stone-400 animate-spin" />
                  <span>Vui lòng theo dõi thêm ({minTime - timeSpent}s)</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Khối TỰ CHỌN / ĐỌC THÊM
  return (
    <div
      ref={blockRef}
      id={`study-block-${block.id || bIdx}`}
      className="relative rounded-2xl border border-stone-200/95 border-l-4 border-l-sky-500/80 bg-white p-5 sm:p-7 shadow-sm my-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200/80 text-sky-900 text-[11px] font-semibold">
          <BookOpen className="w-3.5 h-3.5 text-sky-700" />
          <span>Nội dung tự chọn / Đọc thêm</span>
        </span>
      </div>
      {children}
    </div>
  );
}

/* ============================================================================
   2. TRANG CHÍNH LANDING PAGE TÍCH HỢP GOOGLE SITES IN-PLACE EDITING
   ============================================================================ */
export default function LandingPage() {
  const {
    siteData,
    isLiveEditMode,
    setIsLiveEditMode,
    addCustomBlock,
    moveCustomBlock,
    updateCustomBlock,
    deleteCustomBlock,
    addReform,
    deleteReform,
    addStudentLog,
    fetchStudentLogs,
    fetchSiteDataFromSupabase,
    subscribeToSiteDataSync,
    activeMainTabId,
    setActiveMainTabId,
    studentProgress,
    markBlockCompleted,
    resetStudentProgress,
    bypassLockMode,
    toggleBypassLockMode
  } = useAppStore();

  const { currentUser, fetchUsersFromSupabase } = useAuthStore();

  const [activeView, setActiveView] = useState("landing"); // 'landing' | 'teacher-dashboard'
  const [dashboardInitialTab, setDashboardInitialTab] = useState("cms");
  const [activeSection, setActiveSection] = useState("sec-banner");
  const [selectedReform, setSelectedReform] = useState(null);
  const [previewResourceItem, setPreviewResourceItem] = useState(null);
  const [submittedSurveyBlocks, setSubmittedSurveyBlocks] = useState({});

  // State cho In-Place Real-Time Component Editor
  const [editorTarget, setEditorTarget] = useState(null); // { type: 'brand'|'banner'|'intro'|'reform'|'block', id?: string }
  const [showAddBlockModal, setShowAddBlockModal] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState("notice");

  // State cho khảo sát học sinh ở từng cuộc cải cách
  const [confidence, setConfidence] = useState("medium");
  const [interestNote, setInterestNote] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  // State cho Auth Modal (Đăng nhập & Đăng ký)
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalTab, setAuthModalTab] = useState("login");
  const [authNoticeMessage, setAuthNoticeMessage] = useState("");

  // BẢO VỆ ĐIỀU HƯỚNG: Khi chưa đăng nhập, chỉ được xem Trang chủ ("home")
  useEffect(() => {
    if (!currentUser && activeMainTabId && activeMainTabId !== "home") {
      setActiveMainTabId("home");
    }
  }, [currentUser, activeMainTabId, setActiveMainTabId]);

  // Điều hướng an toàn giữa các tab/chuyên đề
  const handleNavigateTab = (tabId, tabTitle = "") => {
    if (!tabId || tabId === "home") {
      setActiveMainTabId("home");
      scrollToId("sec-banner");
      return;
    }

    // Nếu chưa đăng nhập: Chặn vào trang khác và mở modal đăng nhập
    if (!currentUser) {
      setAuthNoticeMessage(`Vui lòng đăng nhập tài khoản Học sinh hoặc Giáo viên để xem chuyên đề "${tabTitle || 'bài học'}"!`);
      setAuthModalTab("login");
      setShowAuthModal(true);
      return;
    }

    setActiveMainTabId(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // State cho Accordion FAQ & thông báo phiên bản mới
  const [expandedFaqIndex, setExpandedFaqIndex] = useState(0);
  const [hasNewVersion, setHasNewVersion] = useState(false);

  // Tự động kéo học liệu & phản hồi mới nhất từ Supabase Cloud + lắng nghe realtime đa thiết bị
  useEffect(() => {
    fetchSiteDataFromSupabase();
    fetchStudentLogs();
    if (fetchUsersFromSupabase) {
      fetchUsersFromSupabase();
    }
    const unsubscribeSync = typeof subscribeToSiteDataSync === "function" ? subscribeToSiteDataSync() : () => {};

    initVersionTracker();
    const runVersionCheck = async () => {
      const outdated = await checkHasNewAppVersion();
      if (outdated) setHasNewVersion(true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        runVersionCheck();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    const versionTimer = setInterval(runVersionCheck, 180000);

    return () => {
      unsubscribeSync();
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(versionTimer);
    };
  }, []);

  // Theo dõi vị trí cuộn trang để làm sáng nút điều hướng bên phải
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 250;
      const sec1 = document.getElementById("sec-banner")?.offsetTop || 0;
      const sec2 = document.getElementById("sec-intro")?.offsetTop || 500;
      const sec3 = document.getElementById("sec-reforms")?.offsetTop || 1000;
      const sec4 = document.getElementById("sec-custom-blocks")?.offsetTop || 1500;

      if (scrollPos >= sec4) setActiveSection("sec-custom-blocks");
      else if (scrollPos >= sec3) setActiveSection("sec-reforms");
      else if (scrollPos >= sec2) setActiveSection("sec-intro");
      else setActiveSection("sec-banner");
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToId = (id) => {
    let el = document.getElementById(id);
    if (!el && id === "sec-intro") {
      el = document.getElementById("sec-reforms") || document.getElementById("sec-custom-blocks");
    }
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // Mở Dashboard với tab cụ thể (Chỉ dành cho Giáo viên & Quản trị viên)
  const handleOpenDashboardTab = (tab) => {
    if (!currentUser || (currentUser.role !== "teacher" && currentUser.role !== "admin")) {
      setAuthNoticeMessage("Trang quản trị CMS & Dashboard chỉ dành cho Giáo viên và Ban Quản Trị!");
      setAuthModalTab("login");
      setShowAuthModal(true);
      return;
    }
    setDashboardInitialTab(tab);
    setActiveView("teacher-dashboard");
  };

  // Xử lý tạo Block mới trong Live Editor
  const handleCreateBlock = () => {
    const timestamp = Date.now();
    let block = {
      id: `block-${selectedBlockType}-${timestamp}`,
      type: selectedBlockType,
      visible: true
    };

    if (selectedBlockType === "notice") {
      block = {
        ...block,
        title: "Thông báo mới từ Giáo viên",
        badge: "Dặn dò",
        content: "Nhập nội dung dặn dò học sinh tại đây...",
        style: "amber",
        icon: "bell"
      };
    } else if (selectedBlockType === "quote") {
      block = {
        ...block,
        quote: "Hiền tài là nguyên khí của quốc gia, nguyên khí thịnh thì thế nước mạnh...",
        author: "Thân Nhân Trung - Văn bia Quốc Tử Giám",
        style: "traditional"
      };
    } else if (selectedBlockType === "video") {
      block = {
        ...block,
        title: "Tư liệu Video Phim Lịch sử",
        subtitle: "Xem để củng cố kiến thức",
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        description: "Mô tả ngắn gọn về tư liệu video này..."
      };
    } else if (selectedBlockType === "faq") {
      block = {
        ...block,
        title: "Góc Tư Duy & Câu Hỏi Gợi Mở",
        subtitle: "Thảo luận nhóm",
        items: [
          { q: "Câu hỏi thảo luận 1?", a: "Gợi ý trả lời cho học sinh..." },
          { q: "Câu hỏi thảo luận 2?", a: "Gợi ý trả lời cho học sinh..." }
        ]
      };
    } else if (selectedBlockType === "resources") {
      block = {
        ...block,
        title: "Kho Học Liệu & Tư Liệu Mở Rộng",
        subtitle: "Tải về hoặc đọc trực tuyến",
        links: [
          { name: "Tài liệu chuyên đề PDF", type: "PDF", url: "#", tag: "Mới" },
          { name: "Bản đồ lịch sử số hóa", type: "Bản đồ số", url: "#", tag: "Tư liệu" }
        ]
      };
    }

    addCustomBlock(block);
    setShowAddBlockModal(false);
    // Mở ngay modal chỉnh sửa block vừa tạo để người dùng nhập nội dung
    setEditorTarget({ type: "block", id: block.id });
  };

  // Xử lý khi Học sinh gửi phản hồi/câu hỏi ở chuyên đề
  const handlePreLessonSubmit = async (e) => {
    e.preventDefault();
    if (!interestNote.trim()) return;

    const statusMap = {
      high: "Đã nắm ý chính",
      medium: "Còn mơ hồ",
      low: "Cần giảng lại",
    };

    await addStudentLog({
      studentName: currentUser ? currentUser.name : "Học sinh (Khách vãng lai)",
      className: currentUser?.className || "11A1",
      reformId: selectedReform.id,
      reformTitle: selectedReform.title,
      timeSpent: "03 phút 20s",
      status: statusMap[confidence],
      confidence: confidence,
      question: interestNote.trim(),
    });

    setSubmittedNote(true);
  };

  // Màu thanh Header theo cấu hình CMS
  const getHeaderBg = () => {
    switch (siteData.headerTheme) {
      case "navy":
        return "bg-[#0F2942]";
      case "gold":
        return "bg-[#8B6508]";
      case "dark":
        return "bg-[#1E293B]";
      case "crimson":
      default:
        return "bg-[#8B1A1A]";
    }
  };

  // Nếu chuyển sang Dashboard toàn trang (Analytics / User Directory / Full CMS)
  if (activeView === "teacher-dashboard") {
    if (!currentUser || (currentUser.role !== "teacher" && currentUser.role !== "admin")) {
      setActiveView("landing");
      return null;
    }
    return (
      <TeacherDashboard
        initialTab={dashboardInitialTab}
        onExitToSite={() => setActiveView("landing")}
      />
    );
  }

  const isStaff = currentUser?.role === "teacher" || currentUser?.role === "admin";

  return (
    <div
      className={`min-h-screen text-[#0F2942] flex flex-col font-sans relative transition-colors duration-300 ${
        isLiveEditMode ? "ring-4 ring-amber-400 ring-inset" : ""
      }`}
      style={{ backgroundColor: siteData.pageBgColor || "#F7F3E8" }}
    >
      {/* Nền hoa văn mờ nhạt chuẩn phong cách học liệu lịch sử */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.035] z-0"
        style={{
          backgroundImage: `radial-gradient(${siteData.headingColor || "#8B1A1A"} 1px, transparent 1px)`,
          backgroundSize: "28px 28px"
        }}
      />
      
      {/* ================= 1. THANH HEADER GOOGLE SITES CHUẨN ================= */}
      <header className={`sticky top-0 z-40 ${getHeaderBg()} bg-opacity-95 backdrop-blur-md text-white shadow-lg border-b border-white/10 transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* Góc trái: Logo + Tên Dự Án */}
          <div className="flex items-center gap-2 sm:gap-3 group">
            <div
              onClick={() => {
                setActiveView("landing");
                scrollToId("sec-banner");
              }}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-10 h-10 bg-white p-1 rounded-xl shadow-md ring-2 ring-amber-300/40 group-hover:ring-amber-300 group-hover:scale-105 transition-all duration-300 flex items-center justify-center overflow-hidden">
                <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-base sm:text-xl font-bold tracking-wide text-white block leading-tight">
                  {siteData.projectTitle}
                </span>
                <span className="text-[11px] text-amber-200/90 font-sans block hidden md:block">
                  {siteData.headerSubtitle || "Không Gian Học Liệu Số Lịch Sử 11"}
                </span>
              </div>
            </div>

            {/* Nút sửa nhanh Brand khi đang ở chế độ Live Edit */}
            {isLiveEditMode && (
              <button
                onClick={() => setEditorTarget({ type: "brand" })}
                className="ml-1 p-1.5 rounded-lg bg-amber-400 text-[#0F2942] hover:bg-amber-300 transition shadow text-xs font-bold flex items-center gap-1"
                title="Sửa tên dự án, logo và màu header"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden xl:inline text-[11px]">Sửa Logo</span>
              </button>
            )}
          </div>

          {/* Góc phải: Menu Trang chủ | Cải Cách + User Avatar Menu */}
          <div className="flex items-center gap-3 sm:gap-4">
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2 text-xs font-bold uppercase tracking-wider">
              {(siteData.mainTabs || DEFAULT_MAIN_TABS)
                .filter((tab) => isLiveEditMode || tab.visible !== false)
                .map((tab) => {
                  const isActive = (activeMainTabId || "home") === tab.id;
                  let TabIcon = Home;
                  if (tab.icon === "crown") TabIcon = Crown;
                  else if (tab.icon === "scroll") TabIcon = Scroll;
                  else if (tab.icon === "landmark") TabIcon = Landmark;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleNavigateTab(tab.id, tab.title)}
                      className={`px-3.5 py-1.5 rounded-xl transition-all duration-200 active:scale-95 whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? "bg-amber-400 text-[#0F2942] font-black shadow-md ring-2 ring-amber-300/60 scale-[1.02]"
                          : "text-white/85 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <TabIcon className="w-3.5 h-3.5" />
                      <span>{stripRichHtml(tab.title)}</span>
                      {!currentUser && tab.id !== "home" && (
                        <Lock className="w-3 h-3 text-amber-300/90 shrink-0" title="Yêu cầu đăng nhập để xem nội dung" />
                      )}
                      {tab.visible === false && (
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400" title="Đang ẩn với học sinh" />
                      )}
                    </button>
                  );
                })}
            </nav>

            {/* Quick Switch Chế độ Sửa (Google Sites Live Edit) trên Header cho Giáo viên & Admin */}
            {isStaff && (
              <button
                onClick={() => setIsLiveEditMode(!isLiveEditMode)}
                className={`hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition shadow-sm ${
                  isLiveEditMode
                    ? "bg-amber-400 text-[#0F2942] hover:bg-amber-300 ring-2 ring-amber-300"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                }`}
                title={isLiveEditMode ? "Đang bật chế độ chỉnh sửa" : "Bật chế độ chỉnh sửa trực tiếp"}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isLiveEditMode ? "Đang Sửa" : "Sửa Trang"}</span>
              </button>
            )}

            {/* Avatar User Tinh Gọn - Giải quyết triệt để lỗi tên dài làm dồn chữ banner */}
            <UserAvatarMenu
              onOpenAuth={(tab) => {
                setAuthNoticeMessage("");
                setAuthModalTab(tab);
                setShowAuthModal(true);
              }}
              onOpenDashboardTab={handleOpenDashboardTab}
            />
          </div>
        </div>
        {/* Viền sáng ánh kim tinh tế */}
        <div className="h-[2px] bg-gradient-to-r from-amber-500/20 via-amber-300/80 to-amber-500/20" />

        {/* Thanh chuyển Tab trên thiết bị di động */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2 bg-black/30 border-b border-white/10 scrollbar-none">
          {(siteData.mainTabs || DEFAULT_MAIN_TABS)
            .filter((tab) => isLiveEditMode || tab.visible !== false)
            .map((tab) => {
              const isActive = (activeMainTabId || "home") === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleNavigateTab(tab.id, tab.title)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 active:scale-95 flex items-center gap-1 cursor-pointer ${
                    isActive
                      ? "bg-amber-400 text-[#0F2942] font-black shadow-sm scale-[1.02]"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <span>{stripRichHtml(tab.title)}</span>
                  {!currentUser && tab.id !== "home" && (
                    <Lock className="w-2.5 h-2.5 text-amber-300/90 shrink-0" />
                  )}
                </button>
              );
            })}
        </div>
      </header>

      {/* ================= 2. FLOATING NAVIGATION CHẤM TRÒN ================= */}
      {(!activeMainTabId || activeMainTabId === "home") && (
        <div className="fixed right-5 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col gap-3 bg-white/90 backdrop-blur-md p-2.5 rounded-full shadow-2xl border border-stone-300">
          {(siteData.tabsConfig || DEFAULT_TABS_CONFIG)
            .filter((dot) => dot.id !== "brand" && (isLiveEditMode || dot.visible !== false))
            .map((dot) => {
              const secTargetId = dot.sectionId || `sec-${dot.id}`;
              return (
                <button
                  key={dot.id}
                  onClick={() => scrollToId(secTargetId)}
                  title={dot.label}
                  className={`w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                    activeSection === secTargetId
                      ? "bg-[#8B1A1A] scale-125 ring-4 ring-[#8B1A1A]/30 shadow-md"
                      : "bg-stone-300 hover:bg-[#0F2942] hover:scale-110"
                  }`}
                />
              );
            })}
        </div>
      )}

      {/* ================= 3. RENDER DYNAMIC CÁC PHÂN MỤC THEO THỨ TỰ TABS_CONFIG CỦA TAB HOME ================= */}
      {(!activeMainTabId || activeMainTabId === "home") && (
        <div key="page-home" className="animate-page-enter">
          {(siteData.tabsConfig || DEFAULT_TABS_CONFIG).map((tab) => {
        // Tab "brand" (1. Tiêu Đề & Logo) chính là thanh Header màu đỏ cố định ở trên cùng, không render thành phân mục nội dung bên dưới
        if (tab.id === "brand") return null;

        // Nếu tab đang ẩn và không ở chế độ Live Edit thì không render
        if (tab.visible === false && !isLiveEditMode) return null;
        const isTabHiddenForStudents = tab.visible === false;

        // ================= PHÂN MỤC: HERO BANNER =================
        if (tab.id === "banner") {
          if (siteData.showHeroBanner === false && !isLiveEditMode) return null;

          return (
            <div key={tab.id} className="relative group/sec">
              {/* Cảnh báo tab đang ẩn khi ở Live Edit */}
              {isLiveEditMode && isTabHiddenForStudents && (
                <div className="bg-amber-500/90 text-stone-950 text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-sm">
                  <span>⚠️ Phân mục "Ảnh Bìa Hero Banner" đang bị ẩn với học sinh theo cấu hình Quản Lý Tab</span>
                </div>
              )}

              <section
                id="sec-banner"
                className="relative w-full bg-[#EFE9DB] border-b border-stone-300 group overflow-hidden"
              >
                {/* Nút sửa Banner khi ở chế độ Live Edit */}
                {isLiveEditMode && (
                  <div className="absolute top-4 right-4 z-20">
                    <button
                      onClick={() => setEditorTarget({ type: "banner" })}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa Ảnh Bìa & Nút Bấm</span>
                    </button>
                  </div>
                )}

                <div className="max-w-7xl mx-auto relative">
                  <img
                    src={siteData.heroBannerUrl}
                    alt="Một số cuộc cải cách lớn trong lịch sử Việt Nam (trước năm 1858)"
                    className="w-full h-auto max-h-[560px] object-cover block mx-auto select-none animate-hero-reveal"
                    style={{ objectPosition: siteData.heroBannerObjectPosition || "center" }}
                    onError={(e) => {
                      e.target.src = "/images/banner-bia.jpg";
                    }}
                  />
                  {/* Lớp gradient bóng mờ tinh tế mép dưới banner */}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
                </div>

                {/* Nút kêu gọi cuộn xuống khám phá không gian học liệu */}
                <div className="flex flex-col items-center justify-center -mt-6 pb-6 relative z-10 px-4">
                  <button
                    onClick={() => scrollToId("sec-intro")}
                    className="group/cta flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-gradient-to-r from-[#8B1A1A] via-[#9e1f1f] to-[#8B1A1A] hover:from-[#a01c1c] hover:to-[#6e1414] text-white text-xs font-montserrat font-bold uppercase tracking-wider shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 ring-4 ring-amber-400/40"
                  >
                    <span>{siteData.heroCtaText || "Khám phá Không gian Học liệu"}</span>
                    <ChevronDown className="w-4 h-4 animate-bounce text-amber-200" />
                  </button>
                </div>
              </section>
            </div>
          );
        }

        // ================= PHÂN MỤC: KHỐI GIỚI THIỆU & LOGO =================
        if (tab.id === "intro") {
          if (siteData.showIntroSection === false && !isLiveEditMode) return null;

          return (
            <div key={tab.id} className="relative group/sec">
              {/* Cảnh báo tab đang ẩn khi ở Live Edit */}
              {isLiveEditMode && isTabHiddenForStudents && (
                <div className="bg-amber-500/90 text-stone-950 text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-sm">
                  <span>⚠️ Phân mục "Khối Giới Thiệu & Chữ" đang bị ẩn với học sinh theo cấu hình Quản Lý Tab</span>
                </div>
              )}

              <RevealSection
                id="sec-intro"
                className="relative py-16 md:py-24 px-4 sm:px-8 border-b border-stone-300/80 group transition-colors duration-300"
              >
                {/* Nút sửa Intro khi ở chế độ Live Edit */}
                {isLiveEditMode && (
                  <div className="absolute top-4 right-4 z-20">
                    <button
                      onClick={() => setEditorTarget({ type: "intro" })}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-xs font-bold flex items-center gap-1.5 shadow-md transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa Tiêu Đề, Chữ & Màu Sắc</span>
                    </button>
                  </div>
                )}

                <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-14 items-center">
                  
                  {/* Cột Trái: Logo Đại Việt Duy Tân với hiệu ứng viền ánh kim hoàng gia */}
                  <div className="md:col-span-5 flex justify-center">
                    <div className="w-64 h-64 sm:w-80 sm:h-80 bg-white p-4 shadow-2xl rounded-3xl flex items-center justify-center transform hover:scale-[1.03] transition-all duration-500 border border-stone-200/90 ring-8 ring-amber-400/20 hover:ring-amber-400/50">
                      <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
                    </div>
                  </div>

                  {/* Cột Phải: Tiêu đề & Đoạn văn với Typography linh hoạt */}
                  <div className="md:col-span-7 flex flex-col justify-center">
                    
                    {/* Họa tiết gạch ngang đôi với hoa văn kim cương trung tâm */}
                    <div className="relative py-4 mb-6 text-center">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <span className="h-[2px] w-12 sm:w-24 bg-gradient-to-r from-transparent via-[#8B1A1A] to-[#8B1A1A]" />
                        <span className="w-2.5 h-2.5 rotate-45 bg-[#8B1A1A] shadow-sm" />
                        <span className="h-[2px] w-12 sm:w-24 bg-gradient-to-l from-transparent via-[#8B1A1A] to-[#8B1A1A]" />
                      </div>

                      <h1
                        className="tracking-wide uppercase font-bold leading-snug transition-all duration-300"
                        style={{
                          fontFamily: getFontFamilyCss(siteData.headingFont),
                          fontSize: siteData.headingSize || "28px",
                          color: siteData.headingColor || "#8B1A1A"
                        }}
                      >
                        {siteData.mainHeading}
                      </h1>

                      <div className="flex items-center justify-center gap-2 mt-2">
                        <span className="h-[2px] w-12 sm:w-24 bg-gradient-to-r from-transparent via-[#8B1A1A] to-[#8B1A1A]" />
                        <span className="w-2.5 h-2.5 rotate-45 bg-[#8B1A1A] shadow-sm" />
                        <span className="h-[2px] w-12 sm:w-24 bg-gradient-to-l from-transparent via-[#8B1A1A] to-[#8B1A1A]" />
                      </div>
                    </div>

                    {/* Đoạn Thư Pháp Giới Thiệu Chuyên Đề */}
                    <FormattedText
                      as="div"
                      text={siteData.welcomeDescription}
                      className="leading-[1.75] text-left break-words transition-all duration-300 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] whitespace-pre-line"
                      style={{
                        fontFamily: getFontFamilyCss(siteData.descFont),
                        fontSize: siteData.descSize || "24px",
                        color: siteData.descColor || "#0F2942"
                      }}
                    />

                    {/* Nút cuộn tiếp xuống phần các chuyên đề */}
                    <div className="mt-8 flex justify-center md:justify-start">
                      <button
                        onClick={() => scrollToId("sec-reforms")}
                        className="inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full border-2 border-[#0F2942] text-[#0F2942] hover:bg-[#0F2942] hover:text-white font-montserrat font-bold text-xs uppercase tracking-wider transition-all shadow-sm hover:shadow-lg hover:scale-105"
                      >
                        <span>Khám phá các chuyên đề bên dưới</span>
                        <ChevronDown className="w-4 h-4 animate-bounce" />
                      </button>
                    </div>
                  </div>
                </div>
              </RevealSection>
            </div>
          );
        }

        // ================= PHÂN MỤC: CÁC CUỘC CẢI CÁCH =================
        if (tab.id === "reforms") {
          return (
            <div key={tab.id} className="relative group/sec">
              {/* Cảnh báo tab đang ẩn khi ở Live Edit */}
              {isLiveEditMode && isTabHiddenForStudents && (
                <div className="bg-amber-500/90 text-stone-950 text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-sm">
                  <span>⚠️ Phân mục "3 Cuộc Cải Cách" đang bị ẩn với học sinh theo cấu hình Quản Lý Tab</span>
                </div>
              )}

              <RevealSection
                id="sec-reforms"
                className="max-w-6xl mx-auto px-4 sm:px-8 py-16 md:py-20 w-full"
              >
                <div className="text-center mb-12 relative">
                  <span className="inline-block bg-[#8B1A1A]/10 text-[#8B1A1A] px-3.5 py-1 rounded-full text-xs font-montserrat font-bold uppercase tracking-widest mb-2 border border-[#8B1A1A]/20">
                    Chủ đề 5 • Lịch sử 11
                  </span>
                  <h2 className="font-montserrat font-black text-2xl sm:text-3xl text-[#0F2942] uppercase tracking-tight">
                    Chọn Nhân Vật Lịch Sử Để Bắt Đầu Khám Phá
                  </h2>
                  <div className="w-24 h-1.5 bg-gradient-to-r from-amber-400 via-[#8B1A1A] to-amber-400 mx-auto mt-3 rounded-full shadow-sm" />

                  {/* Nút thêm cải cách nhanh khi ở Live Edit */}
                  {isLiveEditMode && (
                    <div className="mt-4 flex justify-center">
                      <button
                        onClick={() => {
                          const newTitle = prompt("Nhập tên nhân vật / cải cách mới:", "QUANG TRUNG - NGUYỄN HUỆ");
                          if (newTitle) {
                            addReform({
                              id: newTitle.toLowerCase().replace(/[\s\W]+/g, "-"),
                              title: newTitle.toUpperCase(),
                              period: "Thế kỷ XVIII",
                              summary: "Cuộc cải cách quân sự và văn hóa giáo dục chữ Nôm đột phá thời Tây Sơn.",
                              imageUrl: "/images/ho-quy-ly.jpg",
                              isReady: true,
                              sections: []
                            });
                          }
                        }}
                        className="px-4 py-1.5 rounded-full bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold flex items-center gap-1.5 shadow transition"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ Thêm Chuyên Đề Cải Cách Mới</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {siteData.reformsList.map((reform, reformIdx) => (
                    <div
                      key={reform.id}
                      className={`group relative bg-white/95 backdrop-blur-sm rounded-2xl overflow-hidden shadow-lg transition-all duration-500 border border-stone-200 hover:border-amber-400/80 flex flex-col justify-between hover-card-imperial animate-slide-up stagger-${(reformIdx % 6) + 1}`}
                    >
                      {/* Nút sửa Reform khi ở Live Edit Mode */}
                      {isLiveEditMode && (
                        <div className="absolute top-3 left-3 z-20 flex gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditorTarget({ type: "reform", id: reform.id });
                            }}
                            className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-[11px] font-bold flex items-center gap-1 shadow"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Sửa</span>
                          </button>
                          {siteData.reformsList.length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Xóa chuyên đề ${reform.title}?`)) deleteReform(reform.id);
                              }}
                              className="p-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] shadow"
                              title="Xóa chuyên đề này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}

                      {/* DẠNG 1: BANNER KHỔ RỘNG */}
                      {reform.displayMode === "banner" ? (
                        <div
                          onClick={() => handleNavigateTab(reform.id, reform.title)}
                          className="cursor-pointer"
                        >
                          {/* Khung Panorama Banner */}
                          <div className="relative h-44 sm:h-48 overflow-hidden bg-stone-950 border-b-2 border-amber-400/70 group">
                            {reform.mediaType === "video" ? (
                              <iframe
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl, true)}
                                title={reform.title}
                                className="w-full h-full border-0 pointer-events-none"
                                allow="autoplay; encrypted-media"
                              />
                            ) : (
                              <img
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl)}
                                alt={reform.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                                style={{ objectPosition: reform.objectPosition || "center" }}
                                onError={(e) => {
                                  e.target.src = "/images/ho-quy-ly.jpg";
                                }}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />

                            {/* Huy hiệu thời kỳ */}
                            <div className="absolute top-3 right-3 backdrop-blur-md bg-black/75 text-amber-300 text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 font-bold shadow-lg border border-amber-400/40 z-10">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <FormattedText as="span" text={reform.period} />
                            </div>

                            {/* Huy hiệu loại Media */}
                            {reform.mediaType === "video" && (
                              <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow z-10">
                                🎬 Video
                              </span>
                            )}
                            {reform.mediaType === "gif" && (
                              <span className="absolute top-3 left-3 bg-amber-500 text-stone-950 text-[10px] font-bold px-2 py-0.5 rounded shadow z-10">
                                🎞️ GIF
                              </span>
                            )}

                            {/* Slogan / Lời tựa Banner */}
                            <div className="absolute bottom-3 inset-x-4">
                              <p className="text-amber-200 font-serif italic text-xs sm:text-sm drop-shadow line-clamp-1">
                                {reform.overlayText || "Khát vọng canh tân & di sản lịch sử bất hủ"}
                              </p>
                            </div>
                          </div>

                          {/* Nội dung dưới Banner */}
                          <div className="p-6 text-center">
                            <h3
                              className="font-black text-2xl mb-2.5 uppercase tracking-wide group-hover:opacity-90 transition-opacity"
                              style={{
                                fontFamily: getFontFamilyCss(reform.titleFont || siteData.headingFont),
                                color: reform.titleColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText as="span" text={reform.title} />
                            </h3>
                            <FormattedText
                              as="div"
                              text={reform.summary}
                              className="text-sm leading-relaxed line-clamp-3"
                              style={{
                                fontFamily: getFontFamilyCss(reform.summaryFont || reform.descFont || siteData.descFont),
                                color: reform.summaryColor || reform.descColor || "#0F2942"
                              }}
                            />
                          </div>
                        </div>
                      ) : reform.displayMode === "overlay" ? (
                        /* DẠNG 2: KHUNG ẢNH KÈM CHỮ NỔI BẬT (OVERLAY GLASS) */
                        <div
                          onClick={() => handleNavigateTab(reform.id, reform.title)}
                          className="cursor-pointer relative min-h-[380px] sm:min-h-[420px] flex flex-col justify-end p-5 overflow-hidden group"
                        >
                          {/* Nền Media toàn phần */}
                          <div className="absolute inset-0 bg-stone-950">
                            {reform.mediaType === "video" ? (
                              <iframe
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl, true)}
                                title={reform.title}
                                className="w-full h-full border-0 pointer-events-none opacity-80"
                                allow="autoplay; encrypted-media"
                              />
                            ) : (
                              <img
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl)}
                                alt={reform.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out opacity-85"
                                style={{ objectPosition: reform.objectPosition || "center" }}
                                onError={(e) => {
                                  e.target.src = "/images/ho-quy-ly.jpg";
                                }}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/30" />
                          </div>

                          {/* Huy hiệu thời kỳ góc trên */}
                          <div className="absolute top-3 right-3 z-10 backdrop-blur-md bg-black/75 text-amber-300 text-xs px-3 py-1 rounded-full flex items-center gap-1.5 font-bold shadow-lg border border-amber-400/40">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <FormattedText as="span" text={reform.period} />
                          </div>

                          {/* Huy hiệu loại Media */}
                          {reform.mediaType === "video" && (
                            <span className="absolute top-3 left-3 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                              🎬 Video
                            </span>
                          )}
                          {reform.mediaType === "gif" && (
                            <span className="absolute top-3 left-3 z-10 bg-amber-500 text-stone-950 text-[10px] font-bold px-2 py-0.5 rounded shadow">
                              🎞️ GIF
                            </span>
                          )}

                          {/* Hộp kính mờ Glassmorphism nổi bật chứa chữ */}
                          <div className="relative z-10 p-4 sm:p-5 rounded-2xl bg-black/65 backdrop-blur-md border border-white/20 shadow-2xl space-y-2">
                            <h3
                              className="font-black text-xl sm:text-2xl uppercase tracking-wide text-white drop-shadow"
                              style={{
                                fontFamily: getFontFamilyCss(reform.titleFont || siteData.headingFont)
                              }}
                            >
                              <FormattedText as="span" text={reform.title} />
                            </h3>
                            {reform.overlayText && (
                              <p className="text-amber-300 font-serif italic text-xs drop-shadow border-l-2 border-amber-400 pl-2">
                                “<FormattedText as="span" text={reform.overlayText} />”
                              </p>
                            )}
                            <FormattedText
                              as="div"
                              text={reform.summary}
                              className="text-xs sm:text-sm text-stone-200 leading-relaxed line-clamp-2"
                              style={{
                                fontFamily: getFontFamilyCss(reform.summaryFont || reform.descFont || siteData.descFont)
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        /* DẠNG 3: KHUNG CHUẨN (STANDARD) */
                        <div
                          onClick={() => handleNavigateTab(reform.id, reform.title)}
                          className="cursor-pointer"
                        >
                          <div className="relative h-64 overflow-hidden bg-stone-900 group">
                            {reform.mediaType === "video" ? (
                              <iframe
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl, true)}
                                title={reform.title}
                                className="w-full h-full border-0 pointer-events-none"
                                allow="autoplay; encrypted-media"
                              />
                            ) : (
                              <img
                                src={getSafeMediaUrl(reform.imageUrl || reform.mediaUrl)}
                                alt={reform.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                                style={{ objectPosition: reform.objectPosition || "center" }}
                                onError={(e) => {
                                  e.target.src = "/images/ho-quy-ly.jpg";
                                }}
                              />
                            )}
                            {/* Lớp gradient bóng mờ */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                            {/* Huy hiệu thế kỷ / niên đại */}
                            <div className="absolute top-3 right-3 backdrop-blur-md bg-black/70 text-amber-300 text-xs px-3 py-1 rounded-full flex items-center gap-1.5 font-bold shadow-lg border border-amber-400/30 z-10">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <FormattedText as="span" text={reform.period} />
                            </div>

                            {/* Huy hiệu loại Media */}
                            {reform.mediaType === "video" && (
                              <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow z-10">
                                🎬 Video
                              </span>
                            )}
                            {reform.mediaType === "gif" && (
                              <span className="absolute top-3 left-3 bg-amber-500 text-stone-950 text-[10px] font-bold px-2 py-0.5 rounded shadow z-10">
                                🎞️ GIF
                              </span>
                            )}
                          </div>

                          <div className="p-6 text-center">
                            <h3
                              className="font-black text-2xl mb-2.5 uppercase tracking-wide group-hover:opacity-90 transition-opacity"
                              style={{
                                fontFamily: getFontFamilyCss(reform.titleFont || siteData.headingFont),
                                color: reform.titleColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText as="span" text={reform.title} />
                            </h3>
                            <FormattedText
                              as="div"
                              text={reform.summary}
                              className="text-sm leading-relaxed line-clamp-3"
                              style={{
                                fontFamily: getFontFamilyCss(reform.summaryFont || reform.descFont || siteData.descFont),
                                color: reform.summaryColor || reform.descColor || "#0F2942"
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="px-6 pb-6 text-center">
                        <button
                          onClick={() => handleNavigateTab(reform.id, reform.title)}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B1A1A] via-[#9e1f1f] to-[#8B1A1A] group-hover:from-[#9e1f1f] group-hover:to-[#701414] text-white font-montserrat font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {!currentUser ? (
                            <>
                              <Lock className="w-3.5 h-3.5 text-amber-300" />
                              <span>Đăng Nhập Để Vào Học</span>
                            </>
                          ) : (
                            <>
                              <span>Vào Đọc Tư Liệu & Gửi Câu Hỏi</span>
                              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </RevealSection>
            </div>
          );
        }

        // ================= PHÂN MỤC: KHỐI TÙY BIẾN GOOGLE SITES =================
        if (tab.id === "blocks") {
          return (
            <div key={tab.id} className="relative group/sec">
              {/* Cảnh báo tab đang ẩn khi ở Live Edit */}
              {isLiveEditMode && isTabHiddenForStudents && (
                <div className="bg-amber-500/90 text-stone-950 text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-sm">
                  <span>⚠️ Phân mục "Khối Mở Rộng Google Sites" đang bị ẩn với học sinh theo cấu hình Quản Lý Tab</span>
                </div>
              )}

              {siteData.customBlocks && siteData.customBlocks.length > 0 && (
                <RevealSection
                  id="sec-custom-blocks"
                  className="max-w-6xl mx-auto px-4 sm:px-8 py-14 border-t border-stone-300/80 w-full space-y-12"
                >
                  {siteData.customBlocks
                    .filter((block) => isLiveEditMode || block.visible !== false)
                    .map((block, bIdx) => (
                      <div
                        key={block.id}
                        className={`relative transition ${
                          isLiveEditMode
                            ? "p-2 rounded-3xl border-2 border-dashed border-amber-400 bg-amber-50/20"
                            : ""
                        }`}
                      >
                        {/* Floating Action Controls cho từng Block khi đang ở Live Edit */}
                        {isLiveEditMode && (
                          <div className="flex items-center justify-between pb-2 mb-3 border-b border-amber-300/50 bg-amber-100/90 px-4 py-2 rounded-xl text-xs font-bold text-[#0F2942]">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0F2942] text-white text-[11px] flex items-center justify-center">
                                #{bIdx + 1}
                              </span>
                              <span className="uppercase text-[11px] tracking-wide text-amber-900 font-extrabold">
                                {block.type === "notice" && "Khối Thông Báo"}
                                {block.type === "quote" && "Khối Trích Dẫn"}
                                {block.type === "video" && "Khối Video Bài Giảng"}
                                {block.type === "faq" && "Góc Tư Duy & Câu Hỏi Gợi Mở (FAQ)"}
                                {block.type === "resources" && "Kho Học Liệu & Tư Liệu Mở Rộng"}
                              </span>
                              {block.visible === false && (
                                <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                                  Đang ẩn với học sinh
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setEditorTarget({ type: "block", id: block.id })}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm"
                                title="Chỉnh sửa nội dung khối này"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Sửa Nội Dung</span>
                              </button>

                              <button
                                onClick={() => moveCustomBlock(block.id, "up")}
                                disabled={bIdx === 0}
                                className="p-1 rounded bg-white hover:bg-stone-200 disabled:opacity-30 text-stone-700 shadow-sm"
                                title="Di chuyển lên"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => moveCustomBlock(block.id, "down")}
                                disabled={bIdx === siteData.customBlocks.length - 1}
                                className="p-1 rounded bg-white hover:bg-stone-200 disabled:opacity-30 text-stone-700 shadow-sm"
                                title="Di chuyển xuống"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => updateCustomBlock(block.id, { visible: !block.visible })}
                                className={`p-1 rounded bg-white hover:bg-stone-200 shadow-sm ${
                                  block.visible !== false ? "text-green-700" : "text-gray-400"
                                }`}
                                title={block.visible !== false ? "Bấm để ẩn" : "Bấm để hiện"}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  if (confirm("Xóa khối component này?")) deleteCustomBlock(block.id);
                                }}
                                className="p-1 rounded bg-white hover:bg-red-100 text-red-600 shadow-sm"
                                title="Xóa khối"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* 1. Khối Thông Báo & Dặn Dò (Notice Block) */}
                        {block.type === "notice" && (
                          <div className="bg-gradient-to-r from-amber-50/95 via-amber-100/60 to-amber-50/95 border-2 border-amber-300/80 rounded-2xl p-6 shadow-md hover:shadow-lg transition-all flex items-start gap-4 backdrop-blur-sm">
                            <div className="p-3 bg-amber-400 text-stone-950 rounded-2xl flex-shrink-0 shadow-md animate-pulse-slow">
                              <Bell className="w-6 h-6" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-amber-600 text-white shadow-sm">
                                  {block.badge || "Dặn Dò"}
                                </span>
                                <h3 className="font-montserrat font-bold text-base text-amber-950">
                                  <FormattedText as="span" text={block.title} />
                                </h3>
                              </div>
                              <FormattedText
                                as="div"
                                text={block.content}
                                className="text-sm text-amber-900 leading-relaxed font-medium whitespace-pre-line"
                              />
                            </div>
                          </div>
                        )}

                        {/* 2. Khối Trích Dẫn Lịch Sử (Quote Block) */}
                        {block.type === "quote" && (
                          <div className="relative bg-white/95 backdrop-blur-sm rounded-2xl p-8 sm:p-10 shadow-lg hover:shadow-xl border border-stone-200/90 text-center max-w-4xl mx-auto transition-all">
                            <Quote className="w-10 h-10 text-amber-500 mx-auto mb-3 opacity-60" />
                            <FormattedText
                              as="div"
                              text={block.quote}
                              className="font-serif italic text-xl sm:text-2xl text-[#0F2942] leading-relaxed whitespace-pre-line"
                            />
                            <div className="w-20 h-1 bg-gradient-to-r from-transparent via-[#8B1A1A] to-transparent mx-auto my-4" />
                            <span className="text-xs font-bold uppercase tracking-widest text-gray-500 block">
                              {block.author}
                            </span>
                          </div>
                        )}

                        {/* 3. Khối Video Bài Giảng (Video Embed) */}
                        {block.type === "video" && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90">
                            <div className="text-center mb-6">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A]">
                                {block.subtitle || "Tư liệu bổ trợ đa phương tiện"}
                              </span>
                              <h3 className="font-montserrat font-black text-xl sm:text-2xl text-[#0F2942] uppercase mt-1">
                                <FormattedText as="span" text={block.title} />
                              </h3>
                              <FormattedText
                                as="p"
                                text={block.description}
                                className="text-sm text-gray-600 max-w-2xl mx-auto mt-2 leading-relaxed"
                              />
                            </div>

                            <div className="aspect-video w-full max-w-4xl mx-auto rounded-2xl overflow-hidden shadow-2xl border-2 border-stone-300 bg-stone-900">
                              <iframe
                                src={block.videoUrl}
                                title={block.title}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          </div>
                        )}

                        {/* 4. Khối Hỏi Đáp Thảo Luận (FAQ / Q&A Accordion) */}
                        {block.type === "faq" && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90">
                            <div className="text-center mb-6">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A]">
                                {block.subtitle || "Góc thảo luận lớp học"}
                              </span>
                              <h3 className="font-montserrat font-black text-xl sm:text-2xl text-[#0F2942] uppercase mt-1">
                                <FormattedText as="span" text={block.title} />
                              </h3>
                            </div>

                            <div className="space-y-3 max-w-4xl mx-auto">
                              {(block.items || []).map((item, idx) => (
                                <div
                                  key={idx}
                                  className={`border rounded-2xl overflow-hidden transition-all shadow-sm ${
                                    expandedFaqIndex === idx
                                      ? "border-amber-400 border-l-4 border-l-[#8B1A1A] bg-stone-50/50"
                                      : "border-stone-200 hover:border-amber-300 bg-stone-50/30"
                                  }`}
                                >
                                  <button
                                    onClick={() =>
                                      setExpandedFaqIndex(expandedFaqIndex === idx ? null : idx)
                                    }
                                    className="w-full text-left px-5 py-4 flex items-center justify-between font-bold text-sm text-[#0F2942]"
                                  >
                                    <FormattedText as="span" text={item.q} />
                                    {expandedFaqIndex === idx ? (
                                      <ChevronUp className="w-4 h-4 text-[#8B1A1A] flex-shrink-0 transition-transform" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0 transition-transform" />
                                    )}
                                  </button>
                                  {expandedFaqIndex === idx && (
                                    <div className="px-5 py-4 bg-white text-xs sm:text-sm text-gray-700 leading-relaxed border-t border-stone-200">
                                      <FormattedText as="div" text={item.a} />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. Khối Kho Tài Liệu Tải Về (Resources / Downloads) */}
                        {block.type === "resources" && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90">
                            <div className="text-center mb-6">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A]">
                                {block.subtitle || "Tài nguyên học tập"}
                              </span>
                              <h3 className="font-montserrat font-black text-xl sm:text-2xl text-[#0F2942] uppercase mt-1">
                                <FormattedText as="span" text={block.title} />
                              </h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
                              {(block.links || []).map((link, idx) => (
                                <div
                                  key={idx}
                                  className="p-5 rounded-2xl border border-stone-200/90 bg-white hover:bg-amber-50/40 hover:border-amber-400 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group/res"
                                >
                                  <div>
                                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 shadow-sm">
                                      {link.tag || link.type}
                                    </span>
                                    <h4 className="font-bold text-xs text-[#0F2942] mt-2.5 mb-1 group-hover/res:text-[#8B1A1A] transition-colors">
                                      {link.name}
                                    </h4>
                                  </div>
                                  <a
                                    href={link.url}
                                    onClick={(e) => {
                                      if (link.url === "#") {
                                        e.preventDefault();
                                        alert("Tài liệu đang được đồng bộ từ thư viện số hóa!");
                                      }
                                    }}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8B1A1A] hover:underline mt-4 self-start"
                                  >
                                    <span>Xem tài liệu</span>
                                    <ExternalLink className="w-3.5 h-3.5 group-hover/res:translate-x-0.5 transition-transform" />
                                  </a>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </RevealSection>
              )}
            </div>
          );
        }

        // ================= PHÂN MỤC: CÁC TAB TỰ TẠO (CUSTOM TABS) =================
        return (
          <div key={tab.id} className="relative group/sec">
            {isLiveEditMode && isTabHiddenForStudents && (
              <div className="bg-amber-500/90 text-stone-950 text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-sm">
                <span>⚠️ Phân mục "{tab.label}" đang bị ẩn với học sinh theo cấu hình Quản Lý Tab</span>
              </div>
            )}
            <RevealSection
              id={tab.sectionId || `sec-${tab.id}`}
              className="max-w-6xl mx-auto px-4 sm:px-8 py-14 border-t border-stone-300/80 w-full"
            >
              <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-8 border border-stone-200 shadow-xl text-center">
                <h3 className="font-montserrat font-bold text-xl text-[#0F2942] uppercase">{tab.label}</h3>
                <p className="text-sm text-gray-500 mt-2">Phân mục bổ sung được cấu hình trong Trình Quản Lý Tab.</p>
              </div>
            </RevealSection>
          </div>
        );
      })}
        </div>
      )}

      {/* ================= 4. RENDER GIAO DIỆN TAB CHUYÊN ĐỀ RIÊNG BIỆT (HỒ QUÝ LY, LÊ THÁNH TÔNG, MINH MẠNG...) ================= */}
      {activeMainTabId && activeMainTabId !== "home" && (() => {
        const allMainTabs = siteData?.mainTabs || DEFAULT_MAIN_TABS;
        const currentTab = (allMainTabs || []).find((t) => t && t.id === activeMainTabId) || allMainTabs[1] || allMainTabs[0] || {
          id: activeMainTabId,
          title: "Chuyên Đề Lịch Sử",
          icon: "crown",
          visible: true
        };
        const currentReform = (siteData?.reformsList || []).find(
          (r) => r && (r.id === currentTab?.reformId || r.id === currentTab?.id)
        ) || (siteData?.reformsList && siteData?.reformsList[0]) || {
          id: currentTab?.id || "ho-quy-ly",
          title: currentTab?.title || "Chuyên Đề Lịch Sử",
          period: "Thế kỷ ...",
          summary: currentTab?.subtitle || "",
          imageUrl: "/images/ho-quy-ly.jpg",
          isReady: true,
          tag: "",
          sections: [
            { id: "context", title: "Bối cảnh lịch sử", content: "", blocks: [] },
            { id: "content", title: "Nội dung cải cách", content: "", blocks: [] },
            { id: "significance", title: "Ý nghĩa & Di sản", content: "", blocks: [] },
            { id: "resources", title: "Tư liệu & Khảo sát", content: "", blocks: [] }
          ]
        };

        // BẢO VỆ CHUYÊN ĐỀ: Nếu chưa đăng nhập, hiển thị màn hình Khóa truy cập
        if (!currentUser) {
          return (
            <div className="flex-1 w-full py-16 px-4 flex flex-col items-center justify-center min-h-[65vh] bg-stone-100/80 animate-fade-in">
              <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200 shadow-xl text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#8B1A1A] via-amber-400 to-[#8B1A1A]" />

                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4 shadow-xs">
                  <Lock className="w-8 h-8" />
                </div>

                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200 mb-3">
                  Nội Dung Yêu Cầu Đăng Nhập
                </span>

                <h3 className="font-montserrat font-black text-xl uppercase text-[#8B1A1A] mb-2">
                  {currentTab?.title || "Chuyên Đề Lịch Sử"}
                </h3>

                <p className="text-xs text-stone-600 leading-relaxed mb-6">
                  Toàn bộ tài liệu chuyên sâu, video bài giảng, hình ảnh phục dựng và hệ thống bài tập chỉ dành cho Học sinh & Giáo viên đã đăng nhập hệ thống.
                </p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => {
                      setAuthNoticeMessage(`Vui lòng đăng nhập để mở khóa chuyên đề "${currentTab?.title || 'bài học'}"!`);
                      setAuthModalTab("login");
                      setShowAuthModal(true);
                    }}
                    className="w-full py-3 rounded-xl bg-[#8B1A1A] hover:bg-[#6e1414] text-white font-montserrat font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-amber-300" />
                    <span>Đăng Nhập Mở Khóa Bài Học</span>
                  </button>

                  <button
                    onClick={() => {
                      setAuthNoticeMessage(`Đăng ký tài khoản mới để tham gia lớp học chuyên đề "${currentTab?.title || 'Lịch sử'}"!`);
                      setAuthModalTab("register");
                      setShowAuthModal(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs transition cursor-pointer"
                  >
                    Chưa có tài khoản? Đăng ký ngay
                  </button>

                  <button
                    onClick={() => {
                      setActiveMainTabId("home");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="w-full py-2 text-stone-500 hover:text-stone-800 text-xs font-semibold transition cursor-pointer"
                  >
                    ← Quay Về Trang Chủ
                  </button>
                </div>
              </div>
            </div>
          );
        }

        // Quản lý tiến trình học tập bắt buộc của học sinh cho cuộc cải cách này
        const studentKey = currentUser?.id || currentUser?.username || currentUser?.email || "guest_student";
        const studentBlocksProgress = (studentProgress && studentProgress[studentKey]) || {};

        const tabTypo = currentTab?.typography || {
          headingFont: "montserrat",
          headingSize: "32px",
          headingColor: "#8B1A1A",
          descFont: "sans",
          descSize: "18px",
          descColor: "#1E293B",
          pageBgColor: "#FAF7EE"
        };

        const sections = (currentTab?.sectionsConfig || [
          { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
          { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
          { id: "content", label: "3. Nội Dung Cải Cách", visible: true },
          { id: "significance", label: "4. Ý Nghĩa & Di Sản", visible: true },
          { id: "resources", label: "5. Tư Liệu & Khảo Sát", visible: true }
        ]).filter(Boolean);

        // Xây dựng danh sách khối theo đúng thứ tự các phân mục đang hiển thị
        const allReformSections = (currentReform?.sections || []).filter(Boolean);
        const sectionFallbackIdx = { context: 0, content: 1, significance: 2, resources: 3 };
        const orderedBlocks = [];
        sections
          .filter((s) => s && s.id !== "overview" && s.visible !== false)
          .forEach((secCfg) => {
            const secObj =
              allReformSections.find((s) => s.id === secCfg.id) ||
              allReformSections[sectionFallbackIdx[secCfg.id]];
            if (!secObj) return;
            (secObj.blocks || []).forEach((b, idx) => {
              if (!b) return;
              const effectiveId = b.id || `${secCfg.id}-b-${idx}`;
              orderedBlocks.push({
                ...b,
                effectiveId,
                _raw: b,
                sectionId: secObj.id || secCfg.id,
                sectionTitle: secObj.title || secCfg.label || ""
              });
            });
          });

        const requiredBlocks = orderedBlocks.filter((b) => b && b.isRequired);
        const completedRequiredBlocks = requiredBlocks.filter(
          (b) => b?.effectiveId && studentBlocksProgress[b.effectiveId]?.completed
        );
        const totalRequiredCount = requiredBlocks.length;
        const completedRequiredCount = completedRequiredBlocks.length;
        const progressPercent = totalRequiredCount > 0 ? Math.round((completedRequiredCount / totalRequiredCount) * 100) : 100;

        const renderDynamicBlock = (block, bIdx, tabTypo, secObj) => {
          if (!block) return null;

          const effectiveBlockId = block.id || `${secObj?.id || "sec"}-b-${bIdx}`;
          const blockIndexInTopic = orderedBlocks.findIndex(
            (item) => item._raw === block || item.effectiveId === effectiveBlockId
          );
          let isLocked = false;
          let blockingBlock = null;

          // Chỉ khóa các khối Bắt buộc (isRequired) khi có khối bắt buộc phía trước chưa hoàn thành; khối Tự chọn luôn mở
          if (block.isRequired && !(isStaff && bypassLockMode) && blockIndexInTopic !== -1) {
            for (let i = 0; i < blockIndexInTopic; i++) {
              const prev = orderedBlocks[i];
              if (prev?.isRequired && !studentBlocksProgress[prev.effectiveId]?.completed) {
                isLocked = true;
                blockingBlock = prev;
                break;
              }
            }
          }

          const isCompleted = !!(effectiveBlockId && studentBlocksProgress[effectiveBlockId]?.completed);
          const completedData = (effectiveBlockId && studentBlocksProgress[effectiveBlockId]) || null;

          const renderInnerContent = () => {

          if (block.type === "text") {
            const isHighlight = block.style === "highlight";
            const isQuote = block.style === "quote";
            return (
              <div
                key={block.id || bIdx}
                className={`space-y-2 transition-all ${
                  isHighlight
                    ? "p-5 sm:p-6 rounded-2xl bg-amber-50/70 border-l-4 border-amber-500 shadow-sm"
                    : isQuote
                    ? "p-5 sm:p-6 rounded-2xl bg-stone-100/80 border-l-4 border-[#8B1A1A] italic"
                    : ""
                }`}
              >
                {block.title && (
                  <h3
                    className="font-bold text-base sm:text-lg uppercase tracking-wide"
                    style={{
                      fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                      ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                      color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                    }}
                  >
                    <FormattedText as="span" text={block.title} />
                  </h3>
                )}
                <FormattedText
                  as="div"
                  text={block.content}
                  className="text-sm sm:text-base leading-relaxed text-stone-800 text-left break-words whitespace-pre-line"
                  style={{
                    fontFamily: getFontFamilyCss(block.descFont || block.fontFamily || tabTypo?.descFont),
                    fontSize: block.fontSize || tabTypo?.descSize || "16px",
                    color: block.textColor || tabTypo?.descColor || "#1E293B"
                  }}
                />
              </div>
            );
          }

          if (block.type === "image") {
            const aspectMode = block.aspect || "full";
            const imgClass =
              aspectMode === "cover"
                ? "w-full aspect-video object-cover"
                : aspectMode === "portrait"
                ? "w-auto max-w-full max-h-[820px] object-contain mx-auto"
                : aspectMode === "card"
                ? "w-auto max-w-md max-h-[540px] object-contain mx-auto"
                : "w-full h-auto max-h-[900px] object-contain mx-auto";
            return (
              <figure key={block.id || bIdx} className="my-5 text-center">
                <div className="relative group overflow-hidden rounded-2xl shadow-lg border border-stone-200/90 inline-block max-w-full bg-stone-50">
                  <img
                    src={getSafeMediaUrl(block.imageUrl, false) || "/images/banner-bia.jpg"}
                    alt={block.caption || "Tư liệu lịch sử"}
                    className={`${imgClass} transition-transform duration-300`}
                    style={{ objectPosition: block.objectPosition || "50% 50%" }}
                    onError={(e) => {
                      e.target.src = "/images/banner-bia.jpg";
                    }}
                  />
                </div>
                {block.caption && (
                  <figcaption className="mt-2 text-xs text-stone-600 italic text-center font-medium">
                    <FormattedText as="span" text={block.caption} />
                  </figcaption>
                )}
              </figure>
            );
          }

          if (block.type === "video") {
            const embedUrl = getEmbedYoutubeUrl(block.videoUrl);
            return (
              <div key={block.id || bIdx} className="my-6 space-y-3">
                {block.title && (
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                    <h4
                      className="font-bold text-sm sm:text-base uppercase"
                      style={{
                        fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                        ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                        color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                      }}
                    >
                      <FormattedText as="span" text={block.title} />
                    </h4>
                  </div>
                )}
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-2xl border-2 border-stone-300 bg-stone-950">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={block.title || "Video tư liệu"}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                      Chưa có đường dẫn video YouTube
                    </div>
                  )}
                </div>
                {block.description && (
                  <div className="p-3 bg-red-50/60 rounded-xl border border-red-200/60 text-xs text-stone-700 leading-relaxed flex items-start gap-2">
                    <span className="text-red-700 font-bold shrink-0">Hướng dẫn xem:</span>
                    <FormattedText
                      as="div"
                      text={block.description}
                      className="whitespace-pre-line"
                      style={{
                        fontFamily: getFontFamilyCss(block.descFont || tabTypo?.descFont),
                        fontSize: block.fontSize || "13px",
                        color: block.textColor || "#334155"
                      }}
                    />
                  </div>
                )}
              </div>
            );
          }

          if (block.type === "media-text") {
            const isLeft = block.layout !== "right";
            return (
              <div
                key={block.id || bIdx}
                className="my-6 p-6 rounded-2xl bg-stone-50/80 border border-stone-200 shadow-sm"
              >
                <div className={`grid grid-cols-1 md:grid-cols-12 gap-6 items-center`}>
                  <div className={`md:col-span-5 ${isLeft ? "md:order-1" : "md:order-2"}`}>
                    <div className="overflow-hidden rounded-xl shadow-md border-2 border-amber-300/60 bg-stone-900 group">
                      <img
                        src={getSafeMediaUrl(block.imageUrl, false) || "/images/banner-bia.jpg"}
                        alt={block.caption || block.title || "Tư liệu"}
                        className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-500"
                        style={{ objectPosition: block.objectPosition || "50% 50%" }}
                        onError={(e) => {
                          e.target.src = "/images/banner-bia.jpg";
                        }}
                      />
                    </div>
                    {block.caption && (
                      <p className="mt-1.5 text-[11px] text-stone-500 italic text-center font-medium">
                        <FormattedText as="span" text={block.caption} />
                      </p>
                    )}
                  </div>
                  <div className={`md:col-span-7 space-y-2.5 ${isLeft ? "md:order-2" : "md:order-1"}`}>
                    {block.title && (
                      <h4
                        className="font-bold text-base sm:text-lg uppercase"
                        style={{
                          fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                          ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                          color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                        }}
                      >
                        <FormattedText as="span" text={block.title} />
                      </h4>
                    )}
                    <FormattedText
                      as="div"
                      text={block.content}
                      className="text-sm leading-relaxed text-stone-700 text-left break-words whitespace-pre-line"
                      style={{
                        fontFamily: getFontFamilyCss(block.descFont || tabTypo?.descFont),
                        fontSize: block.fontSize || tabTypo?.descSize || "16px",
                        color: block.textColor || tabTypo?.descColor || "#334155"
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          }

          if (block.type === "columns-2") {
            return (
              <div key={block.id || bIdx} className="grid grid-cols-1 md:grid-cols-2 gap-5 my-6">
                <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 shadow-sm space-y-2">
                  <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                    <h4
                      className="font-bold text-[#8B1A1A] text-sm sm:text-base"
                      style={{
                        fontFamily: getFontFamilyCss(block.col1?.headingFont || tabTypo?.headingFont),
                        ...(block.col1?.headingSize ? { fontSize: block.col1.headingSize } : {}),
                        color: block.col1?.headingColor || "#8B1A1A"
                      }}
                    >
                      <FormattedText as="span" text={block.col1?.title || "Nội dung 1"} />
                    </h4>
                    {block.col1?.tag && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                        {block.col1.tag}
                      </span>
                    )}
                  </div>
                  <FormattedText
                    as="div"
                    text={block.col1?.content}
                    className="text-xs sm:text-sm text-stone-700 leading-relaxed text-left break-words whitespace-pre-line"
                  />
                </div>

                <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200/80 shadow-sm space-y-2">
                  <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                    <h4
                      className="font-bold text-[#0F2942] text-sm sm:text-base"
                      style={{
                        fontFamily: getFontFamilyCss(block.col2?.headingFont || tabTypo?.headingFont),
                        ...(block.col2?.headingSize ? { fontSize: block.col2.headingSize } : {}),
                        color: block.col2?.headingColor || "#0F2942"
                      }}
                    >
                      <FormattedText as="span" text={block.col2?.title || "Nội dung 2"} />
                    </h4>
                    {block.col2?.tag && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-200 text-blue-900">
                        {block.col2.tag}
                      </span>
                    )}
                  </div>
                  <FormattedText
                    as="div"
                    text={block.col2?.content}
                    className="text-xs sm:text-sm text-stone-700 leading-relaxed text-left break-words whitespace-pre-line"
                  />
                </div>
              </div>
            );
          }

          if (block.type === "callout") {
            const styleClass =
              block.style === "crimson"
                ? "bg-red-50/80 border-[#8B1A1A] text-[#8B1A1A]"
                : block.style === "blue"
                ? "bg-blue-50/80 border-[#0F2942] text-[#0F2942]"
                : block.style === "green"
                ? "bg-emerald-50/80 border-emerald-700 text-emerald-900"
                : "bg-amber-50/80 border-amber-600 text-amber-900";

            return (
              <div
                key={block.id || bIdx}
                className={`my-6 p-5 sm:p-6 rounded-2xl border-l-4 shadow-sm space-y-2 ${styleClass}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">📜</span>
                  <h4
                    className="font-bold text-sm sm:text-base uppercase tracking-wide"
                    style={{
                      fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                      ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                      color: block.headingColor || "#8B1A1A"
                    }}
                  >
                    <FormattedText as="span" text={block.title || "Ghi Chú Trọng Tâm"} />
                  </h4>
                </div>
                <FormattedText
                  as="div"
                  text={block.content}
                  className="text-xs sm:text-sm leading-relaxed italic whitespace-pre-line pl-6"
                  style={{
                    fontFamily: getFontFamilyCss(block.fontFamily || block.descFont || "serif"),
                    color: block.textColor || "#1E293B",
                    fontSize: block.fontSize || "14px"
                  }}
                />
              </div>
            );
          }

          if (block.type === "resource-list") {
            const detectKind = (item) => {
              const rawUrl = String(item?.url || "").toLowerCase().split("?")[0];
              const tag = String(item?.tag || "").toLowerCase();
              if (rawUrl.endsWith(".pdf") || tag === "pdf") return "pdf";
              if (/\.(png|jpe?g|webp|gif|svg)$/.test(rawUrl) || ["png", "jpg", "jpeg", "webp", "gif", "ảnh"].includes(tag)) return "image";
              if (/\.(mp4|webm|mov|m4v)$/.test(rawUrl) || tag === "video") return "video";
              return "link";
            };

            return (
              <div key={block.id || bIdx} className="my-6 space-y-3">
                {block.title && (
                  <h4
                    className="font-bold text-sm sm:text-base uppercase"
                    style={{
                      fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                      ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                      color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                    }}
                  >
                    <FormattedText as="span" text={block.title} />
                  </h4>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {(block.items || []).map((item, iIdx) => {
                    const kind = detectKind(item);
                    const isPreviewable = kind === "pdf" || kind === "image" || kind === "video";
                    const KindIcon =
                      kind === "image"
                        ? ImageIcon
                        : kind === "video"
                          ? Video
                          : kind === "pdf"
                            ? FileText
                            : ExternalLink;

                    if (isPreviewable && item.url && item.url !== "#") {
                      return (
                        <button
                          key={iIdx}
                          type="button"
                          onClick={() => setPreviewResourceItem({ ...item, kind })}
                          className="text-left p-3.5 rounded-xl bg-white border border-stone-200 hover:border-amber-400 hover:shadow-md transition flex flex-col justify-between group/res cursor-pointer"
                        >
                          <div className="space-y-1.5 w-full">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 inline-block">
                                {item.tag || item.type || "Tài liệu"}
                              </span>
                              <KindIcon className="w-3.5 h-3.5 text-[#8B1A1A]/75 shrink-0" />
                            </div>
                            <p className="font-bold text-xs sm:text-sm text-[#0F2942] group-hover/res:text-[#8B1A1A] transition break-words">
                              {item.name}
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 pt-2 border-t border-stone-100 w-full">
                            <span>{item.type || "Xem trực tiếp"}</span>
                            <Eye className="w-3.5 h-3.5 text-gray-400 group-hover/res:text-[#8B1A1A]" />
                          </div>
                        </button>
                      );
                    }

                    return (
                      <a
                        key={iIdx}
                        href={item.url || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3.5 rounded-xl bg-white border border-stone-200 hover:border-amber-400 hover:shadow-md transition flex flex-col justify-between group/res"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 inline-block">
                              {item.tag || item.type || "Tài liệu"}
                            </span>
                            <KindIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          </div>
                          <p className="font-bold text-xs sm:text-sm text-[#0F2942] group-hover/res:text-[#8B1A1A] transition break-words">
                            {item.name}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 pt-2 border-t border-stone-100">
                          <span>{item.type || "Xem / Tải về"}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover/res:text-[#8B1A1A]" />
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (block.type === "embed") {
            const embedSrc = getEmbedUrl(block.url);
            const rawOpenUrl = extractIframeSrc(block.url);
            const platformInfo = getEmbedPlatformInfo(block.url);
            const effectiveMode = block.embedMode || (platformInfo.prefersExternalCard ? "card" : "iframe");
            const frameHeight = block.height || 600;
            return (
              <div key={block.id || bIdx} className="my-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-sm shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4
                          className="font-bold text-base sm:text-lg uppercase"
                          style={{
                            fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                            ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                            color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                          }}
                        >
                          <FormattedText as="span" text={block.title || "Khảo Sát / Tư Liệu Trực Tuyến"} />
                        </h4>
                        {block.url && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${platformInfo.badgeClass}`}>
                            {platformInfo.label}
                          </span>
                        )}
                      </div>
                      {block.description && (
                        <FormattedText
                          as="div"
                          text={block.description}
                          className="text-xs text-stone-600 mt-0.5 whitespace-pre-line"
                          style={{
                            fontFamily: getFontFamilyCss(block.descFont || tabTypo?.descFont),
                            fontSize: block.fontSize || "13px",
                            color: block.textColor || "#475569"
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {rawOpenUrl && effectiveMode === "iframe" && (
                    <a
                      href={rawOpenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-colors shadow-xs shrink-0"
                      title="Mở bài tập / biểu mẫu trong tab mới"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mở Tab Mới</span>
                    </a>
                  )}
                </div>

                {effectiveMode === "card" && rawOpenUrl ? (
                  <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-sky-50/80 via-white to-amber-50/50 border-2 border-sky-200/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm font-bold text-[#0F2942]">
                        Bài tập tương tác trên {platformInfo.label}
                      </p>
                      <div className="text-xs text-stone-600 leading-relaxed">
                        <FormattedText
                          as="div"
                          text={block.description || `Bấm nút bên cạnh để mở phiếu bài tập ${platformInfo.label} trong tab mới và hoàn thành trực tiếp.`}
                          className="whitespace-pre-line"
                          style={{
                            fontFamily: getFontFamilyCss(block.descFont || tabTypo?.descFont),
                            fontSize: block.fontSize || "13px",
                            color: block.textColor || "#475569"
                          }}
                        />
                      </div>
                    </div>
                    <a
                      href={rawOpenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B1A1A] to-red-800 hover:from-red-800 hover:to-red-900 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-amber-300" />
                      <span>Làm bài trên {platformInfo.label}</span>
                    </a>
                  </div>
                ) : (
                  <>
                    <div
                      className="w-full rounded-2xl overflow-hidden border-2 border-stone-300 shadow-xl bg-white relative"
                      style={{ height: `${frameHeight}px` }}
                    >
                      {embedSrc ? (
                        <iframe
                          src={embedSrc}
                          title={block.title || "Biểu mẫu khảo sát trực tuyến"}
                          className="w-full h-full border-0"
                          referrerPolicy="no-referrer-when-downgrade"
                          allow="fullscreen; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-modals allow-downloads"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-stone-400 text-center space-y-2">
                          <FileText className="w-8 h-8 text-stone-300" />
                          <p className="text-xs font-bold text-stone-600">Chưa thiết lập đường dẫn liên kết nhúng</p>
                          <p className="text-xs text-stone-400">Giáo viên có thể dán link Google Forms, Liveworksheets, Wordwall, Padlet trong CMS.</p>
                        </div>
                      )}
                    </div>
                    {rawOpenUrl && (
                      <p className="text-[11px] text-stone-500 text-right">
                        Nếu nội dung không hiển thị trong khung do chính sách bảo mật của trang nguồn, bấm{" "}
                        <a
                          href={rawOpenUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-purple-700 hover:underline"
                        >
                          Mở Tab Mới
                        </a>{" "}
                        để làm bài trực tiếp.
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          }

          if (block.type === "model3d") {
            return (
              <div key={block.id || bIdx} className="my-6 space-y-3">
                <div className="flex items-center gap-2.5 border-b border-stone-200 pb-2">
                  <span className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center shadow-sm shrink-0">
                    <Box className="w-4 h-4" />
                  </span>
                  <div>
                    <h4
                      className="font-bold text-base sm:text-lg uppercase"
                      style={{
                        fontFamily: getFontFamilyCss(block.headingFont || tabTypo?.headingFont),
                        ...(block.headingSize ? { fontSize: block.headingSize } : {}),
                        color: block.headingColor || tabTypo?.headingColor || "#8B1A1A"
                      }}
                    >
                      <FormattedText as="span" text={block.title || "Mô Hình 3D Hiện Vật & Di Tích"} />
                    </h4>
                    {block.description && (
                      <FormattedText
                        as="div"
                        text={block.description}
                        className="text-xs text-stone-600 mt-0.5 whitespace-pre-line"
                        style={{
                          fontFamily: getFontFamilyCss(block.descFont || tabTypo?.descFont),
                          fontSize: block.fontSize || "13px",
                          color: block.textColor || "#475569"
                        }}
                      />
                    )}
                  </div>
                </div>

                <Model3DViewer
                  models={block.models || []}
                  sizePreset={block.sizePreset || "medium"}
                  allowCompare={block.allowCompare !== false}
                />
              </div>
            );
          }

          if (block.type === "open-question") {
            return (
              <div key={block.id || bIdx} className="my-4">
                <OpenQuestionBlock
                  block={block}
                  studentKey={studentKey}
                  tabTypo={tabTypo}
                  onSubmitAnswer={async (cleanAnswer) => {
                    await addStudentLog({
                      studentName: currentUser?.name || currentUser?.username || "Học sinh",
                      className: currentUser?.className || "11A1",
                      reformId: currentReform.id,
                      reformTitle: currentReform.title,
                      timeSpent: "Câu hỏi mở rộng",
                      status: "Đã trả lời mở rộng",
                      confidence: "high",
                      question: `[${block.title || "Câu hỏi mở rộng"}] ${cleanAnswer}`
                    });
                  }}
                />
              </div>
            );
          }

          if (block.type === "survey") {
            const surveyBlkId = block.id || `sec-${secObj?.id || "blk"}-${bIdx}`;
            const alreadyDone = Boolean(submittedSurveyBlocks[surveyBlkId] || isCompleted);
            return (
              <div key={block.id || bIdx} className="my-4">
                <SurveyBlock
                  block={block}
                  reformTitle={currentReform.title}
                  tabTypo={tabTypo}
                  isAlreadySubmitted={alreadyDone}
                  onSubmitSurvey={async ({ confidence: conf, status, question }) => {
                    await addStudentLog({
                      studentName: currentUser ? currentUser.name : "Học sinh (Khách vãng lai)",
                      className: currentUser?.className || "11A1",
                      reformId: currentReform.id,
                      reformTitle: currentReform.title,
                      timeSpent: "04 phút",
                      status,
                      confidence: conf,
                      question,
                      surveyCompleted: true
                    });
                    setSubmittedSurveyBlocks((prev) => ({ ...prev, [surveyBlkId]: true }));
                    if (block.requireSurveyForCompletion) {
                      markBlockCompleted(studentKey, surveyBlkId, block.minStudyTime || 30, {
                        blockTitle: block.title || "Khảo sát bắt buộc",
                        sectionTitle: secObj?.title || "",
                        reformId: currentReform.id,
                        reformTitle: currentReform.title,
                        minStudyTime: block.minStudyTime || 30,
                        studentName: currentUser?.name || currentUser?.username || "Học sinh",
                        className: currentUser?.className || "11A1"
                      });
                    }
                  }}
                />
              </div>
            );
          }

            return null;
          };

          const innerContent = renderInnerContent();
          if (!innerContent) return null;

          const requireSurveyPending =
            block.type === "survey" &&
            Boolean(block.requireSurveyForCompletion) &&
            !submittedSurveyBlocks[effectiveBlockId] &&
            !isCompleted;

          return (
            <StudyBlockTracker
              key={block.id || bIdx}
              block={block}
              bIdx={bIdx}
              isLocked={isLocked}
              blockingBlock={blockingBlock}
              isCompleted={isCompleted}
              completedData={completedData}
              requireSurveyPending={requireSurveyPending}
              onConfirmComplete={(timeSpent) => {
                markBlockCompleted(studentKey, effectiveBlockId, timeSpent, {
                  blockTitle: block.title,
                  sectionTitle: secObj?.title || "",
                  reformId: currentReform.id,
                  reformTitle: currentReform.title,
                  minStudyTime: block.minStudyTime || 30,
                  studentName: currentUser?.name || currentUser?.username || "Học sinh",
                  className: currentUser?.className || "11A1"
                });

                const nextBlock = orderedBlocks[blockIndexInTopic + 1];
                if (nextBlock?.id) {
                  setTimeout(() => {
                    const nextEl = document.getElementById(`study-block-${nextBlock.id}`);
                    if (nextEl) {
                      nextEl.scrollIntoView({ behavior: "smooth", block: "center" });
                    }
                  }, 400);
                }
              }}
            >
              {innerContent}
            </StudyBlockTracker>
          );
        };

        return (
          <div
            key={`page-${activeMainTabId}`}
            className="flex-1 w-full pb-20 transition-colors duration-300 relative animate-page-enter"
            style={{ backgroundColor: tabTypo.pageBgColor || "#FAF7EE" }}
          >
            {/* 1. Breadcrumb Bar & Quick Action */}
            <div className="bg-white/80 backdrop-blur-md border-b border-stone-200 sticky top-16 z-30 shadow-sm">
              <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-600">
                  <button
                    onClick={() => {
                      setActiveMainTabId("home");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-[#8B1A1A] transition flex items-center gap-1.5"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Trang Chủ</span>
                  </button>
                  <span className="text-stone-300">/</span>
                  <span style={{ color: tabTypo.headingColor || "#8B1A1A" }}>{stripRichHtml(currentTab.title)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setActiveMainTabId("home");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition shadow-sm"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay Lại Trang Chủ</span>
                  </button>

                  {isStaff && (
                    <button
                      onClick={() => handleOpenDashboardTab("cms")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-xs font-bold transition shadow-sm"
                      title="Mở trình quản lý CMS để biên soạn nội dung tab này"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Biên Soạn Tab Này</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Thanh Tiến Độ Học Tập Chuyên Đề & Theo Dõi Giờ Đọc (LMS Sequential Progress) */}
            <div className="bg-white/90 backdrop-blur-sm border-b border-stone-200 shadow-xs">
              <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-sm shrink-0">
                    📚
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F2942]">
                        Tiến Độ Học Tập Bắt Buộc
                      </span>
                      <span className="text-xs font-mono font-bold text-[#8B1A1A] bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                        {completedRequiredCount} / {totalRequiredCount} khối
                      </span>
                      {progressPercent === 100 && totalRequiredCount > 0 && (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                          ✓ Đã hoàn thành toàn bộ bài học!
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {totalRequiredCount === 0
                        ? "Tất cả nội dung trong chuyên đề này là tự chọn đọc thêm."
                        : "Học sinh cần xem hết thời gian quy định & bấm xác nhận ở từng khối bắt buộc để hoàn tất."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {totalRequiredCount > 0 && (
                    <div className="flex items-center gap-2.5 min-w-[150px] sm:min-w-[180px]">
                      <div className="flex-1 h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 via-[#8B1A1A] to-emerald-600 transition-all duration-500 rounded-full"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold font-mono text-stone-700">{progressPercent}%</span>
                    </div>
                  )}

                  {completedRequiredCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Bạn có chắc chắn muốn đặt lại tiến trình để học lại từ đầu không?")) {
                          resetStudentProgress(studentKey);
                        }
                      }}
                      className="text-[11px] text-stone-500 hover:text-stone-700 underline transition"
                      title="Đặt lại tiến trình học của chuyên đề này"
                    >
                      Đặt lại tiến trình
                    </button>
                  )}

                  {isStaff && (
                    <div className="flex items-center gap-2 pl-3 border-l border-stone-200">
                      <button
                        type="button"
                        onClick={toggleBypassLockMode}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs ${
                          bypassLockMode
                            ? "bg-purple-600 hover:bg-purple-700 text-white shadow-purple-200"
                            : "bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200"
                        }`}
                        title="Bỏ qua khóa và timer để Giáo viên duyệt nhanh toàn bộ bài giảng"
                      >
                        {bypassLockMode ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Bỏ Qua Khóa: ĐANG BẬT</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Xem Thử Học Sinh (Có Khóa)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Dynamic Rendering các phân mục con của Tab này */}
            <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-12">
              {sections.filter((s) => isLiveEditMode || s.visible !== false).map((sec) => {
                
                // MỤC 1: OVERVIEW (HERO HEADER CHUYÊN ĐỀ - HỖ TRỢ 3 CHẾ ĐỘ: BANNER, OVERLAY, STANDARD)
                if (sec.id === "overview") {
                  const mode = currentReform.displayMode || "standard";
                  const isVideo = currentReform.mediaType === "video";
                  const safeUrl = getSafeMediaUrl(currentReform.imageUrl, isVideo);
                  const objPos = currentReform.objectPosition || "50% 50%";

                  // 1. CHẾ ĐỘ BANNER KHỔ RỘNG (GIỐNG BANNER TRANG CHỦ)
                  if (mode === "banner") {
                    return (
                      <div key={sec.id} className="space-y-6">
                        {/* Panoramic Hero Banner Khổ Rộng */}
                        <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl border-2 border-stone-300/80 bg-[#EFE9DB] group">
                          <div className="relative w-full min-h-[260px] sm:min-h-[380px] md:min-h-[460px] max-h-[580px] overflow-hidden flex items-center justify-center">
                            {isVideo ? (
                              <iframe
                                src={safeUrl}
                                title={currentReform.title}
                                className="w-full h-full min-h-[340px] sm:min-h-[460px] border-0"
                                allow="autoplay; encrypted-media"
                                allowFullScreen
                              />
                            ) : (
                              <img
                                src={safeUrl}
                                alt={currentReform.title}
                                className="w-full h-auto min-h-[260px] sm:min-h-[380px] md:min-h-[460px] max-h-[580px] object-cover block mx-auto select-none transition-transform duration-700 group-hover:scale-[1.01] animate-hero-reveal"
                                style={{ objectPosition: objPos }}
                                onError={(e) => { e.target.src = "/images/banner-bia.jpg"; }}
                              />
                            )}

                            {/* Gradient bóng mờ chân banner */}
                            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />

                            {/* Thông tin trên Banner */}
                            <div className="absolute bottom-4 sm:bottom-6 inset-x-4 sm:inset-x-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white pointer-events-none">
                              <div className="space-y-1.5 max-w-2xl">
                                <div className="flex items-center gap-2">
                                  <span className="bg-amber-400 text-[#0F2942] text-[10px] sm:text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                                    <FormattedText as="span" text={currentReform.period || "Chuyên đề lịch sử"} />
                                  </span>
                                  {currentReform.tag && (
                                    <span className="bg-black/60 text-white border border-white/25 text-[10px] sm:text-xs font-semibold px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                                      <FormattedText as="span" text={currentReform.tag} />
                                    </span>
                                  )}
                                </div>
                                <h1
                                  className="font-bold uppercase tracking-wide text-2xl sm:text-4xl text-white drop-shadow-lg leading-tight"
                                  style={{ fontFamily: getFontFamilyCss(currentReform.titleFont || tabTypo.headingFont) }}
                                >
                                  <FormattedText as="span" text={currentReform.title} />
                                </h1>
                                {currentReform.overlayText && (
                                  <p className="text-amber-200 text-xs sm:text-base font-serif italic drop-shadow-md">
                                    {currentReform.overlayText}
                                  </p>
                                )}
                              </div>

                              <div className="hidden md:flex items-center gap-1.5 bg-black/60 backdrop-blur-sm border border-white/20 px-3.5 py-1.5 rounded-xl text-xs text-amber-200 shadow-md">
                                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                <span>Chuyên Đề Trọng Tâm Lịch Sử 11</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Khối Khái Quát Nội Dung Dưới Banner */}
                        {currentReform.summary && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-md border border-stone-200/90 flex flex-col md:flex-row items-start gap-4">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                              📜
                            </div>
                            <div className="space-y-2 flex-1">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A] block">
                                Khái Quát Ý Nghĩa Canh Tân & Đổi Mới
                              </span>
                              <FormattedText
                                as="div"
                                text={currentReform.summary}
                                className="leading-relaxed text-left break-words whitespace-pre-line"
                                style={{
                                  fontFamily: getFontFamilyCss(currentReform.summaryFont || tabTypo.descFont),
                                  fontSize: currentReform.summarySize || tabTypo.descSize || "17px",
                                  color: currentReform.summaryColor || tabTypo.descColor || "#1E293B"
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  // 2. CHẾ ĐỘ OVERLAY (KÈM CHỮ NỔI BẬT / FULL-BLEED HERO)
                  if (mode === "overlay") {
                    return (
                      <div
                        key={sec.id}
                        className="relative rounded-3xl overflow-hidden shadow-2xl border border-stone-200 bg-stone-900 min-h-[380px] sm:min-h-[440px] flex items-center p-6 sm:p-12 group"
                      >
                        <div className="absolute inset-0">
                          {isVideo ? (
                            <iframe
                              src={safeUrl}
                              title={currentReform.title}
                              className="w-full h-full border-0 opacity-70"
                              allow="autoplay; encrypted-media"
                            />
                          ) : (
                            <img
                              src={safeUrl}
                              alt={currentReform.title}
                              className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700 animate-hero-reveal"
                              style={{ objectPosition: objPos }}
                              onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-black/35" />
                        </div>

                        <div className="relative z-10 max-w-2xl space-y-4 text-white">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-amber-400 text-[#0F2942] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                              <FormattedText as="span" text={currentReform.period || "Chuyên đề lịch sử"} />
                            </span>
                            {currentReform.tag && (
                              <span className="bg-white/20 text-white border border-white/30 text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-sm">
                                <FormattedText as="span" text={currentReform.tag} />
                              </span>
                            )}
                          </div>

                          <h1
                            className="font-bold uppercase tracking-wide leading-tight text-2xl sm:text-4xl text-amber-300 drop-shadow-md"
                            style={{ fontFamily: getFontFamilyCss(currentReform.titleFont || tabTypo.headingFont) }}
                          >
                            <FormattedText as="span" text={currentReform.title} />
                          </h1>

                          <div className="w-20 h-1 bg-gradient-to-r from-amber-400 via-red-500 to-amber-400 rounded-full" />

                          <FormattedText
                            as="div"
                            text={currentReform.overlayText || currentReform.summary}
                            className="leading-relaxed text-left break-words text-white/90 text-sm sm:text-base whitespace-pre-line"
                            style={{ fontFamily: getFontFamilyCss(currentReform.summaryFont || tabTypo.descFont) }}
                          />
                        </div>
                      </div>
                    );
                  }

                  // 3. CHẾ ĐỘ STANDARD (KHUNG CHÂN DUNG 2 CỘT MẶC ĐỊNH)
                  return (
                    <div
                      key={sec.id}
                      className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-10 shadow-xl border border-stone-200/90 relative overflow-hidden"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                        {/* Ảnh chân dung / tư liệu */}
                        <div className="md:col-span-5 flex justify-center">
                          <div className="relative group w-56 sm:w-64 h-72 sm:h-80 rounded-2xl overflow-hidden shadow-2xl border-4 border-amber-300/80 ring-8 ring-amber-400/20 bg-stone-900">
                            {isVideo ? (
                              <iframe
                                src={safeUrl}
                                title={currentReform.title}
                                className="w-full h-full border-0"
                                allow="autoplay; encrypted-media"
                                allowFullScreen
                              />
                            ) : (
                              <img
                                src={safeUrl}
                                alt={currentReform.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 animate-hero-reveal"
                                style={{ objectPosition: objPos }}
                                onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />
                            <div className="absolute bottom-3 inset-x-3 text-center pointer-events-none">
                              <span className="text-white text-xs font-bold uppercase tracking-wider block">
                                {stripRichHtml(currentReform.title)}
                              </span>
                              {currentReform.overlayText && (
                                <span className="text-amber-300 text-[11px] font-serif italic block mt-0.5">
                                  {currentReform.overlayText}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Tiêu đề & Thông tin trọng tâm */}
                        <div className="md:col-span-7 space-y-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="bg-[#8B1A1A]/10 text-[#8B1A1A] border border-[#8B1A1A]/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                              style={{
                                ...(currentReform.periodFont ? { fontFamily: getFontFamilyCss(currentReform.periodFont) } : {}),
                                ...(currentReform.periodSize ? { fontSize: currentReform.periodSize } : {}),
                                ...(currentReform.periodColor ? { color: currentReform.periodColor } : {})
                              }}
                            >
                              <FormattedText text={currentReform.period || "Chuyên đề lịch sử"} />
                            </span>
                            {currentReform.tag && (
                              <span
                                className="bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 rounded-full text-xs font-bold"
                                style={{
                                  ...(currentReform.tagFont ? { fontFamily: getFontFamilyCss(currentReform.tagFont) } : {}),
                                  ...(currentReform.tagSize ? { fontSize: currentReform.tagSize } : {}),
                                  ...(currentReform.tagColor ? { color: currentReform.tagColor } : {})
                                }}
                              >
                                <FormattedText text={currentReform.tag} />
                              </span>
                            )}
                          </div>

                          <h1
                            className="font-bold uppercase tracking-wide leading-tight transition-all"
                            style={{
                              fontFamily: getFontFamilyCss(currentReform.titleFont || tabTypo.headingFont),
                              fontSize: currentReform.titleSize || tabTypo.headingSize || "32px",
                              color: currentReform.titleColor || tabTypo.headingColor || "#8B1A1A"
                            }}
                          >
                            <FormattedText text={currentReform.title} />
                          </h1>

                          <div className="w-20 h-1 bg-gradient-to-r from-amber-400 via-[#8B1A1A] to-amber-400 rounded-full" />

                          <FormattedText
                            as="div"
                            text={currentReform.summary}
                            className="leading-relaxed text-left break-words transition-all whitespace-pre-line"
                            style={{
                              fontFamily: getFontFamilyCss(currentReform.summaryFont || tabTypo.descFont),
                              fontSize: currentReform.summarySize || tabTypo.descSize || "18px",
                              color: currentReform.summaryColor || tabTypo.descColor || "#1E293B"
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                // MỤC 2: CONTEXT (BỐI CẢNH LỊCH SỬ)
                if (sec.id === "context") {
                  const secObj = (currentReform?.sections || []).find((s) => s && s.id === "context") || currentReform?.sections?.[0] || {
                    title: "Bối cảnh lịch sử",
                    content: "Cuối thời đại cũ, đất nước đứng trước cuộc khủng hoảng sâu sắc về kinh tế, chính trị và xã hội, đòi hỏi một tư duy cải cách toàn diện để khôi phục sức mạnh quốc gia.",
                    blocks: []
                  };
                  const contextTitle = secObj.title || "Bối cảnh lịch sử";
                  const hasBlocks = Array.isArray(secObj.blocks) && secObj.blocks.length > 0;

                  return (
                    <div
                      key={sec.id}
                      className="bg-stone-50/70 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-lg border border-stone-200/90 space-y-6 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-amber-50/90 via-white to-white px-6 py-3.5 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 border-b border-stone-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2
                              className="font-bold uppercase text-lg sm:text-xl min-w-0"
                              style={{
                                fontFamily: getFontFamilyCss(secObj.titleFont || tabTypo.headingFont),
                                ...(secObj.titleSize ? { fontSize: secObj.titleSize } : {}),
                                color: secObj.titleColor || tabTypo.headingColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText text={contextTitle} />
                            </h2>
                            {secObj.subtitle ? (
                              <FormattedText
                                as="p"
                                text={secObj.subtitle}
                                className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-relaxed"
                                style={{
                                  ...(secObj.subtitleFont ? { fontFamily: getFontFamilyCss(secObj.subtitleFont) } : {}),
                                  ...(secObj.subtitleSize ? { fontSize: secObj.subtitleSize } : {}),
                                  ...(secObj.subtitleColor ? { color: secObj.subtitleColor } : {})
                                }}
                              />
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {hasBlocks ? (
                        <div className="space-y-6">
                          {secObj.blocks.map((blk, bIdx) => renderDynamicBlock(blk, bIdx, tabTypo, secObj))}
                        </div>
                      ) : (
                        <div className="text-sm sm:text-base leading-relaxed text-stone-800 text-left break-words space-y-3">
                          <p>{secObj.content}</p>
                        </div>
                      )}
                    </div>
                  );
                }

                // MỤC 3: CONTENT (NỘI DUNG CẢI CÁCH)
                if (sec.id === "content") {
                  const secObj = (currentReform?.sections || []).find((s) => s && s.id === "content") || currentReform?.sections?.[1] || {
                    title: "Nội dung cải cách đột phá",
                    content: "Các biện pháp cải cách toàn diện trên các lĩnh vực: chính trị, kinh tế, tài chính, quân sự, giáo dục và luật pháp.",
                    blocks: []
                  };
                  const contentTitle = secObj.title || "Nội dung cải cách đột phá";
                  const hasBlocks = Array.isArray(secObj.blocks) && secObj.blocks.length > 0;

                  return (
                    <div
                      key={sec.id}
                      className="bg-stone-50/70 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-lg border border-stone-200/90 space-y-6 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-red-50/70 via-white to-white px-6 py-3.5 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 border-b border-stone-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-red-100 border border-red-200 text-[#8B1A1A] flex items-center justify-center shrink-0">
                            <Scroll className="w-4 h-4" />
                          </div>
                          <h2
                            className="font-bold uppercase text-lg sm:text-xl min-w-0"
                            style={{
                              fontFamily: getFontFamilyCss(secObj.titleFont || tabTypo.headingFont),
                              ...(secObj.titleSize ? { fontSize: secObj.titleSize } : {}),
                              color: secObj.titleColor || tabTypo.headingColor || "#8B1A1A"
                            }}
                          >
                            <FormattedText text={contentTitle} />
                          </h2>
                        </div>
                        {secObj.subtitle ? (
                          <FormattedText
                            as="p"
                            text={secObj.subtitle}
                            className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-relaxed"
                            style={{
                              ...(secObj.subtitleFont ? { fontFamily: getFontFamilyCss(secObj.subtitleFont) } : {}),
                              ...(secObj.subtitleSize ? { fontSize: secObj.subtitleSize } : {}),
                              ...(secObj.subtitleColor ? { color: secObj.subtitleColor } : {})
                            }}
                          />
                        ) : null}
                      </div>

                      {hasBlocks ? (
                        <div className="space-y-6">
                          {secObj.blocks.map((blk, bIdx) => renderDynamicBlock(blk, bIdx, tabTypo, secObj))}
                        </div>
                      ) : (
                        <div className="text-sm sm:text-base leading-relaxed text-stone-800 text-left break-words space-y-4">
                          <p>{secObj.content}</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                              <strong className="text-[#8B1A1A] font-bold text-sm block">🏛️ Thiết Chế Chính Quyền:</strong>
                              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                                Cải tổ bộ máy hành chính tập quyền, hạn chế đặc quyền quý tộc, chuẩn hóa ngạch quan lại và chế độ khảo khóa.
                              </p>
                            </div>
                            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
                              <strong className="text-emerald-900 font-bold text-sm block">💰 Kinh Tế & Tài Chính:</strong>
                              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                                Ban hành chính sách phân phối lại ruộng đất, thu thuế công bằng, lưu hành tiền tệ và chấn hưng nông nghiệp.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                // MỤC 4: SIGNIFICANCE (Ý NGHĨA & DI SẢN)
                if (sec.id === "significance") {
                  const secObj = (currentReform?.sections || []).find((s) => s && s.id === "significance") || currentReform?.sections?.[2] || {
                    title: "Ý nghĩa & Bài học lịch sử",
                    content: "Khẳng định tư duy tiến bộ, tinh thần tự cường dân tộc và để lại những bài học vô giá về sự kết hợp giữa đổi mới quyết liệt với việc bồi dưỡng sức dân.",
                    blocks: []
                  };
                  const sigTitle = secObj.title || "Ý nghĩa & Bài học lịch sử";
                  const hasBlocks = Array.isArray(secObj.blocks) && secObj.blocks.length > 0;

                  return (
                    <div
                      key={sec.id}
                      className="bg-stone-50/70 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-lg border border-stone-200/90 space-y-6 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-purple-50/80 via-white to-white px-6 py-3.5 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 border-b border-stone-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-purple-100 border border-purple-200 text-purple-800 flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2
                              className="font-bold uppercase text-lg sm:text-xl min-w-0"
                              style={{
                                fontFamily: getFontFamilyCss(secObj.titleFont || tabTypo.headingFont),
                                ...(secObj.titleSize ? { fontSize: secObj.titleSize } : {}),
                                color: secObj.titleColor || tabTypo.headingColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText text={sigTitle} />
                            </h2>
                            {secObj.subtitle ? (
                              <FormattedText
                                as="p"
                                text={secObj.subtitle}
                                className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-relaxed"
                                style={{
                                  ...(secObj.subtitleFont ? { fontFamily: getFontFamilyCss(secObj.subtitleFont) } : {}),
                                  ...(secObj.subtitleSize ? { fontSize: secObj.subtitleSize } : {}),
                                  ...(secObj.subtitleColor ? { color: secObj.subtitleColor } : {})
                                }}
                              />
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {hasBlocks ? (
                        <div className="space-y-6">
                          {secObj.blocks.map((blk, bIdx) => renderDynamicBlock(blk, bIdx, tabTypo, secObj))}
                        </div>
                      ) : (
                        <div className="text-sm sm:text-base leading-relaxed text-stone-800 text-left break-words">
                          <p>{secObj.content}</p>
                        </div>
                      )}
                    </div>
                  );
                }

                // MỤC 5: RESOURCES & HỎI ĐÁP KHẢO SÁT HỌC SINH
                if (sec.id === "resources") {
                  const secObj = (currentReform?.sections || []).find((s) => s && s.id === "resources") || currentReform?.sections?.[3] || {
                    title: "Tư Liệu Mở Rộng & Khảo Sát Tương Tác",
                    content: "",
                    blocks: []
                  };
                  const resTitle = secObj.title || "Góc Tương Tác: Khảo Sát & Gửi Câu Hỏi Cho Thầy/Cô";
                  const hasBlocks = Array.isArray(secObj.blocks) && secObj.blocks.length > 0;

                  return (
                    <div
                      key={sec.id}
                      className="bg-stone-50/70 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90 space-y-8 overflow-hidden"
                    >
                      {/* Tiêu đề mục tài liệu & khảo sát */}
                      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-50/80 via-white to-white px-6 py-3.5 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 border-b border-stone-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2
                              className="font-bold uppercase text-lg sm:text-xl min-w-0"
                              style={{
                                fontFamily: getFontFamilyCss(secObj.titleFont || tabTypo.headingFont),
                                ...(secObj.titleSize ? { fontSize: secObj.titleSize } : {}),
                                color: secObj.titleColor || tabTypo.headingColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText text={resTitle} />
                            </h2>
                            {secObj.subtitle ? (
                              <FormattedText
                                as="p"
                                text={secObj.subtitle}
                                className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-relaxed"
                                style={{
                                  ...(secObj.subtitleFont ? { fontFamily: getFontFamilyCss(secObj.subtitleFont) } : {}),
                                  ...(secObj.subtitleSize ? { fontSize: secObj.subtitleSize } : {}),
                                  ...(secObj.subtitleColor ? { color: secObj.subtitleColor } : {})
                                }}
                              />
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Các khối tư liệu bổ sung do giáo viên tự thiết kế (Google Sites) */}
                      {hasBlocks && (
                        <div className="space-y-6">
                          {secObj.blocks.map((blk, bIdx) => renderDynamicBlock(blk, bIdx, tabTypo, secObj))}
                        </div>
                      )}

                      {/* Khung Khảo sát tương tác học sinh mặc định (ẩn nếu giáo viên đã tắt hoặc tự thêm khối Khảo sát riêng) */}
                      {!secObj.hideDefaultSurvey && !(secObj.blocks || []).some((b) => b && b.type === "survey") && (
                      <div className="pt-2">

                      {submittedNote ? (
                        <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2">
                          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                          <h4 className="font-bold text-emerald-950 text-base">
                            Đã Gửi Thành Công Tới Thầy/Cô!
                          </h4>
                          <p className="text-xs text-emerald-800 max-w-md mx-auto">
                            Cảm ơn em đã gửi câu hỏi tương tác. Thầy/Cô đã nhận được phản hồi và sẽ giải đáp chi tiết trong tiết học tới!
                          </p>
                          <button
                            onClick={() => setSubmittedNote(false)}
                            className="mt-2 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow"
                          >
                            Gửi câu hỏi khác
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!interestNote.trim()) return;
                            const statusMap = {
                              high: "Đã nắm ý chính",
                              medium: "Còn mơ hồ",
                              low: "Cần giảng lại"
                            };
                            await addStudentLog({
                              studentName: currentUser ? currentUser.name : "Học sinh (Khách vãng lai)",
                              className: currentUser?.className || "11A1",
                              reformId: currentReform.id,
                              reformTitle: currentReform.title,
                              timeSpent: "04 phút",
                              status: statusMap[confidence],
                              confidence: confidence,
                              question: interestNote.trim(),
                              surveyCompleted: true
                            });
                            setSubmittedNote(true);
                          }}
                          className="space-y-4"
                        >
                          <div>
                            <label className="block text-xs font-bold uppercase text-gray-700 mb-2">
                              1. Em tự đánh giá mức độ hiểu bài về chuyên đề {stripRichHtml(currentReform.title)}:
                            </label>
                            <div className="grid grid-cols-3 gap-2.5 text-xs font-bold">
                              <button
                                type="button"
                                onClick={() => setConfidence("high")}
                                className={`py-3 px-3 rounded-xl border transition ${
                                  confidence === "high"
                                    ? "bg-green-700 text-white border-green-700 shadow-md"
                                    : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                🟢 Đã nắm ý chính
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfidence("medium")}
                                className={`py-3 px-3 rounded-xl border transition ${
                                  confidence === "medium"
                                    ? "bg-amber-600 text-white border-amber-600 shadow-md"
                                    : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                🟡 Còn mơ hồ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfidence("low")}
                                className={`py-3 px-3 rounded-xl border transition ${
                                  confidence === "low"
                                    ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-md"
                                    : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                🔴 Cần giảng lại
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                              2. Câu hỏi hoặc phần kiến thức em muốn trao đổi sâu hơn:
                            </label>
                            <textarea
                              rows="3"
                              required
                              value={interestNote}
                              onChange={(e) => setInterestNote(e.target.value)}
                              placeholder={`Ví dụ: Em muốn tìm hiểu rõ hơn về tính thực tiễn trong cải cách của ${stripRichHtml(currentReform.title)}...`}
                              className="w-full rounded-xl border border-gray-300 p-3 text-xs sm:text-sm focus:outline-none focus:border-[#8B1A1A]"
                            />
                          </div>

                          <button
                            type="submit"
                            className="px-6 py-2.5 rounded-xl bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold uppercase tracking-wider shadow transition"
                          >
                            Gửi Câu Hỏi Cho Thầy/Cô
                          </button>
                        </form>
                      )}
                      </div>
                      )}
                    </div>
                  );
                }

                // CÁC MỤC TỰ TẠO KHÁC
                const customSecObj = (currentReform?.sections || []).find((s) => s && s.id === sec.id);
                const hasCustomBlocks = Array.isArray(customSecObj?.blocks) && customSecObj.blocks.length > 0;
                const customTitle = customSecObj?.title || sec.label;

                return (
                  <div
                    key={sec.id}
                    className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-lg border border-stone-200 space-y-6"
                  >
                    <div className="flex items-center gap-3 border-b border-stone-200 pb-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                        <Folder className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2
                          className="font-bold uppercase text-lg sm:text-xl"
                          style={{
                            fontFamily: getFontFamilyCss(customSecObj?.titleFont || tabTypo.headingFont),
                            ...(customSecObj?.titleSize ? { fontSize: customSecObj.titleSize } : {}),
                            color: customSecObj?.titleColor || tabTypo.headingColor || "#8B1A1A"
                          }}
                        >
                          <FormattedText text={customTitle} />
                        </h2>
                        {customSecObj?.subtitle ? (
                          <FormattedText
                            as="p"
                            text={customSecObj.subtitle}
                            className="text-xs sm:text-sm text-gray-500 mt-0.5 leading-relaxed"
                            style={{
                              ...(customSecObj?.subtitleFont ? { fontFamily: getFontFamilyCss(customSecObj.subtitleFont) } : {}),
                              ...(customSecObj?.subtitleSize ? { fontSize: customSecObj.subtitleSize } : {}),
                              ...(customSecObj?.subtitleColor ? { color: customSecObj.subtitleColor } : {})
                            }}
                          />
                        ) : null}
                      </div>
                    </div>

                    {hasCustomBlocks ? (
                      <div className="space-y-4">
                        {customSecObj.blocks.map((blk, bIdx) => renderDynamicBlock(blk, bIdx, tabTypo, customSecObj))}
                      </div>
                    ) : (
                      <div className="text-sm sm:text-base leading-relaxed text-stone-800 text-left break-words">
                        <p>{customSecObj?.content || "Nội dung phân mục đang được cập nhật."}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ================= 7. FOOTER CHÂN TRANG ================= */}
      <footer className="bg-[#0F2942] text-white py-10 px-4 sm:px-8 mt-auto border-t border-stone-700">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white p-1 rounded overflow-hidden">
              <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
            </div>
            <div>
              <strong className="font-serif text-lg tracking-wide block">{siteData.projectTitle}</strong>
              <p className="text-xs text-stone-400">Không Gian Học Liệu Số • Chủ Đề 5 Lịch Sử 11</p>
            </div>
          </div>

          <div className="text-center md:text-right text-xs text-stone-400 space-y-1">
            <p>Phát triển nhằm mục đích đổi mới phương pháp dạy & học Lịch sử.</p>
            <p>© 2026 Đại Việt Duy Tân • Tích hợp Google Sites Real-time Editor & Supabase</p>
          </div>
        </div>
      </footer>

      {/* ================= MODAL XEM TRƯỚC TÀI LIỆU (PDF / ẢNH / VIDEO) ================= */}
      {previewResourceItem && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewResourceItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-stone-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 mr-2">
                  {previewResourceItem.tag || previewResourceItem.type || "Tài liệu"}
                </span>
                <h3 className="font-bold text-sm sm:text-base text-[#0F2942] break-words">
                  {previewResourceItem.name}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewResourceItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mở tab mới</span>
                </a>
                <a
                  href={previewResourceItem.url}
                  download={previewResourceItem.name || true}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tải về</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewResourceItem(null)}
                  className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-600 cursor-pointer"
                  aria-label="Đóng xem trước"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-stone-900/95 flex items-center justify-center overflow-auto p-2 sm:p-4 min-h-[320px]">
              {previewResourceItem.kind === "pdf" && (
                <iframe
                  src={previewResourceItem.url}
                  title={previewResourceItem.name}
                  className="w-full h-[72vh] rounded-lg bg-white border-0"
                />
              )}
              {previewResourceItem.kind === "image" && (
                <img
                  src={previewResourceItem.url}
                  alt={previewResourceItem.name}
                  className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-lg"
                />
              )}
              {previewResourceItem.kind === "video" && (
                <video
                  src={previewResourceItem.url}
                  controls
                  autoPlay
                  className="max-w-full max-h-[75vh] rounded-lg shadow-lg bg-black"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= THÔNG BÁO PHIÊN BẢN MỚI (CHỐNG CACHE CŨ TRÊN TRÌNH DUYỆT) ================= */}
      {hasNewVersion && (
        <div className="fixed bottom-4 right-4 z-[80] max-w-sm bg-[#0F2942] text-white px-4 py-3 rounded-2xl shadow-2xl border border-amber-400/60 flex items-center gap-3 animate-in slide-in-from-bottom-4">
          <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4 animate-spin" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-amber-200">Đã có phiên bản cập nhật mới</p>
            <p className="text-[11px] text-slate-300">Bấm cập nhật để đồng bộ giao diện & tính năng mới nhất.</p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold shrink-0 cursor-pointer transition"
          >
            Cập nhật
          </button>
        </div>
      )}

      {/* ================= MODAL KHẢO SÁT & ĐỌC TƯ LIỆU BÀI HỌC ================= */}
      {selectedReform && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border-t-4 border-[#8B1A1A] my-6">
            <div className="flex items-start justify-between mb-3 pb-2 border-b border-stone-200">
              <div>
                <span className="text-xs font-bold uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                  <FormattedText as="span" text={selectedReform.period} />
                </span>
                <h3 className="font-montserrat font-black text-xl text-[#8B1A1A] uppercase mt-1">
                  Chuyên Đề: <FormattedText as="span" text={selectedReform.title} />
                </h3>
              </div>
              <button
                onClick={() => setSelectedReform(null)}
                className="p-1 rounded hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tóm tắt tư liệu */}
            <div className="mb-4 bg-stone-50 p-4 rounded-xl border border-stone-200 text-xs sm:text-sm text-gray-700 leading-relaxed">
              <p className="font-semibold text-[#0F2942] mb-1">Tóm tắt tư liệu trọng tâm:</p>
              <FormattedText as="div" text={selectedReform.summary} />
            </div>

            {!submittedNote ? (
              <form onSubmit={handlePreLessonSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-2">
                    1. Mức độ nắm bắt của em về cuộc cải cách này:
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setConfidence("high")}
                      className={`py-2 px-2 rounded-lg border transition ${
                        confidence === "high"
                          ? "bg-green-700 text-white border-green-700 shadow"
                          : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      🟢 Đã nắm ý chính
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfidence("medium")}
                      className={`py-2 px-2 rounded-lg border transition ${
                        confidence === "medium"
                          ? "bg-amber-600 text-white border-amber-600 shadow"
                          : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      🟡 Còn mơ hồ
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfidence("low")}
                      className={`py-2 px-2 rounded-lg border transition ${
                        confidence === "low"
                          ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow"
                          : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      🔴 Cần giảng lại
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    2. Phần em chưa hiểu hoặc câu hỏi muốn gửi Giáo viên:
                  </label>
                  <textarea
                    rows="3"
                    value={interestNote}
                    onChange={(e) => setInterestNote(e.target.value)}
                    placeholder={`Ví dụ: Em muốn tìm hiểu sâu hơn về cải cách tiền giấy của ${stripRichHtml(selectedReform.title)}...`}
                    className="w-full rounded-lg border border-gray-300 p-3 text-xs sm:text-sm focus:outline-none focus:border-[#8B1A1A]"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReform(null)}
                    className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-100"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg text-xs font-bold bg-[#8B1A1A] text-white hover:bg-[#6e1414] shadow"
                  >
                    Gửi Về Bảng Quản Trị Giáo Viên
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto" />
                <p className="text-sm font-bold text-green-900">
                  Đã ghi nhận vào hệ thống Quản trị của Giáo viên!
                </p>
                <p className="text-xs text-green-700">
                  Thầy cô sẽ đọc câu hỏi của em trong bảng thống kê LMS để giải đáp trong tiết học tới.
                </p>
                <button
                  onClick={() => setSelectedReform(null)}
                  className="mt-3 px-4 py-1.5 rounded-lg bg-green-700 text-white text-xs font-bold"
                >
                  Hoàn Tất
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL THÊM KHỐI MỚI ================= */}
      {showAddBlockModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-200">
              <h3 className="font-montserrat font-bold text-base text-[#0F2942] uppercase">
                Thêm Khối Component Mới Vào Trang
              </h3>
              <button
                onClick={() => setShowAddBlockModal(false)}
                className="p-1 rounded-full hover:bg-stone-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {[
                { id: "notice", name: "Thông báo & Dặn dò", icon: Bell, desc: "Ghim lời dặn dò, hạn nộp bài của giáo viên" },
                { id: "video", name: "Video Phim Tư liệu", icon: Video, desc: "Nhúng liên kết video YouTube bài giảng" },
                { id: "quote", name: "Trích dẫn Lịch sử", icon: Quote, desc: "Câu danh ngôn, lời dặn của các bậc tiền nhân" },
                { id: "faq", name: "Hỏi Đáp Thảo Luận (FAQ)", icon: HelpCircle, desc: "Câu hỏi gợi mở tư duy cho học sinh thảo luận" },
                { id: "resources", name: "Kho Tư liệu Tải về", icon: FileText, desc: "Đường dẫn file PDF, bản đồ số hóa" }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedBlockType(item.id)}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${
                      selectedBlockType === item.id
                        ? "border-[#8B1A1A] bg-red-50/50 shadow-sm"
                        : "border-stone-200 hover:border-stone-400 bg-white"
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${selectedBlockType === item.id ? "bg-[#8B1A1A] text-white" : "bg-stone-100 text-stone-700"}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <strong className="text-xs font-bold text-[#0F2942] block">{item.name}</strong>
                      <p className="text-[11px] text-gray-500 leading-tight mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddBlockModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 hover:bg-stone-100"
              >
                Đóng
              </button>
              <button
                onClick={handleCreateBlock}
                className="px-5 py-2 rounded-lg text-xs font-bold bg-[#8B1A1A] hover:bg-[#6e1414] text-white shadow"
              >
                Tạo Khối Này Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= COMPONENT REAL-TIME EDITOR MODAL ================= */}
      <ComponentEditorModal
        isOpen={!!editorTarget}
        onClose={() => setEditorTarget(null)}
        editTarget={editorTarget}
      />

      {/* ================= GOOGLE SITES LIVE FLOATING TOOLBAR ================= */}
      <GoogleSitesLiveToolbar
        onOpenAddBlock={() => setShowAddBlockModal(true)}
        onOpenDashboardTab={handleOpenDashboardTab}
      />

      {/* ================= MODAL ĐĂNG NHẬP & ĐĂNG KÝ ================= */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => {
          setShowAuthModal(false);
          setAuthNoticeMessage("");
        }}
        initialTab={authModalTab}
        noticeMessage={authNoticeMessage}
      />
    </div>
  );
}