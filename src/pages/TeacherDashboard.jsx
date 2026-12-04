import React, { useState, useEffect } from "react";
import { useAppStore, isSystemActivityMessage, compareVietnameseStudentNames } from "../store/useAppStore";
import { useAuthStore } from "../store/useAuthStore";
import DaiVietLogo from "../components/common/DaiVietLogo";
import {
  DEFAULT_TABS_CONFIG,
  DEFAULT_MAIN_TABS,
  DEFAULT_CLASSES,
  parseRosterText,
  createDefaultSectionBlock,
  getEmbedYoutubeUrl,
  getEmbedUrl,
  getEmbedPlatformInfo,
  extractIframeSrc
} from "../data/lessonsData";
import {
  Palette,
  Layers,
  Users,
  BarChart3,
  Eye,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Image as ImageIcon,
  Folder,
  ArrowUp,
  ArrowDown,
  Check,
  AlertTriangle,
  MessageSquare,
  Clock,
  Video,
  Bell,
  Quote,
  HelpCircle,
  FileText,
  Search,
  UserPlus,
  UserCheck,
  Upload,
  Lock,
  Unlock,
  KeyRound,
  Shield,
  GraduationCap,
  BookOpen,
  ArrowLeft,
  Filter,
  Monitor,
  Smartphone,
  CheckCircle2,
  X,
  ExternalLink,
  Type,
  Sliders,
  Edit3,
  Home,
  Crown,
  Scroll,
  Landmark,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Cloud,
  Database,
  Copy,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Flame,
  Activity,
  Send,
  PieChart,
  Settings,
  AlertCircle,
  Lightbulb,
  MousePointerClick,
  LayoutPanelLeft,
  Columns2,
  MessageSquareQuote,
  Info,
  Box,
  ClipboardCheck,
  GripVertical
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";

import { AVAILABLE_FONTS, getFontFamilyCss, getFontDisplayName } from "../data/fontsData";
import FontPickerDropdown from "../components/common/FontPickerDropdown";
import InlineTypographyToolbar from "../components/common/InlineTypographyToolbar";
import MediaUploadPicker from "../components/common/MediaUploadPicker";
import UiTooltip from "../components/common/Tooltip";
import TextFormatContextMenu from "../components/common/TextFormatContextMenu";
import { RichTextContextEditor, ContextEditableInput } from "../components/common/RichTextContextEditor";
import Model3DBlockEditor from "../components/common/Model3DBlockEditor";
import Model3DViewer from "../components/common/Model3DViewer";
import OpenQuestionBlock from "../components/common/OpenQuestionBlock";
import SurveyBlock from "../components/common/SurveyBlock";
import SurveyBlockEditor from "../components/common/SurveyBlockEditor";
import { FormattedText, stripRichHtml } from "../utils/richTextUtils";
import { convertGoogleDriveUrl, getSafeMediaUrl } from "../utils/mediaUtils";
import { uploadMediaToSupabaseStorage } from "../lib/supabaseClient";

export default function TeacherDashboard({ onExitToSite, initialTab }) {
  const {
    siteData,
    updateSiteData,
    updateReform,
    addReform,
    deleteReform,
    updateReformSection,
    addReformSectionBlock,
    updateReformSectionBlock,
    deleteReformSectionBlock,
    moveReformSectionBlock,
    addCustomBlock,
    updateCustomBlock,
    deleteCustomBlock,
    moveCustomBlock,
    addFaqItem,
    updateFaqItem,
    deleteFaqItem,
    addResourceItem,
    updateResourceItem,
    deleteResourceItem,
    updateTabConfig,
    moveTabConfig,
    addTabConfig,
    deleteTabConfig,
    updateMainTab,
    moveMainTab,
    addMainTab,
    deleteMainTab,
    updateTabSectionsConfig,
    updateTabTypography,
    resetSiteData,
    studentLogs,
    classesList,
    addClass,
    updateClass,
    deleteClass,
    uploadClassRoster,
    fetchSiteDataFromSupabase,
    subscribeToSiteDataSync,
    fetchStudentLogs,
    isSaveSuccess,
    activeMainTabId,
    setActiveMainTabId,
    cloudSyncStatus,
    lastSyncedAt,
    cloudSyncError,
    syncToSupabase,
    replyToStudentLog,
    updateStudentInfoAndClass
  } = useAppStore();

  const {
    currentUser,
    users,
    addUser,
    updateUser,
    toggleUserStatus,
    resetUserPassword,
    deleteUser,
    approveTeacher,
    rejectTeacher,
    promoteUserToAdmin,
    changeUserRole,
    fetchUsersFromSupabase
  } = useAuthStore();

  useEffect(() => {
    if (fetchSiteDataFromSupabase) {
      fetchSiteDataFromSupabase({ silent: true, checkTimestampOnly: true });
    }
    if (fetchUsersFromSupabase) {
      fetchUsersFromSupabase();
    }
    const unsubscribeSync = typeof subscribeToSiteDataSync === "function" ? subscribeToSiteDataSync() : () => {};
    return () => unsubscribeSync();
  }, []);

  const pendingTeachers = users.filter((u) => u.role === "teacher" && u.status === "pending_approval");

  const handleApproveTeacher = async (userId, teacherName) => {
    const res = await approveTeacher(userId);
    if (res.success) {
      setActionToast(`✓ Đã phê duyệt giáo viên ${teacherName}! Tài khoản hiện có thể đăng nhập.`);
      setTimeout(() => setActionToast(null), 4000);
    }
  };

  const handleRejectTeacher = async (userId, teacherName) => {
    if (window.confirm(`Bạn có chắc chắn muốn từ chối phê duyệt tài khoản giáo viên ${teacherName}?`)) {
      const res = await rejectTeacher(userId);
      if (res.success) {
        setActionToast(`Đã từ chối tài khoản giáo viên ${teacherName}.`);
        setTimeout(() => setActionToast(null), 4000);
      }
    }
  };

  // State cho Supabase Cloud
  const [manualSyncMsg, setManualSyncMsg] = useState(null);
  const [isManualSyncing, setIsManualSyncing] = useState(false);

  // State quản lý LMS Analytics nâng cao: Theo dõi theo Lớp, Hotspot & Xuất Excel
  const [selectedClassFilter, setSelectedClassFilter] = useState("all"); // 'all' | '11A1' | '11A2' | '11A3'...
  const [selectedStudentForHotspot, setSelectedStudentForHotspot] = useState(null);
  const [teacherReplyText, setTeacherReplyText] = useState("");
  const [replySuccessToast, setReplySuccessToast] = useState(false);
  const [exportToast, setExportToast] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Quản lý Lớp học & Đối chiếu danh sách học sinh (Roster Reconciliation)
  const [showClassManageModal, setShowClassManageModal] = useState(false);
  const [showRosterUploadModal, setShowRosterUploadModal] = useState(false);
  const [rosterUploadTargetClass, setRosterUploadTargetClass] = useState("");
  const [rosterUploadText, setRosterUploadText] = useState("");
  const [newClassForm, setNewClassForm] = useState({
    id: "",
    name: "",
    grade: "11",
    teacherId: "",
    teacherName: currentUser?.role === "teacher" ? currentUser.name : ""
  });
  const [rosterSearchTerm, setRosterSearchTerm] = useState("");
  const [rosterStatusFilter, setRosterStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive' | 'need_help'
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPerPage, setRosterPerPage] = useState(15); // 15 | 30 | 50 | 'all'
  const [copyAbsentToast, setCopyAbsentToast] = useState(null);
  const [actionToast, setActionToast] = useState(null);

  // Bộ lọc nâng cao theo trường dữ liệu (LMS Analytics)
  const [filterConfidence, setFilterConfidence] = useState("all"); // 'all' | 'high' | 'medium' | 'low'
  const [filterHasQuestion, setFilterHasQuestion] = useState("all"); // 'all' | 'yes' | 'no'
  const [filterTeacher, setFilterTeacher] = useState("all"); // for admin: 'all' | teacherName
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Bộ lọc và quản lý cho Quản trị Lớp học
  const [classGradeFilter, setClassGradeFilter] = useState("all"); // 'all' | '10' | '11' | '12'
  const [classTeacherFilter, setClassTeacherFilter] = useState("all"); // 'all' | teacherName
  const [classSearchTerm, setClassSearchTerm] = useState("");
  const [classStatusFilter, setClassStatusFilter] = useState("all"); // 'all' | 'has_students' | 'empty'
  const [classScopeFilter, setClassScopeFilter] = useState(currentUser?.role === "teacher" ? "my_classes" : "all"); // 'my_classes' | 'all'
  const [editingClass, setEditingClass] = useState(null); // class object being edited

  // Lấy thông tin Host và Project ID động từ biến môi trường (không hardcode)
  const supabaseEnvUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  let supabaseHostDisplay = "Chưa cấu hình .env";
  let supabaseProjectId = "";
  if (supabaseEnvUrl) {
    try {
      const parsedUrl = new URL(supabaseEnvUrl);
      supabaseHostDisplay = parsedUrl.hostname;
      supabaseProjectId = parsedUrl.hostname.split(".")[0];
    } catch (_) {
      supabaseHostDisplay = supabaseEnvUrl;
    }
  }

  const handleManualCloudSync = async () => {
    setIsManualSyncing(true);
    setManualSyncMsg(null);
    const res = await syncToSupabase(true);
    setIsManualSyncing(false);
    if (res?.success) {
      setManualSyncMsg("Đã đồng bộ toàn bộ học liệu & cấu hình lên Supabase Cloud thành công!");
    } else if (res?.pendingSetup) {
      setManualSyncMsg("Đã lưu các trường cơ bản. Để lưu toàn bộ video, YouTube & form, vui lòng mở Thiết Lập Cloud và chạy SQL!");
    } else {
      setManualSyncMsg("Lỗi đồng bộ: " + (res?.error || "Không thể kết nối Supabase Cloud"));
    }
    setTimeout(() => setManualSyncMsg(null), 5000);
  };

  // Navigation tab chính trong Dashboard: 'cms' (Google Sites) | 'analytics' (LMS) | 'users' (Quản lý User)
  const [activeTab, setActiveTab] = useState(
    initialTab || (currentUser?.role === "admin" ? "users" : "cms")
  );

  // Tab cấp 1 đang được chọn trong CMS: 'home' | 'ho-quy-ly' | 'le-thanh-tong' | 'minh-mang' | 'tabs-manager' | custom id
  const [selectedMainTabId, setSelectedMainTabId] = useState(activeMainTabId || "home");

  // Sub-tab trong CMS Builder khi đang chọn Tab Home: 'brand' | 'banner' | 'intro' | 'reforms' | 'blocks' | 'typography' | 'tabs-manager'
  const [cmsSection, setCmsSection] = useState("brand");

  // State xem trước phông chữ Realtime khi rê chuột (Hover Preview)
  const [hoveredHeadingFont, setHoveredHeadingFont] = useState(null);
  const [hoveredDescFont, setHoveredDescFont] = useState(null);

  // Sub-tabs cho từng Tab lớn trong Dashboard:
  // Tab 2 LMS Analytics: 'overview' (Tổng quan sĩ số & KPI) | 'distribution' (Biểu đồ hiểu bài & Hotspot) | 'students' (Danh sách học sinh chi tiết) | 'classes' (Quản lý lớp & Roster)
  const [analyticsSubTab, setAnalyticsSubTab] = useState("overview");

  // Tab 3 Quản lý User: 'all' (Tất cả tài khoản) | 'pending' (Giáo viên chờ duyệt) | 'create' (Cấp tài khoản mới)
  const [usersSubTab, setUsersSubTab] = useState("all");

  // State menu công cụ hệ thống trên Header
  const [showToolsMenu, setShowToolsMenu] = useState(false);

  // Sub-tab khi đang chọn một Tab Chuyên đề cụ thể (Hồ Quý Ly, Lê Thánh Tông...):
  // 'overview' | 'context' | 'content' | 'significance' | 'resources'
  const [topicSubSection, setTopicSubSection] = useState("overview");

  // State ngăn kéo tinh chỉnh Phông chữ & Cấu trúc phân mục riêng của Tab Chuyên đề
  const [showTopicTypography, setShowTopicTypography] = useState(false);
  const [showTopicStructure, setShowTopicStructure] = useState(false);

  // State kéo thả sắp xếp thứ tự các phân mục con (tabs) trong chuyên đề
  const [draggedSubTabId, setDraggedSubTabId] = useState(null);
  const [dragOverSubTabId, setDragOverSubTabId] = useState(null);

  // State tải file trực tiếp (PDF / Ảnh / Video) trong khối Tài Liệu Mở Rộng lên Supabase Storage
  const [uploadingResourceKey, setUploadingResourceKey] = useState(null);
  const [resourceUploadError, setResourceUploadError] = useState(null);

  // State mở nhanh Menu Định dạng (Font/Cỡ/Màu) bằng nút icon trên từng khối
  const [blockTypoMenu, setBlockTypoMenu] = useState(null);

  // State thu gọn / mở rộng từng khối để giáo viên dễ theo dõi & thanh chèn (+) dưới mỗi khối
  const [collapsedBlockIds, setCollapsedBlockIds] = useState({});
  const [insertAfterMenuKey, setInsertAfterMenuKey] = useState(null);

  // State chỉnh sửa thông tin & xếp lớp học sinh (Chỉ Admin & Giáo viên)
  const [editingStudentInfo, setEditingStudentInfo] = useState(null);
  const [studentEditToast, setStudentEditToast] = useState(null);

  // State cho Modal Tạo Tab Cấp 1 Mới
  const [showAddMainTabModal, setShowAddMainTabModal] = useState(false);
  const [newMainTabData, setNewMainTabData] = useState({
    title: "",
    subtitle: "",
    period: "Thế kỷ ...",
    icon: "scroll",
    imageUrl: "/images/ho-quy-ly.jpg"
  });

  // State Modal Thêm Phân Mục Con Mới & Modal Xác Nhận Xóa Phân Mục Con (kèm xóa toàn bộ blocks con)
  const [showAddSubSectionModal, setShowAddSubSectionModal] = useState(false);
  const [newSubSectionForm, setNewSubSectionForm] = useState({
    label: "",
    icon: "book",
    visible: true
  });
  const [sectionToDelete, setSectionToDelete] = useState(null); // { id, label, blocksCount, blocks: [...] }
  const [newSubSectionLabel, setNewSubSectionLabel] = useState("");

  // Bộ lọc cho LMS Analytics
  const [filterReform, setFilterReform] = useState("all");

  // State cho Quản lý User (Admin & Teacher)
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Form Thêm/Sửa User
  const [newUserData, setNewUserData] = useState({
    name: "",
    username: "",
    email: "",
    password: "123",
    role: "student",
    className: "11A1",
    subject: "Lịch sử"
  });

  // State cho Đổi tên Sub-tab Home trực tiếp
  const [editingSubTabId, setEditingSubTabId] = useState(null);
  const [editingSubTabLabel, setEditingSubTabLabel] = useState("");

  // State cho mở MediaUploadPicker của từng cuộc cải cách & banner
  const [activeMediaPickerReformId, setActiveMediaPickerReformId] = useState(null);
  const [showHeroMediaPicker, setShowHeroMediaPicker] = useState(false);

  // State cho Modal Thêm Cải cách mới
  const [showAddReformModal, setShowAddReformModal] = useState(false);
  const [newReformData, setNewReformData] = useState({
    id: "",
    title: "",
    period: "Thế kỷ ...",
    summary: "",
    imageUrl: "/images/ho-quy-ly.jpg",
    mediaType: "image",
    displayMode: "standard",
    overlayText: "",
    isReady: true,
    tag: ""
  });

  // State cho Modal Thêm Custom Block Google Sites
  const [showAddBlockModal, setShowAddBlockModal] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState("notice");

  // Preview Mode: 'desktop' | 'mobile' + tab đang xem trước
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [showLivePreviewModal, setShowLivePreviewModal] = useState(false);
  const [previewTabId, setPreviewTabId] = useState("home");

  // Handler tạo User mới
  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUserData.name || !newUserData.email) return;

    const res = addUser(newUserData);
    if (res.success) {
      setShowAddUserModal(false);
      setUsersSubTab("all");
      const roleLabel = newUserData.role === "admin" ? "Quản Trị Viên (Admin)" : newUserData.role === "teacher" ? "Giáo Viên" : "Học Sinh";
      setActionToast(`✓ Đã tạo thành công tài khoản cho ${newUserData.name} (${roleLabel})!`);
      setTimeout(() => setActionToast(null), 4000);
      setNewUserData({
        name: "",
        username: "",
        email: "",
        password: "123",
        role: "student",
        className: "11A1",
        subject: "Lịch sử"
      });
    } else {
      alert(res.message);
    }
  };

  // Handler thêm Cải cách mới
  const handleCreateReform = (e) => {
    e.preventDefault();
    if (!newReformData.title) return;
    const cleanId = newReformData.id.trim() || newReformData.title.toLowerCase().replace(/[\s\W]+/g, "-");
    addReform({
      ...newReformData,
      id: cleanId,
      sections: [
        { title: "Bối cảnh lịch sử", content: "Nội dung bối cảnh đang được biên soạn..." },
        { title: "Nội dung cải cách", content: "Nội dung cải cách đang được biên soạn..." },
        { title: "Ý nghĩa & Bài học", content: "Ý nghĩa và bài học lịch sử..." }
      ]
    });
    setShowAddReformModal(false);
    setNewReformData({
      id: "",
      title: "",
      period: "Thế kỷ ...",
      summary: "",
      imageUrl: "/images/ho-quy-ly.jpg",
      mediaType: "image",
      displayMode: "standard",
      overlayText: "",
      isReady: true,
      tag: ""
    });
  };

  // Handler thêm Custom Block Google Sites mới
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
        title: "Câu hỏi Gợi mở Thảo luận",
        subtitle: "Thảo luận nhóm",
        items: [
          { q: "Câu hỏi thảo luận 1?", a: "Gợi ý trả lời cho học sinh..." },
          { q: "Câu hỏi thảo luận 2?", a: "Gợi ý trả lời cho học sinh..." }
        ]
      };
    } else if (selectedBlockType === "resources") {
      block = {
        ...block,
        title: "Tài liệu Học tập & Tham khảo",
        subtitle: "Tải về hoặc đọc trực tuyến",
        links: [
          { name: "Tài liệu chuyên đề PDF", type: "PDF", url: "#", tag: "Mới" },
          { name: "Bản đồ lịch sử số hóa", type: "Ảnh chất lượng cao", url: "#", tag: "Tư liệu" }
        ]
      };
    }

    addCustomBlock(block);
    setShowAddBlockModal(false);
  };

  // Handler tạo Tab Cấp 1 Mới
  const handleCreateMainTab = (e) => {
    e.preventDefault();
    if (!newMainTabData.title.trim()) return;
    const cleanId = newMainTabData.title.toLowerCase().trim().replace(/[\s\W]+/g, "-");
    const newTab = {
      id: cleanId,
      title: newMainTabData.title.toUpperCase().trim(),
      reformId: cleanId,
      icon: newMainTabData.icon || "scroll",
      visible: true,
      isCore: false,
      subtitle: newMainTabData.subtitle || "Chuyên đề lịch sử mở rộng",
      sectionsConfig: [
        { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
        { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
        { id: "content", label: "3. Nội Dung Cải Cách", visible: true },
        { id: "significance", label: "4. Ý Nghĩa & Di Sản", visible: true },
        { id: "resources", label: "5. Tư Liệu & Khảo Sát", visible: true }
      ],
      typography: {
        headingFont: "montserrat",
        headingSize: "32px",
        headingColor: "#8B1A1A",
        descFont: "sans",
        descSize: "18px",
        descColor: "#1E293B",
        pageBgColor: "#FAF7EE"
      }
    };

    addMainTab(newTab);
    addReform({
      id: cleanId,
      title: newMainTabData.title.toUpperCase().trim(),
      period: newMainTabData.period || "Thời phong kiến",
      summary: newMainTabData.subtitle || "Chuyên đề lịch sử mở rộng",
      imageUrl: newMainTabData.imageUrl || "/images/ho-quy-ly.jpg",
      isReady: true,
      tag: "Chuyên đề mở rộng",
      sections: [
        { title: "Bối cảnh lịch sử", content: "Nội dung bối cảnh lịch sử đang được biên soạn..." },
        { title: "Nội dung cải cách", content: "Nội dung cải cách đang được biên soạn..." },
        { title: "Ý nghĩa & Bài học", content: "Ý nghĩa lịch sử và bài học kinh nghiệm..." }
      ]
    });

    setSelectedMainTabId(cleanId);
    setTopicSubSection("overview");
    setShowAddMainTabModal(false);
    setNewMainTabData({
      title: "",
      subtitle: "",
      period: "Thế kỷ ...",
      icon: "scroll",
      imageUrl: "/images/ho-quy-ly.jpg"
    });
  };

  // Danh sách các lớp học từ store classesList (chỉ dùng dữ liệu thực, không fallback demo)
  const classListToUse = Array.isArray(classesList) ? classesList : [];

  // Vai trò người dùng và phân quyền lớp học
  const isTeacher = currentUser?.role === "teacher";
  const isAdmin = currentUser?.role === "admin";

  const isMyClass = (cls) => {
    if (!cls) return false;
    if (isAdmin) return true;
    if (cls.teacherId && currentUser?.id && String(cls.teacherId) === String(currentUser.id)) return true;
    if (cls.teacherName && currentUser?.name && cls.teacherName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()) return true;
    if (cls.teacherEmail && currentUser?.email && cls.teacherEmail.trim().toLowerCase() === currentUser.email.trim().toLowerCase()) return true;
    return false;
  };

  const canManageClass = (cls) => {
    if (!cls) return false;
    if (isAdmin) return true;
    return isMyClass(cls);
  };

  const myClasses = classListToUse.filter(isMyClass);

  // Danh sách giáo viên thật trong trường (từ users store hoặc từ các lớp đã phân công)
  const availableTeachers = Array.from(
    new Set([
      ...users.filter((u) => u.role === "teacher" || u.role === "admin").map((u) => u.name),
      ...classListToUse.map((c) => c.teacherName).filter(Boolean)
    ])
  ).filter((t) => t && t !== "Chưa phân công");

  const availableClasses = Array.from(
    new Set([
      ...classListToUse.map((c) => c.id),
      ...studentLogs.map((l) => l.className)
    ].filter(Boolean))
  ).sort();

  const formatClassName = (cls) => {
    if (!cls) return "";
    const nameStr = typeof cls === "string" ? cls : (cls.name || cls.id || "");
    const clean = nameStr.trim();
    if (clean.toLowerCase().startsWith("lớp")) return clean;
    return `Lớp ${clean}`;
  };

  // ================= 1. ĐỐI CHIẾU HỌC SINH (RECONCILIATION ENGINE) =================
  // Kết hợp Danh sách Sĩ số Lớp của Giáo viên với Nhật ký Đăng nhập / Nộp bài của Học sinh
  const reconciledStudents = React.useMemo(() => {
    let targetClasses = classListToUse;
    if (selectedClassFilter !== "all") {
      targetClasses = classListToUse.filter((c) => c.id === selectedClassFilter);
    } else if (isTeacher && classScopeFilter === "my_classes") {
      targetClasses = myClasses;
    }

    const requiredSurveyReformIds = new Set(
      (siteData?.reformsList || [])
        .filter((r) =>
          (r?.sections || []).some((sec) =>
            (sec?.blocks || []).some((b) => b?.type === "survey" && b?.requireSurveyForCompletion)
          )
        )
        .map((r) => r.id)
    );

    const list = [];
    const matchedLogIds = new Set();
    const processedStudentKeys = new Set();

    // Duyệt qua từng học sinh trong danh sách chính thức của lớp
    targetClasses.forEach((cls) => {
      const roster = cls.students || [];
      roster.forEach((student, idx) => {
        const cleanName = (student.name || "").trim();
        const normName = cleanName.toLowerCase();
        const key = `${cls.id}::${normName}`;
        processedStudentKeys.add(key);

        // Tìm kiếm bản ghi trong studentLogs (ưu tiên khớp cùng lớp và tên)
        const matchedLog =
          studentLogs.find(
            (l) =>
              l.className === cls.id &&
              (l.studentName || "").trim().toLowerCase() === normName
          ) ||
          studentLogs.find(
            (l) => (l.studentName || "").trim().toLowerCase() === normName
          );

        if (matchedLog) {
          matchedLogIds.add(matchedLog.id);
        }

        // Tìm kiếm trong danh sách tài khoản đã đăng ký/đăng nhập
        const matchedUser = users.find(
          (u) =>
            (u.className === cls.id || u.className === cls.name || !u.className) &&
            ((u.name || "").trim().toLowerCase() === normName ||
              (u.email && student.email && u.email.toLowerCase() === student.email.toLowerCase()))
        );

        const isLoggedIn = !!matchedLog || !!matchedUser;
        const mainHotspot = matchedLog?.hotspots?.reduce((max, h) =>
          h.dwellScore > (max?.dwellScore || 0) ? h : max,
          null
        );
        const rawQuestion = (matchedLog?.question || "").trim();
        const isSysQuestion = isSystemActivityMessage(rawQuestion);
        const realQuestion = isSysQuestion ? "" : rawQuestion;
        const activityNote =
          matchedLog?.activityNote ||
          (isSysQuestion ? rawQuestion : "") ||
          (isLoggedIn ? "Đang tham gia học liệu" : "");
        const hasSubmittedSurvey = Boolean(
          matchedLog && (matchedLog.surveyCompleted || (!isSysQuestion && rawQuestion.length > 0))
        );
        const effReformId = matchedLog?.reformId || "all";
        const requiresSurveyForThisStudent =
          requiredSurveyReformIds.size > 0 &&
          (effReformId === "all" || requiredSurveyReformIds.has(effReformId));
        const missingRequiredSurvey = isLoggedIn && requiresSurveyForThisStudent && !hasSubmittedSurvey;

        list.push({
          id: student.id || `HS${cls.id}-${String(idx + 1).padStart(2, "0")}`,
          studentName: cleanName,
          email: matchedUser?.email || student.email || `${normName.replace(/[\s\W]+/g, ".")}@student.edu.vn`,
          className: cls.id,
          classObj: cls,
          teacherName: cls.teacherName || "Chưa phân công",
          isLoggedIn: isLoggedIn,
          matchedLog: matchedLog || null,
          matchedUser: matchedUser || null,
          matchedRoster: student.matchedRoster || (isLoggedIn && !student.selfRegistered),
          selfRegistered: student.selfRegistered || false,
          isVerified: student.isVerified || false,
          reformTitle: matchedLog?.reformTitle || (isLoggedIn ? "Học liệu tổng hợp" : "--"),
          reformId: effReformId,
          timeSpent: matchedLog?.timeSpent || (matchedUser ? "Vừa tham gia" : "--"),
          confidence: matchedLog?.confidence || (isLoggedIn ? "medium" : "none"),
          status: missingRequiredSurvey
            ? "Chưa hoàn thành (thiếu khảo sát)"
            : matchedLog?.status || (isLoggedIn ? "Đang học trực tuyến" : "Chưa đăng nhập"),
          mainHotspot: mainHotspot || null,
          activityNote,
          hasSubmittedSurvey,
          missingRequiredSurvey,
          question: realQuestion || (isLoggedIn ? "Chưa đặt câu hỏi" : "--"),
          teacherReply: matchedLog?.teacherReply || null,
          submissionDate: matchedLog?.submissionDate || matchedLog?.updatedAt || "--"
        });
      });
    });

    // Bổ sung những học sinh có log hoặc login nhưng chưa nằm trong danh sách roster lớp
    studentLogs.forEach((log) => {
      if (selectedClassFilter !== "all" && log.className !== selectedClassFilter) return;
      if (matchedLogIds.has(log.id)) return;
      const normName = (log.studentName || "").trim().toLowerCase();
      const key = `${log.className || "11A1"}::${normName}`;
      if (processedStudentKeys.has(key)) return;

      const clsObj = classListToUse.find((c) => c.id === log.className) || {
        id: log.className || "Chưa xếp lớp",
        name: log.className ? `Lớp ${log.className}` : "Chưa xếp lớp",
        teacherName: "Chưa phân công"
      };

      if (isTeacher && classScopeFilter === "my_classes" && !isMyClass(clsObj)) {
        return;
      }

      processedStudentKeys.add(key);
      const mainHotspot = log.hotspots?.reduce((max, h) =>
        h.dwellScore > (max?.dwellScore || 0) ? h : max,
        null
      );

      const rawLogQuestion = (log.question || "").trim();
      const isSysLogQuestion = isSystemActivityMessage(rawLogQuestion);
      const realLogQuestion = isSysLogQuestion ? "" : rawLogQuestion;
      const logActivityNote = log.activityNote || (isSysLogQuestion ? rawLogQuestion : "") || "Đang tham gia học liệu";

      list.push({
        id: log.id,
        studentName: log.studentName,
        email: `${normName.replace(/[\s\W]+/g, ".")}@student.edu.vn`,
        className: log.className || "Chưa xếp lớp",
        classObj: clsObj,
        teacherName: clsObj.teacherName || "Chưa phân công",
        isLoggedIn: true,
        matchedLog: log,
        matchedUser: null,
        reformTitle: log.reformTitle,
        reformId: log.reformId,
        timeSpent: log.timeSpent,
        confidence: log.confidence,
        status: log.status,
        mainHotspot: mainHotspot || null,
        activityNote: logActivityNote,
        question: realLogQuestion || "Chưa đặt câu hỏi",
        teacherReply: log.teacherReply,
        submissionDate: log.submissionDate || log.updatedAt
      });
    });

    // Bổ sung những học sinh đã đăng ký/đăng nhập từ Supabase users nhưng chưa có trong roster hoặc logs
    users
      .filter((u) => u.role === "student")
      .forEach((user) => {
        const clsName = user.className || "Chưa xếp lớp";
        if (selectedClassFilter !== "all" && clsName !== selectedClassFilter) return;
        const cleanName = (user.name || user.username || "").trim();
        const normName = cleanName.toLowerCase();
        const key = `${clsName}::${normName}`;
        if (processedStudentKeys.has(key)) return;

        const clsObj = classListToUse.find((c) => c.id === clsName) || {
          id: clsName,
          name: `Lớp ${clsName}`,
          teacherName: "Chưa phân công"
        };

        if (isTeacher && classScopeFilter === "my_classes" && !isMyClass(clsObj)) {
          return;
        }

        processedStudentKeys.add(key);
        list.push({
          id: user.id || `HS-${normName}`,
          studentName: cleanName,
          email: user.email || `${normName.replace(/[\s\W]+/g, ".")}@student.edu.vn`,
          className: clsName,
          classObj: clsObj,
          teacherName: clsObj.teacherName || "Chưa phân công",
          isLoggedIn: true,
          matchedLog: null,
          matchedUser: user,
          reformTitle: "Đã vào hệ thống",
          reformId: "all",
          timeSpent: "Trực tuyến",
          confidence: "medium",
          status: "Đang học trực tuyến",
          mainHotspot: null,
          activityNote: "Tài khoản học sinh đã đăng nhập hệ thống",
          question: "Chưa đặt câu hỏi",
          teacherReply: null,
          submissionDate: user.lastLogin || user.created_at || "Vừa xong"
        });
      });

    list.sort((a, b) => {
      if (selectedClassFilter === "all" && a.className !== b.className) {
        return String(a.className || "").localeCompare(String(b.className || ""), "vi");
      }
      return compareVietnameseStudentNames(a.studentName, b.studentName);
    });

    return list;
  }, [selectedClassFilter, classListToUse, studentLogs, users, isTeacher, classScopeFilter, myClasses, isAdmin]);

  // 2. Thống kê theo lớp cho KPI và Biểu đồ
  const totalEnrolled = reconciledStudents.length;
  const activeStudents = reconciledStudents.filter((s) => s.isLoggedIn);
  const inactiveStudents = reconciledStudents.filter((s) => !s.isLoggedIn);

  const activePct = totalEnrolled > 0 ? Math.round((activeStudents.length / totalEnrolled) * 100) : 0;
  const inactivePct = totalEnrolled > 0 ? Math.round((inactiveStudents.length / totalEnrolled) * 100) : 0;

  const highLogs = activeStudents.filter((s) => s.confidence === "high");
  const medLogs = activeStudents.filter((s) => s.confidence === "medium");
  const lowLogs = activeStudents.filter((s) => s.confidence === "low");

  const highPct = activeStudents.length > 0 ? Math.round((highLogs.length / activeStudents.length) * 100) : 0;
  const medPct = activeStudents.length > 0 ? Math.round((medLogs.length / activeStudents.length) * 100) : 0;
  const lowPct = activeStudents.length > 0 ? Math.round((lowLogs.length / activeStudents.length) * 100) : 0;

  const chartData = [
    {
      name: `Đã nắm ý chính (${highLogs.length} HS)`,
      label: "Đã nắm ý chính",
      count: highLogs.length,
      percentage: highPct,
      fill: "#15803d"
    },
    {
      name: `Còn mơ hồ (${medLogs.length} HS)`,
      label: "Còn mơ hồ",
      count: medLogs.length,
      percentage: medPct,
      fill: "#d97706"
    },
    {
      name: `Cần giảng lại (${lowLogs.length} HS)`,
      label: "Cần giảng lại",
      count: lowLogs.length,
      percentage: lowPct,
      fill: "#b91c1c"
    },
    {
      name: `Chưa đăng nhập (${inactiveStudents.length} HS)`,
      label: "Chưa đăng nhập",
      count: inactiveStudents.length,
      percentage: inactivePct,
      fill: "#64748b"
    }
  ];

  // 3. Tìm kiếm và Lọc đa trường cho Nhật ký Học sinh LMS
  const filteredReconciledStudents = React.useMemo(() => {
    let result = reconciledStudents;

    // Lọc theo Chuyên đề
    if (filterReform !== "all") {
      result = result.filter((s) => !s.matchedLog || s.reformId === filterReform);
    }

    // Lọc theo Từ khóa tìm kiếm (Họ tên, mã học sinh, email, lớp)
    if (rosterSearchTerm.trim()) {
      const q = rosterSearchTerm.trim().toLowerCase();
      result = result.filter(
        (s) =>
          s.studentName.toLowerCase().includes(q) ||
          String(s.id).toLowerCase().includes(q) ||
          String(s.email).toLowerCase().includes(q) ||
          String(s.className).toLowerCase().includes(q)
      );
    }

    // Lọc theo Trạng thái vào học
    if (rosterStatusFilter === "active") {
      result = result.filter((s) => s.isLoggedIn);
    } else if (rosterStatusFilter === "inactive") {
      result = result.filter((s) => !s.isLoggedIn);
    } else if (rosterStatusFilter === "need_help") {
      result = result.filter((s) => s.isLoggedIn && s.confidence !== "high");
    } else if (rosterStatusFilter === "missing_survey") {
      result = result.filter((s) => s.missingRequiredSurvey);
    }

    // Lọc theo Mức độ tiếp thu
    if (filterConfidence !== "all") {
      result = result.filter((s) => s.confidence === filterConfidence);
    }

    // Lọc theo Câu hỏi thắc mắc
    if (filterHasQuestion === "yes") {
      result = result.filter((s) => s.question && s.question !== "--" && s.question !== "Chưa đặt câu hỏi");
    } else if (filterHasQuestion === "replied") {
      result = result.filter((s) => s.teacherReply);
    } else if (filterHasQuestion === "no") {
      result = result.filter((s) => !s.question || s.question === "--" || s.question === "Chưa đặt câu hỏi");
    }

    // Lọc theo Giáo viên phụ trách (dành cho Admin)
    if (filterTeacher !== "all") {
      result = result.filter((s) => s.teacherName === filterTeacher);
    }

    return result;
  }, [reconciledStudents, filterReform, rosterSearchTerm, rosterStatusFilter, filterConfidence, filterHasQuestion, filterTeacher]);

  const activeLmsFilterCount = [
    selectedClassFilter !== "all",
    filterReform !== "all",
    rosterStatusFilter !== "all",
    filterConfidence !== "all",
    filterHasQuestion !== "all",
    filterTeacher !== "all"
  ].filter(Boolean).length;

  const handleResetLmsFilters = () => {
    setSelectedClassFilter("all");
    setFilterReform("all");
    setRosterStatusFilter("all");
    setFilterConfidence("all");
    setFilterHasQuestion("all");
    setFilterTeacher("all");
    setRosterSearchTerm("");
    setRosterPage(1);
  };

  // 4. Lọc danh sách lớp học (Sub-tab 4)
  const filteredClasses = React.useMemo(() => {
    let list = classListToUse;

    // Lọc phạm vi Lớp của tôi vs Toàn trường
    if (classScopeFilter === "my_classes") {
      list = list.filter(isMyClass);
    }

    // Lọc theo Khối
    if (classGradeFilter !== "all") {
      list = list.filter((c) => String(c.grade || "11") === String(classGradeFilter));
    }

    // Lọc theo Giáo viên phụ trách
    if (classTeacherFilter !== "all") {
      list = list.filter((c) => c.teacherName === classTeacherFilter);
    }

    // Lọc theo Tình trạng sĩ số
    if (classStatusFilter === "has_students") {
      list = list.filter((c) => (c.students || []).length > 0);
    } else if (classStatusFilter === "empty") {
      list = list.filter((c) => (c.students || []).length === 0);
    }

    // Tìm kiếm lớp
    if (classSearchTerm.trim()) {
      const q = classSearchTerm.trim().toLowerCase();
      list = list.filter(
        (c) =>
          (c.id && c.id.toLowerCase().includes(q)) ||
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.teacherName && c.teacherName.toLowerCase().includes(q))
      );
    }

    return list;
  }, [classListToUse, classScopeFilter, classGradeFilter, classTeacherFilter, classStatusFilter, classSearchTerm, currentUser]);

  const activeClassFilterCount = [
    classScopeFilter !== (isTeacher ? "my_classes" : "all"),
    classGradeFilter !== "all",
    classTeacherFilter !== "all",
    classStatusFilter !== "all",
    !!classSearchTerm.trim()
  ].filter(Boolean).length;

  const handleResetClassFilters = () => {
    setClassScopeFilter(isTeacher ? "my_classes" : "all");
    setClassGradeFilter("all");
    setClassTeacherFilter("all");
    setClassStatusFilter("all");
    setClassSearchTerm("");
  };

  const totalStudentsCount = filteredReconciledStudents.length;
  const effectivePerPage =
    rosterPerPage === "all" ? Math.max(totalStudentsCount, 1) : Number(rosterPerPage);
  const totalPages = Math.ceil(totalStudentsCount / effectivePerPage) || 1;
  const currentPage = Math.min(Math.max(rosterPage, 1), totalPages);

  const paginatedStudents = React.useMemo(() => {
    if (rosterPerPage === "all") return filteredReconciledStudents;
    const start = (currentPage - 1) * effectivePerPage;
    return filteredReconciledStudents.slice(start, start + effectivePerPage);
  }, [filteredReconciledStudents, currentPage, effectivePerPage, rosterPerPage]);

  // Các Handler nghiệp vụ
  const handleCopyAbsentStudents = () => {
    const inactives = reconciledStudents.filter((s) => !s.isLoggedIn);
    if (inactives.length === 0) {
      alert("Tuyệt vời! Toàn bộ 100% học sinh trong danh sách đều đã đăng nhập vào học.");
      return;
    }

    const classNameStr = selectedClassFilter === "all" ? "TẤT CẢ CÁC LỚP" : formatClassName(classListToUse.find((c) => c.id === selectedClassFilter) || selectedClassFilter);
    const message =
      `📢 [NHẮC NHỞ HỌC TẬP - ${classNameStr}]\n` +
      `Sĩ số: ${reconciledStudents.length} | Đã vào học: ${activeStudents.length} (${activePct}%) | Chưa vào học: ${inactives.length} (${inactivePct}%)\n\n` +
      `Danh sách các bạn CHƯA đăng nhập vào học chuyên đề:\n` +
      inactives.map((s, idx) => `${idx + 1}. ${s.studentName} (${s.className})`).join("\n") +
      `\n\n👉 Đề nghị các em khẩn trương đăng nhập vào website Đại Việt Duy Tân để hoàn thành chuyên đề!`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(message);
    }
    setCopyAbsentToast(
      `Đã sao chép danh sách ${inactives.length} học sinh chưa vào học! Hãy dán vào Zalo/nhóm lớp.`
    );
    setTimeout(() => setCopyAbsentToast(null), 4500);
  };

  const handleSaveRosterUpload = (e) => {
    e.preventDefault();
    if (!rosterUploadTargetClass) {
      alert("Vui lòng chọn hoặc tạo lớp trước khi tải danh sách học sinh!");
      return;
    }
    if (!rosterUploadText.trim()) {
      alert("Vui lòng dán danh sách học sinh vào ô văn bản!");
      return;
    }
    const res = uploadClassRoster(rosterUploadTargetClass, rosterUploadText);
    if (res.success) {
      setShowRosterUploadModal(false);
      setRosterUploadText("");
      setActionToast(`Đã cập nhật thành công ${res.count} học sinh vào ${formatClassName(rosterUploadTargetClass)}!`);
      setTimeout(() => setActionToast(null), 4000);
    } else {
      alert(res.message);
    }
  };

  const handleCreateNewClass = (e) => {
    e.preventDefault();
    if (!newClassForm.id.trim()) {
      alert("Vui lòng nhập Mã lớp (ví dụ: 11A4, 12A1)!");
      return;
    }
    const teacherName =
      newClassForm.teacherName.trim() ||
      (currentUser?.role === "teacher" ? currentUser.name : "Chưa phân công");
    const teacherId =
      currentUser?.role === "teacher" ? currentUser.id : newClassForm.teacherId || null;
    const teacherEmail =
      currentUser?.role === "teacher" ? currentUser.email : newClassForm.teacherEmail || "";

    const res = addClass({
      id: newClassForm.id.trim(),
      name: newClassForm.name.trim() || `Lớp ${newClassForm.id.trim().toUpperCase()}`,
      grade: newClassForm.grade || "11",
      teacherId,
      teacherName,
      teacherEmail,
      students: []
    });
    if (res.success) {
      setShowClassManageModal(false);
      setSelectedClassFilter(res.class.id);
      setNewClassForm({
        id: "",
        name: "",
        grade: "11",
        teacherId: currentUser?.role === "teacher" ? currentUser.id : "",
        teacherName: currentUser?.role === "teacher" ? currentUser.name : ""
      });
      setActionToast(`Đã tạo mới ${formatClassName(res.class)}! Bạn có thể tải lên danh sách học sinh ngay.`);
      setTimeout(() => setActionToast(null), 4500);
    } else {
      alert(res.message);
    }
  };

  const handleUpdateClass = (e) => {
    e.preventDefault();
    if (!editingClass) return;
    const res = updateClass(editingClass.id, {
      name: editingClass.name,
      grade: editingClass.grade,
      teacherName: editingClass.teacherName,
      teacherId: editingClass.teacherId,
      teacherEmail: editingClass.teacherEmail,
      academicYear: editingClass.academicYear
    });
    if (res.success) {
      setEditingClass(null);
      setActionToast(`Đã cập nhật thông tin ${formatClassName(editingClass)} thành công!`);
      setTimeout(() => setActionToast(null), 4000);
    } else {
      alert(res.message || "Lỗi khi cập nhật lớp học!");
    }
  };

  const handleDeleteClass = (classId) => {
    const target = classListToUse.find((c) => c.id === classId);
    if (!canManageClass(target)) {
      alert("Bạn không có quyền xoá lớp học của giáo viên khác!");
      return;
    }
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa ${formatClassName(target || classId)}? Toàn bộ danh sách học sinh của lớp này sẽ bị xóa khỏi hệ thống.`
      )
    ) {
      deleteClass(classId);
      if (selectedClassFilter === classId) {
        setSelectedClassFilter("all");
      }
      setActionToast(`Đã xóa ${formatClassName(target || classId)} khỏi hệ thống.`);
      setTimeout(() => setActionToast(null), 4000);
    }
  };

  // Hàm xuất file Excel (CSV UTF-8 BOM chuẩn cho Excel tiếng Việt bao gồm trạng thái đối chiếu)
  const handleExportExcel = (targetClass = "all") => {
    const studentsToExport =
      targetClass === "all"
        ? reconciledStudents
        : reconciledStudents.filter((s) => s.className === targetClass);

    if (!studentsToExport || studentsToExport.length === 0) {
      alert("Không tìm thấy dữ liệu học sinh nào để xuất báo cáo!");
      return;
    }

    const headers = [
      "STT",
      "Mã Học Sinh",
      "Họ và Tên Học Sinh",
      "Lớp",
      "Trạng Thái Đăng Nhập",
      "Chuyên Đề Lịch Sử",
      "Thời Gian Học",
      "Mức Độ Tiếp Thu",
      "Trạng Thái Chi Tiết",
      "Hotspot Dừng Chân Lâu Nhất",
      "Thời Gian Tại Hotspot",
      "Ghi Chú Hotspot",
      "Câu Hỏi / Thắc Mắc",
      "Xem Video Tư Liệu",
      "Khảo Sát Tự Đánh Giá",
      "Phản Hồi Của Giáo Viên",
      "Thời Điểm Nộp Bài"
    ];

    const rows = studentsToExport.map((s, index) => {
      const log = s.matchedLog;
      const mainHotspot = s.mainHotspot;
      const hotspotSection = mainHotspot ? mainHotspot.section : (s.reformTitle || "--");
      const hotspotTime = mainHotspot ? mainHotspot.timeSpent : (log ? log.timeSpent : "--");
      const hotspotNote = mainHotspot
        ? mainHotspot.note
        : (log ? "Tập trung đọc tài liệu" : "Chưa có dữ liệu");

      const confidenceLabel =
        s.confidence === "high"
          ? "Đã nắm ý chính (Cao)"
          : s.confidence === "low"
          ? "Cần giảng lại (Thấp)"
          : s.confidence === "medium"
          ? "Còn mơ hồ (Trung bình)"
          : "Chưa tham gia";

      return [
        index + 1,
        `"${s.id}"`,
        `"${(s.studentName || "").replace(/"/g, '""')}"`,
        `"${s.className || "11A1"}"`,
        `"${s.isLoggedIn ? "🟢 Đã vào học" : "⚪ Chưa đăng nhập"}"`,
        `"${(s.reformTitle || "").replace(/"/g, '""')}"`,
        `"${s.timeSpent || "--"}"`,
        `"${confidenceLabel}"`,
        `"${(s.status || "").replace(/"/g, '""')}"`,
        `"${hotspotSection.replace(/"/g, '""')}"`,
        `"${hotspotTime}"`,
        `"${hotspotNote.replace(/"/g, '""')}"`,
        `"${(s.question || "--").replace(/"/g, '""')}"`,
        `"${log?.interactions?.videoWatched || (s.isLoggedIn ? "80%" : "--")}"`,
        `"${log?.interactions?.quizScore || (s.isLoggedIn ? "Đã nộp" : "--")}"`,
        `"${(s.teacherReply || "Chưa có phản hồi").replace(/"/g, '""')}"`,
        `"${s.submissionDate || ""}"`
      ];
    });

    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10);
    const classNameStr = targetClass === "all" ? "Tat_Ca_Cac_Lop" : `Lop_${targetClass}`;
    link.setAttribute("href", url);
    link.setAttribute("download", `Bao_Cao_LMS_Doi_Chieu_${classNameStr}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportToast(
      targetClass === "all"
        ? `Đã tải về báo cáo Excel đối chiếu cho tất cả các lớp (${studentsToExport.length} học sinh)!`
        : `Đã tải về báo cáo Excel đối chiếu Lớp ${targetClass} (${studentsToExport.length} học sinh)!`
    );
    setShowExportMenu(false);
    setTimeout(() => setExportToast(null), 4500);
  };

  // Lọc danh sách Users
  const filteredUsers = users.filter((u) => {
    let matchRole = true;
    if (userRoleFilter === "pending") {
      matchRole = u.status === "pending_approval";
    } else if (userRoleFilter !== "all") {
      matchRole = u.role === userRoleFilter;
    }
    const matchSearch =
      u.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
      (u.className && u.className.toLowerCase().includes(userSearchTerm.toLowerCase())) ||
      (u.username && u.username.toLowerCase().includes(userSearchTerm.toLowerCase()));
    return matchRole && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#F4EFE6] text-[#0F2942] flex flex-col font-sans">
      
      {/* ================= 1. THANH TOP BAR CMS (GOOGLE SITES STYLE) ================= */}
      <header className="sticky top-0 z-40 bg-[#0F2942] text-white shadow-md border-b border-stone-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* Trái: Nút Quay về + Tên trang */}
          <div className="flex items-center gap-3">
            <button
              onClick={onExitToSite}
              className="py-1 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-1.5 text-xs font-bold shrink-0"
              title="Quay lại trang học liệu số"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Về Trang Học Liệu</span>
            </button>
            <div className="h-5 w-px bg-white/20 hidden sm:block" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-white p-0.5 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                <DaiVietLogo className="w-full h-full" />
              </div>
              <div className="hidden lg:block">
                <span className="font-montserrat font-bold text-xs tracking-wider text-white block uppercase">
                  Trung Tâm Quản Trị
                </span>
                <span className="text-[10px] text-amber-300 block truncate max-w-[150px]">
                  {siteData.projectTitle}
                </span>
              </div>
            </div>
          </div>

          {/* Giữa: 3 Tab Quản Trị Chính */}
          <div className="hidden md:flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab("cms")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activeTab === "cms"
                  ? "bg-[#8B1A1A] text-white shadow-md ring-1 ring-red-400/40"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>1. Thiết Kế (CMS)</span>
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activeTab === "analytics"
                  ? "bg-[#8B1A1A] text-white shadow-md ring-1 ring-red-400/40"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>2. Thống Kê (LMS)</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-500/40 text-blue-100 font-extrabold">
                {studentLogs.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("users")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activeTab === "users"
                  ? "bg-purple-800 text-white shadow-md ring-1 ring-purple-400/40"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>3. Quản Trị User</span>
              {pendingTeachers.length > 0 ? (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500 text-stone-950 font-black animate-pulse">
                  {pendingTeachers.length} chờ duyệt
                </span>
              ) : (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-500/40 text-purple-100 font-extrabold">
                  {users.length}
                </span>
              )}
            </button>
          </div>

          {/* Phải: Trạng thái Cloud + Menu Công Cụ (Dropdown) + Xem Trước + Xuất Bản */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Supabase Status Pill */}
            <div
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
              title="Đã kết nối cơ sở dữ liệu Supabase Cloud"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Supabase Cloud OK</span>
            </div>

            {/* Menu Công Cụ (Dropdown thu gọn tất cả thao tác đồng bộ Cloud) */}
            <div className="relative">
              <button
                onClick={() => setShowToolsMenu(!showToolsMenu)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer border border-white/15"
                title="Các công cụ đồng bộ Supabase Cloud"
              >
                <Settings className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Công Cụ</span>
                <ChevronDown className="w-3 h-3 text-white/60" />
              </button>

              {showToolsMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-stone-200 py-2.5 z-50 text-stone-800 animate-fadeIn">
                  <div className="px-3.5 pb-2 border-b border-stone-100 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Công Cụ Quản Trị Hệ Thống
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                      Supabase Cloud
                    </span>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    {/* Đồng bộ Supabase Cloud */}
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        handleManualCloudSync();
                      }}
                      disabled={isManualSyncing}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-sky-50 text-[#0F2942] text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <Cloud className={`w-4 h-4 text-sky-600 ${isManualSyncing ? "animate-pulse" : ""}`} />
                      <div className="flex-1">
                        <span className="font-bold block">Đồng Bộ Cloud Ngay</span>
                        <span className="text-[10px] text-gray-500 block">Lưu toàn bộ nội dung lên Supabase</span>
                      </div>
                    </button>

                    {/* Tải lại dữ liệu từ Cloud */}
                    <button
                      onClick={async () => {
                        setShowToolsMenu(false);
                        setIsManualSyncing(true);
                        await fetchSiteDataFromSupabase();
                        await fetchStudentLogs();
                        if (fetchUsersFromSupabase) await fetchUsersFromSupabase();
                        setIsManualSyncing(false);
                        setManualSyncMsg("Đã tải lại toàn bộ học liệu & danh sách người dùng từ Supabase Cloud!");
                        setTimeout(() => setManualSyncMsg(null), 4000);
                      }}
                      disabled={isManualSyncing}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 text-[#0F2942] text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 text-emerald-600 ${isManualSyncing ? "animate-spin" : ""}`} />
                      <div className="flex-1">
                        <span className="font-bold block">Tải Lại Từ Cloud</span>
                        <span className="text-[10px] text-gray-500 block">Kéo dữ liệu người dùng & bài nộp mới nhất</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Xem trước đúng trang/tab đang chỉnh sửa */}
            <button
              onClick={() => {
                setPreviewTabId(activeMainTabId || "home");
                setShowLivePreviewModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
              title="Xem trước trực tiếp trang/chuyên đề đang chỉnh sửa"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Xem Trước</span>
            </button>

            {/* Xuất bản */}
            <button
              onClick={onExitToSite}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
              title="Lưu và quay lại trang học liệu"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Xuất Bản</span>
            </button>
          </div>
        </div>

        {/* Thông báo Tác Vụ / Sao chép */}
        {(actionToast || copyAbsentToast) && (
          <div className="bg-blue-950/95 border-t border-blue-500/50 px-4 py-2.5 text-xs font-bold text-blue-200 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{actionToast || copyAbsentToast}</span>
            </div>
            <button
              onClick={() => {
                setActionToast(null);
                setCopyAbsentToast(null);
              }}
              className="text-blue-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Thông báo kết quả đồng bộ Cloud */}
        {manualSyncMsg && (
          <div className="bg-sky-950/90 border-t border-sky-500/40 px-4 py-2 text-xs font-semibold text-sky-200 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{manualSyncMsg}</span>
            </div>
            <button
              onClick={() => setManualSyncMsg(null)}
              className="text-sky-400 hover:text-white text-xs ml-4"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mobile Submenu Tabs */}
        <div className="md:hidden flex border-t border-white/10 bg-[#0a1e30] text-xs font-bold">
          <button
            onClick={() => setActiveTab("cms")}
            className={`flex-1 py-2.5 text-center ${
              activeTab === "cms" ? "text-amber-300 border-b-2 border-amber-300" : "text-white/70"
            }`}
          >
            Tùy Biến CMS
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex-1 py-2.5 text-center ${
              activeTab === "analytics" ? "text-amber-300 border-b-2 border-amber-300" : "text-white/70"
            }`}
          >
            Thống Kê ({studentLogs.length})
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`flex-1 py-2.5 text-center ${
              activeTab === "users" ? "text-purple-300 border-b-2 border-purple-300" : "text-white/70"
            }`}
          >
            Quản Lý User
          </button>
        </div>
      </header>

      {/* ================= 2. NỘI DUNG CHÍNH THEO TỪNG TAB ================= */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full">
        
        {/* ============================================================================
            TAB 1: TÙY BIẾN GIAO DIỆN & COMPONENTS (GOOGLE SITES CMS BUILDER)
            ============================================================================ */}
        {activeTab === "cms" && (
          <div key="tab-cms" className="space-y-6 animate-page-enter">
            
            {/* ================= TÍNH TOÁN DỮ LIỆU TAB ĐANG ĐƯỢC CHỌN ================= */}
            {(() => {
              const mainTabsList = siteData?.mainTabs || DEFAULT_MAIN_TABS;
              const currentMainTab = (mainTabsList || []).find((t) => t && t.id === selectedMainTabId) || mainTabsList[0] || {
                id: selectedMainTabId || "ho-quy-ly",
                title: "Chuyên Đề",
                icon: "crown",
                visible: true
              };
              const currentReform = (siteData?.reformsList || []).find(
                (r) => r && (r.id === currentMainTab?.reformId || r.id === currentMainTab?.id)
              ) || (siteData?.reformsList && siteData?.reformsList[0]) || {
                id: currentMainTab?.id || "ho-quy-ly",
                title: currentMainTab?.title || "Chuyên Đề",
                period: "Thế kỷ ...",
                summary: currentMainTab?.subtitle || "",
                imageUrl: "/images/ho-quy-ly.jpg",
                isReady: true,
                tag: "",
                sections: [
                  { id: "context", title: "Bối cảnh lịch sử", content: "", blocks: [] },
                  { id: "content", title: "Nội dung cải cách", content: "", blocks: [] },
                  { id: "significance", title: "Ý nghĩa & Bài học", content: "", blocks: [] },
                  { id: "resources", title: "Tư liệu & Khảo sát", content: "", blocks: [] }
                ]
              };
              const tabTypography = currentMainTab?.typography || {
                headingFont: "montserrat",
                headingSize: "32px",
                headingColor: "#8B1A1A",
                descFont: "sans",
                descSize: "18px",
                descColor: "#1E293B",
                pageBgColor: "#FAF7EE"
              };
              const tabSectionsConfig = (currentMainTab?.sectionsConfig || [
                { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
                { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
                { id: "content", label: "3. Nội Dung Cải Cách", visible: true },
                { id: "significance", label: "4. Ý Nghĩa & Di Sản", visible: true },
                { id: "resources", label: "5. Tư Liệu & Khảo Sát", visible: true }
              ]).filter(Boolean);

              const getSectionBlocks = (secId) => {
                if (secId === "overview") return [];
                const sec = (currentReform?.sections || []).find((s) => s && s.id === secId);
                if (sec && Array.isArray(sec.blocks)) return sec.blocks;
                if (secId === "context") return currentReform?.sections?.[0]?.blocks || [];
                if (secId === "content") return currentReform?.sections?.[1]?.blocks || [];
                if (secId === "significance") return currentReform?.sections?.[2]?.blocks || [];
                if (secId === "resources") return currentReform?.sections?.[3]?.blocks || [];
                return [];
              };

              const getSectionBlocksCount = (secId) => {
                return getSectionBlocks(secId).length;
              };

              const handleConfirmDeleteSubSection = () => {
                if (!sectionToDelete) return;
                const targetId = sectionToDelete.id;

                // 1. Loại bỏ phân mục khỏi tabSectionsConfig
                const nextSecs = tabSectionsConfig.filter((s) => s && s.id !== targetId);
                updateTabSectionsConfig(currentMainTab.id, nextSecs);

                // 2. Loại bỏ phân mục và toàn bộ các khối bên trong nó khỏi currentReform.sections
                const nextReformSecs = (currentReform?.sections || []).filter((s, idx) => {
                  if (!s) return false;
                  if (s.id) return s.id !== targetId;
                  if (targetId === "context" && idx === 0) return false;
                  if (targetId === "content" && idx === 1) return false;
                  if (targetId === "significance" && idx === 2) return false;
                  if (targetId === "resources" && idx === 3) return false;
                  return true;
                });
                updateReform(currentReform.id, { sections: nextReformSecs });

                // 3. Nếu đang mở phân mục bị xóa thì chuyển về overview hoặc mục đầu tiên
                if (topicSubSection === targetId) {
                  setTopicSubSection("overview");
                }

                const delLabel = sectionToDelete.label;
                const delCount = sectionToDelete.blocksCount;
                setSectionToDelete(null);
                setActionToast(`Đã xóa vĩnh viễn phân mục "${delLabel}" cùng ${delCount} khối học liệu bên trong!`);
                setTimeout(() => setActionToast(null), 4000);
              };

              const handleCreateSubSection = (e) => {
                if (e) e.preventDefault();
                const label = newSubSectionForm.label.trim();
                if (!label) return;

                const newSecId = `sec-sub-${Date.now()}`;
                const newSecConfig = {
                  id: newSecId,
                  label: label,
                  visible: newSubSectionForm.visible !== false,
                  icon: newSubSectionForm.icon || "book"
                };

                const nextSecs = [...tabSectionsConfig, newSecConfig];
                updateTabSectionsConfig(currentMainTab.id, nextSecs);

                const newSecObj = {
                  id: newSecId,
                  title: label,
                  content: "",
                  blocks: []
                };
                const nextReformSecs = [...(currentReform.sections || []), newSecObj];
                updateReform(currentReform.id, { sections: nextReformSecs });

                setTopicSubSection(newSecId);
                setShowAddSubSectionModal(false);
                setNewSubSectionForm({ label: "", icon: "book", visible: true });
                setActionToast(`Đã thêm phân mục "${label}". Thầy cô có thể biên soạn các khối nội dung ngay!`);
                setTimeout(() => setActionToast(null), 4000);
              };

              return (
                <div className="space-y-6">
                  {/* ================= KHỐI STUDIO HEADER & ĐIỀU HƯỚNG CHUYÊN ĐỀ CẤP 1 ================= */}
                  <div className="bg-white rounded-2xl shadow-sm border border-stone-200/90 overflow-visible">
                    {/* Hàng 1: Studio Workspace Bar gọn nhẹ */}
                    <div className="px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-stone-50 via-white to-amber-50/40 rounded-t-2xl">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B1A1A] to-[#6E1414] text-amber-300 flex items-center justify-center shadow-sm shrink-0">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="font-montserrat font-black text-base sm:text-lg text-[#0F2942] uppercase tracking-wide">
                            Biên Soạn Bài Học
                          </h1>
                          <UiTooltip content="Chọn Chuyên đề bên dưới để sửa nội dung, ảnh bìa. Bôi đen chữ bất kỳ để hiện thanh đổi font, cỡ chữ hoặc màu sắc.">
                            <span
                              tabIndex={0}
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 hover:bg-amber-100 text-stone-500 hover:text-[#8B1A1A] transition cursor-help"
                            >
                              <Info className="w-3.5 h-3.5" />
                            </span>
                          </UiTooltip>
                          <UiTooltip content="Mọi thay đổi được lưu tự động và đồng bộ lên Supabase Cloud">
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1.5 cursor-default">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="hidden sm:inline">Lưu tự động</span>
                            </span>
                          </UiTooltip>
                        </div>
                      </div>

                      {/* Nút hành động icon-first */}
                      <div className="flex items-center gap-2 shrink-0">
                        <UiTooltip content="Mở xem trước giao diện thực tế mà học sinh đang nhìn thấy">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMainTabId(currentMainTab.id);
                              onExitToSite();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4 text-[#0F2942]" />
                            <span>Xem thử</span>
                          </button>
                        </UiTooltip>

                        <UiTooltip align="right" content="Khôi phục toàn bộ nội dung bài học về dữ liệu gốc ban đầu">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm("Thầy cô có chắc chắn muốn khôi phục toàn bộ nội dung về mặc định ban đầu không?")) {
                                resetSiteData();
                              }
                            }}
                            aria-label="Khôi phục gốc"
                            className="p-2 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4 text-stone-500" />
                            <span className="hidden md:inline">Khôi phục gốc</span>
                          </button>
                        </UiTooltip>
                      </div>
                    </div>

                    {/* Hàng 2: Thanh Tab Chuyên Đề Cấp 1 */}
                    <div className="px-4 py-2.5 bg-[#0F2942] border-t border-stone-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-b-2xl">
                      <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-thin">
                        <UiTooltip content="Chọn Trang chủ hoặc Chuyên đề lịch sử để biên soạn">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mr-1 shrink-0 flex items-center gap-1.5 cursor-help">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Chuyên đề:</span>
                          </span>
                        </UiTooltip>

                        {mainTabsList.map((tab) => {
                          const isActive = selectedMainTabId === tab.id;
                          let TabIcon = Home;
                          if (tab.icon === "crown") TabIcon = Crown;
                          else if (tab.icon === "scroll") TabIcon = Scroll;
                          else if (tab.icon === "landmark") TabIcon = Landmark;

                          const tabReform = (siteData?.reformsList || []).find((r) => r && (r.id === tab.reformId || r.id === tab.id));
                          const periodTag = tabReform?.period;

                          return (
                            <button
                              key={tab.id}
                              onClick={() => {
                                setSelectedMainTabId(tab.id);
                                if (tab.id === "home") {
                                  setCmsSection("brand");
                                } else {
                                  setTopicSubSection("overview");
                                }
                              }}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl font-montserrat text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                                isActive
                                  ? "bg-amber-400 text-[#0F2942] font-black shadow-md ring-2 ring-amber-300/80"
                                  : "bg-white/10 hover:bg-white/20 text-white/90 hover:text-white border border-white/10"
                              }`}
                            >
                              <TabIcon className={`w-3.5 h-3.5 ${isActive ? "text-[#0F2942]" : "text-amber-300"}`} />
                              <span>{stripRichHtml(tab.title)}</span>
                              {periodTag && (
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-sans font-semibold lowercase ${
                                  isActive ? "bg-amber-600/25 text-[#0F2942]" : "bg-white/15 text-amber-200"
                                }`}>
                                  {stripRichHtml(periodTag).replace("Thế kỷ ", "TK ")}
                                </span>
                              )}
                              {tab.visible === false && (
                                <span className="w-2 h-2 rounded-full bg-red-400 ml-0.5" title="Đang ẩn trên trang học sinh" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <UiTooltip content="Tạo thêm tab chuyên đề bài học mới">
                        <button
                          type="button"
                          onClick={() => setShowAddMainTabModal(true)}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 border border-dashed border-amber-300/40 hover:border-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tạo tab</span>
                        </button>
                      </UiTooltip>
                    </div>
                  </div>

                  {/* ================= KHỐI NỘI DUNG 1: KHI ĐANG CHỌN TAB HOME ================= */}
                  {selectedMainTabId === "home" && (
                    <div className="space-y-6">
                      {/* Menu chuyển các phân mục của Tab Home */}
                      <div className="space-y-2">
                        <div className="bg-stone-100/90 p-2 rounded-2xl border border-stone-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                          {/* Segmented Track 5 Phân Mục Nội Dung Tab Home */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-thin">
                            {(siteData.tabsConfig || DEFAULT_TABS_CONFIG).map((sec, idx) => {
                              let Icon = Palette;
                              let shortDefaultLabel = "1. Logo & Tên";
                              if (sec.id === "banner") { Icon = Layers; shortDefaultLabel = "2. Hero Banner"; }
                              else if (sec.id === "intro") { Icon = FileText; shortDefaultLabel = "3. Lời Mở Đầu"; }
                              else if (sec.id === "reforms") { Icon = BookOpen; shortDefaultLabel = "4. Ba Cải Cách"; }
                              else if (sec.id === "blocks") { Icon = Plus; shortDefaultLabel = "5. Khối Mở Rộng"; }

                              let displayLabel = sec.label || shortDefaultLabel;
                              const countBadge = sec.id === "reforms"
                                ? siteData.reformsList.length
                                : sec.id === "blocks"
                                ? (siteData.customBlocks?.length || 0)
                                : null;

                              if (editingSubTabId === sec.id) {
                                return (
                                  <div
                                    key={sec.id}
                                    className="inline-flex items-center gap-1 bg-amber-50 p-1 rounded-xl border-2 border-amber-400 shadow-md animate-in fade-in"
                                  >
                                    <Icon className="w-4 h-4 text-[#8B1A1A] ml-1.5 flex-shrink-0" />
                                    <input
                                      type="text"
                                      value={editingSubTabLabel}
                                      onChange={(e) => setEditingSubTabLabel(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          if (editingSubTabLabel.trim()) {
                                            updateTabConfig(sec.id, { label: editingSubTabLabel.trim() });
                                          }
                                          setEditingSubTabId(null);
                                        } else if (e.key === "Escape") {
                                          setEditingSubTabId(null);
                                        }
                                      }}
                                      autoFocus
                                      className="px-2 py-1 text-xs font-bold text-gray-800 bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1A1A] w-36"
                                      placeholder="Tên phân mục..."
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editingSubTabLabel.trim()) {
                                          updateTabConfig(sec.id, { label: editingSubTabLabel.trim() });
                                        }
                                        setEditingSubTabId(null);
                                      }}
                                      className="p-1 rounded-lg bg-green-600 text-white hover:bg-green-700 shadow-sm cursor-pointer"
                                      title="Lưu tên mới"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingSubTabId(null)}
                                      className="p-1 rounded-lg bg-stone-200 text-stone-700 hover:bg-stone-300 cursor-pointer"
                                      title="Hủy"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              }

                              const isActive = cmsSection === sec.id;
                              return (
                                <div
                                  key={sec.id}
                                  className={`group/subtab inline-flex items-center rounded-xl text-xs font-bold transition shadow-xs ${
                                    isActive
                                      ? "bg-[#8B1A1A] text-white shadow-md ring-2 ring-[#8B1A1A]/30"
                                      : "bg-white text-stone-700 hover:bg-stone-200/70 border border-stone-200"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setCmsSection(sec.id)}
                                    className="px-3 py-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                  >
                                    <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span>{displayLabel}</span>
                                    {countBadge !== null && (
                                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                                        isActive ? "bg-white/25 text-white" : "bg-stone-100 text-stone-600 border border-stone-200"
                                      }`}>
                                        {countBadge}
                                      </span>
                                    )}
                                    {sec.visible === false && (
                                      <span className="w-2 h-2 rounded-full bg-red-400 ml-0.5" title="Đang ẩn trên trang chính" />
                                    )}
                                  </button>

                                  <UiTooltip content={`Đổi tên "${sec.label || displayLabel}"`}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingSubTabId(sec.id);
                                        setEditingSubTabLabel(sec.label || displayLabel);
                                      }}
                                      aria-label={`Đổi tên ${sec.label || displayLabel}`}
                                      className={`pr-2 pl-0.5 py-2 opacity-40 group-hover/subtab:opacity-100 transition-opacity cursor-pointer ${
                                        isActive ? "text-amber-200 hover:text-white" : "text-stone-400 hover:text-[#8B1A1A]"
                                      }`}
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                  </UiTooltip>
                                </div>
                              );
                            })}
                          </div>

                          {/* 2 Nút Tinh Chỉnh Nhanh Bên Phải */}
                          <div className="flex items-center gap-1.5 shrink-0 border-t lg:border-t-0 pt-2 lg:pt-0 border-stone-200">
                            <UiTooltip content="Chọn màu nền Trang Chủ (Mẹo: Bôi đen chữ để hiện thanh đổi font, cỡ & màu chữ)">
                              <label className="px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border bg-white text-stone-700 hover:bg-amber-50 border-stone-200">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-stone-300 shrink-0"
                                  style={{ backgroundColor: siteData.pageBgColor || "#F7F3E8" }}
                                />
                                <span>Màu nền</span>
                                <input
                                  type="color"
                                  value={siteData.pageBgColor || "#F7F3E8"}
                                  onChange={(e) => updateSiteData({ pageBgColor: e.target.value })}
                                  className="sr-only"
                                />
                              </label>
                            </UiTooltip>

                            <UiTooltip content="Sắp xếp thứ tự và bật/tắt hiển thị các mục trên Trang Chủ">
                              <button
                                type="button"
                                onClick={() => setCmsSection("tabs-manager")}
                                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                                  cmsSection === "tabs-manager"
                                    ? "bg-[#0F2942] text-white border-[#0F2942] shadow-sm font-black"
                                    : "bg-white text-stone-700 hover:bg-stone-100 border-stone-200"
                                }`}
                              >
                                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                                <span>Cấu trúc</span>
                              </button>
                            </UiTooltip>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ================= KHỐI NỘI DUNG 1.1: SECTION BRAND ĐẾN TYPOGRAPHY CỦA TAB HOME ================= */}
                  {selectedMainTabId === "home" && cmsSection !== "tabs-manager" && (
                    <div className="space-y-6">

            {/* 1. SECTION BRAND & LOGO */}
            {cmsSection === "brand" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                      Định Danh Thương Hiệu & Logo Trường / Dự Án
                    </h2>
                    <p className="text-xs text-gray-500">
                      Cấu hình tên hiển thị trên thanh Header và biểu tượng nhận diện.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const current = (siteData.tabsConfig || DEFAULT_TABS_CONFIG).find(t => t.id === "brand");
                      setEditingSubTabId("brand");
                      setEditingSubTabLabel(current?.label || "1. Tiêu Đề & Logo");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto cursor-pointer"
                    title="Đổi tên sub-tab này"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#8B1A1A]" />
                    <span>Đổi Tên Sub-tab</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Cột trái: Form cấu hình */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Tên Dự án / Website (Project Title)
                      </label>
                      <input
                        type="text"
                        value={siteData.projectTitle}
                        onChange={(e) => updateSiteData({ projectTitle: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-serif font-bold text-base focus:outline-none focus:border-[#8B1A1A]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Phụ đề trên Header (Subtitle)
                      </label>
                      <input
                        type="text"
                        value={siteData.headerSubtitle || "Không Gian Học Liệu Số Lịch Sử 11"}
                        onChange={(e) => updateSiteData({ headerSubtitle: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold uppercase text-gray-700">
                          Logo Trường / Dự Án (Logo URL)
                        </label>
                        <label className="cursor-pointer text-xs font-bold text-[#8B1A1A] hover:underline flex items-center gap-1">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Tải file logo từ máy</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                  if (typeof ev.target?.result === "string") {
                                    updateSiteData({ logoUrl: ev.target.result });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={siteData.logoUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.includes("drive.google.com") || val.includes("docs.google.com")) {
                              updateSiteData({ logoUrl: convertGoogleDriveUrl(val) });
                            } else {
                              updateSiteData({ logoUrl: val });
                            }
                          }}
                          placeholder="/images/Logo.jpg hoặc dán link Google Drive, web"
                          className="flex-1 px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                        />
                        <button
                          type="button"
                          onClick={() => updateSiteData({ logoUrl: "/images/Logo.jpg" })}
                          className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold cursor-pointer"
                          title="Đặt lại logo mặc định"
                        >
                          Mặc Định
                        </button>
                      </div>
                      <span className="text-[11px] text-gray-500 mt-1 block">
                        Hỗ trợ: Tải ảnh từ máy tính, dán link Google Drive (tự động nhận diện) hoặc ảnh online.
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Màu Sắc Thanh Header
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: "crimson", name: "Đỏ Đô", bg: "bg-[#8B1A1A]" },
                          { id: "navy", name: "Xanh Lam", bg: "bg-[#0F2942]" },
                          { id: "gold", name: "Vàng Đồng", bg: "bg-[#8B6508]" },
                          { id: "dark", name: "Đen Cổ Điển", bg: "bg-[#1E293B]" }
                        ].map((th) => (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => updateSiteData({ headerTheme: th.id })}
                            className={`p-2.5 rounded-lg border-2 text-center transition flex flex-col items-center gap-1.5 ${
                              (siteData.headerTheme || "crimson") === th.id
                                ? "border-amber-400 ring-2 ring-amber-400/30"
                                : "border-stone-200 hover:border-stone-400"
                            }`}
                          >
                            <span className={`w-6 h-6 rounded-full ${th.bg} shadow-sm`} />
                            <span className="text-xs font-bold text-gray-800">{th.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Cột phải: Xem trước Logo và Header (Vùng Demo Hiển Thị) */}
                  <div className="bg-emerald-50/45 rounded-2xl p-5 border-2 border-dashed border-emerald-400/75 flex flex-col items-center justify-center text-center">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider mb-3 shadow-xs">
                      <Eye className="w-3 h-3" />
                      <span>Xem Trước Hiển Thị (Demo)</span>
                    </span>
                    <div className="w-44 h-44 bg-white rounded-xl p-3 shadow-md border border-emerald-200 flex items-center justify-center overflow-hidden mb-3">
                      <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
                    </div>
                    <div className="w-full bg-[#8B1A1A] p-2.5 rounded-lg text-white flex items-center justify-center gap-2 shadow">
                      <div className="w-6 h-6 bg-white p-0.5 rounded-sm flex items-center justify-center overflow-hidden">
                        <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
                      </div>
                      <span className="font-serif text-sm font-bold tracking-wide">
                        {siteData.projectTitle}
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-800 font-semibold mt-2.5">
                      Bản xem trước tự động đồng bộ theo thông tin bên trái
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SECTION HERO BANNER */}
            {cmsSection === "banner" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                      Ảnh Bìa Thư Pháp (Hero Banner)
                    </h2>
                    <p className="text-xs text-gray-500">
                      Hình ảnh banner khổ lớn đầu trang truyền tải tinh thần học liệu. Hỗ trợ tải từ máy hoặc dán link Drive/Web.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const current = (siteData.tabsConfig || DEFAULT_TABS_CONFIG).find(t => t.id === "banner");
                        setEditingSubTabId("banner");
                        setEditingSubTabLabel(current?.label || "2. Ảnh Bìa Hero Banner");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      title="Đổi tên sub-tab này"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#8B1A1A]" />
                      <span>Đổi Tên Sub-tab</span>
                    </button>
                    <label className="flex items-center gap-2 cursor-pointer bg-stone-50 px-3 py-1.5 rounded-lg border border-stone-200">
                      <input
                        type="checkbox"
                        checked={siteData.showHeroBanner !== false}
                        onChange={(e) => updateSiteData({ showHeroBanner: e.target.checked })}
                        className="w-4 h-4 text-[#8B1A1A] rounded"
                      />
                      <span className="text-xs font-bold text-gray-700">Hiển thị Banner này</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Nút bật/tắt Media Picker cho Banner */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/80 border border-amber-300">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-700" />
                      <span className="text-xs font-bold text-[#0F2942]">
                        Công cụ tùy biến & tải lên ảnh bìa chuyên nghiệp
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHeroMediaPicker(!showHeroMediaPicker)}
                      className="px-3.5 py-1.5 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{showHeroMediaPicker ? "Đóng Bộ Chọn" : "🎨 Tải File / Dán Link Drive / Thư Viện"}</span>
                    </button>
                  </div>

                  {showHeroMediaPicker && (
                    <div className="p-4 bg-stone-50 rounded-2xl border-2 border-amber-300 space-y-3">
                      <MediaUploadPicker
                        mediaUrl={siteData.heroBannerUrl}
                        onMediaUrlChange={(url) => updateSiteData({ heroBannerUrl: url })}
                        objectPosition={siteData.heroBannerObjectPosition || "50% 50%"}
                        onObjectPositionChange={(pos) => updateSiteData({ heroBannerObjectPosition: pos })}
                        title="Tùy Biến Ảnh Bìa Hero Banner"
                        showDisplayMode={false}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Đường dẫn Ảnh Bìa (Hero Banner URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={siteData.heroBannerUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.includes("drive.google.com") || val.includes("docs.google.com")) {
                            updateSiteData({ heroBannerUrl: convertGoogleDriveUrl(val) });
                          } else {
                            updateSiteData({ heroBannerUrl: val });
                          }
                        }}
                        placeholder="/images/banner-bia.jpg hoặc dán link Google Drive, web"
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                      />
                      <button
                        type="button"
                        onClick={() => updateSiteData({ heroBannerUrl: "/images/banner-bia.jpg" })}
                        className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Ảnh Bìa Thư Pháp
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Nút Kêu Gọi Cuộn Xuống (Call to Action)
                    </label>
                    <input
                      type="text"
                      value={siteData.heroCtaText || "Cuộn xuống phần Giới thiệu"}
                      onChange={(e) => updateSiteData({ heroCtaText: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#8B1A1A]"
                    />
                  </div>

                  {/* Preview Banner (Vùng Demo Hiển Thị) */}
                  <div className="rounded-2xl overflow-hidden border-2 border-dashed border-emerald-400/80 bg-emerald-50/45 p-2.5 space-y-2">
                    <div className="px-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
                        <Eye className="w-3 h-3" />
                        <span>Xem Trước Banner (Demo)</span>
                      </span>
                      <span className="text-[11px] text-emerald-800 font-medium">Tự động co giãn theo màn hình</span>
                    </div>
                    <img
                      src={siteData.heroBannerUrl}
                      alt="Banner Preview"
                      className="w-full max-h-72 object-cover object-center rounded-xl border border-emerald-200 shadow-sm"
                      onError={(e) => {
                        e.target.src = "/images/banner-bia.jpg";
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. SECTION INTRO & TEXT */}
            {cmsSection === "intro" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                      Khối Giới Thiệu, Lời Chào Mừng & Bố Cục Chữ
                    </h2>
                    <p className="text-xs text-gray-500">
                      Chỉnh sửa tiêu đề chính kẹp 2 gạch ngang, đoạn thư pháp giới thiệu, phông chữ, cỡ chữ và màu sắc.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const current = (siteData.tabsConfig || DEFAULT_TABS_CONFIG).find(t => t.id === "intro");
                        setEditingSubTabId("intro");
                        setEditingSubTabLabel(current?.label || "3. Khối Giới Thiệu & Chữ");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      title="Đổi tên sub-tab này"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#8B1A1A]" />
                      <span>Đổi Tên Sub-tab</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-5">
                  {/* Tiêu đề chính */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold uppercase text-gray-700">
                        Tiêu đề chính (Main Heading)
                      </label>
                      <UiTooltip content="Bấm biểu tượng bảng màu ở góc phải ô tiêu đề để đổi Phông chữ, Cỡ chữ & Màu sắc">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400 hover:text-[#8B1A1A] cursor-help">
                          <MousePointerClick className="w-3 h-3" />
                          <span>Bấm bảng màu sửa Font/Cỡ/Màu</span>
                        </span>
                      </UiTooltip>
                    </div>
                    <ContextEditableInput
                      value={siteData.mainHeading}
                      onChange={(e) => updateSiteData({ mainHeading: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-bold text-lg text-[#8B1A1A] uppercase focus:outline-none focus:border-[#8B1A1A]"
                      fontValue={siteData.headingFont || "montserrat"}
                      sizeValue={siteData.headingSize || "28px"}
                      colorValue={siteData.headingColor || "#8B1A1A"}
                      onFontChange={(fontId) => updateSiteData({ headingFont: fontId })}
                      onSizeChange={(sz) => updateSiteData({ headingSize: sz })}
                      onColorChange={(c) => updateSiteData({ headingColor: c })}
                      sizeOptions={["20px", "24px", "28px", "32px", "36px", "42px"]}
                    />
                  </div>

                  {/* Lời chào mừng */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold uppercase text-gray-700">
                        Nội dung Lời Chào Mừng & Giới thiệu Chuyên đề
                      </label>
                      <UiTooltip content="Bôi đen đoạn chữ bất kỳ để hiện thanh đổi Phông, Cỡ chữ & Màu sắc">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400 hover:text-[#8B1A1A] cursor-help">
                          <MousePointerClick className="w-3 h-3" />
                          <span>Bôi đen để sửa Font/Màu</span>
                        </span>
                      </UiTooltip>
                    </div>
                    <RichTextContextEditor
                      rows={4}
                      value={siteData.welcomeDescription}
                      onChange={(val) => updateSiteData({ welcomeDescription: val })}
                      placeholder="Nhập lời chào mừng và giới thiệu chuyên đề..."
                      className="text-sm"
                      style={{
                        fontFamily: getFontFamilyCss(siteData.descFont),
                        fontSize: siteData.descSize || "20px",
                        color: siteData.descColor || "#0F2942"
                      }}
                      blockFont={siteData.descFont || "lobster"}
                      blockSize={siteData.descSize || "24px"}
                      blockColor={siteData.descColor || "#0F2942"}
                      onBlockFontChange={(fontId) => updateSiteData({ descFont: fontId })}
                      onBlockSizeChange={(sz) => updateSiteData({ descSize: sz })}
                      onBlockColorChange={(c) => updateSiteData({ descColor: c })}
                      sizeOptions={["16px", "18px", "20px", "22px", "24px", "26px"]}
                    />
                  </div>

                  {/* Preview trực tiếp khối giới thiệu (Vùng Demo Hiển Thị) */}
                  <div className="p-3.5 rounded-2xl bg-emerald-50/45 border-2 border-dashed border-emerald-400/75 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
                        <Eye className="w-3 h-3" />
                        <span>Xem Trước Khối Giới Thiệu (Demo)</span>
                      </span>
                      <span className="text-[11px] text-emerald-800 font-semibold">
                        Tự động cập nhật từ ô nhập liệu
                      </span>
                    </div>
                    <div
                      className="p-5 sm:p-6 rounded-xl border border-emerald-200/80 shadow-xs transition-colors"
                      style={{ backgroundColor: siteData.pageBgColor || "#F7F3E8" }}
                    >

                    <div className="border-t-[3px] border-b-[3px] border-black py-3 mb-4 text-center">
                      <h2
                        className="tracking-wide uppercase font-bold transition-all"
                        style={{
                          fontFamily: getFontFamilyCss(siteData.headingFont),
                          fontSize: siteData.headingSize || "28px",
                          color: siteData.headingColor || "#8B1A1A"
                        }}
                      >
                        {siteData.mainHeading}
                      </h2>
                    </div>

                    <FormattedText
                      as="div"
                      text={siteData.welcomeDescription}
                      className="leading-relaxed text-justify transition-all whitespace-pre-line"
                      style={{
                        fontFamily: getFontFamilyCss(siteData.descFont),
                        fontSize: siteData.descSize || "24px",
                        color: siteData.descColor || "#0F2942"
                      }}
                    />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. SECTION REFORMS CARDS */}
            {cmsSection === "reforms" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                        Quản Lý Các Cuộc Cải Cách & Nhân Vật Lịch Sử
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#8B1A1A]/10 text-[#8B1A1A] border border-[#8B1A1A]/20">
                        {siteData.reformsList.length} chuyên đề
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Tùy biến khung ảnh đại diện, chuyển đổi dạng Banner khổ rộng hoặc khung kèm chữ nổi bật, tải file ảnh/video từ máy hoặc dán link Google Drive, YouTube.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const current = (siteData.tabsConfig || DEFAULT_TABS_CONFIG).find(t => t.id === "reforms");
                        setEditingSubTabId("reforms");
                        setEditingSubTabLabel(current?.label || "4. Ba Cuộc Cải Cách");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      title="Đổi tên sub-tab này"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#8B1A1A]" />
                      <span>Đổi Tên Sub-tab</span>
                    </button>
                    <button
                      onClick={() => setShowAddReformModal(true)}
                      className="px-4 py-2 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm Cuộc Cải Cách Mới</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {siteData.reformsList.map((reform, idx) => {
                    const isPickerOpen = activeMediaPickerReformId === reform.id;
                    const displayMode = reform.displayMode || "standard";
                    const mediaType = reform.mediaType || "image";
                    const safeUrl = getSafeMediaUrl(reform.imageUrl || reform.mediaUrl, mediaType === "video");

                    return (
                      <div
                        key={reform.id}
                        className="bg-white rounded-2xl border-2 border-stone-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* 1. Header nhỏ của Thẻ */}
                          <div className="px-4 py-2.5 bg-stone-100 border-b border-stone-200 flex items-center justify-between text-xs font-bold">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-[#8B1A1A] text-white flex items-center justify-center text-[10px]">
                                #{idx + 1}
                              </span>
                              <span className="text-[#0F2942] truncate max-w-[130px]">{reform.title}</span>
                            </div>

                            <div className="flex items-center gap-1">
                              {/* Huy hiệu dạng hiển thị */}
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                displayMode === "banner"
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : displayMode === "overlay"
                                  ? "bg-purple-100 text-purple-900 border border-purple-300"
                                  : "bg-blue-100 text-blue-900 border border-blue-300"
                              }`}>
                                {displayMode === "banner" ? "🚩 Banner Rộng" : displayMode === "overlay" ? "✨ Kèm Chữ" : "🖼️ Khung Chuẩn"}
                              </span>

                              {/* Huy hiệu loại Media */}
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                mediaType === "video"
                                  ? "bg-red-100 text-red-700"
                                  : mediaType === "gif"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-stone-200 text-stone-700"
                              }`}>
                                {mediaType === "video" ? "🎬 Video" : mediaType === "gif" ? "🎞️ GIF" : "📷 Ảnh"}
                              </span>
                            </div>
                          </div>

                          {/* 2. Visual Media Container: Khung xem trước thực tế theo dạng đã chọn */}
                          <div className="relative group bg-stone-900 overflow-hidden">
                            {/* DẠNG 1: BANNER KHỔ RỘNG */}
                            {displayMode === "banner" ? (
                              <div className="relative h-36 w-full border-b-2 border-amber-400/80 overflow-hidden">
                                {mediaType === "video" ? (
                                  <iframe
                                    src={safeUrl}
                                    title={reform.title}
                                    className="w-full h-full border-0 pointer-events-none"
                                    allow="autoplay; encrypted-media"
                                  />
                                ) : (
                                  <img
                                    src={safeUrl}
                                    alt={reform.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }}
                                  />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                                <div className="absolute top-2 right-2 bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                                  {reform.period}
                                </div>
                                <div className="absolute bottom-2 inset-x-3">
                                  <span className="text-[11px] text-amber-200 font-serif italic line-clamp-1">
                                    {reform.overlayText || "Khát vọng canh tân Đại Việt"}
                                  </span>
                                </div>
                              </div>
                            ) : displayMode === "overlay" ? (
                              /* DẠNG 2: KHUNG ẢNH KÈM CHỮ NỔI BẬT */
                              <div className="relative h-44 w-full overflow-hidden">
                                {mediaType === "video" ? (
                                  <iframe
                                    src={safeUrl}
                                    title={reform.title}
                                    className="w-full h-full border-0 pointer-events-none opacity-80"
                                    allow="autoplay; encrypted-media"
                                  />
                                ) : (
                                  <img
                                    src={safeUrl}
                                    alt={reform.title}
                                    className="w-full h-full object-cover opacity-85"
                                    onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }}
                                  />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
                                <div className="absolute top-2 right-2 bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                                  {reform.period}
                                </div>
                                <div className="absolute bottom-2 inset-x-3 p-2 rounded-lg bg-black/60 backdrop-blur-sm border border-white/20">
                                  <p className="text-white text-xs font-bold uppercase truncate">{reform.title}</p>
                                  <p className="text-amber-300 text-[10px] font-serif italic truncate">
                                    {reform.overlayText || reform.summary || "Lời tựa giới thiệu cuộc cải cách..."}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              /* DẠNG 3: KHUNG CHUẨN 16:9 */
                              <div className="relative h-44 w-full overflow-hidden">
                                {mediaType === "video" ? (
                                  <iframe
                                    src={safeUrl}
                                    title={reform.title}
                                    className="w-full h-full border-0 pointer-events-none"
                                    allow="autoplay; encrypted-media"
                                  />
                                ) : (
                                  <img
                                    src={safeUrl}
                                    alt={reform.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }}
                                  />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                                <span className="absolute top-2 right-2 bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                                  {reform.period}
                                </span>
                              </div>
                            )}

                            {/* Nút hành động nhanh mở bộ tùy biến Media */}
                            <button
                              type="button"
                              onClick={() => setActiveMediaPickerReformId(isPickerOpen ? null : reform.id)}
                              className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2942] text-[11px] font-extrabold flex items-center gap-1 shadow-md transition transform active:scale-95 cursor-pointer"
                              title="Tùy biến dạng khung (banner/kèm chữ), tải file hoặc link Drive/video"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#8B1A1A]" />
                              <span>{isPickerOpen ? "Đóng Tùy Biến" : "Tùy Biến Media & Khung"}</span>
                            </button>
                          </div>

                          {/* 3. Drawer Tùy Biến Media (Mở ra khi bấm nút) */}
                          {isPickerOpen && (
                            <div className="p-3 bg-amber-50/70 border-b-2 border-amber-300 space-y-3 animate-in fade-in">
                              <MediaUploadPicker
                                mediaUrl={reform.imageUrl}
                                onMediaUrlChange={(url) => updateReform(reform.id, { imageUrl: url })}
                                mediaType={reform.mediaType || "image"}
                                onMediaTypeChange={(t) => updateReform(reform.id, { mediaType: t })}
                                displayMode={reform.displayMode || "standard"}
                                onDisplayModeChange={(m) => updateReform(reform.id, { displayMode: m })}
                                overlayText={reform.overlayText || ""}
                                onOverlayTextChange={(txt) => updateReform(reform.id, { overlayText: txt })}
                                objectPosition={reform.objectPosition || "50% 50%"}
                                onObjectPositionChange={(pos) => updateReform(reform.id, { objectPosition: pos })}
                                title={`Tùy Biến Khung Media: ${reform.title}`}
                                showDisplayMode={true}
                              />
                            </div>
                          )}

                          {/* 4. Form Sửa Nhanh Thông Tin */}
                          <div className="p-4 space-y-3">
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                Tên Nhân vật / Cải cách
                              </label>
                              <input
                                type="text"
                                value={reform.title}
                                onChange={(e) => updateReform(reform.id, { title: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-gray-300 text-sm font-bold text-[#8B1A1A] focus:outline-none focus:border-[#8B1A1A]"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                  Niên đại / Thế kỷ
                                </label>
                                <input
                                  type="text"
                                  value={reform.period}
                                  onChange={(e) => updateReform(reform.id, { period: e.target.value })}
                                  className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-gray-300 text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                  Slogan / Lời tựa
                                </label>
                                <input
                                  type="text"
                                  value={reform.overlayText || ""}
                                  onChange={(e) => updateReform(reform.id, { overlayText: e.target.value })}
                                  placeholder="Lời tựa trên banner..."
                                  className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-gray-300 text-xs"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                  Đường dẫn Media (Ảnh / GIF / Video / Drive)
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setActiveMediaPickerReformId(isPickerOpen ? null : reform.id)}
                                  className="text-[10px] text-amber-700 hover:underline font-bold cursor-pointer"
                                >
                                  {isPickerOpen ? "Đóng bộ chọn" : "Tải file / Chọn mẫu"}
                                </button>
                              </div>
                              <input
                                type="text"
                                value={reform.imageUrl}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val.includes("drive.google.com") || val.includes("docs.google.com")) {
                                    updateReform(reform.id, { imageUrl: convertGoogleDriveUrl(val, reform.mediaType === "video") });
                                  } else {
                                    updateReform(reform.id, { imageUrl: val });
                                  }
                                }}
                                placeholder="/images/ho-quy-ly.jpg hoặc link Google Drive, YouTube"
                                className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-gray-300 text-xs font-mono"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                  Tóm tắt Nội dung
                                </label>
                                <UiTooltip content="Bôi đen đoạn chữ để hiện thanh đổi Font, Cỡ & Màu chữ">
                                  <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                </UiTooltip>
                              </div>
                              <RichTextContextEditor
                                rows={3}
                                value={reform.summary}
                                onChange={(val) => updateReform(reform.id, { summary: val })}
                                className="text-xs bg-white"
                                style={{
                                  fontFamily: getFontFamilyCss(reform.descFont || siteData.descFont),
                                  color: reform.descColor || "#1E293B"
                                }}
                                blockFont={reform.descFont || siteData.descFont}
                                blockColor={reform.descColor || "#1E293B"}
                                onBlockFontChange={(f) => updateReform(reform.id, { descFont: f })}
                                onBlockColorChange={(c) => updateReform(reform.id, { descColor: c })}
                              />
                            </div>

                            <div className="pt-2 flex items-center justify-between border-t border-stone-200">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={reform.isReady}
                                  onChange={(e) => updateReform(reform.id, { isReady: e.target.checked })}
                                  className="w-3.5 h-3.5 text-green-600 rounded"
                                />
                                <span className="text-xs font-bold text-gray-700">
                                  {reform.isReady ? "🟢 Đang mở bài học" : "🔒 Khóa bài học"}
                                </span>
                              </label>

                              {siteData.reformsList.length > 1 && (
                                <button
                                  onClick={() => {
                                    if (confirm(`Xóa cuộc cải cách ${reform.title}?`)) {
                                      deleteReform(reform.id);
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-800 p-1 rounded-lg hover:bg-red-50 text-xs flex items-center gap-1 font-bold cursor-pointer"
                                  title="Xóa cuộc cải cách này"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Xóa</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. SECTION CUSTOM BLOCKS GOOGLE SITES */}
            {cmsSection === "blocks" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                      Các Khối Tùy Biến (Google Sites Custom Blocks)
                    </h2>
                    <p className="text-xs text-gray-500">
                      Thầy cô có thể tự do thêm thông báo, video bài giảng, câu hỏi gợi mở hoặc tài liệu tải về.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const current = (siteData.tabsConfig || DEFAULT_TABS_CONFIG).find(t => t.id === "blocks");
                        setEditingSubTabId("blocks");
                        setEditingSubTabLabel(current?.label || "5. Khối Mở Rộng Google Sites");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      title="Đổi tên sub-tab này"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#8B1A1A]" />
                      <span>Đổi Tên Sub-tab</span>
                    </button>
                    <button
                      onClick={() => setShowAddBlockModal(true)}
                      className="px-4 py-2 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Thêm Khối Component Mới</span>
                    </button>
                  </div>
                </div>

                {(!siteData.customBlocks || siteData.customBlocks.length === 0) ? (
                  <div className="text-center py-12 bg-stone-50 rounded-xl border-2 border-dashed border-stone-300">
                    <Layers className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-bold text-gray-600">Chưa có khối mở rộng nào được thêm</p>
                    <p className="text-xs text-gray-400 mt-1">Bấm nút phía trên để thêm khối thông báo, video hoặc tài liệu</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {siteData.customBlocks.map((block, idx) => (
                      <div
                        key={block.id}
                        className={`rounded-xl border p-4 transition ${
                          block.visible !== false
                            ? "bg-stone-50 border-stone-300"
                            : "bg-gray-100 border-gray-200 opacity-60"
                        }`}
                      >
                        {/* Thanh công cụ khối */}
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-200">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center">
                              #{idx + 1}
                            </span>
                            <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-[#0F2942] text-white">
                              {block.type === "notice" && "🔔 Thông báo GV"}
                              {block.type === "quote" && "📜 Trích dẫn Lịch sử"}
                              {block.type === "video" && "🎬 Video Bài Giảng"}
                              {block.type === "faq" && "❓ Hỏi Đáp Thảo Luận"}
                              {block.type === "resources" && "📎 Tài Liệu Học Tập"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {/* Di chuyển lên */}
                            <button
                              onClick={() => moveCustomBlock(block.id, "up")}
                              disabled={idx === 0}
                              className="p-1 rounded hover:bg-stone-200 disabled:opacity-30 text-gray-600"
                              title="Di chuyển lên"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            {/* Di chuyển xuống */}
                            <button
                              onClick={() => moveCustomBlock(block.id, "down")}
                              disabled={idx === siteData.customBlocks.length - 1}
                              className="p-1 rounded hover:bg-stone-200 disabled:opacity-30 text-gray-600"
                              title="Di chuyển xuống"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            {/* Bật/Tắt hiển thị */}
                            <button
                              onClick={() => updateCustomBlock(block.id, { visible: !block.visible })}
                              className="p-1 rounded hover:bg-stone-200 text-gray-600"
                              title={block.visible ? "Đang hiện" : "Đang ẩn"}
                            >
                              <Eye className={`w-4 h-4 ${block.visible ? "text-green-700" : "text-gray-400"}`} />
                            </button>
                            {/* Xóa khối */}
                            <button
                              onClick={() => {
                                if (confirm("Xóa khối component này?")) {
                                  deleteCustomBlock(block.id);
                                }
                              }}
                              className="p-1 rounded hover:bg-red-100 text-red-600 ml-2"
                              title="Xóa khối này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Chi tiết nội dung của từng loại khối */}
                        {block.type === "notice" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Tiêu đề thông báo</label>
                              <input
                                type="text"
                                value={block.title}
                                onChange={(e) => updateCustomBlock(block.id, { title: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Nhãn huy hiệu</label>
                              <input
                                type="text"
                                value={block.badge || "Thông báo"}
                                onChange={(e) => updateCustomBlock(block.id, { badge: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold uppercase text-gray-600">Nội dung thông báo / dặn dò</label>
                                <UiTooltip content="Bôi đen đoạn text rồi chuột phải để đổi Font, Cỡ chữ & Màu sắc">
                                  <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                </UiTooltip>
                              </div>
                              <RichTextContextEditor
                                rows={2}
                                value={block.content}
                                onChange={(val) => updateCustomBlock(block.id, { content: val })}
                                className="text-xs"
                                style={{
                                  fontFamily: getFontFamilyCss(block.descFont || siteData.descFont),
                                  color: block.textColor || "#78350f"
                                }}
                                blockFont={block.descFont || siteData.descFont}
                                blockColor={block.textColor || "#78350f"}
                                onBlockFontChange={(f) => updateCustomBlock(block.id, { descFont: f })}
                                onBlockColorChange={(c) => updateCustomBlock(block.id, { textColor: c })}
                              />
                            </div>
                          </div>
                        )}

                        {block.type === "quote" && (
                          <div className="space-y-2">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold uppercase text-gray-600">Câu nói / Trích dẫn lịch sử</label>
                                <UiTooltip content="Bôi đen đoạn text rồi chuột phải để đổi Font, Cỡ chữ & Màu sắc">
                                  <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                </UiTooltip>
                              </div>
                              <RichTextContextEditor
                                rows={2}
                                value={block.quote}
                                onChange={(val) => updateCustomBlock(block.id, { quote: val })}
                                className="text-xs font-serif italic"
                                style={{
                                  fontFamily: getFontFamilyCss(block.fontFamily || "serif"),
                                  fontSize: block.fontSize || "20px",
                                  color: block.textColor || "#0F2942"
                                }}
                                blockFont={block.fontFamily || "serif"}
                                blockSize={block.fontSize || "20px"}
                                blockColor={block.textColor || "#0F2942"}
                                onBlockFontChange={(f) => updateCustomBlock(block.id, { fontFamily: f })}
                                onBlockSizeChange={(sz) => updateCustomBlock(block.id, { fontSize: sz })}
                                onBlockColorChange={(c) => updateCustomBlock(block.id, { textColor: c })}
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Tác giả / Nguồn trích</label>
                              <input
                                type="text"
                                value={block.author}
                                onChange={(e) => updateCustomBlock(block.id, { author: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {block.type === "video" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Tiêu đề Video</label>
                              <ContextEditableInput
                                value={block.title}
                                onChange={(e) => updateCustomBlock(block.id, { title: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                                fontValue={block.headingFont || siteData.headingFont}
                                colorValue={block.headingColor || "#0F2942"}
                                onFontChange={(f) => updateCustomBlock(block.id, { headingFont: f })}
                                onColorChange={(c) => updateCustomBlock(block.id, { headingColor: c })}
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Đường dẫn Nhúng YouTube Embed URL</label>
                              <input
                                type="text"
                                value={block.videoUrl}
                                onChange={(e) => updateCustomBlock(block.id, { videoUrl: e.target.value })}
                                placeholder="https://www.youtube.com/embed/..."
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Mô tả bài học Video</label>
                              <textarea
                                rows="2"
                                value={block.description}
                                onChange={(e) => updateCustomBlock(block.id, { description: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {block.type === "faq" && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Tiêu đề mục Hỏi Đáp</label>
                                <ContextEditableInput
                                  value={block.title}
                                  onChange={(e) => updateCustomBlock(block.id, { title: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                                  fontValue={block.headingFont || siteData.headingFont}
                                  colorValue={block.headingColor || "#0F2942"}
                                  onFontChange={(f) => updateCustomBlock(block.id, { headingFont: f })}
                                  onColorChange={(c) => updateCustomBlock(block.id, { headingColor: c })}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Phụ đề</label>
                                <input
                                  type="text"
                                  value={block.subtitle || ""}
                                  onChange={(e) => updateCustomBlock(block.id, { subtitle: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                                />
                              </div>
                            </div>

                            {/* Danh sách câu hỏi có thể chỉnh sửa & thêm mới */}
                            <div className="space-y-2 pt-2 border-t border-stone-200">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-gray-700 uppercase">
                                  Danh sách câu hỏi gợi mở ({block.items?.length || 0}):
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    addFaqItem(block.id, {
                                      q: "Câu hỏi thảo luận mới?",
                                      a: "Gợi ý trả lời cho học sinh..."
                                    })
                                  }
                                  className="px-2.5 py-1 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-[11px] font-bold rounded flex items-center gap-1 shadow-sm"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>+ Thêm câu hỏi</span>
                                </button>
                              </div>

                              {(block.items || []).map((it, qIdx) => (
                                <div key={qIdx} className="p-2.5 bg-white rounded-lg border border-stone-300 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
                                      #{qIdx + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => deleteFaqItem(block.id, qIdx)}
                                      className="text-red-500 hover:text-red-700 p-0.5 rounded text-[11px] flex items-center gap-0.5"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Xóa</span>
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={it.q}
                                    onChange={(e) => updateFaqItem(block.id, qIdx, { q: e.target.value })}
                                    placeholder="Nội dung câu hỏi..."
                                    className="w-full px-2 py-1 rounded border border-gray-200 text-xs font-semibold"
                                  />
                                  <textarea
                                    rows="2"
                                    value={it.a}
                                    onChange={(e) => updateFaqItem(block.id, qIdx, { a: e.target.value })}
                                    placeholder="Gợi ý câu trả lời..."
                                    className="w-full px-2 py-1 rounded border border-gray-200 text-xs text-gray-700"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {block.type === "resources" && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Tiêu đề Kho Tài Liệu</label>
                                <input
                                  type="text"
                                  value={block.title}
                                  onChange={(e) => updateCustomBlock(block.id, { title: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs font-bold"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">Phụ đề</label>
                                <input
                                  type="text"
                                  value={block.subtitle || ""}
                                  onChange={(e) => updateCustomBlock(block.id, { subtitle: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded border border-gray-300 text-xs"
                                />
                              </div>
                            </div>

                            {/* Danh sách tài liệu có thể chỉnh sửa & thêm mới */}
                            <div className="space-y-2 pt-2 border-t border-stone-200">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-gray-700 uppercase">
                                  Danh mục tài liệu tải về ({block.links?.length || 0}):
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    addResourceItem(block.id, {
                                      name: "Tài liệu học tập mới",
                                      type: "PDF",
                                      url: "#",
                                      tag: "Tài liệu"
                                    })
                                  }
                                  className="px-2.5 py-1 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-[11px] font-bold rounded flex items-center gap-1 shadow-sm"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>+ Thêm tài liệu</span>
                                </button>
                              </div>

                              {(block.links || []).map((lnk, lIdx) => (
                                <div key={lIdx} className="p-2.5 bg-white rounded-lg border border-stone-300 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded">
                                      #{lIdx + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => deleteResourceItem(block.id, lIdx)}
                                      className="text-red-500 hover:text-red-700 p-0.5 rounded text-[11px] flex items-center gap-0.5"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Xóa</span>
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    <input
                                      type="text"
                                      value={lnk.name}
                                      onChange={(e) => updateResourceItem(block.id, lIdx, { name: e.target.value })}
                                      placeholder="Tên tài liệu..."
                                      className="col-span-2 px-2 py-1 rounded border border-gray-200 text-xs font-semibold"
                                    />
                                    <input
                                      type="text"
                                      value={lnk.tag || lnk.type}
                                      onChange={(e) => updateResourceItem(block.id, lIdx, { tag: e.target.value, type: e.target.value })}
                                      placeholder="Loại/Tag (PDF...)"
                                      className="px-2 py-1 rounded border border-gray-200 text-xs"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={lnk.url}
                                    onChange={(e) => updateResourceItem(block.id, lIdx, { url: e.target.value })}
                                    placeholder="Đường dẫn URL tải về / xem online..."
                                    className="w-full px-2 py-1 rounded border border-gray-200 text-xs font-mono"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 6. SECTION TYPOGRAPHY (PHÔNG CHỮ, CỠ CHỮ & MÀU SẮC) */}
            {cmsSection === "typography" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-montserrat font-bold text-lg text-[#0F2942] flex items-center gap-2">
                      <Type className="w-5 h-5 text-[#8B1A1A]" />
                      <span>Trung Tâm Tùy Biến Phông Chữ, Cỡ Chữ & Màu Sắc</span>
                    </h2>
                    <p className="text-xs text-gray-500">
                      Tùy chỉnh font family, kích thước và màu sắc cho Tiêu đề chính, Lời chào mừng và Màu nền website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSiteData({
                        headingFont: "montserrat",
                        headingSize: "28px",
                        headingColor: "#8B1A1A",
                        descFont: "lobster",
                        descSize: "24px",
                        descColor: "#0F2942",
                        pageBgColor: "#F7F3E8"
                      });
                    }}
                    className="px-3.5 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto"
                    title="Khôi phục các thông số phông chữ và màu sắc mặc định"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                    <span>Khôi Phục Phông Gốc</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Bảng điều khiển */}
                  <div className="space-y-5">
                    {/* Tiêu đề chính */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A]">
                          1. Tiêu Đề Chính (Main Heading)
                        </span>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {siteData.headingFont || "montserrat"} • {siteData.headingSize || "28px"}
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Kiểu phông chữ (Font Family)</label>
                        <FontPickerDropdown
                          value={siteData.headingFont || "montserrat"}
                          onChange={(fontId) => updateSiteData({ headingFont: fontId })}
                          onHover={(fontId) => setHoveredHeadingFont(fontId)}
                          placeholder="Chọn phông tiêu đề..."
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-gray-700">Cỡ chữ (Font Size)</label>
                          <span className="text-xs font-mono font-bold text-[#8B1A1A]">{siteData.headingSize || "28px"}</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {["20px", "24px", "28px", "32px", "36px"].map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => updateSiteData({ headingSize: sz })}
                              className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                                (siteData.headingSize || "28px") === sz
                                  ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                                  : "bg-white text-gray-700 border-gray-300 hover:bg-stone-100"
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Màu sắc tiêu đề</label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            value={siteData.headingColor || "#8B1A1A"}
                            onChange={(e) => updateSiteData({ headingColor: e.target.value })}
                            className="w-10 h-10 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { name: "Đỏ Đô", hex: "#8B1A1A" },
                              { name: "Đỏ Cờ", hex: "#DC2626" },
                              { name: "Xanh Lam", hex: "#0F2942" },
                              { name: "Vàng Đồng", hex: "#B45309" },
                              { name: "Xanh Rêu", hex: "#14532D" },
                              { name: "Đen Than", hex: "#1E293B" }
                            ].map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => updateSiteData({ headingColor: c.hex })}
                                className="px-2 py-1 rounded text-[11px] font-bold border border-stone-300 hover:scale-105 transition"
                                style={{ backgroundColor: c.hex, color: "#fff" }}
                              >
                                {c.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Lời chào mừng */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#0F2942]">
                          2. Lời Chào Mừng & Mô Tả (Description)
                        </span>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {siteData.descFont || "lobster"} • {siteData.descSize || "24px"}
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Kiểu phông chữ (Font Family)</label>
                        <FontPickerDropdown
                          value={siteData.descFont || "lobster"}
                          onChange={(fontId) => updateSiteData({ descFont: fontId })}
                          onHover={(fontId) => setHoveredDescFont(fontId)}
                          placeholder="Chọn phông lời chào..."
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-gray-700">Cỡ chữ (Font Size)</label>
                          <span className="text-xs font-mono font-bold text-[#0F2942]">{siteData.descSize || "24px"}</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {["16px", "18px", "20px", "24px", "26px"].map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => updateSiteData({ descSize: sz })}
                              className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                                (siteData.descSize || "24px") === sz
                                  ? "bg-[#0F2942] text-white border-[#0F2942]"
                                  : "bg-white text-gray-700 border-gray-300 hover:bg-stone-100"
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Màu sắc lời chào</label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            value={siteData.descColor || "#0F2942"}
                            onChange={(e) => updateSiteData({ descColor: e.target.value })}
                            className="w-10 h-10 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { name: "Xanh Mực", hex: "#0F2942" },
                              { name: "Đen Than", hex: "#1E293B" },
                              { name: "Đỏ Đô", hex: "#8B1A1A" },
                              { name: "Xám Đậm", hex: "#374151" },
                              { name: "Nâu Đất", hex: "#78350F" }
                            ].map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => updateSiteData({ descColor: c.hex })}
                                className="px-2 py-1 rounded text-[11px] font-bold border border-stone-300 hover:scale-105 transition"
                                style={{ backgroundColor: c.hex, color: "#fff" }}
                              >
                                {c.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Màu nền toàn trang */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          3. Màu Nền Toàn Trang (Page Background)
                        </span>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {siteData.pageBgColor || "#F7F3E8"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <input
                          type="color"
                          value={siteData.pageBgColor || "#F7F3E8"}
                          onChange={(e) => updateSiteData({ pageBgColor: e.target.value })}
                          className="w-10 h-10 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { name: "Giấy Cổ Điển", hex: "#F7F3E8" },
                            { name: "Trắng Sứ", hex: "#FFFFFF" },
                            { name: "Giấy Dó Nhạt", hex: "#FBF8EE" },
                            { name: "Ngà Vàng", hex: "#F3EFE0" },
                            { name: "Xám Nhạt", hex: "#F8FAFC" }
                          ].map((bg) => (
                            <button
                              key={bg.hex}
                              type="button"
                              onClick={() => updateSiteData({ pageBgColor: bg.hex })}
                              className="px-2.5 py-1 rounded text-[11px] font-bold border border-stone-300 hover:scale-105 transition shadow-sm text-stone-800"
                              style={{ backgroundColor: bg.hex }}
                            >
                              {bg.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cột phải: Live Interactive Preview (Vùng Demo Hiển Thị) */}
                  <div className="p-3.5 rounded-2xl bg-emerald-50/45 border-2 border-dashed border-emerald-400/75 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
                        <Eye className="w-3 h-3" />
                        <span>Xem Trước Hiển Thị (Demo)</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {(hoveredHeadingFont || hoveredDescFont) && (
                          <span className="text-[10px] text-amber-900 bg-amber-200/90 font-bold px-2 py-0.5 rounded-full animate-pulse flex items-center gap-1 border border-amber-300">
                            <Sparkles className="w-3 h-3 text-amber-700" />
                            <span>Đang thử font: {getFontDisplayName(hoveredHeadingFont || hoveredDescFont)}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex-1 flex flex-col justify-between p-5 sm:p-6 rounded-xl border border-emerald-200/80 shadow-sm space-y-4"
                      style={{ backgroundColor: siteData.pageBgColor || "#F7F3E8" }}
                    >
                    <div>

                      {/* Tiêu đề xem trước */}
                      <div className="border-t-[3px] border-b-[3px] border-black py-4 mb-5 text-center">
                        <h2
                          className="tracking-wide uppercase font-bold transition-all duration-300"
                          style={{
                            fontFamily: getFontFamilyCss(hoveredHeadingFont || siteData.headingFont),
                            fontSize: siteData.headingSize || "28px",
                            color: siteData.headingColor || "#8B1A1A"
                          }}
                        >
                          {siteData.mainHeading || "CÁC CUỘC CẢI CÁCH LỚN TRONG LỊCH SỬ VIỆT NAM (TRƯỚC NĂM 1858)"}
                        </h2>
                      </div>

                      {/* Lời chào xem trước */}
                      <p
                        className="leading-[1.7] text-justify transition-all duration-300"
                        style={{
                          fontFamily: getFontFamilyCss(hoveredDescFont || siteData.descFont),
                          fontSize: siteData.descSize || "24px",
                          color: siteData.descColor || "#0F2942"
                        }}
                      >
                        {siteData.welcomeDescription}
                      </p>
                    </div>

                    <div className="p-2.5 bg-white/85 backdrop-blur-sm rounded-xl border border-emerald-200 text-center text-[11px] text-emerald-900 font-semibold shadow-xs">
                      Bản xem trước trang chủ học sinh (chỉ hiển thị, không chỉnh trực tiếp tại đây)
                    </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

                    </div>
                  )}

                  {/* ================= KHỐI NỘI DUNG 2: BIÊN SOẠN TAB CHUYÊN ĐỀ CỤ THỂ ================= */}
                  {selectedMainTabId !== "home" && selectedMainTabId !== "tabs-manager" && (
                    <div className="space-y-6">
                      {/* ================= THẺ ĐIỀU KHIỂN TRUNG TÂM CHUYÊN ĐỀ (MASTER TOPIC WORKSPACE) ================= */}
                      <div className="bg-white rounded-2xl shadow-sm border border-stone-200/90 overflow-visible">
                        {/* Hàng 1: Header Chuyên Đề & Cụm Icon Công Cụ */}
                        <div className="px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B1A1A] to-[#6E1414] text-amber-300 flex items-center justify-center shadow-sm shrink-0">
                              {currentMainTab.icon === "crown" ? (
                                <Crown className="w-5 h-5" />
                              ) : currentMainTab.icon === "landmark" ? (
                                <Landmark className="w-5 h-5" />
                              ) : (
                                <Scroll className="w-5 h-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-montserrat font-black text-lg text-[#0F2942] uppercase tracking-wide truncate">
                                  {stripRichHtml(currentMainTab.title)}
                                </h2>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                  {stripRichHtml(currentReform.period || "Chuyên đề")}
                                </span>
                                <UiTooltip content={stripRichHtml(currentMainTab.subtitle || currentReform.summary || "") || "Biên soạn nội dung, phông chữ & cấu trúc cho chuyên đề này"}>
                                  <span
                                    tabIndex={0}
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-100 hover:bg-amber-100 text-stone-500 hover:text-[#8B1A1A] transition cursor-help"
                                  >
                                    <Info className="w-3 h-3" />
                                  </span>
                                </UiTooltip>
                              </div>
                            </div>
                          </div>

                          {/* Cụm icon công cụ tinh gọn kèm tooltip */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <UiTooltip content="Chọn màu nền trang chuyên đề này (Mẹo: Bôi đen chữ để hiện thanh đổi font, cỡ & màu chữ)">
                              <label className="px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border bg-white hover:bg-amber-50 text-stone-700 border-stone-200">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-stone-300 shrink-0"
                                  style={{ backgroundColor: tabTypography.pageBgColor || "#FAF7EE" }}
                                />
                                <span className="hidden sm:inline">Màu nền</span>
                                <input
                                  type="color"
                                  value={tabTypography.pageBgColor || "#FAF7EE"}
                                  onChange={(e) => updateTabTypography(currentMainTab.id, { pageBgColor: e.target.value })}
                                  className="sr-only"
                                />
                              </label>
                            </UiTooltip>

                            <UiTooltip content="Quản lý cấu trúc: thêm, ẩn/hiện, đổi thứ tự hoặc xóa phân mục con">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowTopicStructure(!showTopicStructure);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                                  showTopicStructure
                                    ? "bg-[#0F2942] text-white border-[#0F2942] shadow-sm font-black"
                                    : "bg-white text-stone-700 hover:bg-stone-100 border-stone-200"
                                }`}
                              >
                                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                                <span className="hidden sm:inline">Cấu trúc</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showTopicStructure ? "rotate-180" : ""}`} />
                              </button>
                            </UiTooltip>

                            <UiTooltip align="right" content="Quay lại chỉnh sửa Trang Chủ">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedMainTabId("home");
                                  setCmsSection("brand");
                                }}
                                aria-label="Về trang chủ"
                                className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 transition-colors cursor-pointer"
                              >
                                <Home className="w-4 h-4" />
                              </button>
                            </UiTooltip>
                          </div>
                        </div>

                        {/* Hàng 2: Thanh Phân Mục Con Cấp 2 (Hỗ trợ kéo thả đổi vị trí) */}
                        <div className="bg-stone-50/90 border-t border-stone-200/80 px-4 py-2 rounded-b-2xl space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <GripVertical className="w-3.5 h-3.5 text-stone-400" />
                              <span>Kéo thả các thẻ mục bên dưới để thay đổi thứ tự hiển thị</span>
                            </span>
                            {draggedSubTabId && (
                              <span className="text-[11px] font-bold text-[#8B1A1A] bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-300 animate-pulse">
                                Thả vào vị trí mục muốn đổi
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-thin">
                            {(tabSectionsConfig || []).filter(Boolean).map((item, sIdx) => {
                              let SubIcon = FileText;
                              let secIdx = -1;
                              if (item.id === "overview") {
                                SubIcon = Palette;
                                secIdx = -1;
                              } else if (item.id === "context") {
                                SubIcon = Clock;
                                secIdx = 0;
                              } else if (item.id === "content") {
                                SubIcon = BookOpen;
                                secIdx = 1;
                              } else if (item.id === "significance") {
                                SubIcon = Quote;
                                secIdx = 2;
                              } else if (item.id === "resources") {
                                SubIcon = FileText;
                                secIdx = 3;
                              } else {
                                SubIcon = Folder;
                                secIdx = (currentReform?.sections || []).findIndex((s) => s && s.id === item.id);
                              }

                              const displayLabel = item.label || `Mục ${sIdx + 1}`;
                              const blocksCount = item.id === "overview" ? 1 : getSectionBlocksCount(item.id);
                              const isActive = topicSubSection === item.id;
                              const isBeingDragged = draggedSubTabId === item.id;
                              const isDropTarget = dragOverSubTabId === item.id && draggedSubTabId !== item.id;

                              if (editingSubTabId === item.id) {
                                return (
                                  <div
                                    key={item.id}
                                    className="inline-flex items-center gap-1 bg-amber-50 p-1 rounded-xl border-2 border-amber-400 shadow-md animate-in fade-in"
                                  >
                                    <SubIcon className="w-4 h-4 text-[#8B1A1A] ml-1.5 flex-shrink-0" />
                                    <input
                                      type="text"
                                      value={editingSubTabLabel}
                                      onChange={(e) => setEditingSubTabLabel(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          if (editingSubTabLabel.trim()) {
                                            const nextSecs = tabSectionsConfig.map((s) =>
                                              s.id === item.id ? { ...s, label: editingSubTabLabel.trim() } : s
                                            );
                                            updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                          }
                                          setEditingSubTabId(null);
                                        } else if (e.key === "Escape") {
                                          setEditingSubTabId(null);
                                        }
                                      }}
                                      autoFocus
                                      className="px-2 py-1 text-xs font-bold text-gray-800 bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1A1A] w-36"
                                      placeholder="Tên phân mục..."
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editingSubTabLabel.trim()) {
                                          const nextSecs = tabSectionsConfig.map((s) =>
                                            s.id === item.id ? { ...s, label: editingSubTabLabel.trim() } : s
                                          );
                                          updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                        }
                                        setEditingSubTabId(null);
                                      }}
                                      className="p-1 rounded-lg bg-green-600 text-white hover:bg-green-700 shadow-sm cursor-pointer"
                                      title="Lưu tên mới"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingSubTabId(null)}
                                      className="p-1 rounded-lg bg-stone-200 text-stone-700 hover:bg-stone-300 cursor-pointer"
                                      title="Hủy"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={item.id}
                                  draggable
                                  onDragStart={(e) => {
                                    setDraggedSubTabId(item.id);
                                    e.dataTransfer.effectAllowed = "move";
                                    e.dataTransfer.setData("text/plain", item.id);
                                  }}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    if (draggedSubTabId && draggedSubTabId !== item.id) {
                                      e.dataTransfer.dropEffect = "move";
                                      setDragOverSubTabId(item.id);
                                    }
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverSubTabId === item.id) {
                                      setDragOverSubTabId(null);
                                    }
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    const sourceId = draggedSubTabId || e.dataTransfer.getData("text/plain");
                                    if (sourceId && sourceId !== item.id) {
                                      const list = [...(tabSectionsConfig || []).filter(Boolean)];
                                      const fromIdx = list.findIndex((s) => s.id === sourceId);
                                      const toIdx = list.findIndex((s) => s.id === item.id);
                                      if (fromIdx !== -1 && toIdx !== -1) {
                                        const [moved] = list.splice(fromIdx, 1);
                                        list.splice(toIdx, 0, moved);
                                        updateTabSectionsConfig(currentMainTab.id, list);
                                      }
                                    }
                                    setDraggedSubTabId(null);
                                    setDragOverSubTabId(null);
                                  }}
                                  onDragEnd={() => {
                                    setDraggedSubTabId(null);
                                    setDragOverSubTabId(null);
                                  }}
                                  className={`group/subtab inline-flex items-center rounded-xl text-xs font-bold transition-all duration-150 shadow-xs select-none ${
                                    isActive
                                      ? "bg-[#8B1A1A] text-white shadow-sm ring-2 ring-[#8B1A1A]/25"
                                      : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200"
                                  } ${isBeingDragged ? "opacity-45 scale-95 cursor-grabbing" : ""} ${
                                    isDropTarget
                                      ? "ring-2 ring-amber-500 scale-[1.03] shadow-md !border-amber-500"
                                      : ""
                                  }`}
                                >
                                  <span
                                    title="Kéo thả để thay đổi vị trí mục này"
                                    className={`pl-1.5 pr-0.5 py-1.5 cursor-grab active:cursor-grabbing flex items-center opacity-40 group-hover/subtab:opacity-90 transition-opacity ${
                                      isActive ? "text-amber-200" : "text-stone-400"
                                    }`}
                                  >
                                    <GripVertical className="w-3.5 h-3.5" />
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setTopicSubSection(item.id)}
                                    className="pr-2 pl-1 py-1.5 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                  >
                                    <SubIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? "text-amber-300" : "text-stone-500"}`} />
                                    <span>{displayLabel}</span>
                                    {blocksCount > 0 && secIdx !== -1 && (
                                      <span
                                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                                          isActive
                                            ? "bg-white/25 text-white"
                                            : "bg-stone-100 text-stone-600 border border-stone-200"
                                        }`}
                                      >
                                        {blocksCount}
                                      </span>
                                    )}
                                    {item.visible === false && (
                                      <span className="w-2 h-2 rounded-full bg-red-400 ml-0.5" title="Đang ẩn trên trang học sinh" />
                                    )}
                                  </button>

                                  <UiTooltip content={`Đổi tên "${displayLabel}"`}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingSubTabId(item.id);
                                        setEditingSubTabLabel(displayLabel);
                                      }}
                                      aria-label={`Đổi tên ${displayLabel}`}
                                      className={`pr-2 pl-0.5 py-1.5 opacity-40 group-hover/subtab:opacity-100 transition-opacity cursor-pointer ${
                                        isActive ? "text-amber-200 hover:text-white" : "text-stone-400 hover:text-[#8B1A1A]"
                                      }`}
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                  </UiTooltip>
                                </div>
                              );
                            })}

                            <UiTooltip content="Thêm phân mục bài học con mới">
                              <button
                                type="button"
                                onClick={() => setShowAddSubSectionModal(true)}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-amber-50 text-[#8B1A1A] border border-dashed border-amber-300 hover:border-amber-500 transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm</span>
                              </button>
                            </UiTooltip>
                          </div>
                        </div>

                        {/* ================= NGĂN KÉO QUẢN LÝ CẤU TRÚC RIÊNG CỦA TAB (INLINE DRAWER) ================= */}
                        {showTopicStructure && (
                          <div className="p-5 rounded-2xl bg-stone-50 border-2 border-stone-300 shadow-md space-y-4 animate-in fade-in duration-200">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
                              <div>
                                <h3 className="font-montserrat font-bold text-sm text-[#0F2942] flex items-center gap-2">
                                  <Sliders className="w-4 h-4 text-[#8B1A1A]" />
                                  <span>Cấu Trúc Các Phân Mục Con Của Tab "{currentMainTab.title}"</span>
                                </h3>
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  Thêm mới, sắp xếp thứ tự, ẩn/hiện hoặc xóa các phân mục con trong chuyên đề này.
                                </p>
                              </div>

                              <div className="flex items-center gap-2 self-start sm:self-auto">
                                <button
                                  type="button"
                                  onClick={() => setShowAddSubSectionModal(true)}
                                  className="px-3 py-1.5 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>+ Thêm Phân Mục Con</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setShowTopicStructure(false)}
                                  className="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold flex items-center gap-1 shadow-sm transition cursor-pointer"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                  <span>Đóng Ngăn Kéo</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {tabSectionsConfig.map((sec, idx) => {
                                const blocksCount = getSectionBlocksCount(sec.id);
                                const isOverview = sec.id === "overview";

                                return (
                                  <div
                                    key={sec.id}
                                    className={`p-3.5 bg-white rounded-xl border transition-all flex flex-col justify-between gap-2.5 shadow-xs ${
                                      sec.visible !== false
                                        ? "border-stone-200 hover:border-amber-400"
                                        : "border-red-200 bg-red-50/40 opacity-80"
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-6 h-6 rounded-lg bg-[#0F2942] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                        #{idx + 1}
                                      </span>
                                      <input
                                        type="text"
                                        value={sec.label}
                                        onChange={(e) => {
                                          const nextSecs = tabSectionsConfig.map((s) =>
                                            s.id === sec.id ? { ...s, label: e.target.value } : s
                                          );
                                          updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                        }}
                                        className="font-bold text-xs text-gray-800 bg-stone-50 px-2 py-1 rounded border border-gray-300 flex-1 min-w-0 focus:outline-none focus:border-[#8B1A1A]"
                                      />
                                    </div>

                                    {/* Action Bar dưới mỗi thẻ: Đếm khối con, Di chuyển, Visibility, Nút Xóa */}
                                    <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[11px]">
                                      <div className="flex items-center gap-1.5 text-stone-500">
                                        <span className="font-mono text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600 font-semibold">
                                          {isOverview ? "Khung Banner" : `${blocksCount} khối con`}
                                        </span>
                                        {sec.visible === false && (
                                          <span className="text-[10px] text-red-600 font-bold bg-red-100 px-1.5 py-0.5 rounded">
                                            Đang Ẩn
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-1">
                                        {/* Di chuyển lên trước */}
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => {
                                            if (idx === 0) return;
                                            const nextSecs = [...tabSectionsConfig];
                                            const temp = nextSecs[idx - 1];
                                            nextSecs[idx - 1] = nextSecs[idx];
                                            nextSecs[idx] = temp;
                                            updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                          }}
                                          className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-20 text-stone-600 transition cursor-pointer"
                                          title="Di chuyển lên trước"
                                        >
                                          <ArrowUp className="w-3 h-3" />
                                        </button>

                                        {/* Di chuyển xuống sau */}
                                        <button
                                          type="button"
                                          disabled={idx === tabSectionsConfig.length - 1}
                                          onClick={() => {
                                            if (idx === tabSectionsConfig.length - 1) return;
                                            const nextSecs = [...tabSectionsConfig];
                                            const temp = nextSecs[idx + 1];
                                            nextSecs[idx + 1] = nextSecs[idx];
                                            nextSecs[idx] = temp;
                                            updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                          }}
                                          className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-20 text-stone-600 transition cursor-pointer"
                                          title="Di chuyển xuống sau"
                                        >
                                          <ArrowDown className="w-3 h-3" />
                                        </button>

                                        {/* Bật/Tắt Ẩn/Hiện */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextSecs = tabSectionsConfig.map((s) =>
                                              s.id === sec.id ? { ...s, visible: s.visible === false ? true : false } : s
                                            );
                                            updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                          }}
                                          className={`p-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                                            sec.visible !== false
                                              ? "bg-white text-green-700 border-green-200 hover:bg-green-50"
                                              : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                          }`}
                                          title={sec.visible !== false ? "Đang hiện (bấm để ẩn)" : "Đang ẩn (bấm để hiện)"}
                                        >
                                          <Eye className="w-3 h-3" />
                                        </button>

                                        {/* Nút Xóa Phân Mục Con (Mở Bản Thông Báo Xác Nhận Xóa) */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSectionToDelete({
                                              id: sec.id,
                                              label: sec.label,
                                              blocksCount,
                                              blocks: getSectionBlocks(sec.id)
                                            });
                                          }}
                                          className="p-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 transition hover:scale-105 cursor-pointer"
                                          title="Xóa phân mục này cùng toàn bộ các phần tử con bên trong"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 1. MỤC OVERVIEW (THÔNG TIN & ẢNH ĐẠI DIỆN) */}
                      {topicSubSection === "overview" && (
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                          <div className="border-b border-stone-200 pb-3">
                            <h3 className="font-montserrat font-bold text-lg text-[#0F2942]">
                              Thông Tin Khái Quát & Ảnh Đại Diện Chuyên Đề
                            </h3>
                            <p className="text-xs text-gray-500">
                              Cấu hình tiêu đề, niên đại, tóm tắt trọng tâm và hình ảnh chân dung hiển thị trên trang học sinh.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-xs font-bold uppercase text-gray-700">
                                    Tên Chuyên Đề / Nhân Vật Lịch Sử *
                                  </label>
                                  <UiTooltip content="Bấm bảng màu hoặc bôi đen chữ để đổi Font, Cỡ chữ, Màu sắc">
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500 hover:text-[#8B1A1A] cursor-help">
                                      <MousePointerClick className="w-3 h-3" />
                                      <span className="hidden sm:inline">Bôi đen để sửa Font/Màu</span>
                                    </span>
                                  </UiTooltip>
                                </div>
                                <ContextEditableInput
                                  value={currentReform.title}
                                  onChange={(e) => {
                                    updateReform(currentReform.id, { title: e.target.value });
                                    updateMainTab(currentMainTab.id, { title: e.target.value });
                                  }}
                                  placeholder="Nhập tên chuyên đề..."
                                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-bold text-base focus:outline-none focus:border-[#8B1A1A]"
                                  fontValue={currentReform.titleFont || tabTypography.headingFont}
                                  sizeValue={currentReform.titleSize || tabTypography.headingSize || "32px"}
                                  colorValue={currentReform.titleColor || tabTypography.headingColor || "#8B1A1A"}
                                  onFontChange={(f) => updateReform(currentReform.id, { titleFont: f })}
                                  onSizeChange={(sz) => updateReform(currentReform.id, { titleSize: sz })}
                                  onColorChange={(c) => updateReform(currentReform.id, { titleColor: c })}
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                                    Niên Đại / Thời Kỳ
                                  </label>
                                  <ContextEditableInput
                                    value={currentReform.period}
                                    onChange={(e) => updateReform(currentReform.id, { period: e.target.value })}
                                    placeholder="Thế kỷ XIV - XV..."
                                    className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                                    fontValue={currentReform.periodFont || tabTypography.headingFont}
                                    sizeValue={currentReform.periodSize || "12px"}
                                    colorValue={currentReform.periodColor || "#8B1A1A"}
                                    onFontChange={(f) => updateReform(currentReform.id, { periodFont: f })}
                                    onSizeChange={(sz) => updateReform(currentReform.id, { periodSize: sz })}
                                    onColorChange={(c) => updateReform(currentReform.id, { periodColor: c })}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                                    Huy Hiệu / Tag Nhận Diện
                                  </label>
                                  <ContextEditableInput
                                    value={currentReform.tag || ""}
                                    onChange={(e) => updateReform(currentReform.id, { tag: e.target.value })}
                                    placeholder="Kinh tế - Xã hội đột phá..."
                                    className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                                    fontValue={currentReform.tagFont || tabTypography.descFont}
                                    sizeValue={currentReform.tagSize || "12px"}
                                    colorValue={currentReform.tagColor || "#78350F"}
                                    onFontChange={(f) => updateReform(currentReform.id, { tagFont: f })}
                                    onSizeChange={(sz) => updateReform(currentReform.id, { tagSize: sz })}
                                    onColorChange={(c) => updateReform(currentReform.id, { tagColor: c })}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-xs font-bold uppercase text-gray-700">
                                    Tóm Tắt Trọng Tâm / Lời Tựa
                                  </label>
                                  <UiTooltip content="Mẹo: Bôi đen đoạn chữ để hiện thanh đổi Font chữ, Cỡ chữ hoặc Màu sắc">
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500 hover:text-[#8B1A1A] cursor-help">
                                      <MousePointerClick className="w-3 h-3" />
                                      <span className="hidden sm:inline">Bôi đen + chuột phải</span>
                                    </span>
                                  </UiTooltip>
                                </div>
                                <RichTextContextEditor
                                  rows={4}
                                  value={currentReform.summary}
                                  onChange={(val) => {
                                    updateReform(currentReform.id, { summary: val });
                                    updateMainTab(currentMainTab.id, { subtitle: val });
                                  }}
                                  placeholder="Nhập tóm tắt trọng tâm chuyên đề..."
                                  className="text-xs sm:text-sm"
                                  blockFont={currentReform.summaryFont || tabTypography.descFont}
                                  blockSize={currentReform.summarySize || tabTypography.descSize || "18px"}
                                  blockColor={currentReform.summaryColor || tabTypography.descColor || "#1E293B"}
                                  onBlockFontChange={(f) => updateReform(currentReform.id, { summaryFont: f })}
                                  onBlockSizeChange={(sz) => updateReform(currentReform.id, { summarySize: sz })}
                                  onBlockColorChange={(c) => updateReform(currentReform.id, { summaryColor: c })}
                                />
                              </div>

                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-xs font-bold uppercase text-gray-700">
                                    Đường Dẫn Media (Ảnh / Video / Drive)
                                  </label>
                                  <span className="text-[10px] text-amber-700 font-bold">
                                    {currentReform.displayMode === "banner" ? "Dạng Banner" : currentReform.displayMode === "overlay" ? "Dạng Kèm Chữ" : "Khung Chuẩn"}
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  value={currentReform.imageUrl}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val.includes("drive.google.com") || val.includes("docs.google.com")) {
                                      updateReform(currentReform.id, { imageUrl: convertGoogleDriveUrl(val, currentReform.mediaType === "video") });
                                    } else {
                                      updateReform(currentReform.id, { imageUrl: val });
                                    }
                                  }}
                                  placeholder="/images/ho-quy-ly.jpg hoặc link Google Drive, YouTube"
                                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                                />
                              </div>

                              {/* Nút mở rộng MediaUploadPicker */}
                              <div>
                                <UiTooltip content="Tải ảnh từ máy tính, dán link Google Drive hoặc cắt chỉnh khung hình">
                                  <button
                                    type="button"
                                    onClick={() => setActiveMediaPickerReformId(activeMediaPickerReformId === currentReform.id ? null : currentReform.id)}
                                    className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2942] font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    <ImageIcon className="w-4 h-4 text-[#8B1A1A]" />
                                    <span>{activeMediaPickerReformId === currentReform.id ? "Đóng Bộ Tùy Biến Media" : "Tùy Biến Media, Banner & Upload / Drive"}</span>
                                  </button>
                                </UiTooltip>
                              </div>

                              {activeMediaPickerReformId === currentReform.id && (
                                <MediaUploadPicker
                                  mediaUrl={currentReform.imageUrl}
                                  onMediaUrlChange={(url) => updateReform(currentReform.id, { imageUrl: url })}
                                  mediaType={currentReform.mediaType || "image"}
                                  onMediaTypeChange={(t) => updateReform(currentReform.id, { mediaType: t })}
                                  displayMode={currentReform.displayMode || "standard"}
                                  onDisplayModeChange={(m) => updateReform(currentReform.id, { displayMode: m })}
                                  overlayText={currentReform.overlayText || ""}
                                  onOverlayTextChange={(txt) => updateReform(currentReform.id, { overlayText: txt })}
                                  objectPosition={currentReform.objectPosition || "50% 50%"}
                                  onObjectPositionChange={(pos) => updateReform(currentReform.id, { objectPosition: pos })}
                                  title={`Media: ${currentReform.title}`}
                                  showDisplayMode={true}
                                />
                              )}
                            </div>

                            {/* Preview Card (Vùng Demo Hiển Thị) */}
                            <div className="flex flex-col items-center justify-center p-5 sm:p-6 bg-emerald-50/45 rounded-2xl border-2 border-dashed border-emerald-400/75 text-center space-y-3">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider shadow-xs">
                                <Eye className="w-3 h-3" />
                                <span>Xem Trước Hiển Thị (Demo)</span>
                              </span>
                              {(() => {
                                const mode = currentReform.displayMode || "standard";
                                const mType = currentReform.mediaType || "image";
                                const sUrl = getSafeMediaUrl(currentReform.imageUrl, mType === "video");

                                if (mode === "banner") {
                                  return (
                                    <div className="w-full max-w-sm h-36 rounded-2xl overflow-hidden shadow-xl border-4 border-amber-400 relative bg-stone-900 group">
                                      {mType === "video" ? (
                                        <iframe src={sUrl} title={currentReform.title} className="w-full h-full border-0 pointer-events-none" allow="autoplay; encrypted-media" />
                                      ) : (
                                        <img src={sUrl} alt={currentReform.title} className="w-full h-full object-cover" style={{ objectPosition: currentReform.objectPosition || "50% 50%" }} onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }} />
                                      )}
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-between p-3 text-left">
                                        <span className="self-end bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                                          {currentReform.period}
                                        </span>
                                        <div>
                                          <p className="text-white text-xs font-bold uppercase">{currentReform.title}</p>
                                          <p className="text-amber-200 text-[11px] font-serif italic truncate">{currentReform.overlayText || "Banner Khổ Rộng"}</p>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }

                                if (mode === "overlay") {
                                  return (
                                    <div className="w-56 h-64 rounded-2xl overflow-hidden shadow-xl border-4 border-amber-300/60 relative group bg-stone-800">
                                      {mType === "video" ? (
                                        <iframe src={sUrl} title={currentReform.title} className="w-full h-full border-0 pointer-events-none opacity-80" allow="autoplay; encrypted-media" />
                                      ) : (
                                        <img src={sUrl} alt={currentReform.title} className="w-full h-full object-cover opacity-85" style={{ objectPosition: currentReform.objectPosition || "50% 50%" }} onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }} />
                                      )}
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-between p-3 text-left">
                                        <span className="self-end bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded">
                                          {currentReform.period}
                                        </span>
                                        <div className="p-2 rounded-lg bg-black/60 backdrop-blur-sm border border-white/20">
                                          <p className="text-white text-xs font-bold uppercase">{currentReform.title}</p>
                                          <p className="text-amber-300 text-[10px] font-serif italic truncate">{currentReform.overlayText || currentReform.summary}</p>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }

                                return (
                                  <div className="w-56 h-64 rounded-2xl overflow-hidden shadow-xl border-4 border-amber-300/60 relative group bg-stone-800">
                                    {mType === "video" ? (
                                      <iframe src={sUrl} title={currentReform.title} className="w-full h-full border-0 pointer-events-none" allow="autoplay; encrypted-media" />
                                    ) : (
                                      <img src={sUrl} alt={currentReform.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" style={{ objectPosition: currentReform.objectPosition || "50% 50%" }} onError={(e) => { e.target.src = "/images/ho-quy-ly.jpg"; }} />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-3 justify-center pointer-events-none">
                                      <span className="text-white text-xs font-bold uppercase">{currentReform.title}</span>
                                    </div>
                                  </div>
                                );
                              })()}
                              <p className="text-[11px] text-gray-500 italic max-w-xs">
                                Ảnh/Media này tự động đồng bộ sang trang chủ và trang bài học chi tiết.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ================= THÀNH PHẦN GOOGLE SITES CHUYÊN ĐỀ (PHÂN MỤC 2, 3, 4, 5) ================= */}
                      {(() => {
                        const renderTopicSectionBlockEditor = (rawSecIdx, secId, defaultTitle, defaultSubtitle, guideTip) => {
                          const effectiveSecIdx = typeof rawSecIdx === "number" && rawSecIdx >= 0 ? rawSecIdx : (currentReform?.sections || []).findIndex((s) => s && s.id === secId);
                          const secIdx = effectiveSecIdx;
                          const sec = (secIdx >= 0 && currentReform?.sections?.[secIdx])
                            || (currentReform?.sections || []).find((s) => s && s.id === secId)
                            || { id: secId, title: defaultTitle, content: "", blocks: [] };
                          const blocks = Array.isArray(sec.blocks) ? sec.blocks : [];
                          const saveSectionMeta = (partial) => {
                            if (secIdx >= 0) {
                              updateReformSection(currentReform.id, secIdx, partial);
                            } else {
                              updateReformSection(currentReform.id, -1, {
                                id: secId,
                                title: sec.title || defaultTitle,
                                content: sec.content || "",
                                blocks,
                                ...partial,
                              });
                            }
                          };

                          return (
                            <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-stone-200 space-y-5">
                              {/* 1. Header phân mục tinh gọn + ô sửa tiêu đề phân biệt rõ */}
                              <div className="border-b border-stone-200 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-2.5 py-1 rounded-full border border-amber-300/70">
                                    Mục {(secIdx >= 0 ? secIdx : 0) + 2}
                                  </span>
                                  <h3 className="font-montserrat font-bold text-base sm:text-lg text-[#0F2942]">
                                    {stripRichHtml(sec.title || defaultTitle)}
                                  </h3>

                                  {defaultSubtitle && (
                                    <UiTooltip content={defaultSubtitle}>
                                      <span tabIndex={0} className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 cursor-help transition-colors">
                                        <Info className="w-3.5 h-3.5" />
                                      </span>
                                    </UiTooltip>
                                  )}

                                  {guideTip && (
                                    <UiTooltip content={`Gợi ý sư phạm: ${guideTip}`} maxWidth="max-w-[290px]">
                                      <span tabIndex={0} className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-700 cursor-help transition-colors">
                                        <Lightbulb className="w-3.5 h-3.5" />
                                      </span>
                                    </UiTooltip>
                                  )}

                                  <UiTooltip content="Bôi đen chữ bất kỳ trong tiêu đề hoặc khối bên dưới để chỉnh Font, Cỡ chữ, Màu sắc">
                                    <span tabIndex={0} className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 hover:bg-amber-50 text-stone-500 hover:text-[#8B1A1A] cursor-help transition-colors">
                                      <MousePointerClick className="w-3.5 h-3.5" />
                                    </span>
                                  </UiTooltip>
                                </div>

                                <div className="flex items-center gap-2 flex-1 lg:max-w-md bg-amber-50/60 border border-amber-200/90 rounded-xl px-2.5 py-1.5">
                                  <UiTooltip content="Sửa tên tiêu đề phân mục & bấm bảng màu (hoặc bôi đen) để đổi Font, Cỡ, Màu">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#8B1A1A] shrink-0 cursor-help">
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Tên mục:</span>
                                    </span>
                                  </UiTooltip>
                                  <div className="flex-1 min-w-0">
                                    <ContextEditableInput
                                      value={sec.title || defaultTitle}
                                      onChange={(e) => {
                                        saveSectionMeta({ title: e.target.value });
                                      }}
                                      placeholder="Nhập tiêu đề phân mục..."
                                      className="w-full px-2.5 py-1 rounded-lg border border-stone-300 font-bold text-xs sm:text-sm focus:outline-none focus:border-[#8B1A1A] bg-white transition-colors"
                                      fontValue={sec.titleFont || tabTypography.headingFont}
                                      sizeValue={sec.titleSize || "22px"}
                                      colorValue={sec.titleColor || tabTypography.headingColor || "#8B1A1A"}
                                      onFontChange={(f) => saveSectionMeta({ titleFont: f })}
                                      onSizeChange={(sz) => saveSectionMeta({ titleSize: sz })}
                                      onColorChange={(c) => saveSectionMeta({ titleColor: c })}
                                    />
                                  </div>
                                  <UiTooltip content={`Phân mục này đang có ${blocks.length} khối học liệu`}>
                                    <span className="px-2 py-1 rounded-lg bg-white border border-amber-200 text-xs font-bold font-mono text-[#0F2942] shrink-0">
                                      {blocks.length}
                                    </span>
                                  </UiTooltip>
                                </div>
                              </div>

                              {/* 1b. Mô tả ngắn hiển thị dưới tên tiêu đề mục */}
                              <div className="bg-stone-50/80 border border-stone-200/90 rounded-xl p-3 space-y-1.5">
                                <label className="text-xs font-bold uppercase tracking-wide text-stone-600 flex items-center gap-1.5">
                                  <Type className="w-3.5 h-3.5 text-[#8B1A1A]" />
                                  <span>Mô tả dưới tiêu đề (tuỳ chọn)</span>
                                </label>
                                <RichTextContextEditor
                                  rows={2}
                                  value={sec.subtitle ?? ""}
                                  onChange={(val) => saveSectionMeta({ subtitle: val })}
                                  placeholder="Nhập mô tả ngắn hiển thị dưới tiêu đề mục (bỏ trống nếu không cần)..."
                                  className="text-xs sm:text-sm"
                                  blockFont={sec.subtitleFont || tabTypography.descFont}
                                  blockSize={sec.subtitleSize || "14px"}
                                  blockColor={sec.subtitleColor || "#64748B"}
                                  onBlockFontChange={(f) => saveSectionMeta({ subtitleFont: f })}
                                  onBlockSizeChange={(sz) => saveSectionMeta({ subtitleSize: sz })}
                                  onBlockColorChange={(c) => saveSectionMeta({ subtitleColor: c })}
                                />
                              </div>

                              {/* 2. Thanh Chèn Thành Phần (Màu Slate tách biệt với vùng nội dung) */}
                              <div className="px-3 py-2.5 rounded-xl bg-slate-100/90 border border-slate-200 flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1 mr-1">
                                  <Plus className="w-3.5 h-3.5 text-[#8B1A1A]" />
                                  <span>Chèn khối:</span>
                                </span>

                                <UiTooltip content="Hộp văn bản: Nhập tiêu đề và đoạn văn. Hỗ trợ bôi đen chữ để hiện thanh đổi font, cỡ, màu.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("text"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-blue-400 hover:bg-blue-50/60 text-stone-700 hover:text-blue-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <Type className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Văn bản</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Hình ảnh: Tải ảnh từ máy tính, dán link Google Drive/Web và cắt chỉnh khung.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("image"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-emerald-400 hover:bg-emerald-50/60 text-stone-700 hover:text-emerald-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Hình ảnh</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Video YouTube: Nhúng video tư liệu kèm câu hỏi định hướng cho học sinh.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("video"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-red-400 hover:bg-red-50/60 text-stone-700 hover:text-red-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <Video className="w-3.5 h-3.5 text-red-600" />
                                    <span>Video</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Google Form / Link nhúng: Nhúng biểu mẫu khảo sát, trắc nghiệm, Padlet hoặc Canva.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("embed"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-purple-400 hover:bg-purple-50/60 text-stone-700 hover:text-purple-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
                                    <span>Form / Link</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Tài liệu đính kèm: Danh sách file PDF, tài liệu tham khảo cho học sinh tải về.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("resource-list"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-amber-400 hover:bg-amber-50/60 text-stone-700 hover:text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <Folder className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Tài liệu</span>
                                  </button>
                                </UiTooltip>

                                <span className="h-5 w-px bg-stone-300 mx-0.5 hidden sm:inline-block" />

                                <UiTooltip content="Bố cục Ảnh + Văn bản: Kết hợp 1 hình minh họa bên trái/phải với đoạn phân tích.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("media-text"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-amber-400 hover:bg-amber-50/60 text-stone-700 hover:text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <LayoutPanelLeft className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Ảnh + Chữ</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Bố cục 2 cột song song: So sánh hoặc trình bày song song 2 nội dung chính.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("columns-2"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-indigo-400 hover:bg-indigo-50/60 text-stone-700 hover:text-indigo-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <Columns2 className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>2 Cột</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Khung ghi chú / Trích dẫn: Hộp nổi bật nhấn mạnh danh ngôn hoặc bài học trọng tâm.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("callout"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-rose-400 hover:bg-rose-50/60 text-stone-700 hover:text-rose-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <MessageSquareQuote className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Trích dẫn</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Mô hình 3D (.glb): Tự tối ưu kích thước, chiếu AR lên bàn và đối sánh nhiều mô hình song song.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("model3d"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-cyan-400 hover:bg-cyan-50/60 text-stone-700 hover:text-cyan-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <Box className="w-3.5 h-3.5 text-cyan-700" />
                                    <span>Mô hình 3D</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Câu hỏi mở rộng: Học sinh tự viết suy nghĩ vào ô trả lời, có bộ lọc tự động loại bỏ từ ngữ thô tục/xúc phạm.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("open-question"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-teal-400 hover:bg-teal-50/60 text-stone-700 hover:text-teal-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <HelpCircle className="w-3.5 h-3.5 text-teal-700" />
                                    <span>Câu hỏi mở rộng</span>
                                  </button>
                                </UiTooltip>

                                <UiTooltip content="Khảo sát hiểu bài: Tùy chỉnh mức độ đánh giá & ô học sinh gửi câu hỏi cho giáo viên.">
                                  <button
                                    type="button"
                                    onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("survey"))}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-orange-400 hover:bg-orange-50/60 text-stone-700 hover:text-orange-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                                  >
                                    <ClipboardCheck className="w-3.5 h-3.5 text-orange-700" />
                                    <span>Khảo sát</span>
                                  </button>
                                </UiTooltip>
                              </div>

                              {/* Tùy chọn quản lý Khung Khảo sát mặc định ở Mục 5 (resources) */}
                              {secId === "resources" && !blocks.some((b) => b && b.type === "survey") && (
                                <div className="px-3.5 py-2.5 rounded-xl bg-orange-50/70 border border-orange-200 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 text-xs text-orange-950 font-semibold">
                                    <ClipboardCheck className="w-4 h-4 text-orange-700 shrink-0" />
                                    <span>
                                      {sec.hideDefaultSurvey
                                        ? "Khung Khảo sát hiểu bài mặc định ở cuối mục đang ĐƯỢC ẨN."
                                        : "Đang hiện khung Khảo sát hiểu bài mặc định ở cuối mục."}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("survey"));
                                        updateReformSection(currentReform.id, secIdx, { hideDefaultSurvey: true });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-[#8B1A1A] hover:bg-red-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                                    >
                                      Chuyển thành khối để chỉnh sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => updateReformSection(currentReform.id, secIdx, { hideDefaultSurvey: !sec.hideDefaultSurvey })}
                                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-100 border border-orange-300 text-orange-900 text-[11px] font-bold transition-colors cursor-pointer"
                                    >
                                      {sec.hideDefaultSurvey ? "Hiện lại mặc định" : "Ẩn mặc định"}
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* 3. Danh sách các khối nội dung (Canvas) */}
                              <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between border-b border-stone-200 pb-2 gap-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-[#8B1A1A]" />
                                    <span>Khối nội dung ({blocks.length})</span>
                                  </span>
                                  {blocks.length > 0 && (
                                    <div className="flex items-center gap-1.5">
                                      <UiTooltip content="Đặt tất cả các khối trong phân mục này thành Bắt buộc học tập (phải đọc đủ giờ)">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = blocks.map((b) => ({
                                              ...b,
                                              isRequired: true,
                                              minStudyTime: b.minStudyTime || 30
                                            }));
                                            updateReformSection(currentReform.id, secIdx, { blocks: updated });
                                          }}
                                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                          <Lock className="w-3 h-3 text-red-600" />
                                          <span>Tất cả bắt buộc</span>
                                        </button>
                                      </UiTooltip>
                                      <UiTooltip content="Đặt tất cả các khối trong phân mục này thành Tự chọn / Đọc thêm">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = blocks.map((b) => ({
                                              ...b,
                                              isRequired: false
                                            }));
                                            updateReformSection(currentReform.id, secIdx, { blocks: updated });
                                          }}
                                          className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-700 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                          <BookOpen className="w-3 h-3 text-stone-500" />
                                          <span>Tất cả tự chọn</span>
                                        </button>
                                      </UiTooltip>
                                      <span className="h-4 w-px bg-stone-300 mx-0.5 hidden sm:inline-block" />
                                      <UiTooltip content="Thu gọn tất cả các khối để dễ xem tổng quan và chọn phần cần chỉnh">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = {};
                                            blocks.forEach((b, idx) => {
                                              next[b.id || `${secId}-${idx}`] = true;
                                            });
                                            setCollapsedBlockIds((prev) => ({ ...prev, ...next }));
                                          }}
                                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                          <ChevronUp className="w-3 h-3 text-stone-500" />
                                          <span className="hidden sm:inline">Thu gọn hết</span>
                                        </button>
                                      </UiTooltip>
                                      <UiTooltip content="Mở rộng toàn bộ các khối để chỉnh sửa chi tiết">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = {};
                                            blocks.forEach((b, idx) => {
                                              next[b.id || `${secId}-${idx}`] = false;
                                            });
                                            setCollapsedBlockIds((prev) => ({ ...prev, ...next }));
                                          }}
                                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                          <ChevronDown className="w-3 h-3 text-stone-500" />
                                          <span className="hidden sm:inline">Mở hết</span>
                                        </button>
                                      </UiTooltip>
                                    </div>
                                  )}
                                </div>

                                {blocks.length === 0 ? (
                                  <div className="p-8 text-center bg-stone-50 rounded-2xl border-2 border-dashed border-stone-300 space-y-2">
                                    <Layers className="w-8 h-8 text-stone-400 mx-auto" />
                                    <p className="text-xs font-bold uppercase tracking-wide text-stone-600">
                                      Chưa có khối nội dung nào
                                    </p>
                                    <p className="text-xs text-gray-500 max-w-md mx-auto">
                                      Chọn một loại khối trên thanh công cụ phía trên để bắt đầu biên soạn.
                                    </p>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    {blocks.map((block, bIdx) => {
                                      const supportsTextTypo = ["text", "media-text", "callout"].includes(block.type);
                                      const blockKey = block.id || `${secId}-${bIdx}`;
                                      const isCollapsed = Boolean(collapsedBlockIds[blockKey]);
                                      const rawPreview =
                                        block.title ||
                                        stripRichHtml(
                                          block.content ||
                                            block.col1?.content ||
                                            block.caption ||
                                            block.description ||
                                            block.url ||
                                            ""
                                        );
                                      const summaryPreview =
                                        rawPreview && rawPreview.length > 55
                                          ? `${rawPreview.slice(0, 55)}…`
                                          : rawPreview;
                                      const isInsertMenuOpen = insertAfterMenuKey === blockKey;

                                      return (
                                      <React.Fragment key={blockKey}>
                                      <div
                                        className={`bg-white rounded-2xl border border-l-4 shadow-sm transition-colors group/block ${
                                          isCollapsed ? "px-4 py-3" : "p-4 sm:p-5 space-y-3.5"
                                        } ${
                                          block.isRequired
                                            ? "border-red-200 border-l-red-600 hover:border-red-400 ring-1 ring-red-100"
                                            : "border-stone-200/90 border-l-[#8B1A1A] hover:border-amber-400/80"
                                        }`}
                                      >
                                        {/* Block header bar tinh gọn: Loại khối + Tóm tắt + Nút ẩn/hiện + Chế độ học + Icon thao tác */}
                                        <div
                                          className={`flex flex-wrap items-center justify-between gap-2 ${
                                            isCollapsed ? "" : "border-b border-stone-100 pb-3"
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setCollapsedBlockIds((prev) => ({
                                                ...prev,
                                                [blockKey]: !isCollapsed
                                              }))
                                            }
                                            className="flex items-center gap-2 min-w-0 text-left cursor-pointer group/hdr"
                                            title={isCollapsed ? "Bấm để mở rộng khối này" : "Bấm để thu gọn khối này"}
                                          >
                                            <span className="text-stone-400 font-mono text-xs shrink-0">#{bIdx + 1}</span>
                                            <span
                                              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 shrink-0 ${
                                                block.type === "text"
                                                  ? "bg-blue-50 text-blue-800 border border-blue-200"
                                                  : block.type === "image"
                                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                                  : block.type === "video"
                                                  ? "bg-red-50 text-red-800 border border-red-200"
                                                  : block.type === "media-text"
                                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                                  : block.type === "columns-2"
                                                  ? "bg-indigo-50 text-indigo-800 border border-indigo-200"
                                                  : block.type === "callout"
                                                  ? "bg-rose-50 text-rose-800 border border-rose-200"
                                                  : block.type === "embed"
                                                  ? "bg-purple-50 text-purple-800 border border-purple-200"
                                                  : block.type === "model3d"
                                                  ? "bg-cyan-50 text-cyan-800 border border-cyan-200"
                                                  : block.type === "open-question"
                                                  ? "bg-teal-50 text-teal-800 border border-teal-200"
                                                  : block.type === "survey"
                                                  ? "bg-orange-50 text-orange-800 border border-orange-200"
                                                  : "bg-stone-100 text-stone-800 border border-stone-200"
                                              }`}
                                            >
                                              {block.type === "text" && <><Type className="w-3 h-3" /><span>Văn bản</span></>}
                                              {block.type === "image" && <><ImageIcon className="w-3 h-3" /><span>Hình ảnh</span></>}
                                              {block.type === "video" && <><Video className="w-3 h-3" /><span>Video</span></>}
                                              {block.type === "media-text" && <><LayoutPanelLeft className="w-3 h-3" /><span>Ảnh + Chữ</span></>}
                                              {block.type === "columns-2" && <><Columns2 className="w-3 h-3" /><span>2 Cột</span></>}
                                              {block.type === "callout" && <><MessageSquareQuote className="w-3 h-3" /><span>Trích dẫn</span></>}
                                              {block.type === "embed" && <><ExternalLink className="w-3 h-3" /><span>Form / Link</span></>}
                                              {block.type === "model3d" && <><Box className="w-3 h-3" /><span>Mô hình 3D</span></>}
                                              {block.type === "open-question" && <><HelpCircle className="w-3 h-3" /><span>Câu hỏi mở rộng</span></>}
                                              {block.type === "survey" && <><ClipboardCheck className="w-3 h-3" /><span>Khảo sát</span></>}
                                              {!["text", "image", "video", "media-text", "columns-2", "callout", "embed", "model3d", "open-question", "survey"].includes(block.type) && (
                                                <><Folder className="w-3 h-3" /><span>Tài liệu</span></>
                                              )}
                                            </span>
                                            {summaryPreview && (
                                              <span className="text-xs font-semibold text-stone-600 group-hover/hdr:text-[#8B1A1A] truncate max-w-[160px] sm:max-w-[280px] transition-colors">
                                                {summaryPreview}
                                              </span>
                                            )}
                                          </button>

                                          {/* Cụm công cụ: Chế độ Bắt buộc/Tự chọn + Đếm giây + Icon thao tác */}
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <UiTooltip
                                              content={
                                                block.isRequired
                                                  ? "Bắt buộc: Học sinh phải đọc hết thời gian và bấm xác nhận mới mở khóa phần sau"
                                                  : "Tự chọn: Khối đọc thêm, không tính giờ và không khóa nội dung tiếp theo"
                                              }
                                            >
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextRequired = !block.isRequired;
                                                  updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                    isRequired: nextRequired,
                                                    minStudyTime: block.minStudyTime || 30
                                                  });
                                                }}
                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                                                  block.isRequired
                                                    ? "bg-[#8B1A1A] hover:bg-red-800 text-white"
                                                    : "bg-stone-100 hover:bg-stone-200 text-stone-600 border border-stone-200"
                                                }`}
                                              >
                                                {block.isRequired ? (
                                                  <>
                                                    <Lock className="w-3 h-3 text-amber-300" />
                                                    <span>Bắt buộc</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <BookOpen className="w-3 h-3 text-stone-400" />
                                                    <span>Tự chọn</span>
                                                  </>
                                                )}
                                              </button>
                                            </UiTooltip>

                                            {block.isRequired && (
                                              <UiTooltip content="Thời gian tối thiểu (giây) học sinh cần đọc khối này">
                                                <div className="flex items-center gap-1 bg-red-50 px-2 py-0.5 rounded-lg border border-red-200">
                                                  <Clock className="w-3 h-3 text-red-600 shrink-0" />
                                                  <input
                                                    type="number"
                                                    min="5"
                                                    max="600"
                                                    step="5"
                                                    value={block.minStudyTime || 30}
                                                    onChange={(e) => {
                                                      const val = Math.max(5, parseInt(e.target.value) || 10);
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, { minStudyTime: val });
                                                    }}
                                                    className="w-11 bg-transparent text-[11px] font-bold text-center text-red-700 focus:outline-none"
                                                  />
                                                  <span className="text-[10px] font-bold text-red-500">s</span>
                                                </div>
                                              </UiTooltip>
                                            )}

                                            {supportsTextTypo && (
                                              <UiTooltip content="Đổi Font, Cỡ chữ & Màu sắc mặc định của khối này (Mẹo: Bôi đen chữ hoặc bấm bảng màu)">
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    setBlockTypoMenu({
                                                      position: { x: rect.left - 220, y: rect.bottom + 8 },
                                                      reformId: currentReform.id,
                                                      secIdx,
                                                      block
                                                    });
                                                  }}
                                                  aria-label="Định dạng font và màu khối"
                                                  className="p-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-800 transition-colors cursor-pointer"
                                                >
                                                  <Palette className="w-3.5 h-3.5" />
                                                </button>
                                              </UiTooltip>
                                            )}

                                            <UiTooltip content="Di chuyển khối lên trên">
                                              <button
                                                type="button"
                                                disabled={bIdx === 0}
                                                onClick={() => moveReformSectionBlock(currentReform.id, secIdx, block.id, "up")}
                                                aria-label="Di chuyển lên"
                                                className={`p-1.5 rounded-lg border transition-colors ${
                                                  bIdx === 0
                                                    ? "text-stone-300 border-stone-200 cursor-not-allowed"
                                                    : "text-stone-600 border-stone-200 hover:bg-stone-100 cursor-pointer"
                                                }`}
                                              >
                                                <ArrowUp className="w-3.5 h-3.5" />
                                              </button>
                                            </UiTooltip>

                                            <UiTooltip content="Di chuyển khối xuống dưới">
                                              <button
                                                type="button"
                                                disabled={bIdx === blocks.length - 1}
                                                onClick={() => moveReformSectionBlock(currentReform.id, secIdx, block.id, "down")}
                                                aria-label="Di chuyển xuống"
                                                className={`p-1.5 rounded-lg border transition-colors ${
                                                  bIdx === blocks.length - 1
                                                    ? "text-stone-300 border-stone-200 cursor-not-allowed"
                                                    : "text-stone-600 border-stone-200 hover:bg-stone-100 cursor-pointer"
                                                }`}
                                              >
                                                <ArrowDown className="w-3.5 h-3.5" />
                                              </button>
                                            </UiTooltip>

                                            <UiTooltip content={isCollapsed ? "Mở rộng để xem & chỉnh sửa nội dung khối này" : "Thu gọn khối này để dễ theo dõi tổng thể"}>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setCollapsedBlockIds((prev) => ({
                                                    ...prev,
                                                    [blockKey]: !isCollapsed
                                                  }))
                                                }
                                                aria-label={isCollapsed ? "Mở rộng khối" : "Thu gọn khối"}
                                                className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                                                  isCollapsed
                                                    ? "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
                                                    : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                                                }`}
                                              >
                                                {isCollapsed ? (
                                                  <>
                                                    <ChevronDown className="w-3.5 h-3.5" />
                                                    <span className="hidden sm:inline">Hiện</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <ChevronUp className="w-3.5 h-3.5" />
                                                    <span className="hidden sm:inline">Ẩn</span>
                                                  </>
                                                )}
                                              </button>
                                            </UiTooltip>

                                            <UiTooltip align="right" content="Xóa khối nội dung này">
                                              <button
                                                type="button"
                                                onClick={() => deleteReformSectionBlock(currentReform.id, secIdx, block.id)}
                                                aria-label="Xóa khối"
                                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 transition-colors cursor-pointer"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </UiTooltip>
                                          </div>
                                        </div>

                                        {/* Block Fields Editing (ẩn khi thu gọn) */}
                                        {!isCollapsed && (
                                          <div className="space-y-3.5">
                                        {/* 1. TEXT BLOCK */}
                                        {block.type === "text" && (
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                              <div className="sm:col-span-2">
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="text-[11px] font-bold uppercase text-gray-600">
                                                    Tiêu Đề Đoạn Văn
                                                  </label>
                                                  <UiTooltip content="Bấm biểu tượng bảng màu ở góc phải ô tiêu đề để đổi Font & Màu chữ">
                                                    <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                                  </UiTooltip>
                                                </div>
                                                <ContextEditableInput
                                                  value={block.title || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                  placeholder="Ví dụ: Khủng hoảng trầm trọng cuối triều Trần..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                                                  fontValue={block.headingFont || tabTypography.headingFont}
                                                  sizeValue={block.headingSize || "18px"}
                                                  colorValue={block.headingColor || tabTypography.headingColor || "#8B1A1A"}
                                                  onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                  onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                  onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                                />
                                              </div>
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Kiểu Hiển Thị
                                                </label>
                                                <select
                                                  value={block.style || "normal"}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { style: e.target.value })}
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                                                >
                                                  <option value="normal">Bình thường</option>
                                                  <option value="highlight">Nổi bật viền vàng</option>
                                                  <option value="quote">Trích dẫn viền đỏ</option>
                                                </select>
                                              </div>
                                            </div>

                                            <div>
                                              <div className="flex items-center justify-between mb-1">
                                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                                  Nội Dung Chi Tiết
                                                </label>
                                                <UiTooltip content="Bôi đen đoạn chữ bất kỳ để hiện thanh đổi Font, Cỡ chữ & Màu sắc">
                                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-400 hover:text-[#8B1A1A] cursor-help">
                                                    <MousePointerClick className="w-3 h-3" />
                                                    <span>Bôi đen để sửa Font/Màu</span>
                                                  </span>
                                                </UiTooltip>
                                              </div>
                                              <RichTextContextEditor
                                                rows={4}
                                                value={block.content || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { content: val })}
                                                placeholder="Nhập nội dung bài giảng..."
                                                className="text-xs sm:text-sm"
                                                style={{
                                                  fontFamily: getFontFamilyCss(block.descFont || tabTypography.descFont),
                                                  fontSize: block.fontSize || tabTypography.descSize || "16px",
                                                  color: block.textColor || tabTypography.descColor || "#1E293B"
                                                }}
                                                blockFont={block.descFont || tabTypography.descFont}
                                                blockSize={block.fontSize || tabTypography.descSize || "16px"}
                                                blockColor={block.textColor || tabTypography.descColor || "#1E293B"}
                                                onBlockFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { descFont: f })}
                                                onBlockSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontSize: sz })}
                                                onBlockColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { textColor: c })}
                                              />
                                            </div>
                                          </div>
                                        )}

                                        {/* 2. IMAGE BLOCK */}
                                        {block.type === "image" && (
                                          <div className="space-y-4">
                                            <MediaUploadPicker
                                              title="Hình Ảnh Khối Học Tập (Tải từ máy tính, link Drive hoặc Web)"
                                              mediaUrl={block.imageUrl || ""}
                                              onMediaUrlChange={(url) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { imageUrl: url })}
                                              mediaType={block.mediaType || "image"}
                                              onMediaTypeChange={(type) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { mediaType: type })}
                                              objectPosition={block.objectPosition || "50% 50%"}
                                              onObjectPositionChange={(pos) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { objectPosition: pos })}
                                              onAspectModeChange={(mode) => {
                                                const mapped = mode === "fit" ? "full" : mode === "3:4" || mode === "9:16" ? "portrait" : "wide";
                                                updateReformSectionBlock(currentReform.id, secIdx, block.id, { aspect: mapped });
                                              }}
                                              showDisplayMode={false}
                                            />

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Khung Hiển Thị Ảnh / Phiếu
                                                </label>
                                                <select
                                                  value={block.aspect || "full"}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { aspect: e.target.value })}
                                                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                                                >
                                                  <option value="full">Toàn bộ phiếu học tập (Không cắt)</option>
                                                  <option value="wide">Khung ngang vừa (Tự co vừa)</option>
                                                  <option value="portrait">Khung dọc vừa (A4 / 3:4)</option>
                                                  <option value="card">Thẻ gọn trung bình</option>
                                                  <option value="cover">Cắt đầy khung ngang 16:9</option>
                                                </select>
                                              </div>
                                              <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Chú Thích Hình Ảnh (Caption)
                                                </label>
                                                <input
                                                  type="text"
                                                  value={block.caption || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { caption: e.target.value })}
                                                  placeholder="Ví dụ: Di sản Thành Nhà Hồ (Thanh Hóa)..."
                                                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A] bg-stone-50/50"
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* 3. VIDEO BLOCK */}
                                        {block.type === "video" && (
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Đường Dẫn Video YouTube (Dán link watch hoặc embed)
                                                </label>
                                                <input
                                                  type="text"
                                                  value={block.videoUrl || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { videoUrl: e.target.value })}
                                                  placeholder="https://www.youtube.com/watch?v=..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                                                />
                                                <span className="text-[10px] text-gray-400 mt-0.5 block italic">
                                                  Hệ thống tự động chuẩn hóa mọi link YouTube thành mã nhúng tương thích.
                                                </span>
                                              </div>

                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Tiêu Đề Video
                                                </label>
                                                <ContextEditableInput
                                                  value={block.title || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                  placeholder="Ví dụ: Phim tư liệu: Bối cảnh lịch sử..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                  fontValue={block.headingFont || tabTypography.headingFont}
                                                  sizeValue={block.headingSize || "18px"}
                                                  colorValue={block.headingColor || tabTypography.headingColor || "#8B1A1A"}
                                                  onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                  onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                  onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                                />
                                              </div>
                                            </div>

                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Hướng Dẫn / Câu Hỏi Định Hướng Cho Học Sinh Khi Xem
                                              </label>
                                              <RichTextContextEditor
                                                rows={2}
                                                value={block.description || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { description: val })}
                                                placeholder="Gợi ý những chi tiết học sinh cần lưu ý trong video..."
                                                className="text-xs text-stone-700"
                                                blockFont={block.descFont || tabTypography.descFont}
                                                blockSize={block.fontSize || "13px"}
                                                blockColor={block.textColor || "#475569"}
                                                onBlockFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { descFont: f })}
                                                onBlockSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontSize: sz })}
                                                onBlockColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { textColor: c })}
                                              />
                                            </div>

                                            {/* Preview video */}
                                            {block.videoUrl && (
                                              <div className="pt-2">
                                                <span className="text-[10px] font-bold uppercase text-stone-500 mb-1 block">
                                                  Khung phát video xem trước
                                                </span>
                                                <div className="relative aspect-video w-full max-w-md rounded-xl overflow-hidden shadow border border-stone-300 bg-black">
                                                  <iframe
                                                    src={getEmbedYoutubeUrl(block.videoUrl)}
                                                    title="Preview video"
                                                    className="w-full h-full border-0"
                                                    allowFullScreen
                                                  />
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {/* 4. MEDIA-TEXT BLOCK */}
                                        {block.type === "media-text" && (
                                          <div className="space-y-4">
                                            {/* Bộ công cụ tải ảnh máy tính / link Drive / cắt kéo ảnh */}
                                            <MediaUploadPicker
                                              title="Hình Ảnh Cho Khối Bố Cục (Tải file từ máy, link Drive hoặc Web)"
                                              mediaUrl={block.imageUrl || ""}
                                              onMediaUrlChange={(url) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { imageUrl: url })}
                                              mediaType={block.mediaType || "image"}
                                              onMediaTypeChange={(type) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { mediaType: type })}
                                              objectPosition={block.objectPosition || "50% 50%"}
                                              onObjectPositionChange={(pos) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { objectPosition: pos })}
                                              showDisplayMode={false}
                                            />

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Vị Trí Hình Ảnh
                                                </label>
                                                <select
                                                  value={block.layout || "left"}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { layout: e.target.value })}
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                                                >
                                                  <option value="left">🖼️ Ảnh bên trái • Chữ bên phải</option>
                                                  <option value="right">🖼️ Ảnh bên phải • Chữ bên trái</option>
                                                </select>
                                              </div>
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Chú Thích Dưới Ảnh
                                                </label>
                                                <input
                                                  type="text"
                                                  value={block.caption || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { caption: e.target.value })}
                                                  placeholder="Chú thích ảnh..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                                                />
                                              </div>
                                            </div>

                                            <div>
                                              <div className="flex items-center justify-between mb-1">
                                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                                  Tiêu Đề Khối
                                                </label>
                                                <UiTooltip content="Bấm biểu tượng bảng màu ở góc phải ô tiêu đề để đổi Font & Màu chữ">
                                                  <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                                </UiTooltip>
                                              </div>
                                              <ContextEditableInput
                                                value={block.title || ""}
                                                onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                placeholder="Tiêu đề hiện vật / di tích..."
                                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                                                fontValue={block.headingFont || tabTypography.headingFont}
                                                sizeValue={block.headingSize || "18px"}
                                                colorValue={block.headingColor || tabTypography.headingColor || "#8B1A1A"}
                                                onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                              />
                                            </div>

                                            <div>
                                              <div className="flex items-center justify-between mb-1">
                                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                                  Nội Dung Phân Tích
                                                </label>
                                                <UiTooltip content="Bôi đen đoạn text bất kỳ rồi chuột phải để đổi Font, Cỡ chữ & Màu sắc">
                                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-400 hover:text-[#8B1A1A] cursor-help">
                                                    <MousePointerClick className="w-3 h-3" />
                                                    <span>Bôi đen để sửa Font/Màu</span>
                                                  </span>
                                                </UiTooltip>
                                              </div>
                                              <RichTextContextEditor
                                                rows={3}
                                                value={block.content || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { content: val })}
                                                placeholder="Nội dung phân tích..."
                                                className="text-xs sm:text-sm"
                                                style={{
                                                  fontFamily: getFontFamilyCss(block.descFont || tabTypography.descFont),
                                                  fontSize: block.fontSize || tabTypography.descSize || "16px",
                                                  color: block.textColor || tabTypography.descColor || "#334155"
                                                }}
                                                blockFont={block.descFont || tabTypography.descFont}
                                                blockSize={block.fontSize || tabTypography.descSize || "16px"}
                                                blockColor={block.textColor || tabTypography.descColor || "#334155"}
                                                onBlockFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { descFont: f })}
                                                onBlockSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontSize: sz })}
                                                onBlockColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { textColor: c })}
                                              />
                                            </div>
                                          </div>
                                        )}

                                        {/* 5. 2-COLUMN BLOCK */}
                                        {block.type === "columns-2" && (
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                              {/* Cột 1 */}
                                              <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/80 space-y-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B1A1A] block">
                                                  Cột 1 (Trái)
                                                </span>
                                                <div>
                                                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">Tiêu Đề</label>
                                                  <ContextEditableInput
                                                    value={block.col1?.title || ""}
                                                    onChange={(e) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col1: { ...(block.col1 || {}), title: e.target.value }
                                                      });
                                                    }}
                                                    className="w-full px-2.5 py-1 rounded border border-gray-300 text-xs font-bold bg-white"
                                                    fontValue={block.col1?.headingFont || tabTypography.headingFont}
                                                    sizeValue={block.col1?.headingSize || "16px"}
                                                    colorValue={block.col1?.headingColor || "#8B1A1A"}
                                                    onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col1: { ...(block.col1 || {}), headingFont: f } })}
                                                    onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col1: { ...(block.col1 || {}), headingSize: sz } })}
                                                    onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col1: { ...(block.col1 || {}), headingColor: c } })}
                                                  />
                                                </div>
                                                <div>
                                                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">Huy Hiệu (Tag)</label>
                                                  <input
                                                    type="text"
                                                    value={block.col1?.tag || ""}
                                                    onChange={(e) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col1: { ...(block.col1 || {}), tag: e.target.value }
                                                      });
                                                    }}
                                                    className="w-full px-2.5 py-1 rounded border border-gray-300 text-xs"
                                                  />
                                                </div>
                                                <div>
                                                  <div className="flex items-center justify-between mb-0.5">
                                                    <label className="text-[10px] font-bold uppercase text-stone-600">Nội Dung</label>
                                                    <UiTooltip content="Bôi đen đoạn chữ để hiện thanh đổi Font, Cỡ & Màu">
                                                      <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                                    </UiTooltip>
                                                  </div>
                                                  <RichTextContextEditor
                                                    rows={4}
                                                    value={block.col1?.content || ""}
                                                    onChange={(val) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col1: { ...(block.col1 || {}), content: val }
                                                      });
                                                    }}
                                                    placeholder="Nhập nội dung cột 1..."
                                                    className="text-xs"
                                                  />
                                                </div>
                                              </div>

                                              {/* Cột 2 */}
                                              <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80 space-y-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F2942] block">
                                                  Cột 2 (Phải)
                                                </span>
                                                <div>
                                                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">Tiêu Đề</label>
                                                  <ContextEditableInput
                                                    value={block.col2?.title || ""}
                                                    onChange={(e) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col2: { ...(block.col2 || {}), title: e.target.value }
                                                      });
                                                    }}
                                                    className="w-full px-2.5 py-1 rounded border border-gray-300 text-xs font-bold bg-white"
                                                    fontValue={block.col2?.headingFont || tabTypography.headingFont}
                                                    sizeValue={block.col2?.headingSize || "16px"}
                                                    colorValue={block.col2?.headingColor || "#0F2942"}
                                                    onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col2: { ...(block.col2 || {}), headingFont: f } })}
                                                    onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col2: { ...(block.col2 || {}), headingSize: sz } })}
                                                    onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { col2: { ...(block.col2 || {}), headingColor: c } })}
                                                  />
                                                </div>
                                                <div>
                                                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">Huy Hiệu (Tag)</label>
                                                  <input
                                                    type="text"
                                                    value={block.col2?.tag || ""}
                                                    onChange={(e) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col2: { ...(block.col2 || {}), tag: e.target.value }
                                                      });
                                                    }}
                                                    className="w-full px-2.5 py-1 rounded border border-gray-300 text-xs"
                                                  />
                                                </div>
                                                <div>
                                                  <div className="flex items-center justify-between mb-0.5">
                                                    <label className="text-[10px] font-bold uppercase text-stone-600">Nội Dung</label>
                                                    <UiTooltip content="Bôi đen đoạn chữ để hiện thanh đổi Font, Cỡ & Màu">
                                                      <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                                    </UiTooltip>
                                                  </div>
                                                  <RichTextContextEditor
                                                    rows={4}
                                                    value={block.col2?.content || ""}
                                                    onChange={(val) => {
                                                      updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                        col2: { ...(block.col2 || {}), content: val }
                                                      });
                                                    }}
                                                    placeholder="Nhập nội dung cột 2..."
                                                    className="text-xs"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* 6. CALLOUT BLOCK */}
                                        {block.type === "callout" && (
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                              <div className="sm:col-span-2">
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="text-[11px] font-bold uppercase text-gray-600">
                                                    Tiêu Đề Khung Ghi Chú
                                                  </label>
                                                  <UiTooltip content="Bấm biểu tượng bảng màu ở góc phải ô tiêu đề để đổi Font & Màu chữ">
                                                    <MousePointerClick className="w-3 h-3 text-stone-400 hover:text-[#8B1A1A] cursor-help" />
                                                  </UiTooltip>
                                                </div>
                                                <ContextEditableInput
                                                  value={block.title || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                  placeholder="Lời Căn Dặn Của Tiền Nhân..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                                                  fontValue={block.headingFont || tabTypography.headingFont}
                                                  sizeValue={block.headingSize || "16px"}
                                                  colorValue={block.headingColor || "#8B1A1A"}
                                                  onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                  onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                  onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                                />
                                              </div>
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Tông Màu Nổi Bật
                                                </label>
                                                <select
                                                  value={block.style || "amber"}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { style: e.target.value })}
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                                                >
                                                  <option value="amber">Vàng hoàng gia</option>
                                                  <option value="crimson">Đỏ đô truyền thống</option>
                                                  <option value="blue">Xanh lam trang trọng</option>
                                                  <option value="green">Xanh ngọc bích</option>
                                                </select>
                                              </div>
                                            </div>

                                            <div>
                                              <div className="flex items-center justify-between mb-1">
                                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                                  Nội Dung Trích Dẫn / Lời Dặn
                                                </label>
                                                <UiTooltip content="Bôi đen đoạn text bất kỳ rồi chuột phải để đổi Font, Cỡ chữ & Màu sắc">
                                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-400 hover:text-[#8B1A1A] cursor-help">
                                                    <MousePointerClick className="w-3 h-3" />
                                                    <span>Bôi đen để sửa Font/Màu</span>
                                                  </span>
                                                </UiTooltip>
                                              </div>
                                              <RichTextContextEditor
                                                rows={3}
                                                value={block.content || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { content: val })}
                                                placeholder="Nhập câu nói bất hủ, bài học lịch sử..."
                                                className="text-xs italic"
                                                style={{
                                                  fontFamily: getFontFamilyCss(block.fontFamily || "serif"),
                                                  fontSize: block.fontSize || "15px",
                                                  color: block.textColor || "#1E293B"
                                                }}
                                                blockFont={block.fontFamily || "serif"}
                                                blockSize={block.fontSize || "15px"}
                                                blockColor={block.textColor || "#1E293B"}
                                                onBlockFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontFamily: f })}
                                                onBlockSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontSize: sz })}
                                                onBlockColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { textColor: c })}
                                              />
                                            </div>
                                          </div>
                                        )}

                                        {/* 7. RESOURCE LIST BLOCK */}
                                        {block.type === "resource-list" && (() => {
                                          const detectMetaFromFile = (file) => {
                                            const ext = (file.name.split(".").pop() || "").toLowerCase();
                                            const mime = (file.type || "").toLowerCase();
                                            if (ext === "pdf" || mime === "application/pdf") {
                                              return { tag: "PDF", type: "Tài liệu PDF" };
                                            }
                                            if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) {
                                              return { tag: ext ? ext.toUpperCase() : "Ảnh", type: "Hình ảnh tư liệu" };
                                            }
                                            if (mime.startsWith("video/") || ["mp4", "webm", "mov", "m4v"].includes(ext)) {
                                              return { tag: "Video", type: "Video bài giảng" };
                                            }
                                            if (["doc", "docx"].includes(ext)) {
                                              return { tag: "Word", type: "Tài liệu Word" };
                                            }
                                            if (["ppt", "pptx"].includes(ext)) {
                                              return { tag: "Slide", type: "Bài giảng PowerPoint" };
                                            }
                                            if (["xls", "xlsx"].includes(ext)) {
                                              return { tag: "Excel", type: "Bảng tính Excel" };
                                            }
                                            return { tag: ext ? ext.toUpperCase() : "File", type: "Tài liệu đính kèm" };
                                          };

                                          const handleUploadResourceFiles = async (fileList, targetItemIdx = null) => {
                                            const files = Array.from(fileList || []);
                                            if (files.length === 0) return;
                                            setResourceUploadError(null);
                                            const key = `${block.id}-${targetItemIdx ?? "batch"}`;
                                            setUploadingResourceKey(key);

                                            try {
                                              let nextItems = [...(block.items || [])];
                                              const filesToProcess = targetItemIdx !== null ? [files[0]] : files;

                                              for (const file of filesToProcess) {
                                                if (file.size > 50 * 1024 * 1024) {
                                                  setResourceUploadError(`Tệp "${file.name}" vượt quá 50MB. Thầy/cô vui lòng nén nhỏ hơn hoặc dùng link Google Drive.`);
                                                  continue;
                                                }
                                                const res = await uploadMediaToSupabaseStorage(
                                                  file,
                                                  file.name,
                                                  file.type || "application/octet-stream",
                                                  "resources"
                                                );
                                                if (res?.error) {
                                                  setResourceUploadError(`Không thể tải "${file.name}" lên Supabase Storage: ${res.error}`);
                                                  continue;
                                                }

                                                const meta = detectMetaFromFile(file);
                                                const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();

                                                if (targetItemIdx !== null && nextItems[targetItemIdx]) {
                                                  const existingName = (nextItems[targetItemIdx].name || "").trim();
                                                  const shouldReplaceName = !existingName || existingName === "Tài liệu học tập mới";
                                                  nextItems[targetItemIdx] = {
                                                    ...nextItems[targetItemIdx],
                                                    name: shouldReplaceName ? (cleanTitle || file.name) : existingName,
                                                    url: res.publicUrl,
                                                    tag: meta.tag,
                                                    type: meta.type
                                                  };
                                                } else {
                                                  nextItems.push({
                                                    name: cleanTitle || file.name,
                                                    type: meta.type,
                                                    url: res.publicUrl,
                                                    tag: meta.tag
                                                  });
                                                }
                                              }

                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, { items: nextItems });
                                            } finally {
                                              setUploadingResourceKey(null);
                                            }
                                          };

                                          const isBatchUploading = uploadingResourceKey === `${block.id}-batch`;

                                          return (
                                            <div className="space-y-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Tiêu Đề Danh Mục Tài Liệu
                                                </label>
                                                <ContextEditableInput
                                                  value={block.title || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                  placeholder="Hồ sơ tài liệu nghiên cứu..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                  fontValue={block.headingFont || tabTypography.headingFont}
                                                  sizeValue={block.headingSize || "16px"}
                                                  colorValue={block.headingColor || tabTypography.headingColor || "#8B1A1A"}
                                                  onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                  onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                  onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                                />
                                              </div>

                                              <div className="space-y-2.5">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                  <label className="text-[11px] font-bold uppercase text-gray-600">
                                                    Các Mục Tài Liệu / File / Link ({block.items?.length || 0})
                                                  </label>
                                                  <div className="flex flex-wrap items-center gap-1.5">
                                                    <label
                                                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer ${
                                                        isBatchUploading
                                                          ? "bg-amber-100 text-amber-900 border border-amber-300 cursor-wait"
                                                          : "bg-[#8B1A1A] hover:bg-[#6e1414] text-white"
                                                      }`}
                                                      title="Tải thẳng file PDF, Ảnh (PNG/JPG), Video (MP4) hoặc Word/PPT lên Supabase Cloud"
                                                    >
                                                      {isBatchUploading ? (
                                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                      ) : (
                                                        <Upload className="w-3.5 h-3.5" />
                                                      )}
                                                      <span>{isBatchUploading ? "Đang tải lên Cloud..." : "Tải File (PDF / Ảnh / Video)"}</span>
                                                      <input
                                                        type="file"
                                                        multiple
                                                        disabled={isBatchUploading}
                                                        accept=".pdf,image/*,video/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                                                        className="hidden"
                                                        onChange={(e) => {
                                                          if (e.target.files?.length) {
                                                            handleUploadResourceFiles(e.target.files, null);
                                                            e.target.value = "";
                                                          }
                                                        }}
                                                      />
                                                    </label>

                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const curItems = block.items || [];
                                                        updateReformSectionBlock(currentReform.id, secIdx, block.id, {
                                                          items: [
                                                            ...curItems,
                                                            { name: "Tài liệu học tập mới", type: "Tài liệu", url: "#", tag: "Mới" }
                                                          ]
                                                        });
                                                      }}
                                                      className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                                                    >
                                                      <Plus className="w-3.5 h-3.5" />
                                                      <span>Thêm Link</span>
                                                    </button>
                                                  </div>
                                                </div>

                                                {resourceUploadError && (
                                                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-[11px] flex items-center justify-between gap-2">
                                                    <span className="flex items-center gap-1.5">
                                                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                                                      <span>{resourceUploadError}</span>
                                                    </span>
                                                    <button
                                                      type="button"
                                                      onClick={() => setResourceUploadError(null)}
                                                      className="text-red-600 hover:text-red-800 font-bold px-1 cursor-pointer"
                                                    >
                                                      <X className="w-3.5 h-3.5" />
                                                    </button>
                                                  </div>
                                                )}

                                                {(block.items || []).map((item, itIdx) => {
                                                  const isRowUploading = uploadingResourceKey === `${block.id}-${itIdx}`;
                                                  const isCloudStored = typeof item.url === "string" && item.url.includes("supabase");
                                                  return (
                                                    <div
                                                      key={itIdx}
                                                      className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2"
                                                    >
                                                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                                        <div className="sm:col-span-4">
                                                          <input
                                                            type="text"
                                                            value={item.name}
                                                            onChange={(e) => {
                                                              const nextItems = [...(block.items || [])];
                                                              nextItems[itIdx] = { ...nextItems[itIdx], name: e.target.value };
                                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, { items: nextItems });
                                                            }}
                                                            placeholder="Tên tài liệu..."
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                                                          />
                                                        </div>
                                                        <div className="sm:col-span-5 flex items-center gap-1.5">
                                                          <input
                                                            type="text"
                                                            value={item.url}
                                                            onChange={(e) => {
                                                              const nextItems = [...(block.items || [])];
                                                              nextItems[itIdx] = { ...nextItems[itIdx], url: e.target.value };
                                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, { items: nextItems });
                                                            }}
                                                            placeholder="Dán URL hoặc bấm Tải file..."
                                                            className="w-full min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                                                          />
                                                          <label
                                                            title="Tải file PDF, Ảnh hoặc Video từ máy lên Supabase"
                                                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0 transition cursor-pointer ${
                                                              isRowUploading
                                                                ? "bg-amber-100 border-amber-300 text-amber-900 cursor-wait"
                                                                : "bg-white hover:bg-amber-50 border-stone-300 hover:border-[#8B1A1A] text-[#0F2942]"
                                                            }`}
                                                          >
                                                            {isRowUploading ? (
                                                              <RefreshCw className="w-3 h-3 animate-spin" />
                                                            ) : (
                                                              <Upload className="w-3 h-3 text-[#8B1A1A]" />
                                                            )}
                                                            <span>{isRowUploading ? "Đang tải..." : "Tải file"}</span>
                                                            <input
                                                              type="file"
                                                              disabled={isRowUploading}
                                                              accept=".pdf,image/*,video/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                                                              className="hidden"
                                                              onChange={(e) => {
                                                                if (e.target.files?.length) {
                                                                  handleUploadResourceFiles(e.target.files, itIdx);
                                                                  e.target.value = "";
                                                                }
                                                              }}
                                                            />
                                                          </label>
                                                        </div>
                                                        <div className="sm:col-span-2">
                                                          <input
                                                            type="text"
                                                            value={item.tag}
                                                            onChange={(e) => {
                                                              const nextItems = [...(block.items || [])];
                                                              nextItems[itIdx] = { ...nextItems[itIdx], tag: e.target.value };
                                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, { items: nextItems });
                                                            }}
                                                            placeholder="Tag (PDF/Video)..."
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#8B1A1A]"
                                                          />
                                                        </div>
                                                        <div className="sm:col-span-1 flex items-center justify-end gap-1">
                                                          {item.url && item.url !== "#" && (
                                                            <a
                                                              href={item.url}
                                                              target="_blank"
                                                              rel="noopener noreferrer"
                                                              title="Mở xem thử tài liệu"
                                                              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50"
                                                            >
                                                              <ExternalLink className="w-3.5 h-3.5" />
                                                            </a>
                                                          )}
                                                          <button
                                                            type="button"
                                                            onClick={() => {
                                                              const nextItems = (block.items || []).filter((_, i) => i !== itIdx);
                                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, { items: nextItems });
                                                            }}
                                                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                                                            title="Xóa mục này"
                                                          >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                          </button>
                                                        </div>
                                                      </div>
                                                      {isCloudStored && (
                                                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700">
                                                          <CheckCircle2 className="w-3 h-3" />
                                                          <span>Đã lưu trữ an toàn trên Supabase Cloud</span>
                                                        </div>
                                                      )}
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {/* 8. EMBED GOOGLE FORM / EXTERNAL LINK BLOCK */}
                                        {block.type === "embed" && (
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                              <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Tiêu Đề Khảo Sát / Biểu Mẫu Trực Tuyến
                                                </label>
                                                <ContextEditableInput
                                                  value={block.title || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                  placeholder="Ví dụ: Phiếu trắc nghiệm củng cố bài học..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                  fontValue={block.headingFont || tabTypography.headingFont}
                                                  sizeValue={block.headingSize || "18px"}
                                                  colorValue={block.headingColor || tabTypography.headingColor || "#8B1A1A"}
                                                  onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                  onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                  onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                                />
                                              </div>
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Chiều Cao Khung Nhúng (Height)
                                                </label>
                                                <select
                                                  value={block.height || 600}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { height: Number(e.target.value) })}
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                                                >
                                                  <option value={450}>450px (Gọn nhẹ)</option>
                                                  <option value={600}>600px (Chuẩn vừa vặn)</option>
                                                  <option value={750}>750px (Form trung bình)</option>
                                                  <option value={900}>900px (Form dài / Bài thi)</option>
                                                </select>
                                              </div>
                                            </div>

                                            <div>
                                              <div className="flex items-center justify-between mb-1 gap-2">
                                                <label className="text-[11px] font-bold uppercase text-gray-600">
                                                  Link hoặc Mã Nhúng Iframe (Google Forms, Liveworksheets, Wordwall, Padlet...) *
                                                </label>
                                                {block.url && (() => {
                                                  const pInfo = getEmbedPlatformInfo(block.url);
                                                  return (
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${pInfo.badgeClass}`}>
                                                      {pInfo.label}
                                                    </span>
                                                  );
                                                })()}
                                              </div>
                                              <div className="flex gap-2">
                                                <input
                                                  type="text"
                                                  value={block.url || ""}
                                                  onChange={(e) => {
                                                    const raw = e.target.value;
                                                    const extracted = extractIframeSrc(raw);
                                                    updateReformSectionBlock(currentReform.id, secIdx, block.id, { url: extracted });
                                                  }}
                                                  placeholder="Dán link hoặc mã <iframe src='...'> của Google Forms, Liveworksheets, Wordwall, Padlet..."
                                                  className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                                                />
                                                {block.url && (
                                                  <a
                                                    href={extractIframeSrc(block.url)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold flex items-center gap-1 shrink-0"
                                                    title="Mở kiểm tra đường dẫn trong tab mới"
                                                  >
                                                    <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                                                    <span>Mở Thử</span>
                                                  </a>
                                                )}
                                              </div>
                                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-stone-500">
                                                <UiTooltip content="Hỗ trợ tự động chuẩn hóa link hoặc trích xuất từ mã <iframe> của Google Forms, Liveworksheets, Wordwall, Padlet, Quizizz, Canva, Genially, Azota.">
                                                  <span className="inline-flex items-center gap-1 text-purple-800 font-semibold cursor-help">
                                                    <Info className="w-3 h-3" />
                                                    <span>Hỗ trợ đa nền tảng:</span>
                                                  </span>
                                                </UiTooltip>
                                                {["Google Forms", "Liveworksheets", "Wordwall", "Padlet", "Quizizz", "Canva", "Genially", "Azota"].map((plat) => (
                                                  <span key={plat} className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-stone-600 font-medium">
                                                    {plat}
                                                  </span>
                                                ))}
                                              </div>
                                              {block.url && (() => {
                                                const pInfo = getEmbedPlatformInfo(block.url);
                                                const effectiveMode = block.embedMode || (pInfo.prefersExternalCard ? "card" : "iframe");
                                                return (
                                                  <div className="mt-2 space-y-2">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200">
                                                      <span className="text-[11px] font-bold text-stone-600">Kiểu hiển thị:</span>
                                                      <div className="flex items-center gap-1">
                                                        <button
                                                          type="button"
                                                          onClick={() => updateReformSectionBlock(currentReform.id, secIdx, block.id, { embedMode: "iframe" })}
                                                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                                                            effectiveMode === "iframe"
                                                              ? "bg-[#0F2942] text-white border-[#0F2942]"
                                                              : "bg-white text-stone-600 border-stone-300 hover:bg-stone-100"
                                                          }`}
                                                        >
                                                          Khung nhúng (Iframe)
                                                        </button>
                                                        <button
                                                          type="button"
                                                          onClick={() => updateReformSectionBlock(currentReform.id, secIdx, block.id, { embedMode: "card" })}
                                                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                                                            effectiveMode === "card"
                                                              ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                                                              : "bg-white text-stone-600 border-stone-300 hover:bg-stone-100"
                                                          }`}
                                                        >
                                                          Thẻ mở trực tiếp
                                                        </button>
                                                      </div>
                                                    </div>
                                                    {pInfo?.tip && (
                                                      <p className="text-[11px] text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5">
                                                        {pInfo.tip}
                                                      </p>
                                                    )}
                                                  </div>
                                                );
                                              })()}
                                            </div>

                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Lời Dặn / Hướng Dẫn Học Sinh Trước Khi Làm Bài (Tùy chọn)
                                              </label>
                                              <RichTextContextEditor
                                                rows={2}
                                                value={block.description || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { description: val })}
                                                placeholder="Ví dụ: Học sinh đọc kỹ câu hỏi và nộp bài trước 21h00 thứ Bảy tuần này..."
                                                className="text-xs text-stone-700"
                                                blockFont={block.descFont || tabTypography.descFont}
                                                blockSize={block.fontSize || "13px"}
                                                blockColor={block.textColor || "#475569"}
                                                onBlockFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { descFont: f })}
                                                onBlockSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { fontSize: sz })}
                                                onBlockColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { textColor: c })}
                                              />
                                            </div>

                                            {/* Live Iframe / Card Preview trong CMS (Vùng Demo Hiển Thị) */}
                                            {block.url && (() => {
                                              const pInfo = getEmbedPlatformInfo(block.url);
                                              const effectiveMode = block.embedMode || (pInfo.prefersExternalCard ? "card" : "iframe");
                                              const openUrl = extractIframeSrc(block.url);
                                              return (
                                              <div className="mt-2 p-3 rounded-xl bg-emerald-50/45 border-2 border-dashed border-emerald-400/75 space-y-2">
                                                <div className="flex items-center justify-between">
                                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
                                                    <Eye className="w-3 h-3" />
                                                    <span>
                                                      {effectiveMode === "card"
                                                        ? `Xem Trước Thẻ Bài Tập (${pInfo.label})`
                                                        : `Xem Trước Hiển Thị (${block.height || 600}px)`}
                                                    </span>
                                                  </span>
                                                  <span className="text-[10px] text-emerald-800 font-semibold font-mono">
                                                    {effectiveMode === "card" ? "Thẻ mở trực tiếp" : "Demo Iframe"}
                                                  </span>
                                                </div>
                                                {effectiveMode === "card" ? (
                                                  <div className="p-4 rounded-xl bg-white border border-emerald-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                    <div className="space-y-1 min-w-0">
                                                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${pInfo.badgeClass}`}>
                                                        {pInfo.label}
                                                      </span>
                                                      <p className="font-bold text-sm text-[#0F2942] truncate">
                                                        {block.title || "Bài tập tương tác trực tuyến"}
                                                      </p>
                                                      {block.description && (
                                                        <p className="text-xs text-stone-600 line-clamp-2">{block.description}</p>
                                                      )}
                                                    </div>
                                                    <a
                                                      href={openUrl}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="shrink-0 px-4 py-2 rounded-xl bg-[#8B1A1A] hover:bg-red-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                                                    >
                                                      <ExternalLink className="w-3.5 h-3.5" />
                                                      <span>Làm bài trên {pInfo.label}</span>
                                                    </a>
                                                  </div>
                                                ) : (
                                                  <div
                                                    className="w-full rounded-xl overflow-hidden border border-emerald-200 shadow-inner bg-white relative"
                                                    style={{ height: `${Math.min(block.height || 600, 480)}px` }}
                                                  >
                                                    <iframe
                                                      src={getEmbedUrl(block.url)}
                                                      title="Preview Form"
                                                      className="w-full h-full border-0"
                                                      referrerPolicy="no-referrer-when-downgrade"
                                                      allow="fullscreen; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-modals allow-downloads"
                                                    />
                                                  </div>
                                                )}
                                              </div>
                                              );
                                            })()}
                                          </div>
                                        )}
                                            {/* 8. MODEL 3D BLOCK (.GLB + AR + COMPARE) */}
                                        {block.type === "model3d" && (
                                          <Model3DBlockEditor
                                            block={block}
                                            onUpdateBlock={(patch) =>
                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, patch)
                                            }
                                          />
                                        )}

                                        {/* 9. KHỐI CÂU HỎI MỞ RỘNG (CÓ LỌC TỪ KHÓA THÔ TỤC) */}
                                        {block.type === "open-question" && (
                                          <div className="space-y-3">
                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Tiêu Đề Khối Câu Hỏi
                                              </label>
                                              <ContextEditableInput
                                                value={block.title || ""}
                                                onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                placeholder="Ví dụ: Câu Hỏi Mở Rộng & Suy Ngẫm..."
                                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                fontValue={block.headingFont || tabTypography.headingFont}
                                                sizeValue={block.headingSize || "18px"}
                                                colorValue={block.headingColor || tabTypography.headingColor || "#0F2942"}
                                                onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                              />
                                            </div>

                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Nội Dung Câu Hỏi Dành Cho Học Sinh *
                                              </label>
                                              <RichTextContextEditor
                                                rows={3}
                                                value={block.question || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { question: val })}
                                                placeholder="Nhập câu hỏi mở rộng để học sinh tự suy nghĩ và trình bày quan điểm..."
                                                className="text-xs text-stone-800"
                                              />
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Gợi Ý Trả Lời (Tùy chọn)
                                                </label>
                                                <input
                                                  type="text"
                                                  value={block.hint || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { hint: e.target.value })}
                                                  placeholder="Ví dụ: Liên hệ thực tiễn đất nước hiện nay..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                />
                                              </div>
                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="text-[11px] font-bold uppercase text-gray-600">
                                                    Từ Khóa Cấm Bổ Sung
                                                  </label>
                                                  <UiTooltip content="Hệ thống đã bật sẵn bộ lọc từ ngữ bậy, thô tục, xúc phạm tiếng Việt & tiếng Anh. Thầy cô có thể nhập thêm từ khóa riêng (cách nhau bằng dấu phẩy).">
                                                    <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200 cursor-help">
                                                      Đã bật lọc thô tục
                                                    </span>
                                                  </UiTooltip>
                                                </div>
                                                <input
                                                  type="text"
                                                  value={block.customBlockedWords || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { customBlockedWords: e.target.value })}
                                                  placeholder="Ví dụ: spam, quảng cáo, từ cấm riêng..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* 10. KHỐI KHẢO SÁT HIỂU BÀI & TRAO ĐỔI TÙY BIẾN */}
                                        {block.type === "survey" && (
                                          <SurveyBlockEditor
                                            block={block}
                                            tabTypography={tabTypography}
                                            onUpdateBlock={(patch) =>
                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, patch)
                                            }
                                          />
                                        )}
                                          </div>
                                        )}
                                      </div>

                                      {/* Thanh (+) chèn khối ngay bên dưới khối hiện tại */}
                                      <div className="relative py-0.5">
                                        {!isInsertMenuOpen ? (
                                          <div className="relative flex items-center justify-center group/inserter">
                                            <div className="absolute inset-x-0 top-1/2 h-px bg-stone-200/80 group-hover/inserter:bg-amber-300 transition-colors" />
                                            <UiTooltip content={`Bấm để chèn thêm khối mới ngay dưới khối #${bIdx + 1}`}>
                                              <button
                                                type="button"
                                                onClick={() => setInsertAfterMenuKey(blockKey)}
                                                className="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-500 hover:text-[#8B1A1A] text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                                              >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Chèn tại đây</span>
                                              </button>
                                            </UiTooltip>
                                          </div>
                                        ) : (
                                          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-300 flex flex-wrap items-center justify-between gap-2 shadow-sm animate-in fade-in duration-150">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <span className="text-[11px] font-bold text-[#8B1A1A] mr-1">
                                                Chọn loại khối chèn sau #{bIdx + 1}:
                                              </span>
                                              {[
                                                { type: "text", label: "Văn bản", Icon: Type, color: "text-blue-600", tip: "Hộp văn bản tiêu đề & đoạn văn" },
                                                { type: "image", label: "Hình ảnh", Icon: ImageIcon, color: "text-emerald-600", tip: "Ảnh tư liệu / Google Drive" },
                                                { type: "video", label: "Video", Icon: Video, color: "text-red-600", tip: "Nhúng video YouTube" },
                                                { type: "embed", label: "Form / Link", Icon: ExternalLink, color: "text-purple-600", tip: "Nhúng Google Form / link ngoài" },
                                                { type: "resource-list", label: "Tài liệu", Icon: Folder, color: "text-amber-600", tip: "Danh sách file / link tham khảo" },
                                                { type: "media-text", label: "Ảnh + Chữ", Icon: LayoutPanelLeft, color: "text-amber-700", tip: "Ảnh minh họa kèm phân tích" },
                                                { type: "columns-2", label: "2 Cột", Icon: Columns2, color: "text-indigo-600", tip: "Bố cục 2 cột song song" },
                                                { type: "callout", label: "Trích dẫn", Icon: MessageSquareQuote, color: "text-rose-600", tip: "Khung ghi chú / danh ngôn" },
                                                { type: "model3d", label: "Mô hình 3D", Icon: Box, color: "text-cyan-700", tip: "Tải file .GLB, chiếu AR & đối sánh" },
                                                { type: "open-question", label: "Câu hỏi mở rộng", Icon: HelpCircle, color: "text-teal-700", tip: "Học sinh tự trả lời + lọc từ thô tục" },
                                                { type: "survey", label: "Khảo sát", Icon: ClipboardCheck, color: "text-orange-700", tip: "Khảo sát mức độ hiểu bài & hỏi đáp" }
                                              ].map(({ type, label, Icon, color, tip }) => (
                                                <UiTooltip key={type} content={tip}>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const newBlk = createDefaultSectionBlock(type);
                                                      addReformSectionBlock(currentReform.id, secIdx, newBlk, bIdx + 1);
                                                      setInsertAfterMenuKey(null);
                                                    }}
                                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100/70 border border-stone-200 hover:border-amber-400 text-stone-700 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                                                  >
                                                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                                                    <span>{label}</span>
                                                  </button>
                                                </UiTooltip>
                                              ))}
                                            </div>
                                            <UiTooltip align="right" content="Đóng thanh chèn">
                                              <button
                                                type="button"
                                                onClick={() => setInsertAfterMenuKey(null)}
                                                aria-label="Đóng thanh chèn"
                                                className="p-1 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-white transition-colors cursor-pointer"
                                              >
                                                <X className="w-4 h-4" />
                                              </button>
                                            </UiTooltip>
                                            {/* 8. MODEL 3D BLOCK (.GLB + AR + COMPARE) */}
                                        {block.type === "model3d" && (
                                          <Model3DBlockEditor
                                            block={block}
                                            onUpdateBlock={(patch) =>
                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, patch)
                                            }
                                          />
                                        )}

                                        {/* 9. KHỐI CÂU HỎI MỞ RỘNG (CÓ LỌC TỪ KHÓA THÔ TỤC) */}
                                        {block.type === "open-question" && (
                                          <div className="space-y-3">
                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Tiêu Đề Khối Câu Hỏi
                                              </label>
                                              <ContextEditableInput
                                                value={block.title || ""}
                                                onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { title: e.target.value })}
                                                placeholder="Ví dụ: Câu Hỏi Mở Rộng & Suy Ngẫm..."
                                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                fontValue={block.headingFont || tabTypography.headingFont}
                                                sizeValue={block.headingSize || "18px"}
                                                colorValue={block.headingColor || tabTypography.headingColor || "#0F2942"}
                                                onFontChange={(f) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingFont: f })}
                                                onSizeChange={(sz) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingSize: sz })}
                                                onColorChange={(c) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { headingColor: c })}
                                              />
                                            </div>

                                            <div>
                                              <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                Nội Dung Câu Hỏi Dành Cho Học Sinh *
                                              </label>
                                              <RichTextContextEditor
                                                rows={3}
                                                value={block.question || ""}
                                                onChange={(val) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { question: val })}
                                                placeholder="Nhập câu hỏi mở rộng để học sinh tự suy nghĩ và trình bày quan điểm..."
                                                className="text-xs text-stone-800"
                                              />
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              <div>
                                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                                  Gợi Ý Trả Lời (Tùy chọn)
                                                </label>
                                                <input
                                                  type="text"
                                                  value={block.hint || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { hint: e.target.value })}
                                                  placeholder="Ví dụ: Liên hệ thực tiễn đất nước hiện nay..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                />
                                              </div>
                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="text-[11px] font-bold uppercase text-gray-600">
                                                    Từ Khóa Cấm Bổ Sung
                                                  </label>
                                                  <UiTooltip content="Hệ thống đã bật sẵn bộ lọc từ ngữ bậy, thô tục, xúc phạm tiếng Việt & tiếng Anh. Thầy cô có thể nhập thêm từ khóa riêng (cách nhau bằng dấu phẩy).">
                                                    <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200 cursor-help">
                                                      Đã bật lọc thô tục
                                                    </span>
                                                  </UiTooltip>
                                                </div>
                                                <input
                                                  type="text"
                                                  value={block.customBlockedWords || ""}
                                                  onChange={(e) => updateReformSectionBlock(currentReform.id, secIdx, block.id, { customBlockedWords: e.target.value })}
                                                  placeholder="Ví dụ: spam, quảng cáo, từ cấm riêng..."
                                                  className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A] bg-white"
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* 10. KHỐI KHẢO SÁT HIỂU BÀI & TRAO ĐỔI TÙY BIẾN */}
                                        {block.type === "survey" && (
                                          <SurveyBlockEditor
                                            block={block}
                                            tabTypography={tabTypography}
                                            onUpdateBlock={(patch) =>
                                              updateReformSectionBlock(currentReform.id, secIdx, block.id, patch)
                                            }
                                          />
                                        )}
                                          </div>
                                        )}
                                      </div>
                                      </React.Fragment>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Menu định dạng nhanh khi bấm icon Palette trên header khối */}
                                <TextFormatContextMenu
                                  isOpen={Boolean(blockTypoMenu)}
                                  position={blockTypoMenu?.position || { x: 0, y: 0 }}
                                  isSelectionMode={false}
                                  currentFont={
                                    blockTypoMenu?.block?.type === "callout"
                                      ? blockTypoMenu?.block?.fontFamily || "serif"
                                      : blockTypoMenu?.block?.descFont || tabTypography.descFont
                                  }
                                  currentSize={
                                    blockTypoMenu?.block?.fontSize ||
                                    (blockTypoMenu?.block?.type === "callout" ? "15px" : tabTypography.descSize || "16px")
                                  }
                                  currentColor={
                                    blockTypoMenu?.block?.textColor || tabTypography.descColor || "#1E293B"
                                  }
                                  onSelectFont={(f) => {
                                    if (!blockTypoMenu) return;
                                    const patch =
                                      blockTypoMenu.block.type === "callout"
                                        ? { fontFamily: f.id }
                                        : { descFont: f.id };
                                    updateReformSectionBlock(blockTypoMenu.reformId, blockTypoMenu.secIdx, blockTypoMenu.block.id, patch);
                                    setBlockTypoMenu((prev) =>
                                      prev ? { ...prev, block: { ...prev.block, ...patch } } : null
                                    );
                                  }}
                                  onSelectSize={(sz) => {
                                    if (!blockTypoMenu) return;
                                    updateReformSectionBlock(blockTypoMenu.reformId, blockTypoMenu.secIdx, blockTypoMenu.block.id, { fontSize: sz });
                                    setBlockTypoMenu((prev) =>
                                      prev ? { ...prev, block: { ...prev.block, fontSize: sz } } : null
                                    );
                                  }}
                                  onSelectColor={(hex) => {
                                    if (!blockTypoMenu) return;
                                    updateReformSectionBlock(blockTypoMenu.reformId, blockTypoMenu.secIdx, blockTypoMenu.block.id, { textColor: hex });
                                    setBlockTypoMenu((prev) =>
                                      prev ? { ...prev, block: { ...prev.block, textColor: hex } } : null
                                    );
                                  }}
                                  onClose={() => setBlockTypoMenu(null)}
                                />

                                {/* Nút thêm khối nhanh ở chân danh sách (chỉ hiện khi đã có ít nhất 1 khối) */}
                                {blocks.length > 0 && (
                                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                  <UiTooltip content="Thêm Hộp văn bản">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("text"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-blue-400 hover:bg-blue-50/50 text-stone-600 hover:text-blue-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <Type className="w-3.5 h-3.5 text-blue-600" />
                                      <span>Văn bản</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Hình ảnh">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("image"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-emerald-400 hover:bg-emerald-50/50 text-stone-600 hover:text-emerald-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Hình ảnh</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Video YouTube">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("video"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-red-400 hover:bg-red-50/50 text-stone-600 hover:text-red-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <Video className="w-3.5 h-3.5 text-red-600" />
                                      <span>Video</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm bố cục Ảnh + Văn bản">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("media-text"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-amber-400 hover:bg-amber-50/50 text-stone-600 hover:text-amber-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <LayoutPanelLeft className="w-3.5 h-3.5 text-amber-700" />
                                      <span>Ảnh + Chữ</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Google Form / Link nhúng">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("embed"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-purple-400 hover:bg-purple-50/50 text-stone-600 hover:text-purple-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
                                      <span>Form / Link</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Mô hình 3D (.glb) kèm AR & đối sánh">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("model3d"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-cyan-400 hover:bg-cyan-50/50 text-stone-600 hover:text-cyan-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <Box className="w-3.5 h-3.5 text-cyan-700" />
                                      <span>Mô hình 3D</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Câu hỏi mở rộng cho học sinh trả lời">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("open-question"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-teal-400 hover:bg-teal-50/50 text-stone-600 hover:text-teal-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <HelpCircle className="w-3.5 h-3.5 text-teal-700" />
                                      <span>Câu hỏi mở rộng</span>
                                    </button>
                                  </UiTooltip>
                                  <UiTooltip content="Thêm Khối Khảo sát hiểu bài tùy biến">
                                    <button
                                      type="button"
                                      onClick={() => addReformSectionBlock(currentReform.id, secIdx, createDefaultSectionBlock("survey"))}
                                      className="px-3 py-1.5 rounded-xl border border-dashed border-stone-300 hover:border-orange-400 hover:bg-orange-50/50 text-stone-600 hover:text-orange-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <ClipboardCheck className="w-3.5 h-3.5 text-orange-700" />
                                      <span>Khảo sát</span>
                                    </button>
                                  </UiTooltip>
                                </div>
                                )}
                              </div>
                            </div>
                          );
                        };

                        if (topicSubSection === "context") {
                          return renderTopicSectionBlockEditor(
                            0,
                            "context",
                            "Bối cảnh lịch sử",
                            "Trình bày tình hình chính trị - kinh tế - xã hội dẫn đến sự cần thiết của cuộc cải cách.",
                            "Hãy nêu bật sự khủng hoảng của triều đại trước đó, các mâu thuẫn xã hội gay gắt hoặc mối đe dọa xâm lăng từ bên ngoài để học sinh hiểu được động lực cải cách."
                          );
                        }

                        if (topicSubSection === "content") {
                          return renderTopicSectionBlockEditor(
                            1,
                            "content",
                            "Nội dung cải cách đột phá",
                            "Biên soạn các chính sách cụ thể về Chính trị, Kinh tế, Quân sự, Pháp luật và Văn hóa.",
                            "Sử dụng bố cục 2 cột song song hoặc ảnh minh họa để làm nổi bật các chính sách kinh tế - tiền tệ và quân sự - giáo dục."
                          );
                        }

                        if (topicSubSection === "significance") {
                          return renderTopicSectionBlockEditor(
                            2,
                            "significance",
                            "Ý nghĩa & Bài học lịch sử",
                            "Đánh giá tác động lâu dài đối với tiến trình lịch sử dân tộc và bài học cho hiện tại.",
                            "Có thể chèn Khung Ghi Chú trích dẫn danh ngôn thiêng liêng về chủ quyền lãnh thổ hoặc bài học sâu sắc về sức mạnh lòng dân."
                          );
                        }

                        if (topicSubSection === "resources") {
                          return (
                            <div className="space-y-6">
                              {renderTopicSectionBlockEditor(
                                3,
                                "resources",
                                "Tư Liệu Mở Rộng & Khảo Sát",
                                "Nơi học sinh có thể xem tư liệu số hóa, phim YouTube và gửi đánh giá mức độ hiểu bài cho giáo viên.",
                                "Thầy cô có thể chèn link YouTube phim tài liệu, file PDF bản dịch cổ thư, hoặc liên kết khảo sát chuyên sâu."
                              )}

                              {/* LMS Survey Sync Info Card */}
                              <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-200 space-y-4">
                                <div className="flex items-center gap-2.5 text-emerald-950 font-bold text-sm">
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                  <span>Hệ Thống Khảo Sát Tự Động & Đặt Câu Hỏi Cho Giáo Viên</span>
                                </div>
                                <p className="text-xs text-emerald-900 leading-relaxed">
                                  Trên giao diện trang học sinh của tab này, hệ thống sẽ tự động hiển thị biểu mẫu khảo sát mức độ hiểu bài và ô đặt câu hỏi thắc mắc cho học sinh. Mọi dữ liệu câu hỏi được tự động lưu trữ và đồng bộ tức thì vào bảng điều khiển LMS Analytics của thầy cô!
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("analytics")}
                                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow transition"
                                >
                                  <BarChart3 className="w-4 h-4" />
                                  <span>Chuyển Tới Tab Thống Kê LMS Xem Câu Hỏi Học Sinh</span>
                                </button>
                              </div>
                            </div>
                          );
                        }

                        // HỖ TRỢ BIÊN SOẠN CÁC PHÂN MỤC CON DO GIÁO VIÊN TỰ TẠO
                        const currentCustomSecCfg = (tabSectionsConfig || []).find((s) => s && s.id === topicSubSection);
                        if (currentCustomSecCfg) {
                          const customSecIdx = (currentReform?.sections || []).findIndex((s) => s && s.id === topicSubSection);

                          return renderTopicSectionBlockEditor(
                            customSecIdx,
                            topicSubSection,
                            currentCustomSecCfg.label || "Phân mục con",
                            `Phân mục nội dung con của chuyên đề "${currentMainTab?.title || "chuyên đề"}". Thầy/cô có thể thêm các khối học liệu bên dưới.`,
                            "Có thể tự do tạo các khối văn bản, ảnh tư liệu 2 cột, danh ngôn, câu hỏi thảo luận, video bài giảng..."
                          );
                        }

                        return null;
                      })()}

                      {/* 6. PHÔNG CHỮ & MÀU SẮC RIÊNG CỦA TAB NÀY */}
                      {topicSubSection === "typography" && (
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                          <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h3 className="font-montserrat font-bold text-lg text-[#0F2942] flex items-center gap-2">
                                <Type className="w-5 h-5 text-[#8B1A1A]" />
                                <span>Phông Chữ, Cỡ Chữ & Màu Sắc Riêng Cho Tab "{currentMainTab.title}"</span>
                              </h3>
                              <p className="text-xs text-gray-500">
                                Tùy biến typography và màu nền trang chuyên biệt cho riêng tab này mà không ảnh hưởng tới Trang Chủ hay các tab khác.
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                updateTabTypography(currentMainTab.id, {
                                  headingFont: "cinzel",
                                  headingSize: "32px",
                                  headingColor: "#8B1A1A",
                                  descFont: "serif",
                                  descSize: "18px",
                                  descColor: "#1E293B",
                                  pageBgColor: "#FBF8EE"
                                });
                              }}
                              className="px-3.5 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                              <span>Khôi Phục Phông Gốc Tab</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-5">
                              {/* Tiêu đề tab */}
                              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#8B1A1A]">
                                    1. Tiêu Đề Tab (Heading)
                                  </span>
                                  <span className="text-[11px] text-gray-500 font-mono">
                                    {tabTypography.headingFont || "cinzel"} • {tabTypography.headingSize || "32px"}
                                  </span>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-gray-700 mb-1">Kiểu phông chữ (Font Family)</label>
                                  <FontPickerDropdown
                                    value={tabTypography.headingFont || "cinzel"}
                                    onChange={(fontId) => updateTabTypography(currentMainTab.id, { headingFont: fontId })}
                                    placeholder="Chọn phông tiêu đề..."
                                  />
                                </div>

                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-semibold text-gray-700">Cỡ chữ (Font Size)</label>
                                    <span className="text-xs font-mono font-bold text-[#8B1A1A]">{tabTypography.headingSize || "32px"}</span>
                                  </div>
                                  <div className="grid grid-cols-5 gap-1.5">
                                    {["24px", "28px", "32px", "36px", "40px"].map((sz) => (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() => updateTabTypography(currentMainTab.id, { headingSize: sz })}
                                        className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                                          (tabTypography.headingSize || "32px") === sz
                                            ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                                            : "bg-white text-gray-700 border-gray-300 hover:bg-stone-100"
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Màu sắc tiêu đề</label>
                                  <div className="flex items-center gap-2.5">
                                    <input
                                      type="color"
                                      value={tabTypography.headingColor || "#8B1A1A"}
                                      onChange={(e) => updateTabTypography(currentMainTab.id, { headingColor: e.target.value })}
                                      className="w-10 h-10 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                      {[
                                        { name: "Đỏ Đô", hex: "#8B1A1A" },
                                        { name: "Xanh Lam", hex: "#0F2942" },
                                        { name: "Vàng Đồng", hex: "#B45309" },
                                        { name: "Xanh Rêu", hex: "#14532D" },
                                        { name: "Đen Than", hex: "#1E293B" }
                                      ].map((c) => (
                                        <button
                                          key={c.hex}
                                          type="button"
                                          onClick={() => updateTabTypography(currentMainTab.id, { headingColor: c.hex })}
                                          className="px-2 py-1 rounded text-[11px] font-bold border border-stone-300 hover:scale-105 transition"
                                          style={{ backgroundColor: c.hex, color: "#fff" }}
                                        >
                                          {c.name}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Phông nội dung tab */}
                              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F2942]">
                                    2. Văn Bản Nội Dung (Body Font)
                                  </span>
                                  <span className="text-[11px] text-gray-500 font-mono">
                                    {tabTypography.descFont || "serif"} • {tabTypography.descSize || "18px"}
                                  </span>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-gray-700 mb-1">Kiểu phông nội dung</label>
                                  <FontPickerDropdown
                                    value={tabTypography.descFont || "serif"}
                                    onChange={(fontId) => {
                                      updateTabTypography(currentMainTab.id, { descFont: fontId });
                                      if (currentReform?.id) {
                                        updateReform(currentReform.id, { summaryFont: fontId });
                                      }
                                    }}
                                    placeholder="Chọn phông nội dung..."
                                  />
                                </div>

                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-semibold text-gray-700">Cỡ chữ nội dung</label>
                                    <span className="text-xs font-mono font-bold text-[#0F2942]">{tabTypography.descSize || "18px"}</span>
                                  </div>
                                  <div className="grid grid-cols-4 gap-1.5">
                                    {["16px", "18px", "20px", "22px"].map((sz) => (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() => {
                                          updateTabTypography(currentMainTab.id, { descSize: sz });
                                          if (currentReform?.id) {
                                            updateReform(currentReform.id, { summarySize: sz });
                                          }
                                        }}
                                        className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                                          (tabTypography.descSize || "18px") === sz
                                            ? "bg-[#0F2942] text-white border-[#0F2942]"
                                            : "bg-white text-gray-700 border-gray-300 hover:bg-stone-100"
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Màu nền riêng của Tab */}
                              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                                    3. Màu Nền Trang Riêng Của Tab Này (Page Background)
                                  </span>
                                  <span className="text-[11px] text-gray-500 font-mono">
                                    {tabTypography.pageBgColor || "#FBF8EE"}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2.5">
                                  <input
                                    type="color"
                                    value={tabTypography.pageBgColor || "#FBF8EE"}
                                    onChange={(e) => updateTabTypography(currentMainTab.id, { pageBgColor: e.target.value })}
                                    className="w-10 h-10 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                                  />
                                  <div className="flex flex-wrap gap-1.5">
                                    {[
                                      { name: "Giấy Dó Nhạt", hex: "#FBF8EE" },
                                      { name: "Giấy Cổ Điển", hex: "#F7F3E8" },
                                      { name: "Trắng Sứ", hex: "#FFFFFF" },
                                      { name: "Ngà Vàng", hex: "#FAF7EE" },
                                      { name: "Xám Bạc", hex: "#F8FAFC" }
                                    ].map((bg) => (
                                      <button
                                        key={bg.hex}
                                        type="button"
                                        onClick={() => updateTabTypography(currentMainTab.id, { pageBgColor: bg.hex })}
                                        className="px-2.5 py-1 rounded text-[11px] font-bold border border-stone-300 hover:scale-105 transition shadow-sm text-stone-800"
                                        style={{ backgroundColor: bg.hex }}
                                      >
                                        {bg.name}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Live Preview Box của Tab này (Vùng Demo Hiển Thị) */}
                            <div className="p-3.5 rounded-2xl bg-emerald-50/45 border-2 border-dashed border-emerald-400/75 flex flex-col justify-between space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">
                                  <Eye className="w-3 h-3" />
                                  <span>Xem Trước Hiển Thị (Demo)</span>
                                </span>
                                <span className="text-[11px] text-emerald-800 font-semibold">
                                  Tab "{currentMainTab.title}"
                                </span>
                              </div>
                              <div
                                className="flex-1 flex flex-col justify-between p-5 sm:p-6 rounded-xl border border-emerald-200/80 shadow-sm space-y-4"
                                style={{ backgroundColor: tabTypography.pageBgColor || "#FBF8EE" }}
                              >
                              <div>

                                <div className="text-center py-4 mb-4 border-b-2 border-stone-300/60">
                                  <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                                    {currentReform.period}
                                  </span>
                                  <h2
                                    className="uppercase tracking-wide font-bold mt-3 transition-all duration-300"
                                    style={{
                                      fontFamily: getFontFamilyCss(tabTypography.headingFont),
                                      fontSize: tabTypography.headingSize || "32px",
                                      color: tabTypography.headingColor || "#8B1A1A"
                                    }}
                                  >
                                    {currentReform.title}
                                  </h2>
                                </div>

                                <p
                                  className="leading-relaxed text-justify transition-all duration-300"
                                  style={{
                                    fontFamily: getFontFamilyCss(tabTypography.descFont),
                                    fontSize: tabTypography.descSize || "18px",
                                    color: tabTypography.descColor || "#1E293B"
                                  }}
                                >
                                  {currentReform.summary}
                                </p>
                              </div>

                              <div className="p-2.5 bg-white/85 backdrop-blur-sm rounded-xl border border-emerald-200 text-center text-[11px] text-emerald-900 font-semibold shadow-xs">
                                Bản xem trước giao diện riêng của Tab (chỉ hiển thị, không chỉnh trực tiếp tại đây)
                              </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 7. QUẢN LÝ CẤU TRÚC RIÊNG CỦA TAB NÀY */}
                      {topicSubSection === "structure" && (
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-6">
                          <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h3 className="font-montserrat font-bold text-lg text-[#0F2942] flex items-center gap-2">
                                <Sliders className="w-5 h-5 text-[#8B1A1A]" />
                                <span>Quản Lý Cấu Trúc Các Phân Mục Con Của Tab "{currentMainTab.title}"</span>
                              </h3>
                              <p className="text-xs text-gray-500">
                                Sắp xếp thứ tự hiển thị, bật/tắt (ẩn/hiện) hoặc đổi tên các mục nội dung trong tab này.
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => setShowAddSubSectionModal(true)}
                              className="px-3.5 py-2 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow transition cursor-pointer active:scale-95"
                            >
                              <Plus className="w-4 h-4" />
                              <span>+ Thêm Phân Mục Vào Tab Này</span>
                            </button>
                          </div>

                          {/* Danh sách các phân mục con trong tab này */}
                          <div className="space-y-3">
                            {tabSectionsConfig.map((sec, idx) => {
                              const isCoreSection = ["overview", "context", "content", "significance", "resources"].includes(sec.id);

                              return (
                                <div
                                  key={sec.id}
                                  className={`p-4 rounded-xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                    sec.visible !== false
                                      ? "bg-stone-50/80 border-stone-200 hover:border-stone-300"
                                      : "bg-red-50/40 border-red-200 opacity-80"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="w-8 h-8 rounded-lg bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center shadow-sm">
                                      #{idx + 1}
                                    </span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <input
                                          type="text"
                                          value={sec.label}
                                          onChange={(e) => {
                                            const nextSecs = tabSectionsConfig.map((s) =>
                                              s.id === sec.id ? { ...s, label: e.target.value } : s
                                            );
                                            updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                          }}
                                          className="font-bold text-sm text-gray-800 bg-white px-2.5 py-1 rounded border border-gray-300 focus:outline-none focus:border-[#8B1A1A]"
                                        />
                                        {sec.visible === false ? (
                                          <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                                            Đang Ẩn
                                          </span>
                                        ) : (
                                          <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">
                                            Đang Hiện
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[11px] text-gray-500 font-mono mt-1 block">
                                        ID Phân Mục: {sec.id}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Các nút điều khiển hàng phân mục */}
                                  <div className="flex items-center gap-2 self-end sm:self-auto">
                                    {/* Di chuyển lên */}
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => {
                                        if (idx === 0) return;
                                        const nextSecs = [...tabSectionsConfig];
                                        const temp = nextSecs[idx - 1];
                                        nextSecs[idx - 1] = nextSecs[idx];
                                        nextSecs[idx] = temp;
                                        updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                      }}
                                      className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                      title="Di chuyển lên trên"
                                    >
                                      <ArrowUp className="w-4 h-4" />
                                    </button>

                                    {/* Di chuyển xuống */}
                                    <button
                                      type="button"
                                      disabled={idx === tabSectionsConfig.length - 1}
                                      onClick={() => {
                                        if (idx === tabSectionsConfig.length - 1) return;
                                        const nextSecs = [...tabSectionsConfig];
                                        const temp = nextSecs[idx + 1];
                                        nextSecs[idx + 1] = nextSecs[idx];
                                        nextSecs[idx] = temp;
                                        updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                      }}
                                      className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                      title="Di chuyển xuống dưới"
                                    >
                                      <ArrowDown className="w-4 h-4" />
                                    </button>

                                    {/* Ẩn / Hiện */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextSecs = tabSectionsConfig.map((s) =>
                                          s.id === sec.id ? { ...s, visible: s.visible === false ? true : false } : s
                                        );
                                        updateTabSectionsConfig(currentMainTab.id, nextSecs);
                                      }}
                                      className={`p-2 rounded-lg border shadow-sm transition ${
                                        sec.visible !== false
                                          ? "bg-white text-green-700 border-green-200 hover:bg-green-50"
                                          : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                      }`}
                                      title={sec.visible !== false ? "Bấm để ẩn phân mục này" : "Bấm để hiện lại"}
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>

                                    {/* Xóa phân mục con (Mở modal xác nhận xóa chi tiết) */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSectionToDelete({
                                          id: sec.id,
                                          label: sec.label,
                                          blocksCount: getSectionBlocksCount(sec.id),
                                          blocks: getSectionBlocks(sec.id)
                                        });
                                      }}
                                      className="p-2 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 shadow-sm transition hover:scale-105 cursor-pointer"
                                      title="Xóa phân mục này cùng toàn bộ các phần tử con bên trong"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ================= KHỐI NỘI DUNG 3: TỔNG QUẢN LÝ CẤU TRÚC TAB & PHÂN MỤC (NẰM TRONG TAB HOME) ================= */}
                  {(selectedMainTabId === "tabs-manager" || (selectedMainTabId === "home" && cmsSection === "tabs-manager")) && (
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-8">
                      {/* Card 1: Quản lý danh sách các Tab Cấp 1 */}
                      <div className="space-y-4">
                        <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h2 className="font-montserrat font-bold text-lg text-[#0F2942] flex items-center gap-2">
                              <Sliders className="w-5 h-5 text-[#8B1A1A]" />
                              <span>1. Quản Lý Danh Sách Các Tab Chính Cấp 1 (Main Topic Tabs)</span>
                            </h2>
                            <p className="text-xs text-gray-500">
                              Sắp xếp thứ tự thanh menu chính, ẩn/hiện tab với học sinh hoặc tạo thêm chuyên đề học tập mới.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAddMainTabModal(true)}
                              className="px-3.5 py-2 bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow transition"
                            >
                              <Plus className="w-4 h-4" />
                              <span>+ Tạo Tab Mới</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (confirm("Khôi phục danh sách các Tab chính về mặc định ban đầu?")) {
                                  updateSiteData({ mainTabs: DEFAULT_MAIN_TABS });
                                }
                              }}
                              className="px-3.5 py-2 border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition"
                            >
                              <RotateCcw className="w-4 h-4 text-gray-500" />
                              <span>Khôi Phục Gốc</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {mainTabsList.map((tab, idx) => {
                            let TabIcon = Home;
                            if (tab.icon === "crown") TabIcon = Crown;
                            else if (tab.icon === "scroll") TabIcon = Scroll;
                            else if (tab.icon === "landmark") TabIcon = Landmark;

                            return (
                              <div
                                key={tab.id}
                                className={`p-4 rounded-xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                  tab.visible !== false
                                    ? "bg-stone-50/80 border-stone-200 hover:border-stone-300"
                                    : "bg-red-50/40 border-red-200 opacity-80"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <span className="w-8 h-8 rounded-lg bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center shadow-sm">
                                    #{idx + 1}
                                  </span>
                                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-[#8B1A1A] flex items-center justify-center shadow-sm">
                                    <TabIcon className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={tab.title}
                                        onChange={(e) => updateMainTab(tab.id, { title: e.target.value })}
                                        className="font-bold text-sm text-gray-800 bg-white px-2.5 py-1 rounded border border-gray-300 focus:outline-none focus:border-[#8B1A1A]"
                                      />
                                      {tab.visible === false ? (
                                        <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                                          Đang Ẩn
                                        </span>
                                      ) : (
                                        <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">
                                          Đang Hiện
                                        </span>
                                      )}
                                      {tab.isCore && (
                                        <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">
                                          Tab Cốt Lõi
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-gray-500 font-mono mt-1 block">
                                      ID: {tab.id} • {tab.subtitle || "Chuyên đề lịch sử"}
                                    </span>
                                  </div>
                                </div>

                                {/* Điều khiển */}
                                <div className="flex items-center gap-2 self-end sm:self-auto">
                                  {/* Nút nhảy tới chỉnh sửa cấu trúc & phông chữ của tab đó */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedMainTabId(tab.id);
                                      if (tab.id === "home") setCmsSection("brand");
                                      else setTopicSubSection("overview");
                                    }}
                                    className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm transition"
                                    title="Nhảy tới sửa nội dung & phông chữ tab này"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Cấu Trúc & Phông Chữ Riêng</span>
                                  </button>

                                  {/* Di chuyển lên */}
                                  <button
                                    type="button"
                                    onClick={() => moveMainTab(tab.id, "up")}
                                    disabled={idx === 0}
                                    className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                    title="Di chuyển lên trên"
                                  >
                                    <ArrowUp className="w-4 h-4" />
                                  </button>

                                  {/* Di chuyển xuống */}
                                  <button
                                    type="button"
                                    onClick={() => moveMainTab(tab.id, "down")}
                                    disabled={idx === mainTabsList.length - 1}
                                    className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                    title="Di chuyển xuống dưới"
                                  >
                                    <ArrowDown className="w-4 h-4" />
                                  </button>

                                  {/* Ẩn / Hiện */}
                                  {tab.id !== "home" && (
                                    <button
                                      type="button"
                                      onClick={() => updateMainTab(tab.id, { visible: tab.visible === false ? true : false })}
                                      className={`p-2 rounded-lg border shadow-sm transition ${
                                        tab.visible !== false
                                          ? "bg-white text-green-700 border-green-200 hover:bg-green-50"
                                          : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                      }`}
                                      title={tab.visible !== false ? "Bấm để ẩn tab này" : "Bấm để hiện lại"}
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                  )}

                                  {/* Xóa (nếu là tab tự tạo) */}
                                  {!tab.isCore && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (confirm(`Xóa vĩnh viễn tab "${tab.title}"?`)) deleteMainTab(tab.id);
                                      }}
                                      className="p-2 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 shadow-sm"
                                      title="Xóa tab này"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Card 2: Quản lý cấu trúc 5 phân mục con của Tab Trang Chủ */}
                      <div className="space-y-4 pt-6 border-t border-stone-200">
                        <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h2 className="font-montserrat font-bold text-base text-[#0F2942] flex items-center gap-2">
                              <Layers className="w-4 h-4 text-[#8B1A1A]" />
                              <span>2. Cấu Trúc Các Phân Mục Con Của Tab Trang Chủ (Home)</span>
                            </h2>
                            <p className="text-xs text-gray-500">
                              Sắp xếp thứ tự hiển thị, bật/tắt (ẩn/hiện) 5 khối thành phần trên Trang Chủ.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (confirm("Khôi phục phân mục Tab Home về mặc định ban đầu?")) {
                                updateSiteData({ tabsConfig: DEFAULT_TABS_CONFIG });
                              }
                            }}
                            className="px-3.5 py-1.5 border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                            <span>Khôi Phục Phân Mục Gốc</span>
                          </button>
                        </div>

                        <div className="space-y-3">
                          {(siteData.tabsConfig || DEFAULT_TABS_CONFIG).map((tab, idx) => {
                            const isCoreTab = ["brand", "banner", "intro", "reforms", "blocks"].includes(tab.id);

                            return (
                              <div
                                key={tab.id}
                                className={`p-3.5 rounded-xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                  tab.visible !== false
                                    ? "bg-stone-50/80 border-stone-200 hover:border-stone-300"
                                    : "bg-red-50/40 border-red-200 opacity-80"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <span className="w-7 h-7 rounded-lg bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center shadow-sm">
                                    #{idx + 1}
                                  </span>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={tab.label}
                                        onChange={(e) => updateTabConfig(tab.id, { label: e.target.value })}
                                        className="font-bold text-xs text-gray-800 bg-white px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-[#8B1A1A]"
                                      />
                                      {tab.visible === false ? (
                                        <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                                          Đang Ẩn
                                        </span>
                                      ) : (
                                        <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">
                                          Đang Hiện
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Điều khiển */}
                                <div className="flex items-center gap-2 self-end sm:self-auto">
                                  <button
                                    type="button"
                                    onClick={() => moveTabConfig(tab.id, "up")}
                                    disabled={idx === 0}
                                    className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                    title="Di chuyển lên trên"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => moveTabConfig(tab.id, "down")}
                                    disabled={idx === (siteData.tabsConfig || DEFAULT_TABS_CONFIG).length - 1}
                                    className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 disabled:opacity-30 text-stone-700 shadow-sm"
                                    title="Di chuyển xuống dưới"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => updateTabConfig(tab.id, { visible: tab.visible === false ? true : false })}
                                    className={`p-1.5 rounded-lg border shadow-sm transition ${
                                      tab.visible !== false
                                        ? "bg-white text-green-700 border-green-200 hover:bg-green-50"
                                        : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                    }`}
                                    title={tab.visible !== false ? "Bấm để ẩn phân mục này" : "Bấm để hiện lại"}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ================= MODAL XÁC NHẬN XÓA PHÂN MỤC CON & TOÀN BỘ PHẦN TỬ CON ================= */}
                  {sectionToDelete && (
                    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
                      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-red-200 overflow-hidden my-6 animate-scale-in">
                        {/* Header Cảnh Báo Nguy Hiểm */}
                        <div className="bg-gradient-to-r from-red-700 via-[#8B1A1A] to-red-800 text-white p-5 flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 border border-white/25 shadow-sm">
                              <AlertTriangle className="w-6 h-6 text-amber-300 animate-pulse" />
                            </div>
                            <div>
                              <span className="bg-white/20 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block">
                                Cảnh Báo Xóa Dữ Liệu Học Liệu
                              </span>
                              <h3 className="font-montserrat font-bold text-lg uppercase mt-1">
                                Xác Nhận Xóa Phân Mục Con
                              </h3>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSectionToDelete(null)}
                            className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
                            title="Đóng"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Nội dung chi tiết & Cảnh báo xóa các phần tử con */}
                        <div className="p-6 space-y-4 text-stone-800">
                          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-950 space-y-2">
                            <div className="flex items-center gap-2 font-bold text-sm text-red-800">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>Thao tác này sẽ xóa vĩnh viễn phân mục và toàn bộ phần tử con bên trong!</span>
                            </div>
                            <p className="text-xs leading-relaxed text-red-900">
                              Khi xóa phân mục <strong className="underline decoration-red-400 font-bold">"{sectionToDelete.label}"</strong>, toàn bộ các khối nội dung, tư liệu, bài tập và câu hỏi bên trong sẽ bị xóa đồng thời. Học sinh sẽ không thể xem lại các nội dung này.
                            </p>
                          </div>

                          {/* Thông tin phân mục & thống kê phần tử con */}
                          <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-2.5">
                            <div className="flex items-center justify-between text-xs border-b border-stone-200 pb-2">
                              <span className="text-stone-500 font-medium">Chuyên đề chứa phân mục:</span>
                              <strong className="text-[#0F2942] uppercase">{currentReform.title}</strong>
                            </div>
                            <div className="flex items-center justify-between text-xs border-b border-stone-200 pb-2">
                              <span className="text-stone-500 font-medium">Tên phân mục sắp xóa:</span>
                              <strong className="text-red-700 font-bold text-sm">{sectionToDelete.label}</strong>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-stone-500 font-medium">Tổng số phần tử con bị xóa:</span>
                              <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-red-100 text-red-800 border border-red-300">
                                {sectionToDelete.blocksCount} khối nội dung
                              </span>
                            </div>
                          </div>

                          {/* Danh sách tóm tắt các khối con bên trong (nếu có) */}
                          {sectionToDelete.blocks && sectionToDelete.blocks.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                                Danh sách {sectionToDelete.blocks.length} khối nội dung con sẽ bị xóa:
                              </span>
                              <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-stone-100/80 rounded-xl border border-stone-200 text-xs scrollbar-thin">
                                {sectionToDelete.blocks.map((blk, bIdx) => (
                                  <div key={blk.id || bIdx} className="flex items-center gap-2 p-2 bg-white rounded-lg border border-stone-200 shadow-xs">
                                    <span className="w-5 h-5 rounded bg-stone-100 text-[10px] font-bold flex items-center justify-center text-stone-700 shrink-0 font-mono">
                                      {bIdx + 1}
                                    </span>
                                    <span className="text-[11px] font-semibold text-stone-800 truncate flex-1">
                                      {blk.title || blk.content?.slice(0, 45) || `Khối học liệu #${bIdx + 1}`}
                                    </span>
                                    <span className="text-[10px] text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                                      {blk.type || "block"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                            <span className="shrink-0 font-bold text-amber-700">💡 Gợi ý an toàn:</span>
                            <span>
                              Nếu chỉ muốn học sinh tạm thời không nhìn thấy, thầy/cô có thể chọn tính năng <strong>Ẩn phân mục</strong> (biểu tượng mắt 👁️) trong bảng Cấu Trúc thay vì Xóa vĩnh viễn.
                            </span>
                          </div>
                        </div>

                        {/* Footer Buttons */}
                        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setSectionToDelete(null)}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-stone-700 bg-white border border-stone-300 hover:bg-stone-100 transition shadow-xs cursor-pointer"
                          >
                            Hủy Bỏ
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmDeleteSubSection}
                            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 flex items-center gap-2 shadow-md transition hover:shadow-lg active:scale-95 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Xác Nhận Xóa Vĩnh Viễn</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ================= MODAL THÊM PHÂN MỤC CON MỚI ================= */}
                  {showAddSubSectionModal && (
                    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
                      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden my-6 animate-scale-in">
                        <div className="bg-[#0F2942] text-white p-5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-amber-400 text-[#0F2942]">
                              <Plus className="w-5 h-5 font-black" />
                            </div>
                            <div>
                              <span className="text-amber-300 text-[10px] font-bold uppercase tracking-wider block">
                                Cấu Trúc Chuyên Đề "{currentMainTab.title}"
                              </span>
                              <h3 className="font-montserrat font-bold text-base uppercase">
                                Thêm Phân Mục Con Mới
                              </h3>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAddSubSectionModal(false)}
                            className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <form onSubmit={handleCreateSubSection} className="p-6 space-y-4">
                          <div>
                            <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                              Tên Phân Mục Con Mới *
                            </label>
                            <input
                              type="text"
                              required
                              autoFocus
                              value={newSubSectionForm.label}
                              onChange={(e) => setNewSubSectionForm({ ...newSubSectionForm, label: e.target.value })}
                              placeholder={`Ví dụ: ${tabSectionsConfig.length + 1}. Khảo Cổ & Hiện Vật Di Tích...`}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 font-bold text-sm focus:outline-none focus:border-[#8B1A1A] focus:ring-2 focus:ring-[#8B1A1A]/20"
                            />
                          </div>

                          {/* Gợi ý nhanh */}
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1.5">
                              Gợi ý chủ đề nhanh:
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                "Khảo Cổ & Hiện Vật Di Tích",
                                "Góc Tranh Biện & Thảo Luận",
                                "Nhân Vật Lịch Sử Liên Quan",
                                "Bài Tập Dự Án Khảo Cứu",
                                "Phim Tài Liệu & Đánh Giá Mới"
                              ].map((sug) => (
                                <button
                                  key={sug}
                                  type="button"
                                  onClick={() => setNewSubSectionForm({
                                    ...newSubSectionForm,
                                    label: `${tabSectionsConfig.length + 1}. ${sug}`
                                  })}
                                  className="text-[11px] px-2.5 py-1 rounded-full bg-stone-100 hover:bg-amber-100 hover:text-amber-900 text-stone-700 border border-stone-200 transition font-medium cursor-pointer"
                                >
                                  + {sug}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Tùy chọn hiển thị */}
                          <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
                            <div>
                              <span className="text-xs font-bold text-gray-700 block">Hiển thị ngay cho học sinh</span>
                              <span className="text-[11px] text-gray-500">Cho phép học sinh xem phân mục này trên trang bài học</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={newSubSectionForm.visible}
                              onChange={(e) => setNewSubSectionForm({ ...newSubSectionForm, visible: e.target.checked })}
                              className="w-4 h-4 accent-[#8B1A1A] cursor-pointer"
                            />
                          </div>

                          {/* Footer Buttons */}
                          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => setShowAddSubSectionModal(false)}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-stone-100 transition cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              disabled={!newSubSectionForm.label.trim()}
                              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#8B1A1A] hover:bg-[#6e1414] disabled:opacity-50 flex items-center gap-1.5 shadow-md transition active:scale-95 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Tạo Phân Mục</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ============================================================================
            TAB 2: THỐNG KÊ TIẾN ĐỘ & PHẢN HỒI HỌC SINH (LMS ANALYTICS)
            ============================================================================ */}
        {/* ============================================================================
            TAB 2: THỐNG KÊ TIẾN ĐỘ & PHẢN HỒI HỌC SINH (LMS ANALYTICS & HOTSPOT TRACKING)
            ============================================================================ */}
        {/* ============================================================================
            TAB 2: THỐNG KÊ TIẾN ĐỘ & PHẢN HỒI HỌC SINH (LMS ANALYTICS & HOTSPOT TRACKING)
            ============================================================================ */}
        {activeTab === "analytics" && (
          <div key="tab-analytics" className="space-y-6 animate-page-enter">
            
            {/* ================= THANH ĐIỀU HƯỚNG SUB-TABS LMS ================= */}
            <div className="bg-white rounded-2xl p-2.5 shadow-sm border border-stone-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto p-0.5 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => setAnalyticsSubTab("overview")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
                    analyticsSubTab === "overview"
                      ? "bg-[#0F2942] text-amber-300 shadow-md ring-1 ring-amber-400/40"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <PieChart className="w-4 h-4 text-amber-400" />
                  <span>1. Tổng Quan</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsSubTab("distribution")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
                    analyticsSubTab === "distribution"
                      ? "bg-[#0F2942] text-amber-300 shadow-md ring-1 ring-amber-400/40"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-blue-400" />
                  <span>2. Biểu Đồ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsSubTab("students")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
                    analyticsSubTab === "students"
                      ? "bg-[#0F2942] text-amber-300 shadow-md ring-1 ring-amber-400/40"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>3. Học Sinh</span>
                  <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                    {reconciledStudents.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalyticsSubTab("classes")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
                    analyticsSubTab === "classes"
                      ? "bg-[#0F2942] text-amber-300 shadow-md ring-1 ring-amber-400/40"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-purple-400" />
                  <span>4. Lớp & Roster</span>
                  <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-purple-100 text-purple-800 font-extrabold">
                    {classListToUse.length}
                  </span>
                </button>
              </div>

              {/* Action Nhanh: Xuất Excel Báo Cáo */}
              <div className="flex items-center gap-2 self-end md:self-auto shrink-0 relative">
                <button
                  type="button"
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                  title="Xuất file Excel báo cáo chi tiết"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Xuất Báo Cáo Excel</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {showExportMenu && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-stone-200 py-2 z-30 animate-fadeIn">
                    <div className="px-3 py-1.5 text-[11px] font-bold uppercase text-gray-400 border-b border-stone-100">
                      Chọn phạm vi xuất dữ liệu
                    </div>

                    <button
                      onClick={() => handleExportExcel("all")}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Toàn Bộ Các Lớp ({reconciledStudents.length} HS)</span>
                    </button>

                    {availableClasses.map((clsId) => {
                      const count = reconciledStudents.filter((l) => l.className === clsId).length;
                      return (
                        <button
                          key={clsId}
                          onClick={() => handleExportExcel(clsId)}
                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2 transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-blue-600" />
                          <span>Riêng Lớp {clsId} ({count} HS)</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Thông báo xuất file Excel */}
            {exportToast && (
              <div className="p-3 bg-emerald-900 text-emerald-100 rounded-xl border border-emerald-500 text-xs font-bold flex items-center justify-between shadow animate-fadeIn">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                  <span>{exportToast}</span>
                </div>
                <button onClick={() => setExportToast(null)} className="text-emerald-300 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Cảnh báo giáo viên khi có học sinh chưa làm khảo sát bắt buộc */}
            {(() => {
              const missingSurveyList = reconciledStudents.filter((s) => s.missingRequiredSurvey);
              if (missingSurveyList.length === 0) return null;
              return (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-2.5 text-amber-950">
                    <div className="w-8 h-8 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold">
                        Có {missingSurveyList.length} học sinh đã vào học nhưng CHƯA làm khảo sát bắt buộc
                      </p>
                      <p className="text-[11px] text-amber-800">
                        Các em này chưa được tính là hoàn thành học tập cho tới khi gửi khảo sát.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAnalyticsSubTab("students");
                      setRosterStatusFilter("missing_survey");
                      setRosterPage(1);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition cursor-pointer shadow-xs"
                  >
                    Xem DS chưa khảo sát ({missingSurveyList.length})
                  </button>
                </div>
              );
            })()}

            {/* =========================================================================
                SUB-TAB 1: TỔNG QUAN SĨ SỐ & TIẾN ĐỘ TỪNG LỚP
                ========================================================================= */}
            {analyticsSubTab === "overview" && (
              <div className="space-y-6 animate-fadeIn">
                {/* Header Sub-tab 1 */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B1A1A] bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
                        Phân Hệ Theo Dõi Sĩ Số & Điểm Danh
                      </span>
                      <h2 className="font-montserrat font-black text-xl text-[#0F2942] uppercase mt-2">
                        Tổng Quan Tiến Độ & Sĩ Số Toàn Trường
                      </h2>
                      <p className="text-xs text-gray-600 mt-1">
                        Hệ thống tự động đối chiếu danh sách lớp học của giáo viên với lượt truy cập thực tế để xác định học sinh vắng.
                      </p>
                    </div>

                    {/* Bộ chọn lớp học */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-gray-500">Xem theo lớp:</span>
                      <select
                        value={selectedClassFilter}
                        onChange={(e) => {
                          setSelectedClassFilter(e.target.value);
                          setRosterPage(1);
                        }}
                        className="bg-stone-50 border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#8B1A1A] shadow-sm cursor-pointer"
                      >
                        <option value="all">
                          🌟 Tất Cả Các Lớp ({classListToUse.length} Lớp - {totalEnrolled} HS)
                        </option>
                        {availableClasses.map((clsId) => {
                          const cObj = classListToUse.find((c) => c.id === clsId);
                          return (
                            <option key={clsId} value={clsId}>
                              🏫 {formatClassName(cObj || clsId)}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Thanh thông tin đối chiếu */}
                  <div className="mt-4 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs font-semibold text-gray-700 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      Đang đối chiếu:{" "}
                      <strong className="text-[#8B1A1A]">
                        {selectedClassFilter === "all" ? "Toàn Bộ Khối Lớp" : `Lớp ${selectedClassFilter}`}
                      </strong>{" "}
                      • Sĩ số danh sách: <strong>{totalEnrolled} học sinh</strong> • Đã vào:{" "}
                      <strong className="text-green-700">{activeStudents.length} ({activePct}%)</strong> • Chưa đăng nhập:{" "}
                      <strong className="text-red-700">{inactiveStudents.length} ({inactivePct}%)</strong>
                    </div>

                    <button
                      onClick={handleCopyAbsentStudents}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                      title="Sao chép danh sách học sinh chưa đăng nhập để gửi nhóm Zalo lớp"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao Chép DS Chưa Vào ({inactiveStudents.length})</span>
                    </button>
                  </div>
                </div>

                {/* 4 Thẻ KPI Sĩ Số */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-blue-50 text-[#0F2942]">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase text-gray-500 block">Sĩ Số Đăng Ký</span>
                      <strong className="text-2xl font-montserrat font-black text-[#0F2942]">
                        {totalEnrolled} học sinh
                      </strong>
                      <span className="text-[11px] text-gray-500 font-semibold block mt-0.5">
                        {selectedClassFilter === "all" ? "Toàn bộ các lớp" : `Danh sách Lớp ${selectedClassFilter}`}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-green-50 text-green-700">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase text-gray-500 block">Đã Vào Học / Đang Học</span>
                      <strong className="text-2xl font-montserrat font-black text-green-700">
                        {activeStudents.length} học sinh
                      </strong>
                      <span className="text-[11px] text-green-600 font-semibold block mt-0.5">
                        Đạt {activePct}% tổng sĩ số
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-red-50 text-[#8B1A1A]">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase text-gray-500 block">Chưa Đăng Nhập</span>
                      <strong className="text-2xl font-montserrat font-black text-[#8B1A1A]">
                        {inactiveStudents.length} học sinh
                      </strong>
                      <span className="text-[11px] text-red-600 font-semibold block mt-0.5">
                        Chiếm {inactivePct}% sĩ số
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-amber-50 text-amber-700">
                      <Clock className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase text-gray-500 block">Nắm Vững Ý Chính</span>
                      <strong className="text-2xl font-montserrat font-black text-amber-800">
                        {highLogs.length} học sinh
                      </strong>
                      <span className="text-[11px] text-amber-700 font-semibold block mt-0.5">
                        {highPct}% trong số đã học
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grid Tiến Độ Từng Lớp Học Trực Quan */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-montserrat font-bold text-sm uppercase text-[#0F2942] tracking-wider">
                        Tiến Độ Học Tập Theo Từng Lớp Học
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Bấm vào từng lớp để xem danh sách chi tiết hoặc xuất báo cáo riêng.
                      </p>
                    </div>

                    <button
                      onClick={() => setAnalyticsSubTab("classes")}
                      className="text-xs font-bold text-[#8B1A1A] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Quản lý lớp & Roster →</span>
                    </button>
                  </div>

                  {availableClasses.length === 0 ? (
                    <div className="p-8 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-300">
                      <Users className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                      <p className="text-sm font-bold text-stone-700">Chưa có dữ liệu lớp học nào trong hệ thống</p>
                      <p className="text-xs text-stone-500 mt-1 mb-3">
                        {isTeacher
                          ? "Thầy cô vui lòng tạo lớp do mình phụ trách và nạp danh sách học sinh để bắt đầu theo dõi"
                          : "Hệ thống đang sẵn sàng, thầy cô hoặc quản trị viên có thể tạo lớp và tải danh sách học sinh"}
                      </p>
                      <button
                        onClick={() => setAnalyticsSubTab("classes")}
                        className="px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                      >
                        + Quản Lý & Tạo Lớp Mới
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {availableClasses.map((clsId) => {
                        const classObj = classListToUse.find((c) => c.id === clsId);
                        const classStudents = reconciledStudents.filter((s) => s.className === clsId);
                        const enrolled = classObj?.students?.length || classStudents.length;
                        const activeCount = classStudents.filter((s) => s.isLoggedIn).length;
                        const pct = enrolled > 0 ? Math.round((activeCount / enrolled) * 100) : 0;
                        const isSelected = selectedClassFilter === clsId;

                        return (
                          <div
                            key={clsId}
                            className={`p-4 rounded-xl border transition flex flex-col justify-between gap-3 ${
                              isSelected
                                ? "border-[#8B1A1A] bg-red-50/30 shadow-sm ring-1 ring-red-300"
                                : "border-stone-200 bg-white hover:border-stone-300"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <strong className="text-base font-bold text-[#0F2942]">
                                  {formatClassName(classObj || clsId)}
                                </strong>
                                <span
                                  className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                                    pct >= 70
                                      ? "bg-green-100 text-green-800"
                                      : pct >= 30
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {pct}% đã vào
                                </span>
                              </div>

                              <p className="text-[11px] text-gray-500">
                                GVCN: <strong>{classObj?.teacherName || "Chưa phân công"}</strong>
                              </p>
                              <p className="text-xs text-gray-700 font-semibold mt-1">
                                {activeCount} / {enrolled} học sinh đã học
                              </p>

                              {/* Progress bar */}
                              <div className="w-full bg-stone-100 h-2 rounded-full mt-2 overflow-hidden border border-stone-200">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    pct >= 70 ? "bg-green-600" : pct >= 30 ? "bg-amber-500" : "bg-red-500"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-2 border-t border-stone-100 text-xs">
                              <button
                                onClick={() => {
                                  setSelectedClassFilter(clsId);
                                  setAnalyticsSubTab("students");
                                }}
                                className="flex-1 py-1 px-2 rounded-lg bg-stone-100 hover:bg-[#8B1A1A] hover:text-white font-bold text-center transition text-[11px] cursor-pointer"
                              >
                                Xem DS Lớp
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedClassFilter(clsId);
                                  setAnalyticsSubTab("distribution");
                                }}
                                className="py-1 px-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold transition text-[11px] cursor-pointer"
                                title="Xem biểu đồ lớp này"
                              >
                                Biểu Đồ
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* =========================================================================
                SUB-TAB 2: BIỂU ĐỒ PHÂN PHỐI HIỂU BÀI & HOTSPOT
                ========================================================================= */}
            {analyticsSubTab === "distribution" && (
              <div className="space-y-6 animate-fadeIn">
                {/* Header Sub-tab 2 + Bộ lọc */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 bg-blue-100 px-2.5 py-1 rounded-full border border-blue-200">
                      Phân Phối Nhận Thức & Điểm Nghẽn
                    </span>
                    <h2 className="font-montserrat font-black text-xl text-[#0F2942] uppercase mt-2">
                      Biểu Đồ Mức Độ Hiểu Bài & Hotspot Tương Tác
                    </h2>
                    <p className="text-xs text-gray-600 mt-1">
                      Giúp giáo viên xác định chính xác những phần kiến thức học sinh nắm chắc hoặc còn mơ hồ cần giảng lại.
                    </p>
                  </div>

                  {/* Bộ lọc Lớp & Chuyên đề */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-300">
                      <span className="text-xs font-bold text-gray-500">Lớp:</span>
                      <select
                        value={selectedClassFilter}
                        onChange={(e) => setSelectedClassFilter(e.target.value)}
                        className="bg-transparent text-xs font-bold text-[#0F2942] focus:outline-none cursor-pointer"
                      >
                        <option value="all">Tất Cả Các Lớp</option>
                        {availableClasses.map((c) => (
                          <option key={c} value={c}>Lớp {c}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-300">
                      <Filter className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-xs font-bold text-gray-500">Chuyên đề:</span>
                      <select
                        value={filterReform}
                        onChange={(e) => setFilterReform(e.target.value)}
                        className="bg-transparent text-xs font-bold text-[#0F2942] focus:outline-none cursor-pointer"
                      >
                        <option value="all">Tất cả chuyên đề</option>
                        <option value="ho-quy-ly">Hồ Quý Ly</option>
                        <option value="le-thanh-tong">Lê Thánh Tông</option>
                        <option value="minh-mang">Minh Mạng</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 4 Thẻ Phân Bổ Tỷ Lệ Nhận Thức */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-green-50/80 border border-green-200 flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-bold text-green-900 block">🟢 Đã Nắm Ý Chính</span>
                      <span className="text-xs text-green-700">Tự tin với bài học</span>
                    </div>
                    <strong className="text-xl font-montserrat font-black text-green-800">
                      {highLogs.length} HS ({highPct}%)
                    </strong>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-bold text-amber-900 block">🟡 Còn Mơ Hồ</span>
                      <span className="text-xs text-amber-700">Cần trả lời câu hỏi</span>
                    </div>
                    <strong className="text-xl font-montserrat font-black text-amber-800">
                      {medLogs.length} HS ({medPct}%)
                    </strong>
                  </div>

                  <div className="p-4 rounded-xl bg-red-50/80 border border-red-200 flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-bold text-red-900 block">🔴 Cần Giảng Lại</span>
                      <span className="text-xs text-red-700">Gặp khó tại hotspot</span>
                    </div>
                    <strong className="text-xl font-montserrat font-black text-red-800">
                      {lowLogs.length} HS ({lowPct}%)
                    </strong>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-bold text-slate-800 block">⚪ Chưa Đăng Nhập</span>
                      <span className="text-xs text-slate-600">Cần nhắc nhở</span>
                    </div>
                    <strong className="text-xl font-montserrat font-black text-slate-800">
                      {inactiveStudents.length} HS ({inactivePct}%)
                    </strong>
                  </div>
                </div>

                {/* Biểu Đồ Recharts */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
                  <h3 className="font-montserrat font-bold text-sm uppercase text-[#0F2942] tracking-wider mb-4">
                    Biểu Đồ Phân Phối Cột (Bar Chart)
                  </h3>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                        <XAxis dataKey="name" stroke="#6b7280" textAnchor="middle" />
                        <YAxis allowDecimals={false} stroke="#6b7280" />
                        <Tooltip
                          formatter={(val, name, item) => [
                            `${val} học sinh (${item.payload.percentage}%)`,
                            item.payload.label
                          ]}
                        />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Phân Tích Các Hotspot Dừng Chân Lâu Nhất */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Flame className="w-5 h-5 text-amber-600" />
                    <h3 className="font-montserrat font-bold text-sm uppercase text-[#0F2942] tracking-wider">
                      Phân Tích Các Hotspot Kiến Thức Học Sinh Dừng Lại Nhiều Nhất
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 mb-4">
                    Dữ liệu thời gian dừng chân giúp giáo viên biết học sinh gặp khó khăn hoặc hứng thú nhất ở đoạn tư liệu nào.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/60">
                      <span className="text-xs font-bold text-amber-900 block flex items-center gap-1.5">
                        <Flame className="w-4 h-4 text-amber-600" />
                        Chính sách Tiền giấy & Thông bảo hội sao
                      </span>
                      <span className="text-[11px] text-gray-600 block mt-1">
                        Chuyên đề: <strong>Hồ Quý Ly</strong>
                      </span>
                      <div className="flex items-center justify-between text-xs font-bold text-stone-800 mt-2 pt-2 border-t border-amber-200">
                        <span>Thời gian trung bình:</span>
                        <span className="text-[#8B1A1A]">03 phút 45s</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/60">
                      <span className="text-xs font-bold text-amber-900 block flex items-center gap-1.5">
                        <Flame className="w-4 h-4 text-amber-600" />
                        Quốc Tử Giám & Bia Tiến Sĩ
                      </span>
                      <span className="text-[11px] text-gray-600 block mt-1">
                        Chuyên đề: <strong>Lê Thánh Tông</strong>
                      </span>
                      <div className="flex items-center justify-between text-xs font-bold text-stone-800 mt-2 pt-2 border-t border-amber-200">
                        <span>Thời gian trung bình:</span>
                        <span className="text-[#8B1A1A]">03 phút 30s</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/60">
                      <span className="text-xs font-bold text-amber-900 block flex items-center gap-1.5">
                        <Flame className="w-4 h-4 text-amber-600" />
                        Xóa bỏ Bắc Thành & Lập 30 tỉnh
                      </span>
                      <span className="text-[11px] text-gray-600 block mt-1">
                        Chuyên đề: <strong>Minh Mạng</strong>
                      </span>
                      <div className="flex items-center justify-between text-xs font-bold text-stone-800 mt-2 pt-2 border-t border-amber-200">
                        <span>Thời gian trung bình:</span>
                        <span className="text-[#8B1A1A]">02 phút 50s</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================================
                SUB-TAB 3: DANH SÁCH NHẬT KÝ HỌC SINH CHI TIẾT
                ========================================================================= */}
            {analyticsSubTab === "students" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
                  
                  {/* Header Bảng Toolbar */}
                  <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0F2942] to-[#1e3a5f] text-white space-y-4">
                    {/* Hàng 1: Tiêu đề & Thao tác chính */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="font-montserrat font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                          <Users className="w-4 h-4 text-amber-400" />
                          <span>
                            Bảng Nhật Ký Học Sinh {selectedClassFilter === "all" ? (isTeacher && classScopeFilter === "my_classes" ? "Lớp Của Tôi" : "Toàn Trường") : formatClassName(classListToUse.find((c) => c.id === selectedClassFilter) || selectedClassFilter)}
                          </span>
                        </h2>
                        <p className="text-xs text-amber-300 mt-0.5">
                          {totalStudentsCount} học sinh • {activeStudents.length} đã vào học
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCopyAbsentStudents}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                          title="Sao chép danh sách học sinh chưa đăng nhập"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Chép DS vắng ({inactiveStudents.length})</span>
                        </button>

                        <button
                          onClick={() => handleExportExcel(selectedClassFilter)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Xuất Excel</span>
                        </button>
                      </div>
                    </div>

                    {/* Hàng 2: Thanh Công Cụ Tìm Kiếm & Các Nút Bộ Lọc & Phân Trang */}
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-3 border-t border-white/10">
                      
                      {/* Vùng trái: Ô tìm kiếm + Nút bật/tắt Bộ lọc nâng cao + Nút Reset */}
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        {/* Ô tìm kiếm học sinh */}
                        <div className="relative min-w-[220px] flex-1 max-w-sm">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                          <input
                            type="text"
                            value={rosterSearchTerm}
                            onChange={(e) => {
                              setRosterSearchTerm(e.target.value);
                              setRosterPage(1);
                            }}
                            placeholder="Tìm kiếm họ tên, mã HS, email..."
                            className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder-white/50 focus:outline-none focus:bg-white/15 focus:border-amber-400 transition"
                          />
                          {rosterSearchTerm && (
                            <button
                              onClick={() => setRosterSearchTerm("")}
                              className="absolute right-2 top-2 text-white/60 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Nút Bật/Tắt Bộ Lọc Theo Trường Dữ Liệu */}
                        <button
                          type="button"
                          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                          className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                            showAdvancedFilters || activeLmsFilterCount > 0
                              ? "bg-amber-400 text-stone-900 shadow-sm"
                              : "bg-white/10 hover:bg-white/20 text-white border border-white/20"
                          }`}
                        >
                          <Filter className="w-3.5 h-3.5" />
                          <span>Bộ Lọc Dữ Liệu</span>
                          {activeLmsFilterCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-stone-900 text-amber-300 text-[10px] font-black">
                              {activeLmsFilterCount}
                            </span>
                          )}
                          {showAdvancedFilters ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Nút Đặt Lại Khi Đang Có Bộ Lọc */}
                        {(activeLmsFilterCount > 0 || rosterSearchTerm) && (
                          <button
                            type="button"
                            onClick={handleResetLmsFilters}
                            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-red-500/80 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                            title="Xóa tất cả các bộ lọc hiện tại"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Đặt lại</span>
                          </button>
                        )}
                      </div>

                      {/* Vùng phải: Filter nhanh trạng thái + Phân trang */}
                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 text-xs">
                        {/* Quick Status Pills */}
                        <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg border border-white/15">
                          <button
                            onClick={() => {
                              setRosterStatusFilter("all");
                              setRosterPage(1);
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                              rosterStatusFilter === "all"
                                ? "bg-white text-[#0F2942]"
                                : "text-white/80 hover:bg-white/10"
                            }`}
                          >
                            Tất Cả ({reconciledStudents.length})
                          </button>

                          <button
                            onClick={() => {
                              setRosterStatusFilter("active");
                              setRosterPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                              rosterStatusFilter === "active"
                                ? "bg-emerald-500 text-white"
                                : "text-white/85 hover:bg-white/10"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span>Đã vào ({activeStudents.length})</span>
                          </button>

                          <button
                            onClick={() => {
                              setRosterStatusFilter("inactive");
                              setRosterPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                              rosterStatusFilter === "inactive"
                                ? "bg-stone-600 text-white"
                                : "text-white/85 hover:bg-white/10"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-stone-300" />
                            <span>Chưa vào ({inactiveStudents.length})</span>
                          </button>

                          <button
                            onClick={() => {
                              setRosterStatusFilter("need_help");
                              setRosterPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                              rosterStatusFilter === "need_help"
                                ? "bg-amber-500 text-stone-950"
                                : "text-white/85 hover:bg-white/10"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-red-400" />
                            <span>Cần giúp ({lowLogs.length + medLogs.length})</span>
                          </button>

                          {reconciledStudents.some((s) => s.missingRequiredSurvey) && (
                            <button
                              onClick={() => {
                                setRosterStatusFilter("missing_survey");
                                setRosterPage(1);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                                rosterStatusFilter === "missing_survey"
                                  ? "bg-red-500 text-white"
                                  : "text-amber-200 hover:bg-white/10"
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>
                                Chưa khảo sát ({reconciledStudents.filter((s) => s.missingRequiredSurvey).length})
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Phân trang */}
                        <div className="flex items-center gap-1.5 ml-auto lg:ml-0">
                          <select
                            value={rosterPerPage}
                            onChange={(e) => {
                              setRosterPerPage(e.target.value === "all" ? "all" : Number(e.target.value));
                              setRosterPage(1);
                            }}
                            className="bg-white/10 border border-white/20 rounded-md px-2 py-1 text-[11px] text-white focus:outline-none cursor-pointer"
                          >
                            <option value={15} className="text-stone-900">15 dòng</option>
                            <option value={30} className="text-stone-900">30 dòng</option>
                            <option value={50} className="text-stone-900">50 dòng</option>
                            <option value="all" className="text-stone-900">Tất cả ({totalStudentsCount})</option>
                          </select>

                          {totalPages > 1 && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setRosterPage((p) => Math.max(p - 1, 1))}
                                disabled={currentPage === 1}
                                className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white transition cursor-pointer"
                                title="Trang trước"
                              >
                                <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                              </button>
                              <span className="text-[11px] font-bold text-amber-300 px-0.5">
                                {currentPage}/{totalPages}
                              </span>
                              <button
                                onClick={() => setRosterPage((p) => Math.min(p + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="p-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white transition cursor-pointer"
                                title="Trang sau"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Panel Bộ Lọc Nâng Cao Theo Trường Dữ Liệu (Khi mở) */}
                    {showAdvancedFilters && (
                      <div className="pt-3 pb-1 border-t border-white/15 animate-fadeIn">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 bg-black/20 p-3 rounded-xl border border-white/10">
                          
                          {/* Trường 1: Lớp Học */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              1. Lớp Học
                            </label>
                            <select
                              value={selectedClassFilter}
                              onChange={(e) => {
                                setSelectedClassFilter(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">
                                🌟 Tất cả các lớp ({classListToUse.length})
                              </option>
                              {availableClasses.map((clsId) => {
                                const cObj = classListToUse.find((c) => c.id === clsId);
                                return (
                                  <option key={clsId} value={clsId} className="text-stone-900">
                                    🏫 {formatClassName(cObj || clsId)}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {/* Trường 2: Giáo Viên Phụ Trách (Dành cho Admin hoặc nếu có nhiều GV) */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              2. Giáo Viên Phụ Trách
                            </label>
                            <select
                              value={filterTeacher}
                              onChange={(e) => {
                                setFilterTeacher(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">
                                👨‍🏫 Tất cả giáo viên
                              </option>
                              {availableTeachers.map((tName) => (
                                <option key={tName} value={tName} className="text-stone-900">
                                  {tName}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Trường 3: Trạng Thái Vào Học */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              3. Trạng Thái Vào Học
                            </label>
                            <select
                              value={rosterStatusFilter}
                              onChange={(e) => {
                                setRosterStatusFilter(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">Tất cả trạng thái</option>
                              <option value="active" className="text-stone-900">🟢 Đã đăng nhập vào học</option>
                              <option value="inactive" className="text-stone-900">⚪ Chưa đăng nhập (Vắng)</option>
                              <option value="need_help" className="text-stone-900">🔴 Cần hỗ trợ (Mơ hồ/Khó hiểu)</option>
                            </select>
                          </div>

                          {/* Trường 4: Mức Độ Tiếp Thu */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              4. Mức Độ Tiếp Thu
                            </label>
                            <select
                              value={filterConfidence}
                              onChange={(e) => {
                                setFilterConfidence(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">Tất cả mức độ</option>
                              <option value="high" className="text-stone-900">🟢 Đã nắm vững ý chính</option>
                              <option value="medium" className="text-stone-900">🟡 Còn mơ hồ</option>
                              <option value="low" className="text-stone-900">🔴 Cần giảng lại</option>
                            </select>
                          </div>

                          {/* Trường 5: Chuyên Đề Bài Học */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              5. Chuyên Đề Bài Học
                            </label>
                            <select
                              value={filterReform}
                              onChange={(e) => {
                                setFilterReform(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">Tất cả chuyên đề</option>
                              <option value="ho-quy-ly" className="text-stone-900">Hồ Quý Ly</option>
                              <option value="le-thanh-tong" className="text-stone-900">Lê Thánh Tông</option>
                              <option value="minh-mang" className="text-stone-900">Minh Mạng</option>
                            </select>
                          </div>

                          {/* Trường 6: Câu Hỏi Thắc Mắc */}
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                              6. Câu Hỏi / Thắc Mắc
                            </label>
                            <select
                              value={filterHasQuestion}
                              onChange={(e) => {
                                setFilterHasQuestion(e.target.value);
                                setRosterPage(1);
                              }}
                              className="w-full bg-white/15 border border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:bg-white/20 cursor-pointer"
                            >
                              <option value="all" className="text-stone-900">Tất cả</option>
                              <option value="yes" className="text-stone-900">❓ Có đặt câu hỏi</option>
                              <option value="replied" className="text-stone-900">✓ Đã được giáo viên phản hồi</option>
                              <option value="no" className="text-stone-900">Chưa đặt câu hỏi</option>
                            </select>
                          </div>
                        </div>

                        {/* Dải Chip Hiển Thị Các Bộ Lọc Đang Bật */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2">
                          <span className="text-[10px] font-semibold text-white/70">Bộ lọc đang bật:</span>
                          {selectedClassFilter !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              Lớp: {formatClassName(classListToUse.find((c) => c.id === selectedClassFilter) || selectedClassFilter)}
                              <button onClick={() => setSelectedClassFilter("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          {filterTeacher !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              GV: {filterTeacher}
                              <button onClick={() => setFilterTeacher("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          {rosterStatusFilter !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              Trạng thái: {rosterStatusFilter === "active" ? "Đã vào" : rosterStatusFilter === "inactive" ? "Chưa vào" : "Cần giúp"}
                              <button onClick={() => setRosterStatusFilter("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          {filterConfidence !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              Tiếp thu: {filterConfidence === "high" ? "Ý chính" : filterConfidence === "medium" ? "Mơ hồ" : "Giảng lại"}
                              <button onClick={() => setFilterConfidence("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          {filterReform !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              Chuyên đề: {filterReform}
                              <button onClick={() => setFilterReform("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          {filterHasQuestion !== "all" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold">
                              Câu hỏi: {filterHasQuestion === "yes" ? "Có câu hỏi" : filterHasQuestion === "replied" ? "Đã phản hồi" : "Chưa hỏi"}
                              <button onClick={() => setFilterHasQuestion("all")} className="hover:text-red-700">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                          <button
                            onClick={handleResetLmsFilters}
                            className="text-[10px] font-bold text-amber-300 underline hover:text-white ml-1 cursor-pointer"
                          >
                            Xóa tất cả
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {studentEditToast && (
                    <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{studentEditToast}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setStudentEditToast(null)}
                        className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                {/* Header Bảng Nhật Ký Học Sinh (Tinh gọn, 7 cột vừa khít màn hình) */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-stone-100 text-[#0F2942] text-xs font-bold uppercase tracking-wide border-b border-stone-200">
                          <th className="py-3 px-2.5 w-11 text-center">STT</th>
                          <th className="py-3 px-3 min-w-[190px]">Học Sinh</th>
                          <th className="py-3 px-2 w-16 text-center">Lớp</th>
                          <th className="py-3 px-3 min-w-[155px]">Tiến Trình</th>
                          <th className="py-3 px-3 min-w-[175px]">Tiếp Thu & Điểm Dừng</th>
                          <th className="py-3 px-3 min-w-[165px]">Thắc Mắc</th>
                          <th className="py-3 px-2.5 w-24 text-center">Thao Tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 text-sm">
                        {paginatedStudents.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-12 text-center text-gray-500">
                              {classListToUse.length === 0 ? (
                                <div className="max-w-md mx-auto space-y-3">
                                  <Users className="w-10 h-10 text-stone-400 mx-auto" />
                                  <p className="text-sm font-bold text-[#0F2942]">
                                    Chưa có danh sách lớp học hoặc học sinh nào trong hệ thống
                                  </p>
                                  <p className="text-xs text-stone-500">
                                    Thầy cô vui lòng tạo lớp học mới và dán danh sách học sinh (Roster) để bắt đầu theo dõi tiến độ nộp bài và hotspot.
                                  </p>
                                  <button
                                    onClick={() => setAnalyticsSubTab("classes")}
                                    className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                                  >
                                    + Chuyển Sang Quản Trị Lớp Học & Roster
                                  </button>
                                </div>
                              ) : (
                                <div className="max-w-md mx-auto space-y-2">
                                  <AlertCircle className="w-8 h-8 text-gray-400 mx-auto" />
                                  <p className="text-sm font-semibold text-stone-800">
                                    Không tìm thấy học sinh nào phù hợp với bộ lọc!
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    Hãy thử xóa từ khóa tìm kiếm hoặc bấm đặt lại các trường bộ lọc.
                                  </p>
                                  <button
                                    onClick={handleResetLmsFilters}
                                    className="mt-2 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold transition cursor-pointer"
                                  >
                                    Đặt Lại Tất Cả Bộ Lọc
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ) : (
                          paginatedStudents.map((s, index) => {
                            const globalIndex =
                              rosterPerPage === "all"
                                ? index + 1
                                : (currentPage - 1) * effectivePerPage + index + 1;
                            const log = s.matchedLog;
                            const mainHotspot = s.mainHotspot;
                            const hasRealQuestion =
                              s.isLoggedIn &&
                              s.question &&
                              s.question !== "--" &&
                              s.question !== "Chưa đặt câu hỏi" &&
                              !isSystemActivityMessage(s.question);

                            const initials = s.studentName
                              .replace(/[–—-]+/g, " ")
                              .trim()
                              .split(/\s+/)
                              .filter(Boolean)
                              .slice(-2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase();
                            const showCustomEmail = s.email && !String(s.email).endsWith("@student.edu.vn");

                            return (
                              <tr
                                key={s.id || `student-${globalIndex}`}
                                className={`transition hover:bg-amber-50/40 ${
                                  !s.isLoggedIn ? "bg-stone-50/50" : ""
                                }`}
                              >
                                {/* STT */}
                                <td className="py-3 px-2.5 text-xs font-bold text-gray-400 text-center">
                                  {globalIndex}
                                </td>

                                {/* Học Sinh */}
                                <td className="py-3 px-3 font-semibold text-[#0F2942]">
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0 border ${
                                        s.isLoggedIn
                                          ? "bg-blue-100 text-blue-900 border-blue-300"
                                          : "bg-stone-200 text-stone-600 border-stone-300"
                                      }`}
                                    >
                                      {initials || "HS"}
                                    </div>
                                    <div className="min-w-0">
                                      <span className="block font-bold text-sm text-[#0F2942] leading-snug truncate">
                                        {s.studentName}
                                      </span>
                                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-gray-500 mt-0.5">
                                        <span className="font-mono">{s.id}</span>
                                        {showCustomEmail && (
                                          <span className="truncate max-w-[160px] text-sky-700" title={s.email}>
                                            • {s.email}
                                          </span>
                                        )}
                                        {s.matchedRoster && (
                                          <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Khớp DS
                                          </span>
                                        )}
                                        {s.selfRegistered && !s.matchedRoster && (
                                          <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                            Tự ĐK
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Lớp */}
                                <td className="py-3 px-2 text-center">
                                  <span className="inline-block px-2 py-0.5 rounded-md font-mono font-bold text-xs bg-stone-100 border border-stone-300 text-stone-800 whitespace-nowrap">
                                    {s.className}
                                  </span>
                                </td>

                                {/* Tiến Trình */}
                                <td className="py-3 px-3">
                                  {s.isLoggedIn ? (
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {s.missingRequiredSurvey ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">
                                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                                            <span>Chưa làm khảo sát</span>
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                            <span>{s.hasSubmittedSurvey ? "Đã khảo sát" : "Đã vào"}</span>
                                          </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-[11px] text-stone-600 whitespace-nowrap">
                                          <Clock className="w-3 h-3 text-stone-400" />
                                          <span>{s.timeSpent}</span>
                                        </span>
                                      </div>
                                      <span className="block text-xs font-bold text-[#8B1A1A] truncate max-w-[180px]" title={s.activityNote || s.reformTitle}>
                                        {s.reformTitle}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-500 border border-stone-200 whitespace-nowrap">
                                      <Clock className="w-3 h-3 text-stone-400" />
                                      <span>Chưa vào</span>
                                    </span>
                                  )}
                                </td>

                                {/* Tiếp Thu & Điểm Dừng */}
                                <td className="py-3 px-3">
                                  {s.isLoggedIn ? (
                                    <div className="space-y-1">
                                      <span
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${
                                          s.confidence === "low"
                                            ? "bg-red-100 text-red-800 border border-red-200"
                                            : s.confidence === "medium"
                                            ? "bg-amber-100 text-amber-800 border border-amber-200"
                                            : "bg-green-100 text-green-800 border border-green-200"
                                        }`}
                                      >
                                        {s.status}
                                      </span>
                                      {mainHotspot && (
                                        <span className="flex items-center gap-1 text-[11px] text-amber-900 max-w-[185px]" title={`${mainHotspot.section} (${mainHotspot.timeSpent})`}>
                                          <Flame className="w-3 h-3 text-amber-600 shrink-0" />
                                          <span className="truncate">{mainHotspot.section}</span>
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400">--</span>
                                  )}
                                </td>

                                {/* Thắc Mắc */}
                                <td className="py-3 px-3 text-gray-800">
                                  {hasRealQuestion ? (
                                    <div className="space-y-1">
                                      <p className="bg-stone-50 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs leading-snug italic line-clamp-2" title={s.question}>
                                        "{s.question}"
                                      </p>
                                      {s.teacherReply ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                          <CheckCircle2 className="w-3 h-3" />
                                          <span>Đã đáp</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                                          <MessageSquare className="w-3 h-3" />
                                          <span>Chờ đáp</span>
                                        </span>
                                      )}
                                    </div>
                                  ) : s.isLoggedIn ? (
                                    <span className="text-xs text-gray-400">--</span>
                                  ) : (
                                    <span className="text-xs text-gray-400">--</span>
                                  )}
                                </td>

                                {/* Thao Tác (Gọn bằng Icon, luôn hiển thị đủ) */}
                                <td className="py-3 px-2.5 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    {s.isLoggedIn && log ? (
                                      <button
                                        onClick={() => {
                                          setSelectedStudentForHotspot(log);
                                          setTeacherReplyText(log.teacherReply || "");
                                        }}
                                        className="p-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white shadow-xs transition cursor-pointer"
                                        title="Xem chi tiết tiến trình, hotspot và câu hỏi"
                                        aria-label="Chi tiết học sinh"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => {
                                          const msg = `Nhắc nhở: Học sinh ${s.studentName} (${s.className}) chưa đăng nhập vào học chuyên đề Lịch sử. Vui lòng hoàn thành trước buổi học tới!`;
                                          if (navigator?.clipboard?.writeText) {
                                            navigator.clipboard.writeText(msg);
                                          }
                                          setCopyAbsentToast(`Đã sao chép lời nhắc nhở cho học sinh ${s.studentName}!`);
                                          setTimeout(() => setCopyAbsentToast(null), 3000);
                                        }}
                                        className="p-2 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 transition cursor-pointer"
                                        title="Sao chép tin nhắn nhắc nhở học sinh này"
                                        aria-label="Nhắc nhở học sinh"
                                      >
                                        <Bell className="w-4 h-4" />
                                      </button>
                                    )}

                                    {(isAdmin || isTeacher) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingStudentInfo({
                                            oldClassId: s.className,
                                            studentId: s.id,
                                            oldName: s.studentName,
                                            oldEmail: s.email,
                                            matchedUserId: s.matchedUser?.id || null,
                                            name: s.studentName,
                                            studentCode: s.id,
                                            email: s.email,
                                            className: s.className,
                                            customClassName: ""
                                          })
                                        }
                                        className="p-2 rounded-lg border border-stone-300 bg-white hover:bg-amber-50 hover:border-amber-400 text-[#0F2942] hover:text-[#8B1A1A] transition cursor-pointer"
                                        title="Sửa thông tin / Xếp lớp"
                                        aria-label={`Sửa thông tin ${s.studentName}`}
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer Bảng: Thông tin phân trang & Chuyển trang */}
                  <div className="p-4 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
                    <div>
                      Hiển thị{" "}
                      <strong>
                        {totalStudentsCount > 0 ? (currentPage - 1) * effectivePerPage + 1 : 0}
                      </strong>{" "}
                      -{" "}
                      <strong>
                        {Math.min(currentPage * effectivePerPage, totalStudentsCount)}
                      </strong>{" "}
                      trên tổng số <strong>{totalStudentsCount}</strong> học sinh
                      {selectedClassFilter !== "all" && ` • Lớp ${selectedClassFilter}`}
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setRosterPage((p) => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 disabled:opacity-40 font-bold transition cursor-pointer"
                        >
                          Trang Trước
                        </button>
                        <span className="font-bold text-[#0F2942] px-2">
                          Trang {currentPage} / {totalPages}
                        </span>
                        <button
                          onClick={() => setRosterPage((p) => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 disabled:opacity-40 font-bold transition cursor-pointer"
                        >
                          Trang Sau
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================================
                SUB-TAB 4: QUẢN LÝ LỚP HỌC & ROSTER 50+ HỌC SINH
                ========================================================================= */}
            {analyticsSubTab === "classes" && (
              <div className="space-y-6 animate-fadeIn">
                {/* Header Quản Lý Lớp & Roster (Tinh gọn) */}
                <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-montserrat font-black text-lg sm:text-xl text-[#0F2942] uppercase">
                      Quản Trị Lớp Học & Tải Lên Roster Học Sinh
                    </h2>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {isTeacher
                        ? "Quản lý lớp phụ trách, tải danh sách học sinh (50+ em) và điều chỉnh xếp lớp."
                        : "Quản trị toàn bộ lớp học, phân công giáo viên và điều chỉnh sĩ số học sinh."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setShowClassManageModal(true)}
                      className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm Lớp Mới</span>
                    </button>
                  </div>
                </div>

                {/* Thanh Lọc Bộ Dữ Liệu Lớp Học (Filter Toolbar) */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 space-y-3">
                  <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    
                    {/* Pills Chọn Phạm Vi: Lớp Của Tôi vs Toàn Trường */}
                    <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200 self-start">
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() => setClassScopeFilter("my_classes")}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            classScopeFilter === "my_classes"
                              ? "bg-purple-700 text-white shadow-xs"
                              : "text-stone-600 hover:text-stone-900"
                          }`}
                        >
                          👤 Lớp Của Tôi ({myClasses.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setClassScopeFilter("all")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          classScopeFilter === "all"
                            ? "bg-[#0F2942] text-white shadow-xs"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        🏫 Toàn Trường ({classListToUse.length})
                      </button>
                    </div>

                    {/* Vùng Lọc Chi Tiết & Ô Tìm Kiếm */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Lọc theo Khối */}
                      <select
                        value={classGradeFilter}
                        onChange={(e) => setClassGradeFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-semibold bg-stone-50 focus:outline-none focus:border-purple-600 cursor-pointer"
                      >
                        <option value="all">Tất Cả Khối</option>
                        <option value="10">Khối 10</option>
                        <option value="11">Khối 11</option>
                        <option value="12">Khối 12</option>
                      </select>

                      {/* Lọc theo Giáo Viên (Dành cho Admin hoặc nếu có nhiều GV) */}
                      {isAdmin && (
                        <select
                          value={classTeacherFilter}
                          onChange={(e) => setClassTeacherFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-semibold bg-stone-50 focus:outline-none focus:border-purple-600 cursor-pointer"
                        >
                          <option value="all">Tất cả giáo viên</option>
                          {availableTeachers.map((tName) => (
                            <option key={tName} value={tName}>
                              GV: {tName}
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Lọc theo Tình trạng sĩ số */}
                      <select
                        value={classStatusFilter}
                        onChange={(e) => setClassStatusFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-semibold bg-stone-50 focus:outline-none focus:border-purple-600 cursor-pointer"
                      >
                        <option value="all">Tất cả tình trạng</option>
                        <option value="has_students">Đã có học sinh</option>
                        <option value="empty">Chưa có danh sách</option>
                      </select>

                      {/* Ô tìm kiếm tên / mã lớp */}
                      <div className="relative min-w-[160px]">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-400" />
                        <input
                          type="text"
                          value={classSearchTerm}
                          onChange={(e) => setClassSearchTerm(e.target.value)}
                          placeholder="Tìm tên / mã lớp..."
                          className="w-full pl-7 pr-6 py-1.5 rounded-xl border border-stone-300 text-xs bg-white focus:outline-none focus:border-purple-600"
                        />
                        {classSearchTerm && (
                          <button
                            onClick={() => setClassSearchTerm("")}
                            className="absolute right-2 top-2 text-stone-400 hover:text-stone-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Nút đặt lại bộ lọc lớp */}
                      {activeClassFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetClassFilters}
                          className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          title="Đặt lại bộ lọc lớp"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Đặt lại ({activeClassFilterCount})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh Sách Các Lớp Học Sau Lọc */}
                {filteredClasses.length === 0 ? (
                  <div className="bg-white p-12 rounded-2xl shadow-sm border border-dashed border-stone-300 text-center space-y-3">
                    <Users className="w-12 h-12 text-stone-400 mx-auto" />
                    <h3 className="font-montserrat font-bold text-base text-[#0F2942]">
                      {classListToUse.length === 0
                        ? "Hệ thống chưa có lớp học nào"
                        : "Không tìm thấy lớp học phù hợp với bộ lọc"}
                    </h3>
                    <p className="text-xs text-stone-500 max-w-md mx-auto">
                      {classListToUse.length === 0
                        ? isTeacher
                          ? "Thầy cô hãy bấm nút '+ Thêm Lớp Mới' ở trên để khởi tạo lớp học do mình phụ trách và dán danh sách học sinh."
                          : "Hiện chưa có lớp học nào được tạo. Quản trị viên hoặc giáo viên có thể tạo lớp mới và nạp dữ liệu học sinh."
                        : "Hãy thử thay đổi điều kiện lọc hoặc bấm Đặt lại để xem toàn bộ danh sách lớp."}
                    </p>
                    {classListToUse.length === 0 ? (
                      <button
                        onClick={() => setShowClassManageModal(true)}
                        className="px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tạo Lớp Học Đầu Tiên</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleResetClassFilters}
                        className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                      >
                        Đặt Lại Bộ Lọc Lớp
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {filteredClasses.map((cls) => {
                      const enrolledCount = cls.students?.length || 0;
                      const activeCount = studentLogs.filter((l) => l.className === cls.id).length;
                      const pct = enrolledCount > 0 ? Math.round((activeCount / enrolledCount) * 100) : 0;
                      const manageable = canManageClass(cls);
                      const myClass = isMyClass(cls);

                      return (
                        <div
                          key={cls.id}
                          className={`bg-white p-5 rounded-2xl shadow-sm border transition flex flex-col justify-between gap-4 ${
                            myClass
                              ? "border-purple-200 hover:border-purple-400"
                              : "border-stone-200 hover:border-stone-300"
                          }`}
                        >
                          <div>
                            {/* Badges Hàng 1 */}
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-xs font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 font-mono">
                                MÃ: {cls.id}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-gray-500">
                                  Khối {cls.grade || "11"}
                                </span>
                                {myClass ? (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    Lớp của bạn
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                                    GV khác
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Tên hiển thị lớp (không bao giờ lặp Lớp Lớp) */}
                            <h3 className="font-montserrat font-bold text-lg text-[#0F2942]">
                              {formatClassName(cls)}
                            </h3>

                            {/* GVCN */}
                            <p className="text-xs text-stone-600 mt-0.5">
                              GVCN: <strong>{cls.teacherName || "Chưa phân công"}</strong>
                            </p>

                            {/* Chỉ số Sĩ số & Đã vào */}
                            <div className="mt-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs flex items-center justify-between">
                              <span className="text-gray-600">Sĩ số danh sách:</span>
                              <strong className="text-stone-900">{enrolledCount} học sinh</strong>
                            </div>
                            <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between text-emerald-800">
                              <span>Đã đăng nhập học:</span>
                              <strong className="font-bold">
                                {activeCount} em ({pct}%)
                              </strong>
                            </div>
                          </div>

                          {/* Hành Động: Xem HS, Tải Roster, Chỉnh Sửa, Xóa */}
                          <div className="flex items-center gap-1.5 pt-3 border-t border-stone-100">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedClassFilter(cls.id);
                                setAnalyticsSubTab("students");
                              }}
                              className="py-1.5 px-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#0F2942] text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title="Xem & chỉnh sửa danh sách học sinh lớp này"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Xem HS</span>
                            </button>

                            {manageable ? (
                              <button
                                onClick={() => {
                                  setRosterUploadTargetClass(cls.id);
                                  setShowRosterUploadModal(true);
                                }}
                                className="flex-1 py-1.5 px-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition cursor-pointer"
                                title="Tải lên danh sách học sinh (50+ HS)"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Tải Roster</span>
                              </button>
                            ) : (
                              <span
                                className="flex-1 py-1.5 px-2 rounded-lg bg-stone-100 text-stone-400 text-center text-xs font-semibold select-none"
                                title="Chỉ giáo viên phụ trách hoặc Admin mới có quyền cập nhật danh sách"
                              >
                                Chỉ xem
                              </span>
                            )}

                            {manageable && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingClass(cls)}
                                  className="p-1.5 rounded-lg border border-stone-200 hover:border-purple-300 hover:bg-purple-50 text-stone-600 hover:text-purple-700 transition cursor-pointer"
                                  title="Chỉnh sửa thông tin lớp"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteClass(cls.id)}
                                  className="p-1.5 rounded-lg border border-stone-200 hover:border-red-300 hover:bg-red-50 text-stone-600 hover:text-red-700 transition cursor-pointer"
                                  title={`Xóa lớp ${formatClassName(cls)}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================================
            TAB 3: QUẢN LÝ GIÁO VIÊN & HỌC SINH (ADMIN & TEACHER USER MANAGEMENT)
            ============================================================================ */}
        {activeTab === "users" && (
          <div key="tab-users" className="space-y-6 animate-page-enter">
            
            {/* Header User Management */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-purple-800 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
                  Trung Tâm Phân Quyền & Quản Trị Tài Khoản
                </span>
                <h1 className="font-montserrat font-black text-2xl text-[#0F2942] uppercase mt-2">
                  Quản Trị Giáo Viên & Học Sinh
                </h1>
                <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                  Theo dõi danh sách người dùng, phê duyệt hồ sơ giáo viên mới đăng ký, cấp tài khoản cho học sinh và phân quyền linh hoạt (Admin, Giáo viên, Học sinh).
                </p>
              </div>

              <div className="flex items-center gap-2 self-end md:self-auto">
                {currentUser && currentUser.role !== "admin" && (
                  <button
                    onClick={() => {
                      promoteUserToAdmin(currentUser.id);
                      setActionToast("⭐ Chúc mừng! Tài khoản của bạn đã được nâng cấp thành Quản Trị Viên (Admin) toàn quyền!");
                      setTimeout(() => setActionToast(null), 4000);
                    }}
                    className="px-4 py-2.5 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white text-xs font-black rounded-xl flex items-center gap-2 shadow-lg transition cursor-pointer"
                    title="Nâng cấp tài khoản đang đăng nhập thành Quản trị viên"
                  >
                    <Shield className="w-4 h-4 text-amber-300" />
                    <span>👑 Nâng Cấp Tôi Lên Admin</span>
                  </button>
                )}
                <button
                  onClick={() => setUsersSubTab("create")}
                  className="px-4 py-2.5 bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ Cấp Tài Khoản Mới</span>
                </button>
              </div>
            </div>

            {/* Thanh Sub-tab Navigation Tab 3 */}
            <div className="bg-white p-2 rounded-2xl shadow-sm border border-stone-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setUsersSubTab("all")}
                  className={`px-4 py-2.5 rounded-xl font-montserrat text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                    usersSubTab === "all"
                      ? "bg-purple-900 text-white shadow-md ring-2 ring-purple-900/30"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <Users className="w-4 h-4 text-purple-400" />
                  <span>1. Danh Sách Tài Khoản</span>
                  <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-stone-100 text-stone-800 border border-stone-200">
                    {users.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setUsersSubTab("pending")}
                  className={`px-4 py-2.5 rounded-xl font-montserrat text-xs font-bold flex items-center gap-2 transition cursor-pointer relative ${
                    usersSubTab === "pending"
                      ? "bg-amber-600 text-white shadow-md ring-2 ring-amber-500/30"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>2. Duyệt Giáo Viên Mới</span>
                  {pendingTeachers.length > 0 ? (
                    <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-stone-950 animate-pulse">
                      {pendingTeachers.length} chờ duyệt
                    </span>
                  ) : (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600">
                      0
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setUsersSubTab("create")}
                  className={`px-4 py-2.5 rounded-xl font-montserrat text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                    usersSubTab === "create"
                      ? "bg-emerald-700 text-white shadow-md ring-2 ring-emerald-600/30"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <UserPlus className="w-4 h-4 text-emerald-500" />
                  <span>3. Cấp Tài Khoản Mới</span>
                </button>
              </div>

              <div className="text-xs text-gray-500 px-3 py-1 font-medium hidden lg:block">
                Tài khoản đăng nhập hiện tại: <strong className="text-stone-900">{currentUser?.name || "Người dùng"}</strong> ({currentUser?.role === "admin" ? "🛡️ Quản trị viên" : "📖 Giáo viên"})
              </div>
            </div>

            {/* ================= SUB-TAB 1: DANH SÁCH TẤT CẢ TÀI KHOẢN ================= */}
            {usersSubTab === "all" && (
              <div className="space-y-6">
                {/* Banner nhắc nhở nếu có giáo viên đang chờ duyệt */}
                {pendingTeachers.length > 0 && (
                  <div className="p-4 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border-2 border-amber-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-center font-black shrink-0 shadow-xs">
                        <AlertCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-[#0F2942]">
                          Có {pendingTeachers.length} hồ sơ giáo viên đăng ký mới đang chờ Quản Trị Viên phê duyệt
                        </h4>
                        <p className="text-[11px] text-stone-600 mt-0.5">
                          Tài khoản chỉ có thể đăng nhập sau khi Admin xác nhận.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUsersSubTab("pending")}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black flex items-center gap-1.5 shadow-sm transition shrink-0 cursor-pointer"
                    >
                      <span>Xem & Phê Duyệt Ngay</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* 4 Thẻ Thống kê Tài khoản */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <span className="text-xs font-bold text-gray-500 uppercase block">Tổng Tài Khoản</span>
                    <span className="text-2xl font-montserrat font-black text-[#0F2942]">{users.length}</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <span className="text-xs font-bold text-purple-700 uppercase block">Quản Trị Viên</span>
                    <span className="text-2xl font-montserrat font-black text-purple-900">
                      {users.filter((u) => u.role === "admin").length}
                    </span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <span className="text-xs font-bold text-[#8B1A1A] uppercase block">Giáo Viên (Đã Duyệt)</span>
                    <span className="text-2xl font-montserrat font-black text-[#8B1A1A]">
                      {users.filter((u) => u.role === "teacher" && u.status === "active").length}
                    </span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <span className="text-xs font-bold text-emerald-700 uppercase block">Học Sinh</span>
                    <span className="text-2xl font-montserrat font-black text-emerald-800">
                      {users.filter((u) => u.role === "student").length}
                    </span>
                  </div>
                </div>

                {/* Bộ lọc & Tìm kiếm Users */}
                <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên, email, lớp..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-purple-800"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="text-xs font-bold text-gray-600">Lọc vai trò:</span>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold text-gray-800 bg-stone-50 focus:outline-none cursor-pointer"
                    >
                      <option value="all">Tất cả ({users.length})</option>
                      {pendingTeachers.length > 0 && (
                        <option value="pending" className="text-amber-700 font-bold">
                          🟡 Giáo viên chờ duyệt ({pendingTeachers.length})
                        </option>
                      )}
                      <option value="admin">Quản trị viên (Admin)</option>
                      <option value="teacher">Giáo viên ({users.filter((u) => u.role === "teacher").length})</option>
                      <option value="student">Học sinh ({users.filter((u) => u.role === "student").length})</option>
                    </select>
                  </div>
                </div>

                {/* Bảng Danh sách Tài khoản */}
                <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-stone-100 text-[#0F2942] text-xs font-bold uppercase border-b border-stone-200">
                          <th className="py-3.5 px-4">Tài Khoản / Họ Tên</th>
                          <th className="py-3.5 px-4">Email & Tên Đăng Nhập</th>
                          <th className="py-3.5 px-4">Vai Trò (Phân Quyền)</th>
                          <th className="py-3.5 px-4">Lớp / Bộ Môn</th>
                          <th className="py-3.5 px-4">Trạng Thái</th>
                          <th className="py-3.5 px-4 text-center">Thao Tác Admin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 text-xs">
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-purple-50/30 transition">
                            {/* Avatar & Tên */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`}
                                  alt={u.name}
                                  className="w-8 h-8 rounded-full border border-stone-300 bg-stone-100"
                                />
                                <div>
                                  <strong className="text-[#0F2942] text-sm block">{u.name}</strong>
                                  <span className="text-[11px] text-gray-500">Mã: {u.id}</span>
                                </div>
                              </div>
                            </td>

                            {/* Email & Username */}
                            <td className="py-3.5 px-4 font-mono">
                              <span className="block text-gray-800 font-semibold">{String(u.email || "").replace(/(@[^@]+)@student\.edu\.vn$/i, "$1")}</span>
                              <span className="text-gray-500">@{u.username}</span>
                            </td>

                            {/* Vai trò (Phân quyền linh hoạt) */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={u.role || "student"}
                                  onChange={(e) => {
                                    const newRole = e.target.value;
                                    const res = changeUserRole(u.id, newRole);
                                    if (res?.success === false) {
                                      alert(res.message);
                                    } else {
                                      const label = newRole === "admin" ? "Quản Trị Viên (Admin)" : newRole === "teacher" ? "Giáo Viên" : "Học Sinh";
                                      setActionToast(`✓ Đã cập nhật vai trò của ${u.name} thành: ${label}`);
                                      setTimeout(() => setActionToast(null), 3500);
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer shadow-xs focus:outline-none ${
                                    u.role === "admin"
                                      ? "bg-purple-100 text-purple-900 border-purple-300 ring-1 ring-purple-300"
                                      : u.role === "teacher"
                                      ? "bg-amber-100 text-[#8B1A1A] border-amber-300"
                                      : "bg-emerald-50 text-emerald-800 border-emerald-300"
                                  }`}
                                  title="Bấm để chọn vai trò và đồng bộ trực tiếp lên Supabase"
                                >
                                  <option value="admin">🛡️ Quản Trị Viên (Admin)</option>
                                  <option value="teacher">📖 Giáo Viên</option>
                                  <option value="student">🎓 Học Sinh</option>
                                </select>
                              </div>
                            </td>

                            {/* Lớp / Bộ môn */}
                            <td className="py-3.5 px-4 font-medium text-gray-700">
                              {u.className || u.subject || "Khối 11"}
                            </td>

                            {/* Trạng thái */}
                            <td className="py-3.5 px-4">
                              {u.status === "pending_approval" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                                  <AlertCircle className="w-3 h-3 text-amber-600 animate-pulse" />
                                  <span>Chờ Admin Duyệt</span>
                                </span>
                              ) : u.status === "rejected" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-300">
                                  <X className="w-3 h-3 text-stone-500" />
                                  <span>Bị từ chối</span>
                                </span>
                              ) : (
                                <button
                                  onClick={() => toggleUserStatus(u.id)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                                    u.status === "active"
                                      ? "bg-green-100 text-green-800 hover:bg-green-200"
                                      : "bg-red-100 text-red-800 hover:bg-red-200"
                                  }`}
                                  title={u.role === "admin" ? "Tài khoản Quản trị viên" : "Bấm để đổi trạng thái khóa/mở"}
                                >
                                  {u.status === "active" ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Hoạt động</span>
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="w-3 h-3" />
                                      <span>Đã khóa</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </td>

                            {/* Thao tác */}
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {/* Phê duyệt nhanh cho giáo viên chờ duyệt */}
                                {u.status === "pending_approval" && (
                                  <>
                                    <button
                                      onClick={() => handleApproveTeacher(u.id, u.name)}
                                      className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1 shadow-xs cursor-pointer transition"
                                      title="Phê duyệt giáo viên này"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Duyệt</span>
                                    </button>
                                    <button
                                      onClick={() => handleRejectTeacher(u.id, u.name)}
                                      className="p-1 rounded-md hover:bg-red-100 text-red-600 cursor-pointer transition"
                                      title="Từ chối giáo viên này"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}

                                {/* Duyệt lại nếu trước đó bị từ chối */}
                                {u.status === "rejected" && (
                                  <button
                                    onClick={() => handleApproveTeacher(u.id, u.name)}
                                    className="px-2 py-1 rounded-md bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] cursor-pointer transition"
                                    title="Xét duyệt lại giáo viên"
                                  >
                                    Duyệt lại
                                  </button>
                                )}

                                {/* Thăng cấp lên Admin nhanh */}
                                {u.role !== "admin" && (
                                  <button
                                    onClick={() => {
                                      if (confirm(`Bạn có chắc chắn muốn thăng cấp ${u.name} (@${u.username}) lên Quản Trị Viên (Admin) không?`)) {
                                        const res = promoteUserToAdmin(u.id);
                                        if (res.success) {
                                          setActionToast(`⭐ Đã thăng cấp ${u.name} thành Quản Trị Viên (Admin)!`);
                                          setTimeout(() => setActionToast(null), 3500);
                                        }
                                      }
                                    }}
                                    className="p-1.5 rounded hover:bg-purple-100 text-purple-700 cursor-pointer transition"
                                    title="Thăng cấp tài khoản này lên Quản Trị Viên (Admin)"
                                  >
                                    <Shield className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Đặt lại mật khẩu */}
                                <button
                                  onClick={() => {
                                    const newP = prompt(`Nhập mật khẩu mới cho ${u.name}:`, "123");
                                    if (newP) {
                                      resetUserPassword(u.id, newP);
                                      alert(`Đã đặt lại mật khẩu của ${u.name} thành: ${newP}`);
                                    }
                                  }}
                                  className="p-1.5 rounded hover:bg-amber-100 text-amber-700 cursor-pointer"
                                  title="Đặt lại mật khẩu"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>

                                {/* Xóa User */}
                                <button
                                  onClick={() => {
                                    if (confirm(`Bạn có chắc chắn muốn xóa tài khoản của ${u.name} (@${u.username}) không?`)) {
                                      const res = deleteUser(u.id);
                                      if (!res.success) alert(res.message);
                                    }
                                  }}
                                  className="p-1.5 rounded hover:bg-red-100 text-red-600 cursor-pointer"
                                  title="Xóa tài khoản"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ================= SUB-TAB 2: DUYỆT GIÁO VIÊN MỚI ================= */}
            {usersSubTab === "pending" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-black shrink-0">
                      <Clock className="w-6 h-6 text-amber-700" />
                    </div>
                    <div>
                      <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                        Danh Sách Giáo Viên Đang Chờ Phê Duyệt ({pendingTeachers.length})
                      </h2>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Theo quy định kiểm soát bảo mật, giáo viên đăng ký tài khoản chỉ được cấp quyền đăng nhập sau khi Admin phê duyệt.
                      </p>
                    </div>
                  </div>

                  {pendingTeachers.length > 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-stone-950 animate-pulse shadow-xs">
                      {pendingTeachers.length} hồ sơ mới
                    </span>
                  )}
                </div>

                {pendingTeachers.length === 0 ? (
                  <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-sm space-y-3">
                    <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl shadow-xs">
                      ✓
                    </div>
                    <h3 className="font-montserrat font-bold text-lg text-[#0F2942]">
                      Không có giáo viên nào đang chờ phê duyệt
                    </h3>
                    <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
                      Tất cả giáo viên đăng ký đã được Quản trị viên phê duyệt hoặc kích hoạt tài khoản. Khi có thầy cô mới đăng ký tài khoản, danh sách sẽ tự động hiển thị tại đây để thầy cô xem xét.
                    </p>
                    <button
                      type="button"
                      onClick={() => setUsersSubTab("all")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition cursor-pointer mt-2"
                    >
                      <span>Quay lại Danh Sách Tài Khoản</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingTeachers.map((teacher) => (
                      <div
                        key={teacher.id}
                        className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm flex flex-col justify-between gap-4 hover:border-amber-400 transition"
                      >
                        <div className="flex items-start gap-3.5">
                          <img
                            src={teacher.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${teacher.username}`}
                            alt={teacher.name}
                            className="w-12 h-12 rounded-full border-2 border-amber-400 bg-stone-100 p-0.5 shadow-xs shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <strong className="text-sm font-bold text-[#0F2942] truncate">{teacher.name}</strong>
                              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                                Chờ Duyệt
                              </span>
                            </div>
                            <p className="text-xs text-stone-700 font-mono mt-0.5">
                              {teacher.email} • @{teacher.username}
                            </p>
                            <p className="text-[11px] text-stone-500 mt-1">
                              Tổ Bộ Môn: <strong className="text-stone-700">{teacher.subject || teacher.className || "Lịch sử"}</strong> • Đăng ký ngày: {teacher.createdAt}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                          <button
                            type="button"
                            onClick={() => handleRejectTeacher(teacher.id, teacher.name)}
                            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-red-50 text-stone-700 hover:text-red-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Từ Chối</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveTeacher(teacher.id, teacher.name)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>✓ Phê Duyệt Ngay</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================= SUB-TAB 3: CẤP TÀI KHOẢN MỚI ================= */}
            {usersSubTab === "create" && (
              <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
                <div className="border-b border-stone-200 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-black">
                      <UserPlus className="w-5 h-5 text-purple-800" />
                    </div>
                    <div>
                      <h2 className="font-montserrat font-bold text-lg text-[#0F2942]">
                        Cấp Tài Khoản Mới Cho Trường Học
                      </h2>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Tài khoản tạo tại đây sẽ có hiệu lực ngay lập tức và đồng bộ lên Supabase Cloud.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-2">
                      Chọn Vai Trò (Phân Quyền) *
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setNewUserData({ ...newUserData, role: "student" })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                          newUserData.role === "student"
                            ? "bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-emerald-600/30"
                            : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Học Sinh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewUserData({ ...newUserData, role: "teacher" })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                          newUserData.role === "teacher"
                            ? "bg-[#8B1A1A] text-white border-[#8B1A1A] shadow-md ring-2 ring-[#8B1A1A]/30"
                            : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Giáo Viên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewUserData({ ...newUserData, role: "admin" })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                          newUserData.role === "admin"
                            ? "bg-purple-900 text-white border-purple-900 shadow-md ring-2 ring-purple-800/30"
                            : "bg-stone-50 text-gray-700 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        <Shield className="w-4 h-4" />
                        <span>Quản Trị Viên</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Họ và Tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserData.name}
                      onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                      placeholder="VD: Thầy Nguyễn Văn A hoặc Em Trần Thị B"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-medium focus:outline-none focus:border-purple-800"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Tên Đăng Nhập (Username) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newUserData.username}
                        onChange={(e) => setNewUserData({ ...newUserData, username: e.target.value })}
                        placeholder="VD: gv_vana hoặc an.tran"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono focus:outline-none focus:border-purple-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Địa Chỉ Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={newUserData.email}
                        onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                        placeholder="VD: vana@daivietduytan.edu.vn"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-medium focus:outline-none focus:border-purple-800"
                      />
                    </div>
                  </div>

                  {newUserData.role === "student" ? (
                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Lớp Học (Xếp Lớp) *
                      </label>
                      <select
                        value={newUserData.className}
                        onChange={(e) => setNewUserData({ ...newUserData, className: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-800 bg-stone-50 cursor-pointer"
                      >
                        {classListToUse.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            Lớp {cls.name || cls.id} (Mã: {cls.id})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                        Tổ Bộ Môn / Phòng Ban
                      </label>
                      <input
                        type="text"
                        value={newUserData.subject}
                        onChange={(e) => setNewUserData({ ...newUserData, subject: e.target.value })}
                        placeholder="VD: Tổ Lịch sử Khối 11 & 12"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-medium"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                      Mật Khẩu Ban Đầu
                    </label>
                    <input
                      type="text"
                      value={newUserData.password}
                      onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                      placeholder="Mặc định: 123"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono"
                    />
                    <span className="text-[11px] text-gray-500 mt-1 block">
                      Người dùng có thể tự đổi mật khẩu sau khi đăng nhập thành công.
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-stone-200">
                    <button
                      type="button"
                      onClick={() => setUsersSubTab("all")}
                      className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-bold transition cursor-pointer"
                    >
                      Hủy / Quay Lại
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Tạo Tài Khoản & Lưu Hệ Thống</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        )}
      </main>

      {/* ================= MODAL THÊM USER MỚI ================= */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-200">
              <h3 className="font-montserrat font-bold text-base text-[#0F2942] uppercase">
                Thêm Tài Khoản Giáo Viên / Học Sinh
              </h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="p-1 rounded-full hover:bg-stone-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Chọn Vai trò tài khoản *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewUserData({ ...newUserData, role: "student" })}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      newUserData.role === "student"
                        ? "bg-[#0F2942] text-white border-[#0F2942]"
                        : "bg-stone-50 text-gray-700 border-stone-200"
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Học sinh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewUserData({ ...newUserData, role: "teacher" })}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      newUserData.role === "teacher"
                        ? "bg-[#8B1A1A] text-white border-[#8B1A1A]"
                        : "bg-stone-50 text-gray-700 border-stone-200"
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Giáo viên</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={newUserData.name}
                  onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                  placeholder="VD: Nguyễn Văn An"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-purple-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tên đăng nhập *</label>
                  <input
                    type="text"
                    required
                    value={newUserData.username}
                    onChange={(e) => setNewUserData({ ...newUserData, username: e.target.value })}
                    placeholder="VD: an.nv"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-purple-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newUserData.email}
                    onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                    placeholder="VD: an@gmail.com"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-purple-800"
                  />
                </div>
              </div>

              {newUserData.role === "student" ? (
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Lớp học</label>
                  <select
                    value={newUserData.className}
                    onChange={(e) => setNewUserData({ ...newUserData, className: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-medium"
                  >
                    <option value="11A1">Lớp 11A1</option>
                    <option value="11A2">Lớp 11A2</option>
                    <option value="11A3">Lớp 11A3</option>
                    <option value="11A4">Lớp 11A4</option>
                    <option value="11A5">Lớp 11A5</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tổ Bộ môn</label>
                  <input
                    type="text"
                    value={newUserData.subject}
                    onChange={(e) => setNewUserData({ ...newUserData, subject: e.target.value })}
                    placeholder="VD: Lịch sử Khối 11"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Mật khẩu ban đầu</label>
                <input
                  type="text"
                  value={newUserData.password}
                  onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 hover:bg-stone-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-purple-900 hover:bg-purple-800 text-white"
                >
                  Tạo Tài Khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL THÊM CẢI CÁCH MỚI ================= */}
      {showAddReformModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-200">
              <h3 className="font-montserrat font-bold text-base text-[#0F2942] uppercase">
                Thêm Cuộc Cải Cách Mới
              </h3>
              <button
                onClick={() => setShowAddReformModal(false)}
                className="p-1 rounded-full hover:bg-stone-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReform} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tên Nhân vật / Cải cách *</label>
                <input
                  type="text"
                  required
                  value={newReformData.title}
                  onChange={(e) => setNewReformData({ ...newReformData, title: e.target.value })}
                  placeholder="VD: QUANG TRUNG - NGUYỄN HUỆ"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Thời kỳ / Niên đại</label>
                <input
                  type="text"
                  value={newReformData.period}
                  onChange={(e) => setNewReformData({ ...newReformData, period: e.target.value })}
                  placeholder="VD: Thế kỷ XVIII"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Dạng Khung Hiển Thị</label>
                  <select
                    value={newReformData.displayMode || "standard"}
                    onChange={(e) => setNewReformData({ ...newReformData, displayMode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                  >
                    <option value="standard">🖼️ Khung Chuẩn (16:9)</option>
                    <option value="banner">🚩 Banner Rộng</option>
                    <option value="overlay">✨ Kèm Chữ Nổi Bật</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Loại Phương Tiện</label>
                  <select
                    value={newReformData.mediaType || "image"}
                    onChange={(e) => setNewReformData({ ...newReformData, mediaType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                  >
                    <option value="image">📷 Ảnh Tĩnh</option>
                    <option value="gif">🎞️ Ảnh Động GIF</option>
                    <option value="video">🎬 Video Bài Giảng</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Slogan / Lời tựa trên khung</label>
                <input
                  type="text"
                  value={newReformData.overlayText || ""}
                  onChange={(e) => setNewReformData({ ...newReformData, overlayText: e.target.value })}
                  placeholder="VD: Khát vọng canh tân thế kỷ XVIII..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase text-gray-700">Đường dẫn Media (Ảnh / GIF / Video / Drive)</label>
                  <label className="cursor-pointer text-xs font-bold text-[#8B1A1A] hover:underline flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải file từ máy</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            if (typeof ev.target?.result === "string") {
                              const isVid = file.type.startsWith("video/");
                              const isG = file.type === "image/gif";
                              setNewReformData({
                                ...newReformData,
                                imageUrl: ev.target.result,
                                mediaType: isVid ? "video" : isG ? "gif" : "image"
                              });
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={newReformData.imageUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes("drive.google.com") || val.includes("docs.google.com")) {
                      setNewReformData({ ...newReformData, imageUrl: convertGoogleDriveUrl(val, newReformData.mediaType === "video") });
                    } else {
                      setNewReformData({ ...newReformData, imageUrl: val });
                    }
                  }}
                  placeholder="/images/ho-quy-ly.jpg hoặc link Google Drive, YouTube"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Tóm tắt ngắn gọn</label>
                <textarea
                  rows="3"
                  value={newReformData.summary}
                  onChange={(e) => setNewReformData({ ...newReformData, summary: e.target.value })}
                  placeholder="Tóm tắt ý nghĩa và nội dung trọng tâm của cuộc cải cách..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddReformModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 hover:bg-stone-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-[#8B1A1A] hover:bg-[#6e1414] text-white"
                >
                  Thêm Vào Danh Sách
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL CHỌN LOẠI CUSTOM BLOCK ================= */}
      {showAddBlockModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-200">
              <h3 className="font-montserrat font-bold text-base text-[#0F2942] uppercase">
                Chọn Loại Khối Component Mới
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
                { id: "faq", name: "Hỏi Đáp Thảo Luận", icon: HelpCircle, desc: "Câu hỏi gợi mở tư duy cho học sinh thảo luận" },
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
                Thêm Khối Này Vào Trang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL LIVE PREVIEW (HIỂN THỊ ĐÚNG TRANG ĐANG CHỈNH TRONG CMS) ================= */}
      {showLivePreviewModal && (() => {
        const previewMainTabs = (siteData.mainTabs || DEFAULT_MAIN_TABS).filter((t) => t && t.visible !== false);
        const currentPreviewTab = previewMainTabs.find((t) => t.id === previewTabId) || previewMainTabs[0] || { id: "home", title: "Trang Chủ", type: "home" };
        const isHomePreview = currentPreviewTab.id === "home" || currentPreviewTab.type === "home";
        const previewReform = !isHomePreview
          ? (siteData.reformsList || []).find((r) => r.id === (currentPreviewTab.reformId || currentPreviewTab.id))
          : null;
        const previewTabTypo = currentPreviewTab.typography || {
          headingFont: "montserrat",
          headingSize: "32px",
          headingColor: "#8B1A1A",
          descFont: "sans",
          descSize: "18px",
          descColor: "#1E293B",
          pageBgColor: "#FAF7EE"
        };
        const previewSections = (currentPreviewTab.sectionsConfig || [
          { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
          { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
          { id: "content", label: "3. Nội Dung Cải Cách", visible: true },
          { id: "significance", label: "4. Ý Nghĩa & Di Sản", visible: true },
          { id: "resources", label: "5. Tư Liệu & Khảo Sát", visible: true }
        ]).filter((s) => s && s.visible !== false);

        const renderPreviewBlock = (block, bIdx) => {
          if (!block) return null;
          const wrapWithReqBadge = (inner) => (
            <div key={block.id || bIdx} className="space-y-2">
              {block.isRequired && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-800 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  <span>Bắt buộc ({block.minStudyTime || 30}s)</span>
                </span>
              )}
              {inner}
            </div>
          );

          if (block.type === "text") {
            const boxStyle =
              block.style === "highlight"
                ? "bg-amber-50/90 border-l-4 border-amber-500 p-4 rounded-r-xl"
                : block.style === "quote"
                ? "bg-red-50/70 border-l-4 border-[#8B1A1A] p-4 rounded-r-xl italic"
                : "bg-white/80 p-4 rounded-xl border border-stone-200";
            return wrapWithReqBadge(
              <div className={`${boxStyle} space-y-1.5`}>
                {block.title && (
                  <h4
                    className="font-bold uppercase"
                    style={{
                      fontFamily: getFontFamilyCss(block.headingFont || previewTabTypo.headingFont),
                      fontSize: block.headingSize || "17px",
                      color: block.headingColor || previewTabTypo.headingColor || "#8B1A1A"
                    }}
                  >
                    {block.title}
                  </h4>
                )}
                <FormattedText
                  as="div"
                  text={block.content}
                  className="leading-relaxed whitespace-pre-line text-justify"
                  style={{
                    fontFamily: getFontFamilyCss(block.descFont || previewTabTypo.descFont),
                    fontSize: block.fontSize || previewTabTypo.descSize || "15px",
                    color: block.textColor || previewTabTypo.descColor || "#1E293B"
                  }}
                />
              </div>
            );
          }

          if (block.type === "image") {
            return wrapWithReqBadge(
              <div className="space-y-1.5 text-center">
                <img
                  src={getSafeMediaUrl(block.imageUrl)}
                  alt={block.caption || "Ảnh"}
                  className="w-full max-h-80 object-cover rounded-xl border border-stone-300 shadow"
                />
                {block.caption && <p className="text-xs italic text-stone-600">{block.caption}</p>}
              </div>
            );
          }

          if (block.type === "video") {
            return wrapWithReqBadge(
              <div className="space-y-2">
                {block.title && <h4 className="font-bold text-sm text-[#8B1A1A] uppercase">{block.title}</h4>}
                <div className="aspect-video rounded-xl overflow-hidden bg-black border border-stone-300">
                  <iframe
                    src={getEmbedYoutubeUrl(block.videoUrl)}
                    title={block.title || "Video"}
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </div>
                {block.description && <p className="text-xs text-stone-600">{block.description}</p>}
              </div>
            );
          }

          if (block.type === "media-text") {
            return wrapWithReqBadge(
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-stone-50/70 p-4 rounded-xl border border-stone-200">
                <div className={`md:col-span-5 ${block.layout === "right" ? "md:order-2" : ""}`}>
                  <img
                    src={getSafeMediaUrl(block.imageUrl)}
                    alt={block.caption || block.title || ""}
                    className="w-full h-48 object-cover rounded-lg border border-stone-300"
                  />
                  {block.caption && <p className="text-[11px] italic text-stone-500 mt-1 text-center">{block.caption}</p>}
                </div>
                <div className="md:col-span-7 space-y-1.5">
                  {block.title && (
                    <h4
                      className="font-bold uppercase"
                      style={{
                        fontFamily: getFontFamilyCss(block.headingFont || previewTabTypo.headingFont),
                        fontSize: block.headingSize || "16px",
                        color: block.headingColor || "#8B1A1A"
                      }}
                    >
                      {block.title}
                    </h4>
                  )}
                  <FormattedText
                    as="div"
                    text={block.content}
                    className="leading-relaxed whitespace-pre-line text-justify"
                    style={{
                      fontFamily: getFontFamilyCss(block.descFont || previewTabTypo.descFont),
                      fontSize: block.fontSize || "14px",
                      color: block.textColor || "#1E293B"
                    }}
                  />
                </div>
              </div>
            );
          }

          if (block.type === "columns-2") {
            return wrapWithReqBadge(
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[block.col1, block.col2].map((col, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                    <h5 className="font-bold text-sm text-[#8B1A1A]">{col?.title || `Cột ${idx + 1}`}</h5>
                    <FormattedText as="div" text={col?.content} className="text-xs text-stone-700 whitespace-pre-line" />
                  </div>
                ))}
              </div>
            );
          }

          if (block.type === "callout") {
            return wrapWithReqBadge(
              <div className="p-4 rounded-xl bg-amber-50 border-l-4 border-amber-600 space-y-1">
                <h5
                  className="font-bold uppercase"
                  style={{
                    fontFamily: getFontFamilyCss(block.headingFont || previewTabTypo.headingFont),
                    fontSize: block.headingSize || "15px",
                    color: block.headingColor || "#8B1A1A"
                  }}
                >
                  {block.title || "Ghi chú trọng tâm"}
                </h5>
                <FormattedText
                  as="div"
                  text={block.content}
                  className="text-xs italic whitespace-pre-line"
                  style={{
                    fontFamily: getFontFamilyCss(block.fontFamily || "serif"),
                    fontSize: block.fontSize || "14px",
                    color: block.textColor || "#1E293B"
                  }}
                />
              </div>
            );
          }

          if (block.type === "resource-list") {
            return wrapWithReqBadge(
              <div className="space-y-2">
                {block.title && <h4 className="font-bold text-sm text-[#8B1A1A] uppercase">{block.title}</h4>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(block.items || []).map((item, iIdx) => (
                    <a
                      key={iIdx}
                      href={item.url || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-white border border-stone-200 hover:border-amber-400 flex items-center justify-between text-xs font-bold text-[#0F2942]"
                    >
                      <span className="truncate">{item.name}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            );
          }

          if (block.type === "embed") {
            const pInfo = getEmbedPlatformInfo(block.url);
            const effectiveMode = block.embedMode || (pInfo.prefersExternalCard ? "card" : "iframe");
            const openUrl = extractIframeSrc(block.url);
            return wrapWithReqBadge(
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-[#8B1A1A] uppercase">{block.title || "Biểu mẫu / Học liệu số"}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pInfo.badgeClass}`}>{pInfo.label}</span>
                  </div>
                </div>
                {effectiveMode === "card" ? (
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      {block.description && <p className="text-xs text-stone-600">{block.description}</p>}
                      <p className="text-[11px] text-stone-500">Bấm nút bên phải để làm bài trực tiếp trên {pInfo.label}.</p>
                    </div>
                    <a
                      href={openUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 px-4 py-2 rounded-xl bg-[#8B1A1A] hover:bg-red-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Làm bài trên {pInfo.label}</span>
                    </a>
                  </div>
                ) : (
                  <div className="w-full rounded-xl overflow-hidden border border-stone-300 bg-white" style={{ height: `${Math.min(block.height || 600, 480)}px` }}>
                    <iframe
                      src={getEmbedUrl(block.url)}
                      title={block.title || "Embed"}
                      className="w-full h-full border-0"
                      referrerPolicy="no-referrer-when-downgrade"
                      allow="fullscreen; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-modals allow-downloads"
                    />
                  </div>
                )}
              </div>
            );
          }

          if (block.type === "model3d") {
            return wrapWithReqBadge(
              <div className="space-y-2">
                {block.title && <h4 className="font-bold text-sm text-[#8B1A1A] uppercase">{block.title}</h4>}
                <Model3DViewer
                  models={block.models || []}
                  sizePreset={block.sizePreset || "medium"}
                  allowCompare={block.allowCompare !== false}
                  isPreview={true}
                />
              </div>
            );
          }

          if (block.type === "open-question") {
            return wrapWithReqBadge(
              <OpenQuestionBlock
                block={block}
                tabTypo={previewTabTypo}
                isPreview={true}
              />
            );
          }

          if (block.type === "survey") {
            return wrapWithReqBadge(
              <SurveyBlock
                block={block}
                reformTitle={previewReform?.title || ""}
                tabTypo={previewTabTypo}
                isPreview={true}
              />
            );
          }

          return null;
        };

        return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col p-2 sm:p-4 animate-in fade-in">
          {/* Thanh điều khiển thiết bị + Tab đang xem trước */}
          <div className="bg-[#0F2942] text-white px-4 py-2.5 rounded-t-xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Xem Trước: {currentPreviewTab.title}
              </span>
              <span className="text-[11px] text-white/60 hidden sm:inline">• Đang hiển thị đúng nội dung CMS vừa chỉnh</span>
            </div>

            <div className="flex items-center gap-2 bg-black/40 p-1 rounded-lg">
              <button
                onClick={() => setPreviewDevice("desktop")}
                className={`p-1.5 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  previewDevice === "desktop" ? "bg-white text-[#0F2942]" : "text-white/80"
                }`}
                title="Màn hình Máy tính"
              >
                <Monitor className="w-4 h-4" />
                <span className="hidden sm:inline">Máy tính</span>
              </button>
              <button
                onClick={() => setPreviewDevice("mobile")}
                className={`p-1.5 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  previewDevice === "mobile" ? "bg-white text-[#0F2942]" : "text-white/80"
                }`}
                title="Màn hình Điện thoại"
              >
                <Smartphone className="w-4 h-4" />
                <span className="hidden sm:inline">Điện thoại</span>
              </button>
            </div>

            <button
              onClick={() => setShowLivePreviewModal(false)}
              className="p-1 rounded-full hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Khung preview */}
          <div className="flex-1 bg-stone-300 rounded-b-xl overflow-hidden flex items-center justify-center p-2">
            <div
              className={`h-full overflow-y-auto transition-all duration-300 shadow-2xl rounded-lg ${
                previewDevice === "desktop" ? "w-full max-w-6xl" : "w-[390px] border-[10px] border-stone-800 rounded-[36px]"
              }`}
              style={{ backgroundColor: isHomePreview ? (siteData.pageBgColor || "#F7F3E8") : (previewTabTypo.pageBgColor || "#FAF7EE") }}
            >
              {/* Header + Thanh chuyển Tab ngay trong Live Preview */}
              <div className="bg-[#8B1A1A] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-20 shadow">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-white p-0.5 rounded overflow-hidden flex items-center justify-center shrink-0">
                    <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
                  </div>
                  <span className="font-serif font-bold text-sm tracking-wide truncate">{siteData.projectTitle}</span>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {previewMainTabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewTabId(t.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        currentPreviewTab.id === t.id
                          ? "bg-amber-400 text-[#0F2942]"
                          : "bg-white/10 hover:bg-white/20 text-white"
                      }`}
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>

              {isHomePreview ? (
                <>
                  {/* Banner */}
                  {siteData.showHeroBanner !== false && (
                    <div className="w-full bg-stone-200">
                      <img src={siteData.heroBannerUrl} alt="Banner" className="w-full h-auto max-h-56 object-cover" />
                    </div>
                  )}

                  {/* Intro & Logo */}
                  <div className="p-6 max-w-4xl mx-auto text-center space-y-4">
                    <div className="w-32 h-32 mx-auto bg-white p-2 shadow-md rounded-xl flex items-center justify-center overflow-hidden">
                      <DaiVietLogo className="w-full h-full" customSrc={siteData.logoUrl} />
                    </div>
                    <div className="border-t-2 border-b-2 border-black py-2">
                      <h2
                        className="font-bold uppercase"
                        style={{
                          fontFamily: getFontFamilyCss(siteData.headingFont),
                          fontSize: siteData.headingSize || "24px",
                          color: siteData.headingColor || "#8B1A1A"
                        }}
                      >
                        {siteData.mainHeading}
                      </h2>
                    </div>
                    <FormattedText
                      as="div"
                      text={siteData.welcomeDescription}
                      className="leading-relaxed text-justify whitespace-pre-line"
                      style={{
                        fontFamily: getFontFamilyCss(siteData.descFont),
                        fontSize: siteData.descSize || "16px",
                        color: siteData.descColor || "#0F2942"
                      }}
                    />
                  </div>

                  {/* Danh sách Cuộc cải cách */}
                  <div className="p-6 max-w-5xl mx-auto">
                    <h3 className="font-montserrat font-black text-center text-sm text-[#8B1A1A] uppercase mb-4">
                      Chuyên Đề Cải Cách Lịch Sử
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {siteData.reformsList.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            const targetTab = previewMainTabs.find((t) => (t.reformId || t.id) === r.id);
                            if (targetTab) setPreviewTabId(targetTab.id);
                          }}
                          className="bg-white rounded-lg shadow border border-stone-200 overflow-hidden text-left hover:border-amber-400 transition cursor-pointer"
                        >
                          <div className="h-28 overflow-hidden bg-stone-700">
                            <img src={r.imageUrl} alt={r.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="p-3 text-center">
                            <h4 className="font-montserrat font-bold text-sm text-[#8B1A1A] uppercase">{r.title}</h4>
                            <p className="text-xs text-gray-600 line-clamp-2 mt-1">{r.summary}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : previewReform ? (
                <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-8">
                  {previewSections.map((sec) => {
                    if (sec.id === "overview") {
                      return (
                        <div key="overview" className="bg-white/95 rounded-2xl p-5 sm:p-6 shadow border border-stone-200 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                          <div className="md:col-span-5">
                            <img
                              src={getSafeMediaUrl(previewReform.imageUrl)}
                              alt={previewReform.title}
                              className="w-full h-56 object-cover rounded-xl border border-stone-300 shadow"
                              style={{ objectPosition: previewReform.objectPosition || "50% 50%" }}
                            />
                          </div>
                          <div className="md:col-span-7 space-y-2.5">
                            <span
                              className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold"
                              style={{
                                ...(previewReform.periodFont ? { fontFamily: getFontFamilyCss(previewReform.periodFont) } : {}),
                                ...(previewReform.periodSize ? { fontSize: previewReform.periodSize } : {}),
                                ...(previewReform.periodColor ? { color: previewReform.periodColor } : {})
                              }}
                            >
                              <FormattedText text={previewReform.period} />
                            </span>
                            <h1
                              className="font-bold uppercase"
                              style={{
                                fontFamily: getFontFamilyCss(previewReform.titleFont || previewTabTypo.headingFont),
                                fontSize: previewReform.titleSize || previewTabTypo.headingSize || "28px",
                                color: previewReform.titleColor || previewTabTypo.headingColor || "#8B1A1A"
                              }}
                            >
                              <FormattedText text={previewReform.title} />
                            </h1>
                            <FormattedText
                              as="div"
                              text={previewReform.summary}
                              className="leading-relaxed whitespace-pre-line text-justify"
                              style={{
                                fontFamily: getFontFamilyCss(previewReform.summaryFont || previewTabTypo.descFont),
                                fontSize: previewReform.summarySize || previewTabTypo.descSize || "16px",
                                color: previewReform.summaryColor || previewTabTypo.descColor || "#1E293B"
                              }}
                            />
                          </div>
                        </div>
                      );
                    }

                    const fallbackIdx = { context: 0, content: 1, significance: 2, resources: 3 }[sec.id];
                    const secObj = (previewReform.sections || []).find((s) => s && s.id === sec.id) || previewReform.sections?.[fallbackIdx];
                    if (!secObj) return null;
                    const secBlocks = Array.isArray(secObj.blocks) ? secObj.blocks : [];

                    return (
                      <div key={sec.id} className="bg-white/95 rounded-2xl p-5 sm:p-6 shadow border border-stone-200 space-y-4">
                        <div className="border-b border-stone-200 pb-2">
                          <h2
                            className="font-bold uppercase"
                            style={{
                              fontFamily: getFontFamilyCss(secObj.titleFont || previewTabTypo.headingFont),
                              fontSize: secObj.titleSize || "20px",
                              color: secObj.titleColor || previewTabTypo.headingColor || "#8B1A1A"
                            }}
                          >
                            <FormattedText text={secObj.title || sec.label} />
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
                        {secBlocks.length > 0 ? (
                          <div className="space-y-4">
                            {secBlocks.map((blk, bIdx) => renderPreviewBlock(blk, bIdx))}
                          </div>
                        ) : (
                          <p className="text-sm text-stone-700 leading-relaxed">{secObj.content}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ================= MODAL TẠO TAB CẤP 1 MỚI (MAIN TAB BUILDER) ================= */}
      {showAddMainTabModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-t-4 border-[#8B1A1A] my-8 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-[#8B1A1A] flex items-center justify-center font-bold">
                  ➕
                </div>
                <div>
                  <h3 className="font-montserrat font-black text-base text-[#0F2942] uppercase">
                    Tạo Tab Chuyên Đề Mới (Cấp 1)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Thêm một trang / tab mới vào thanh điều hướng chính của website
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMainTabModal(false)}
                className="p-1 rounded-lg hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMainTab} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Tên Tab / Chuyên Đề (VD: QUANG TRUNG - NGUYỄN HUỆ) *
                </label>
                <input
                  type="text"
                  required
                  value={newMainTabData.title}
                  onChange={(e) => setNewMainTabData({ ...newMainTabData, title: e.target.value })}
                  placeholder="Nhập tên tab hoặc nhân vật lịch sử..."
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 font-bold text-sm focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Niên đại / Thế kỷ
                  </label>
                  <input
                    type="text"
                    value={newMainTabData.period}
                    onChange={(e) => setNewMainTabData({ ...newMainTabData, period: e.target.value })}
                    placeholder="Thế kỷ XVIII..."
                    className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                    Biểu tượng Tab
                  </label>
                  <select
                    value={newMainTabData.icon}
                    onChange={(e) => setNewMainTabData({ ...newMainTabData, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A]"
                  >
                    <option value="crown">👑 Vương miện (Hoàng đế/Triều đình)</option>
                    <option value="scroll">📜 Cuộn sớ (Chiếu chỉ/Cải cách)</option>
                    <option value="landmark">🏛️ Điện các (Thể chế/Hành chính)</option>
                    <option value="book">📖 Sách sử (Tư liệu/Văn hóa)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Tóm tắt trọng tâm / Lời tựa
                </label>
                <textarea
                  rows="2"
                  value={newMainTabData.subtitle}
                  onChange={(e) => setNewMainTabData({ ...newMainTabData, subtitle: e.target.value })}
                  placeholder="Khái quát ngắn gọn về nội dung hoặc ý nghĩa của chuyên đề này..."
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1">
                  Đường dẫn ảnh đại diện (Image URL)
                </label>
                <input
                  type="text"
                  value={newMainTabData.imageUrl}
                  onChange={(e) => setNewMainTabData({ ...newMainTabData, imageUrl: e.target.value })}
                  placeholder="/images/ho-quy-ly.jpg hoặc URL ảnh trực tuyến..."
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                💡 Tab mới được tạo sẽ tự động được cấp <strong>cấu trúc 5 phân mục riêng biệt</strong> và <strong>bảng phông chữ & màu sắc độc lập</strong> để thầy cô tùy ý biên soạn nội dung!
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setShowAddMainTabModal(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-bold"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold shadow transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tạo Tab & Bắt Đầu Biên Soạn</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL CHI TIẾT HOTSPOT & HÀNH VI TƯƠNG TÁC HỌC SINH (HOTSPOT INSPECTOR)
          ========================================================================= */}
      {selectedStudentForHotspot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-[#0F2942] to-[#1e3a5f] text-white flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-900 font-black text-lg flex items-center justify-center shadow">
                  {selectedStudentForHotspot.studentName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-montserrat font-bold text-base text-white">
                      {selectedStudentForHotspot.studentName}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-white/20 text-amber-300 border border-white/20">
                      Lớp {selectedStudentForHotspot.className}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Chuyên đề: <strong>{selectedStudentForHotspot.reformTitle}</strong> • Thời gian học: <strong>{selectedStudentForHotspot.timeSpent}</strong> • Nộp bài: {selectedStudentForHotspot.updatedAt}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedStudentForHotspot(null)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-stone-700">
              {/* Thẻ trạng thái tiếp thu */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      selectedStudentForHotspot.confidence === "low"
                        ? "bg-red-100 text-red-800 border border-red-300"
                        : selectedStudentForHotspot.confidence === "medium"
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-green-100 text-green-800 border border-green-300"
                    }`}
                  >
                    {selectedStudentForHotspot.confidence === "low" && "🔴 Cần giảng lại"}
                    {selectedStudentForHotspot.confidence === "medium" && "🟡 Còn mơ hồ"}
                    {selectedStudentForHotspot.confidence === "high" && "🟢 Đã nắm ý chính"}
                  </span>
                  <span className="text-xs text-stone-600 font-medium">
                    Tự đánh giá: <strong>"{selectedStudentForHotspot.status}"</strong>
                  </span>
                </div>

                <div className="text-[11px] font-semibold text-stone-500">
                  Ghi nhận lúc: {selectedStudentForHotspot.submissionDate || selectedStudentForHotspot.updatedAt}
                </div>
              </div>

              {/* PHẦN 1: BẢN ĐỒ HOTSPOT & ĐIỂM DỪNG CHÂN (DWELL TIME HEATMAP) */}
              <div>
                <h4 className="font-montserrat font-bold text-xs uppercase text-[#0F2942] tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-600" />
                  Bản Đồ Điểm Dừng Chân (Hotspots & Dwell Time)
                </h4>

                <div className="space-y-2.5 bg-stone-50 p-4 rounded-2xl border border-stone-200">
                  {selectedStudentForHotspot.hotspots?.map((h, idx) => (
                    <div key={idx} className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-xs">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-stone-800 flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-600 font-mono text-[10px] flex items-center justify-center">
                            {idx + 1}
                          </span>
                          {h.section}
                        </span>
                        <div className="flex items-center gap-2">
                          {h.isBottleneck && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 flex items-center gap-1">
                              <Flame className="w-3 h-3 text-red-500 animate-pulse" />
                              Điểm nghẽn học tập
                            </span>
                          )}
                          <strong className="text-amber-800 font-mono">{h.timeSpent}</strong>
                        </div>
                      </div>

                      {/* Thanh nhiệt độ (Heat progress bar) */}
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden mb-1.5">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            h.isBottleneck
                              ? "bg-gradient-to-r from-amber-500 to-red-500"
                              : h.dwellScore > 60
                              ? "bg-emerald-500"
                              : "bg-blue-400"
                          }`}
                          style={{ width: `${Math.min(h.dwellScore || 30, 100)}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-stone-500 italic">
                        💡 {h.note || "Học sinh lướt xem và đọc tài liệu"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* PHẦN 2: NHẬT KÝ TƯƠNG TÁC SỐ (DIGITAL ENGAGEMENT) */}
              <div>
                <h4 className="font-montserrat font-bold text-xs uppercase text-[#0F2942] tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-sky-600" />
                  Nhật Ký Tương Tác Học Liệu Số
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-center">
                    <span className="text-[10px] font-bold text-sky-700 uppercase block">Xem Video Tư Liệu</span>
                    <strong className="text-lg font-montserrat font-black text-sky-900 block mt-0.5">
                      {selectedStudentForHotspot.interactions?.videoWatched || "80%"}
                    </strong>
                    <span className="text-[10px] text-sky-600">Thời lượng YouTube</span>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-100 text-center">
                    <span className="text-[10px] font-bold text-purple-700 uppercase block">Điểm Khảo Sát</span>
                    <strong className="text-lg font-montserrat font-black text-purple-900 block mt-0.5">
                      {selectedStudentForHotspot.interactions?.quizScore || "8/10"}
                    </strong>
                    <span className="text-[10px] text-purple-600">Trắc nghiệm hiểu bài</span>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">Tải Học Liệu</span>
                    <strong className="text-lg font-montserrat font-black text-emerald-900 block mt-0.5">
                      {selectedStudentForHotspot.interactions?.docsDownloaded || 1} lượt
                    </strong>
                    <span className="text-[10px] text-emerald-600">Tài liệu PDF / Bản đồ</span>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-center">
                    <span className="text-[10px] font-bold text-amber-700 uppercase block">Độ Cuộn Trang</span>
                    <strong className="text-lg font-montserrat font-black text-amber-900 block mt-0.5">
                      {selectedStudentForHotspot.interactions?.scrollDepth || "90%"}
                    </strong>
                    <span className="text-[10px] text-amber-600">Xem hết nội dung</span>
                  </div>
                </div>
              </div>

              {/* PHẦN 2b: THEO DÕI TIẾN TRÌNH & HOẠT ĐỘNG HỆ THỐNG */}
              {(selectedStudentForHotspot.activityNote ||
                isSystemActivityMessage(selectedStudentForHotspot.question)) && (
                <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200/90">
                  <h4 className="font-montserrat font-bold text-xs uppercase text-sky-900 tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-sky-600" />
                    <span>Theo Dõi Tiến Trình & Hoạt Động Học Sinh</span>
                  </h4>
                  <p className="text-xs text-sky-950 leading-relaxed">
                    {selectedStudentForHotspot.activityNote || selectedStudentForHotspot.question}
                  </p>
                </div>
              )}

              {/* PHẦN 3: CÂU HỎI THẮC MẮC & GIẢI ĐÁP CỦA GIÁO VIÊN */}
              <div>
                <h4 className="font-montserrat font-bold text-xs uppercase text-[#0F2942] tracking-wider mb-2.5 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#8B1A1A]" />
                  Câu Hỏi Của Học Sinh & Hồi Đáp Của Thầy Cô
                </h4>

                {selectedStudentForHotspot.question &&
                !isSystemActivityMessage(selectedStudentForHotspot.question) ? (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/90 mb-3">
                    <span className="text-[10px] font-extrabold uppercase text-amber-800 block mb-1">
                      Học sinh {selectedStudentForHotspot.studentName} thắc mắc:
                    </span>
                    <p className="text-xs text-stone-900 font-serif italic leading-relaxed">
                      "{selectedStudentForHotspot.question}"
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 mb-3 text-xs text-stone-500 italic">
                    Học sinh chưa gửi câu hỏi thắc mắc nào. Thầy/cô vẫn có thể gửi lời nhắn dặn dò bên dưới.
                  </div>
                )}

                {/* Nếu đã có phản hồi */}
                {selectedStudentForHotspot.teacherReply && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 mb-3">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-800 block mb-1">
                      ✓ Phản hồi đã gửi cho học sinh:
                    </span>
                    <p className="text-xs text-emerald-900 leading-relaxed font-sans">
                      {selectedStudentForHotspot.teacherReply}
                    </p>
                  </div>
                )}

                {/* Form nhập phản hồi của giáo viên */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase text-stone-600">
                    {selectedStudentForHotspot.teacherReply ? "Cập nhật lời giải đáp / Dặn dò:" : "Nhập câu trả lời giải đáp cho học sinh:"}
                  </label>
                  <textarea
                    rows="3"
                    value={teacherReplyText}
                    onChange={(e) => setTeacherReplyText(e.target.value)}
                    placeholder="Ví dụ: Thầy/cô giải thích cho em như sau: Lý do tiền giấy bị từ chối là do tập quán tích trữ bạc/đồng và triều Hồ chưa kiểm soát được lạm phát..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-[#8B1A1A] leading-relaxed"
                  />

                  <div className="flex items-center justify-between">
                    {replySuccessToast ? (
                      <span className="text-emerald-700 text-xs font-bold animate-fadeIn">
                        ✓ Đã lưu phản hồi thành công!
                      </span>
                    ) : (
                      <span className="text-[11px] text-stone-400">
                        Lời giải đáp sẽ được lưu vào hệ thống học tập của học sinh.
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!teacherReplyText.trim()) return;
                        replyToStudentLog(selectedStudentForHotspot.id, teacherReplyText.trim());
                        setSelectedStudentForHotspot({
                          ...selectedStudentForHotspot,
                          teacherReply: teacherReplyText.trim()
                        });
                        setReplySuccessToast(true);
                        setTimeout(() => setReplySuccessToast(false), 3000);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Lưu Lời Hồi Đáp</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
              <button
                onClick={() => handleExportExcel(selectedStudentForHotspot.className)}
                className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-stone-500" />
                <span>Xuất Excel Lớp {selectedStudentForHotspot.className}</span>
              </button>

              <button
                onClick={() => setSelectedStudentForHotspot(null)}
                className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL CHỈNH SỬA THÔNG TIN & XẾP LỚP HỌC SINH (CHỈ ADMIN & GIÁO VIÊN)
          ========================================================================= */}
      {editingStudentInfo && (isAdmin || isTeacher) && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingStudentInfo(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border-t-4 border-[#8B1A1A] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  <Shield className="w-3 h-3" />
                  <span>Quyền Admin & Giáo viên</span>
                </span>
                <h3 className="font-montserrat font-black text-base text-[#0F2942] uppercase mt-1.5">
                  Điều Chỉnh Thông Tin & Xếp Lớp
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudentInfo(null)}
                className="p-1 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingStudentInfo.name.trim()) return;
                const finalClassId =
                  editingStudentInfo.className === "__custom__"
                    ? editingStudentInfo.customClassName.trim() || editingStudentInfo.oldClassId
                    : editingStudentInfo.className;

                const res = updateStudentInfoAndClass({
                  oldClassId: editingStudentInfo.oldClassId,
                  studentId: editingStudentInfo.studentId,
                  oldName: editingStudentInfo.oldName,
                  oldEmail: editingStudentInfo.oldEmail,
                  nextName: editingStudentInfo.name.trim(),
                  nextEmail: editingStudentInfo.email.trim(),
                  nextClassId: finalClassId,
                  nextStudentCode: editingStudentInfo.studentCode.trim()
                });

                if (editingStudentInfo.matchedUserId && updateUser) {
                  updateUser(editingStudentInfo.matchedUserId, {
                    name: editingStudentInfo.name.trim(),
                    email: editingStudentInfo.email.trim(),
                    className: res.targetClassId,
                    classDisplayName: `Lớp ${res.targetClassId}`
                  });
                }

                setStudentEditToast(
                  `Đã cập nhật thông tin & xếp lớp ${res.targetClassId} cho học sinh ${editingStudentInfo.name.trim()}.`
                );
                setTimeout(() => setStudentEditToast(null), 4000);
                setEditingStudentInfo(null);
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                  Họ và Tên Học Sinh *
                </label>
                <input
                  type="text"
                  required
                  value={editingStudentInfo.name}
                  onChange={(e) =>
                    setEditingStudentInfo({ ...editingStudentInfo, name: e.target.value })
                  }
                  placeholder="Nhập họ tên đầy đủ..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                    Mã Học Sinh
                  </label>
                  <input
                    type="text"
                    value={editingStudentInfo.studentCode}
                    onChange={(e) =>
                      setEditingStudentInfo({ ...editingStudentInfo, studentCode: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                    Xếp / Chuyển Lớp *
                  </label>
                  <select
                    value={editingStudentInfo.className}
                    onChange={(e) =>
                      setEditingStudentInfo({ ...editingStudentInfo, className: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-bold bg-white focus:outline-none focus:border-[#8B1A1A] cursor-pointer"
                  >
                    {classesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatClassName(c)} ({c.id})
                      </option>
                    ))}
                    <option value="__custom__">+ Nhập mã lớp mới...</option>
                  </select>
                </div>
              </div>

              {editingStudentInfo.className === "__custom__" && (
                <div>
                  <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                    Mã Lớp Mới (VD: 11A2) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingStudentInfo.customClassName}
                    onChange={(e) =>
                      setEditingStudentInfo({
                        ...editingStudentInfo,
                        customClassName: e.target.value
                      })
                    }
                    placeholder="11A2"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-bold focus:outline-none focus:border-[#8B1A1A]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-stone-700 mb-1">
                  Email / Tài Khoản
                </label>
                <input
                  type="text"
                  value={editingStudentInfo.email}
                  onChange={(e) =>
                    setEditingStudentInfo({ ...editingStudentInfo, email: e.target.value })
                  }
                  placeholder="email@hocsinh..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono focus:outline-none focus:border-[#8B1A1A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingStudentInfo(null)}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#8B1A1A] hover:bg-[#6e1414] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu & Đồng Bộ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL QUẢN LÝ DANH SÁCH LỚP HỌC (THÊM / BỚT LỚP)
          ========================================================================= */}
      {showClassManageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-purple-900 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/30 border border-purple-400/40 flex items-center justify-center text-purple-200">
                  <Layers className="w-5 h-5 text-purple-200" />
                </div>
                <div>
                  <h3 className="font-montserrat font-bold text-base text-white">
                    Quản Lý Danh Sách Lớp Học
                  </h3>
                  <p className="text-xs text-purple-200 mt-0.5">
                    Thêm hoặc xóa các lớp học trong hệ thống LMS • Tổng số: {classListToUse.length} lớp
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowClassManageModal(false)}
                className="p-2 rounded-xl text-purple-200 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-stone-700">
              {/* Form Thêm Lớp Mới */}
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200">
                <h4 className="font-montserrat font-bold text-xs uppercase text-purple-900 tracking-wider mb-3 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-purple-700" />
                  Thêm Lớp Học Mới
                </h4>
                <form onSubmit={handleCreateNewClass} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Mã Lớp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newClassForm.id}
                        onChange={(e) =>
                          setNewClassForm({
                            ...newClassForm,
                            id: e.target.value.toUpperCase().replace(/\s+/g, "")
                          })
                        }
                        placeholder="Ví dụ: 11A5, 12A1"
                        required
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-xs uppercase focus:outline-none focus:border-purple-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Tên Hiển Thị Lớp
                      </label>
                      <input
                        type="text"
                        value={newClassForm.name}
                        onChange={(e) => setNewClassForm({ ...newClassForm, name: e.target.value })}
                        placeholder="Ví dụ: Lớp 11A5 (Chuyên Sử)"
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Khối Lớp
                      </label>
                      <select
                        value={newClassForm.grade}
                        onChange={(e) => setNewClassForm({ ...newClassForm, grade: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white cursor-pointer"
                      >
                        <option value="10">Khối 10</option>
                        <option value="11">Khối 11</option>
                        <option value="12">Khối 12</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Giáo Viên Chủ Nhiệm
                      </label>
                      {isAdmin ? (
                        <select
                          value={newClassForm.teacherName}
                          onChange={(e) => {
                            const found = users.find((u) => u.name === e.target.value);
                            setNewClassForm({
                              ...newClassForm,
                              teacherName: e.target.value,
                              teacherId: found?.id || "",
                              teacherEmail: found?.email || ""
                            });
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white cursor-pointer"
                        >
                          <option value="">-- Chưa phân công --</option>
                          {availableTeachers.map((tName) => (
                            <option key={tName} value={tName}>
                              {tName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div>
                          <input
                            type="text"
                            value={currentUser?.name || "Bạn (Giáo viên phụ trách)"}
                            disabled
                            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-100 text-xs text-stone-600 cursor-not-allowed"
                          />
                          <span className="text-[10px] text-gray-500 mt-0.5 block">
                            Lớp mới tạo sẽ tự động được gán vào tài khoản của bạn.
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm Lớp Mới</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Danh sách các lớp hiện tại */}
              <div>
                <h4 className="font-montserrat font-bold text-xs uppercase text-stone-700 tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-stone-500" />
                  Danh Sách Lớp Hiện Có ({classListToUse.length})
                </h4>

                {classListToUse.length === 0 ? (
                  <div className="p-6 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                    <p className="text-xs font-semibold text-stone-600">
                      Chưa có lớp học nào trong hệ thống. Hãy nhập thông tin ở khung trên để thêm lớp!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {classListToUse.map((c) => {
                      const studentCount = (c.students || []).length;
                      const manageable = canManageClass(c);
                      const myClass = isMyClass(c);

                      return (
                        <div
                          key={c.id}
                          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                            myClass
                              ? "bg-purple-50/40 border-purple-200"
                              : "bg-stone-50 border-stone-200"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#0F2942] text-amber-300 font-montserrat font-bold text-sm flex items-center justify-center shadow-xs">
                              {c.id}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-stone-900 text-xs">
                                  {formatClassName(c)}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 text-blue-800">
                                  Khối {c.grade || "11"}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                                  {studentCount} học sinh
                                </span>
                                {c.autoCreated && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-300">
                                    Lớp tự động tạo
                                  </span>
                                )}
                                {myClass && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-purple-100 text-purple-800">
                                    Lớp của bạn
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-stone-500 mt-0.5">
                                GVCN: <strong>{c.teacherName || "Chưa phân công"}</strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {manageable && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowClassManageModal(false);
                                  setRosterUploadTargetClass(c.id);
                                  setShowRosterUploadModal(true);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                                title="Tải lên danh sách học sinh cho lớp này"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Dán DS HS ({studentCount})</span>
                              </button>
                            )}

                            {manageable && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowClassManageModal(false);
                                  setEditingClass(c);
                                }}
                                className="p-1.5 rounded-lg text-stone-500 hover:text-purple-700 hover:bg-purple-100/70 border border-transparent hover:border-purple-200 transition cursor-pointer"
                                title={`Chỉnh sửa lớp ${formatClassName(c)}`}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}

                            {manageable && (
                              <button
                                type="button"
                                onClick={() => handleDeleteClass(c.id)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition cursor-pointer"
                                title={`Xóa lớp ${formatClassName(c)}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center justify-end">
              <button
                onClick={() => setShowClassManageModal(false)}
                className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs transition cursor-pointer"
              >
                Hoàn Tất & Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL CHỈNH SỬA THÔNG TIN LỚP HỌC (EDIT CLASS)
          ========================================================================= */}
      {editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-purple-900 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/30 border border-purple-400/40 flex items-center justify-center text-purple-200">
                  <Edit3 className="w-5 h-5 text-purple-200" />
                </div>
                <div>
                  <h3 className="font-montserrat font-bold text-base text-white">
                    Chỉnh Sửa Thông Tin Lớp Học
                  </h3>
                  <p className="text-xs text-purple-200 mt-0.5">
                    Mã Lớp: <span className="font-mono font-bold text-amber-300">{editingClass.id}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingClass(null)}
                className="p-2 rounded-xl text-purple-200 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateClass} className="p-6 space-y-4 text-xs text-stone-700">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Tên Hiển Thị Lớp <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editingClass.name || ""}
                  onChange={(e) => setEditingClass({ ...editingClass, name: e.target.value })}
                  placeholder="Ví dụ: Lớp 11A1"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Khối Lớp
                  </label>
                  <select
                    value={editingClass.grade || "11"}
                    onChange={(e) => setEditingClass({ ...editingClass, grade: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white cursor-pointer"
                  >
                    <option value="10">Khối 10</option>
                    <option value="11">Khối 11</option>
                    <option value="12">Khối 12</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Niên Khóa / Năm Học
                  </label>
                  <input
                    type="text"
                    value={editingClass.academicYear || "2025-2026"}
                    onChange={(e) => setEditingClass({ ...editingClass, academicYear: e.target.value })}
                    placeholder="2025-2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Giáo Viên Chủ Nhiệm (GVCN)
                </label>
                {isAdmin ? (
                  <select
                    value={editingClass.teacherName || "Chưa phân công"}
                    onChange={(e) => {
                      const selectedT = users.find((u) => u.name === e.target.value);
                      setEditingClass({
                        ...editingClass,
                        teacherName: e.target.value,
                        teacherId: selectedT?.id || null,
                        teacherEmail: selectedT?.email || ""
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-purple-600 bg-white cursor-pointer"
                  >
                    <option value="Chưa phân công">-- Chưa phân công --</option>
                    {availableTeachers.map((tName) => (
                      <option key={tName} value={tName}>
                        {tName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={editingClass.teacherName || currentUser?.name || ""}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-100 text-xs text-stone-600 cursor-not-allowed"
                  />
                )}
                {!isAdmin && (
                  <span className="text-[10px] text-gray-500 mt-0.5 block">
                    Giáo viên chỉ có thể cập nhật thông tin lớp của chính mình.
                  </span>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs transition cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu Thay Đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL TẢI LÊN / DÁN DANH SÁCH HỌC SINH (ROSTER UPLOAD 50+ HS)
          ========================================================================= */}
      {showRosterUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-blue-900 to-sky-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/30 border border-blue-400/40 flex items-center justify-center text-blue-200">
                  <UserPlus className="w-5 h-5 text-blue-200" />
                </div>
                <div>
                  <h3 className="font-montserrat font-bold text-base text-white">
                    Nhập Danh Sách Học Sinh (Roster 50+ HS)
                  </h3>
                  <p className="text-xs text-blue-200 mt-0.5">
                    Hệ thống tự động lọc bỏ số thứ tự (1., 01., HS01:) và tạo tài khoản đối chiếu
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRosterUploadModal(false)}
                className="p-2 rounded-xl text-blue-200 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSaveRosterUpload} className="p-6 overflow-y-auto space-y-4 text-xs text-stone-700 flex-1">
              {/* Chọn lớp đích */}
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Chọn Lớp Tiếp Nhận Danh Sách:
                </label>
                <select
                  value={rosterUploadTargetClass || (classListToUse[0]?.id || "")}
                  onChange={(e) => setRosterUploadTargetClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-bold text-xs bg-stone-50 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  {classListToUse.length === 0 ? (
                    <option value="">Chưa có lớp học nào trong hệ thống</option>
                  ) : (
                    classListToUse.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatClassName(c)} ({c.id}) — Hiện có {(c.students || []).length} học sinh
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Hướng dẫn dán */}
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 space-y-1">
                <div className="font-bold text-[11px] flex items-center gap-1.5 text-sky-900">
                  <CheckCircle2 className="w-4 h-4 text-sky-600" />
                  Hỗ trợ sao chép trực tiếp từ Excel, Word, Google Sheet hoặc Zalo:
                </div>
                <p className="text-[11px] text-sky-800 leading-relaxed">
                  Mỗi dòng là 1 học sinh. Thầy cô có thể giữ nguyên số thứ tự hoặc tiền tố (ví dụ <code>1. Nguyễn Văn A</code>, <code>02 - Trần Thị B</code>), hệ thống sẽ tự động làm sạch và xếp lớp đối chiếu chuẩn xác.
                </p>
              </div>

              {/* Khung dán danh sách */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-stone-700">
                    Dán Danh Sách Học Sinh (1 học sinh / dòng):
                  </label>
                  {rosterUploadText && (
                    <span className="text-[11px] font-bold text-blue-700">
                      🟢 Đã nhận diện {parseRosterText(rosterUploadText, rosterUploadTargetClass).length} học sinh
                    </span>
                  )}
                </div>
                <textarea
                  rows="9"
                  value={rosterUploadText}
                  onChange={(e) => setRosterUploadText(e.target.value)}
                  placeholder={`1. Nguyễn Văn An\n2. Trần Thị Bình\n3. Lê Hoàng Cường\n4. Phạm Thu Dung\n...`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-mono text-xs focus:outline-none focus:border-blue-600 leading-relaxed bg-white"
                  required
                />
              </div>

              {/* Preview 3 học sinh đầu tiên nhận diện được */}
              {rosterUploadText.trim() && (() => {
                const parsed = parseRosterText(rosterUploadText, rosterUploadTargetClass);
                if (parsed.length === 0) return null;
                return (
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                    <span className="text-[10px] font-extrabold uppercase text-stone-500 block mb-1">
                      Xem trước ({parsed.length} học sinh):
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {parsed.slice(0, 10).map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[11px] text-stone-700 font-medium"
                        >
                          {idx + 1}. {s.name} ({s.id})
                        </span>
                      ))}
                      {parsed.length > 10 && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-bold">
                          +{parsed.length - 10} học sinh khác...
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Footer buttons */}
              <div className="pt-2 flex items-center justify-between border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setShowRosterUploadModal(false)}
                  className="px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs transition cursor-pointer"
                >
                  Hủy Bỏ
                </button>

                <button
                  type="submit"
                  disabled={!rosterUploadText.trim()}
                  className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    Lưu Danh Sách Vào Lớp {rosterUploadTargetClass} (
                    {parseRosterText(rosterUploadText, rosterUploadTargetClass).length} HS)
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

