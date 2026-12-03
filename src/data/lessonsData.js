export const DEFAULT_TABS_CONFIG = [
  { id: "brand", label: "1. Tiêu Đề & Logo", visible: true, sectionId: "sec-header" },
  { id: "banner", label: "2. Ảnh Bìa Hero Banner", visible: true, sectionId: "sec-banner" },
  { id: "intro", label: "3. Khối Giới Thiệu & Chữ", visible: true, sectionId: "sec-intro" },
  { id: "reforms", label: "4. Ba Cuộc Cải Cách", visible: true, sectionId: "sec-reforms" },
  { id: "blocks", label: "5. Khối Mở Rộng Google Sites", visible: true, sectionId: "sec-custom-blocks" }
];

export const DEFAULT_MAIN_TABS = [
  {
    id: "home",
    title: "Trang Chủ",
    icon: "home",
    visible: true,
    isCore: true,
    sectionsConfig: [
      { id: "brand", label: "1. Tiêu Đề & Logo", visible: true, sectionId: "sec-header" },
      { id: "banner", label: "2. Ảnh Bìa Hero Banner", visible: true, sectionId: "sec-banner" },
      { id: "intro", label: "3. Khối Giới Thiệu & Chữ", visible: true, sectionId: "sec-intro" },
      { id: "reforms", label: "4. Ba Cuộc Cải Cách", visible: true, sectionId: "sec-reforms" },
      { id: "blocks", label: "5. Khối Mở Rộng Google Sites", visible: true, sectionId: "sec-custom-blocks" }
    ],
    typography: {
      headingFont: "montserrat",
      headingSize: "28px",
      headingColor: "#8B1A1A",
      descFont: "lobster",
      descSize: "24px",
      descColor: "#0F2942",
      pageBgColor: "#F7F3E8"
    }
  },
  {
    id: "ho-quy-ly",
    title: "Hồ Quý Ly",
    reformId: "ho-quy-ly",
    icon: "crown",
    visible: true,
    isCore: true,
    subtitle: "Cải cách kinh tế - xã hội đột phá cuối thế kỷ XIV - đầu thế kỷ XV",
    sectionsConfig: [
      { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
      { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
      { id: "content", label: "3. Nội Dung Cải Cách Đột Phá", visible: true },
      { id: "significance", label: "4. Ý Nghĩa & Bài Học Lịch Sử", visible: true },
      { id: "resources", label: "5. Tư Liệu Số Hóa & Khảo Sát", visible: true }
    ],
    typography: {
      headingFont: "cinzel",
      headingSize: "32px",
      headingColor: "#8B1A1A",
      descFont: "serif",
      descSize: "18px",
      descColor: "#1E293B",
      pageBgColor: "#FBF8EE"
    }
  },
  {
    id: "le-thanh-tong",
    title: "Lê Thánh Tông",
    reformId: "le-thanh-tong",
    icon: "scroll",
    visible: true,
    isCore: true,
    subtitle: "Đỉnh cao thiết chế quân chủ tập quyền và kỷ nguyên thịnh trị thế kỷ XV",
    sectionsConfig: [
      { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
      { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
      { id: "content", label: "3. Nội Dung Cải Cách Đỉnh Cao", visible: true },
      { id: "significance", label: "4. Ý Nghĩa & Luật Hồng Đức", visible: true },
      { id: "resources", label: "5. Tư Liệu Số Hóa & Khảo Sát", visible: true }
    ],
    typography: {
      headingFont: "montserrat",
      headingSize: "32px",
      headingColor: "#0F2942",
      descFont: "sans",
      descSize: "18px",
      descColor: "#1E293B",
      pageBgColor: "#F8FAFC"
    }
  },
  {
    id: "minh-mang",
    title: "Minh Mạng",
    reformId: "minh-mang",
    icon: "landmark",
    visible: true,
    isCore: true,
    subtitle: "Cuộc đại cải cách hành chính và thống nhất địa giới 30 tỉnh thế kỷ XIX",
    sectionsConfig: [
      { id: "overview", label: "1. Thông Tin & Ảnh Đại Diện", visible: true },
      { id: "context", label: "2. Bối Cảnh Lịch Sử", visible: true },
      { id: "content", label: "3. Đại Cải Tổ Hành Chính 30 Tỉnh", visible: true },
      { id: "significance", label: "4. Ý Nghĩa Thống Nhất Quốc Gia", visible: true },
      { id: "resources", label: "5. Tư Liệu Số Hóa & Khảo Sát", visible: true }
    ],
    typography: {
      headingFont: "serif",
      headingSize: "32px",
      headingColor: "#8B1A1A",
      descFont: "merriweather",
      descSize: "18px",
      descColor: "#1E293B",
      pageBgColor: "#FAF7EE"
    }
  }
];

export const DEFAULT_CUSTOM_BLOCKS = [
  {
    id: "block-notice-1",
    type: "notice",
    visible: true,
    title: "Dặn dò của Giáo viên Bộ môn Lịch sử",
    badge: "Thông báo quan trọng",
    content: "Các em học sinh khối 11 lưu ý: Trước khi lên lớp, hãy đọc kỹ tư liệu tóm tắt của từng cuộc cải cách bên dưới, chọn đánh giá mức độ hiểu bài và gửi câu hỏi thắc mắc. Giáo viên sẽ tổng hợp để giải đáp trực tiếp trong tiết học tới!",
    style: "amber", // 'amber' | 'crimson' | 'blue' | 'green'
    icon: "bell"
  },
  {
    id: "block-quote-1",
    type: "quote",
    visible: true,
    quote: "Dân là gốc của nước, nước lấy dân làm gốc. Việc cải cách cốt ở chỗ ích quốc lợi dân, mở mang dân trí và chấn hưng sĩ khí.",
    author: "Lời dặn của tiền nhân trong tiến trình canh tân đất nước",
    style: "traditional"
  },
  {
    id: "block-video-1",
    type: "video",
    visible: true,
    title: "Phim Tư liệu Lịch sử: Những Dấu Mốc Canh Tân Đại Việt",
    subtitle: "Tư liệu bổ trợ Chủ đề 5 - Lịch sử 11",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ", // Giáo viên có thể đổi link Youtube bất kỳ
    description: "Video tổng hợp bối cảnh lịch sử, nguyên nhân sâu xa và tác động của ba cuộc cải cách lớn: Hồ Quý Ly, Lê Thánh Tông và Minh Mạng đối với sự phát triển của thể chế chính trị và văn hóa dân tộc."
  },
  {
    id: "block-faq-1",
    type: "faq",
    visible: true,
    title: "Góc Tư duy & Câu hỏi Gợi mở",
    subtitle: "Dành cho các nhóm thảo luận tại lớp",
    items: [
      {
        q: "Tại sao cải cách của Hồ Quý Ly tiến bộ nhưng lại nhanh chóng thất bại?",
        a: "Hồ Quý Ly có nhiều ý tưởng đi trước thời đại (như tiền giấy Thông bảo hội sao, hạn điền, hạn nô), song cải cách diễn ra quá dồn dập, chạm tới đặc quyền của tầng lớp quý tộc Trần và quan trọng nhất là chưa thu phục được trọn vẹn lòng dân trong bối cảnh quân Minh xâm lược."
      },
      {
        q: "Điểm cốt lõi giúp cuộc cải cách của vua Lê Thánh Tông đạt đỉnh cao thịnh trị là gì?",
        a: "Đó là việc hoàn thiện bộ máy quân chủ chuyên chế tập quyền cao độ, tuyển chọn quan lại nghiêm ngặt qua khoa cử, tinh gọn hành chính với 13 đạo thừa tuyên và đỉnh cao là bộ luật Hồng Đức (Quốc triều hình luật) mang tính nhân văn sâu sắc."
      },
      {
        q: "Ý nghĩa của cuộc đại cải cách hành chính thời vua Minh Mạng (1831 - 1832) đối với Việt Nam ngày nay?",
        a: "Minh Mạng đã xóa bỏ chế độ Tổng trấn (Bắc Thành, Gia Định Thành), chia cả nước thành 30 tỉnh và 1 phủ Thừa Thiên, đặt nền móng thống nhất hành chính chặt chẽ trên toàn lãnh thổ mà phân cấp hành chính hiện đại vẫn kế thừa."
      }
    ]
  },
  {
    id: "block-resources-1",
    type: "resources",
    visible: true,
    title: "Kho Học liệu & Tư liệu Mở Rộng",
    subtitle: "Tài liệu số hóa hỗ trợ giáo viên và học sinh tra cứu",
    links: [
      {
        name: "Sách giáo khoa Lịch sử 11 (Chuyên đề học tập)",
        type: "PDF Giáo trình",
        url: "#",
        tag: "Chính khóa"
      },
      {
        name: "Toàn văn Quốc triều hình luật (Luật Hồng Đức) - Bản dịch Viện Sử học",
        type: "Tư liệu cổ",
        url: "#",
        tag: "Tư liệu quý"
      },
      {
        name: "Bản đồ phân chia 30 tỉnh thời vua Minh Mạng (Năm 1831 - 1832)",
        type: "Bản đồ số",
        url: "#",
        tag: "Trực quan"
      }
    ]
  }
];

export const LANDING_PAGE_DATA = {
  projectTitle: "ĐẠI VIỆT DUY TÂN",
  headerSubtitle: "Không Gian Học Liệu Số Lịch Sử 11",
  headerTheme: "crimson", // 'crimson' | 'navy' | 'gold' | 'dark'
  logoUrl: "/images/Logo.jpg",
  heroBannerUrl: "/images/banner-bia.jpg",
  showHeroBanner: true,
  heroCtaText: "Khám phá Không gian Học liệu",
  sectionBgUrl: "/images/bg-section.jpg",
  
  // Quản lý Tiêu đề chính (Font, Cỡ, Màu)
  mainHeading: "BA CUỘC CẢI CÁCH LỚN TRƯỚC NĂM 1858",
  headingFont: "montserrat", // 'montserrat' | 'serif' | 'lobster' | 'cinzel' | 'merriweather' | 'charm' | 'sans'
  headingSize: "28px",       // '22px' | '26px' | '28px' | '32px' | '36px' | '42px'
  headingColor: "#8B1A1A",   // Mã màu HEX
  
  // Quản lý Lời chào mừng (Font, Cỡ, Màu)
  welcomeDescription:
    "Chào mừng các em đến với không gian học liệu số Chủ đề 5 – Lịch sử 11. Tại đây, chúng ta sẽ cùng giải mã ba dấu mốc cải cách vĩ đại trong lịch sử Việt Nam: Hồ Quý Ly (thế kỷ XIV–XV) với tư duy kinh tế - xã hội đột phá; Lê Thánh Tông (thế kỷ XV) với bộ máy quân chủ tập quyền kiểu mẫu và Quốc triều hình luật; cùng Minh Mạng (thế kỷ XIX) với cuộc đại cải tổ hành chính thống nhất quốc gia. Hãy cùng khám phá tư liệu, tương tác và rút ra những bài học lịch sử có giá trị nhé!",
  descFont: "lobster",       // 'lobster' | 'charm' | 'serif' | 'merriweather' | 'sans'
  descSize: "24px",          // '16px' | '18px' | '20px' | '22px' | '24px' | '26px'
  descColor: "#0F2942",      // Mã màu HEX
  
  pageBgColor: "#F7F3E8",    // '#F7F3E8' | '#FFFFFF' | '#FAF5EE' | '#F4EFE6'
  logoPosition: "left",      // 'left' | 'right' | 'center'
  showIntroSection: true,

  // Quản lý Các Tab nội dung chính (Trang Chủ, Hồ Quý Ly, Lê Thánh Tông, Minh Mạng...)
  mainTabs: DEFAULT_MAIN_TABS,

  // Quản lý Các Tab phân mục hiển thị và thứ tự của Trang Chủ (Home)
  tabsConfig: DEFAULT_TABS_CONFIG,

  // Quản lý Chế độ xuất bản
  enableQuickDemoLogin: false,
  isProductionMode: true,

  reformsList: [
    {
      id: "ho-quy-ly",
      title: "HỒ QUÝ LY",
      period: "Thế kỷ XIV – XV",
      summary:
        "Cuộc cải cách toàn diện, táo bạo nhằm giải quyết cuộc khủng hoảng cuối thời Trần và củng cố quốc phòng trước nguy cơ xâm lược.",
      imageUrl: "/images/ho-quy-ly.jpg",
      isReady: true,
      tag: "Kinh tế - Xã hội đột phá",
      sections: [
        {
          id: "context",
          title: "Bối cảnh lịch sử",
          content: "Cuối thế kỷ XIV, nhà Trần suy thoái nghiêm trọng, ngân khố cạn kiệt, nông dân khởi nghĩa khắp nơi. Hồ Quý Ly nắm quyền thực hiện cải cách toàn diện để cứu vãn đất nước.",
          blocks: [
            {
              id: "blk-hql-ctx-1",
              type: "text",
              title: "Khủng hoảng sâu sắc cuối triều Trần",
              content: "Cuối thế kỷ XIV, Đại Việt dưới triều đại nhà Trần lâm vào khủng hoảng toàn diện: vua quan bất tài, ruộng đất bị hào tộc lấn chiếm, ngân khố khánh kiệt, nông dân nổi dậy khởi nghĩa khắp nơi. Đặc biệt, nguy cơ ngoại xâm từ nhà Minh ngày càng cận kề, đặt nền độc lập dân tộc trước thử thách mất còn.",
              style: "normal",
              isRequired: true,
              minStudyTime: 20
            },
            {
              id: "blk-hql-ctx-2",
              type: "media-text",
              title: "Thành Tây Đô - Pháo đài đá kiên cố bậc nhất",
              content: "Để chuẩn bị kháng chiến lâu dài và dời đô khỏi Thăng Long, Hồ Quý Ly cho xây dựng Thành Nhà Hồ (Vĩnh Lộc, Thanh Hóa) bằng các khối đá vôi nguyên khối chỉ trong vỏn vẹn 3 tháng. Đây là công trình kiến trúc quân sự kỳ vĩ được UNESCO vinh danh là Di sản Văn hóa Thế giới.",
              imageUrl: "/images/banner-bia.jpg",
              caption: "Di sản Thành Nhà Hồ (Thanh Hóa) - Biểu tượng kiến trúc quân sự thời Hồ",
              layout: "left",
              isRequired: true,
              minStudyTime: 25
            },
            {
              id: "blk-hql-ctx-3",
              type: "video",
              title: "Phim Tư Liệu: Hồ Quý Ly & Khát Vọng Canh Tân Dang Dở",
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              description: "Tư liệu tóm lược những biến động chính trị xã hội dẫn đến quyết định cải cách táo bạo của Hồ Quý Ly.",
              isRequired: false,
              minStudyTime: 30
            }
          ]
        },
        {
          id: "content",
          title: "Nội dung cải cách đột phá",
          content: "Phát hành tiền giấy Thông bảo hội sao (năm 1396), ban hành chính sách hạn điền, hạn nô, cải cách thi cử chữ Nôm, xây dựng Thành Tây Đô kiên cố.",
          blocks: [
            {
              id: "blk-hql-cnt-1",
              type: "text",
              title: "Chiến lược cải tổ toàn diện và quyết liệt",
              content: "Hồ Quý Ly là một trong những nhà cải cách quyết liệt nhất trong lịch sử, triển khai đồng bộ từ thể chế chính trị, tài chính kinh tế, đến quân sự quốc phòng và văn hóa giáo dục.",
              style: "normal"
            },
            {
              id: "blk-hql-cnt-2",
              type: "columns-2",
              col1: {
                title: "💰 Kinh Tế & Tiền Tệ",
                content: "• Năm 1396: Phát hành tiền giấy 'Thông bảo hội sao' đầu tiên của Việt Nam, cấm lưu hành tiền đồng.\n• Chính sách 'Hạn điền': Giới hạn diện tích sở hữu ruộng đất của quý tộc, thu hồi ruộng thừa chia cho dân nghèo.\n• Chính sách 'Hạn nô': Buộc quý tộc khai báo và giảm bớt số lượng gia nô phục vụ.",
                tag: "Đột phá thế kỷ XIV"
              },
              col2: {
                title: "⚔️ Quân Sự, Văn Hóa & Giáo Dục",
                content: "• Sáng chế súng 'Thần cơ thương pháo' do Hồ Nguyên Trừng chế tạo có uy lực vượt trội.\n• Đóng chiến thuyền hai tầng 'Cổ lâu thuyền'.\n• Đề cao chữ Nôm, dịch kinh Thư ra quốc ngữ để dạy vua và thái tử.\n• Đổi mới thi cử: Bổ sung môn Toán học và chú trọng nhân tài thực học thay vì từ chương.",
                tag: "Tiến bộ vượt bậc"
              }
            },
            {
              id: "blk-hql-cnt-3",
              type: "callout",
              title: "Điểm Sáng Tư Tưởng: Phát Hành Tiền Giấy Đầu Tiên",
              content: "Việc lưu hành tiền giấy Thông bảo hội sao trước châu Âu hàng thế kỷ minh chứng cho tư duy tài chính xuất chúng của Hồ Quý Ly, hướng tới nền kinh tế tiền tệ năng động và thống nhất chủ quyền tài chính quốc gia.",
              style: "amber"
            }
          ]
        },
        {
          id: "significance",
          title: "Ý nghĩa & Bài học lịch sử",
          content: "Tư tưởng duy tân tiến bộ, táo bạo nhưng thiếu cơ sở thực tiễn vững chắc và lòng dân, để lại bài học sâu sắc về 'khoan thư sức dân'.",
          blocks: [
            {
              id: "blk-hql-sig-1",
              type: "callout",
              title: "Lời Rút Ra Từ Lịch Sử: Sức Mạnh Lòng Dân",
              content: "'Thần không sợ đánh, chỉ sợ lòng dân không theo' — Lời đáp bất hủ của Tả Tướng quốc Hồ Nguyên Trừng với phụ hoàng Hồ Quý Ly mãi là bài học xương máu về việc bất kỳ cuộc cải cách nào cũng phải lấy dân làm gốc.",
              style: "crimson"
            },
            {
              id: "blk-hql-sig-2",
              type: "text",
              title: "Giá Trị Trường Tồn Của Cuộc Canh Tân",
              content: "Dù triều Hồ sụp đổ chóng vánh trước quân xâm lược Minh do chưa quy tụ được khối đại đoàn kết toàn dân, những ý tưởng duy tân của Hồ Quý Ly đã giáng đòn chí mạng vào đặc quyền quý tộc cổ hủ, khẳng định tinh thần tự cường và mở đường cho những cải cách thời Hậu Lê.",
              style: "normal"
            }
          ]
        },
        {
          id: "resources",
          title: "Tư liệu mở rộng & Khảo sát",
          content: "Tư liệu bổ trợ chuyên sâu về thời Hồ và hệ thống khảo sát tương tác học sinh.",
          blocks: [
            {
              id: "blk-hql-res-1",
              type: "resource-list",
              title: "Kho Hồ Sơ Di Sản & Tư Liệu Khảo Cứu",
              items: [
                { name: "Khảo cứu Di sản Thế giới Thành Nhà Hồ (UNESCO)", type: "Tài liệu số", url: "https://vi.wikipedia.org/wiki/Th%C3%A0nh_nh%C3%A0_H%E1%BB%93", tag: "Di sản thế giới" },
                { name: "Tư liệu Tiền giấy Thông bảo hội sao (1396)", type: "Tư liệu cổ", url: "#", tag: "Kinh tế lịch sử" },
                { name: "Phim tài liệu VTV: Súng Thần Cơ và Hồ Nguyên Trừng", type: "YouTube", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", tag: "Khoa học quốc phòng" }
              ]
            },
            {
              id: "blk-hql-res-2",
              type: "embed",
              title: "Phiếu Khảo Sát & Thu Hoạch Học Tập: Cải Cách Hồ Quý Ly",
              description: "Học sinh thực hiện phiếu trả lời trực tuyến dưới đây để hệ thống tự động ghi nhận mức độ hiểu bài và gửi về cho thầy cô.",
              url: "https://docs.google.com/forms/d/e/1FAIpQLSc-sample/viewform?embedded=true",
              height: 540,
              provider: "google-form"
            }
          ]
        }
      ]
    },
    {
      id: "le-thanh-tong",
      title: "LÊ THÁNH TÔNG",
      period: "Thế kỷ XV",
      summary:
        "Cuộc cải tổ bộ máy hành chính quy mô lớn, đề cao Nho học và hoàn thiện hệ thống pháp luật, đưa Đại Việt đạt tới kỷ nguyên thịnh trị.",
      imageUrl: "/images/le-thanh-tong.jpg",
      isReady: true,
      tag: "Đỉnh cao Quân chủ Tập quyền",
      sections: [
        {
          id: "context",
          title: "Bối cảnh lịch sử",
          content: "Sau khởi nghĩa Lam Sơn và thời kỳ đầu Hậu Lê, bộ máy nhà nước cần được chuẩn hóa để duy trì sự ổn định lâu dài và bảo vệ chủ quyền biên giới.",
          blocks: [
            {
              id: "blk-ltt-ctx-1",
              type: "text",
              title: "Yêu Cầu Hoàn Thiện Thể Chế Thời Kỳ Hậu Lê",
              content: "Sau thắng lợi vẻ vang của cuộc khởi nghĩa Lam Sơn, triều đình nhà Lê phải đối mặt với nhiều mâu thuẫn nội bộ giữa tầng lớp công thần khai quốc và nhu cầu xây dựng một thể chế văn trị chính quy. Đất nước cần một vị minh quân đủ bản lĩnh để cải cách triệt để bộ máy cai trị.",
              style: "normal"
            },
            {
              id: "blk-ltt-ctx-2",
              type: "media-text",
              title: "Minh Quân Lê Thánh Tông (Niên hiệu Hồng Đức)",
              content: "Lên ngôi năm 1460, vua Lê Thánh Tông đã mở ra kỷ nguyên thịnh trị Hồng Đức kéo dài 37 năm. Ông không chỉ là nhà cải cách kiệt xuất mà còn là nhà văn hóa lớn, chủ soái Tao Đàn nhị thập bát tú, đưa văn hóa và quốc lực Đại Việt đạt tầm cao chói lọi.",
              imageUrl: "/images/le-thanh-tong.jpg",
              caption: "Chân dung Hoàng đế Lê Thánh Tông (1442 - 1497) - Đỉnh cao thịnh trị Hồng Đức",
              layout: "left"
            }
          ]
        },
        {
          id: "content",
          title: "Nội dung cải cách đỉnh cao",
          content: "Xóa bỏ các chức quan trung gian lộng quyền, chia cả nước thành 13 đạo thừa tuyên, biên soạn bộ luật Hồng Đức, lập bản đồ Hồng Đức, đề cao Nho giáo và khoa cử.",
          blocks: [
            {
              id: "blk-ltt-cnt-1",
              type: "columns-2",
              col1: {
                title: "🏛️ Thiết Chế Tập Quyền & 13 Đạo Thừa Tuyên",
                content: "• Bãi bỏ chức Tể tướng, quyền lực tối cao tập trung vào Hoàng đế.\n• Tổ chức Lục Bộ (Lại, Hộ, Lễ, Binh, Hình, Công) phụ trách trực tiếp các lĩnh vực sự vụ.\n• Thành lập Lục Khoa và Lục Tự để giám sát, phản biện chéo ngăn ngừa lạm quyền.\n• Chia cả nước thành 13 Đạo Thừa Tuyên, đặt Tam ty (Đô ty, Thừa ty, Hiến ty) kiểm soát minh bạch.",
                tag: "Hành chính kiểu mẫu"
              },
              col2: {
                title: "⚖️ Quốc Triều Hình Luật (Luật Hồng Đức)",
                content: "• Bộ luật tiến bộ và toàn diện nhất thời trung đại với 722 điều luật chuẩn mực.\n• Bảo vệ quyền lợi phụ nữ, quyền thừa kế và bảo trợ các đối tượng yếu thế trong xã hội.\n• Trừng trị nghiêm khắc tệ quan lại tham nhũng, hà lạm công quỹ.\n• Xác lập Bản đồ Hồng Đức khẳng định chủ quyền lãnh thổ biển đảo thiêng liêng.",
                tag: "Đỉnh cao pháp quyền"
              }
            },
            {
              id: "blk-ltt-cnt-2",
              type: "video",
              title: "Phim Tư Liệu: Kỷ Nguyên Thịnh Trị Hồng Đức Vua Lê Thánh Tông",
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              description: "Học sinh theo dõi các cải tổ đỉnh cao về hành chính 13 đạo thừa tuyên và thi cử khoa cử tuyển chọn nhân tài."
            }
          ]
        },
        {
          id: "significance",
          title: "Ý nghĩa & Bài học lịch sử",
          content: "Đặt nền móng thể chế vững chắc cho một quốc gia pháp quyền thời trung đại, khẳng định chủ quyền lãnh thổ thiêng liêng 'một thước núi, một tấc sông'.",
          blocks: [
            {
              id: "blk-ltt-sig-1",
              type: "callout",
              title: "Lời Căn Dặn Thiêng Liêng Về Chủ Quyền",
              content: "'Một thước núi, một tấc sông của ta, lẽ nào lại nên tự tiện vứt bỏ? Ngươi phải kiên quyết tranh biện, chớ cho họ lấn dần. Nếu họ không nghe, còn có thể sai sứ sang tận kinh đô Bắc triều trình bày rõ lẽ phải trái. Nếu ngươi dám đem một thước một tấc đất của Thái Tổ làm mồi cho giặc, thì tội phải tru di!' — Lời vua Lê Thánh Tông căn dặn quan giữ biên cương.",
              style: "crimson"
            },
            {
              id: "blk-ltt-sig-2",
              type: "text",
              title: "Mô Hình Nhà Nước Pháp Quyền Truyền Thống",
              content: "Cuộc cải cách của Lê Thánh Tông đã đưa chế độ quân chủ chuyên chế Đại Việt lên đỉnh cao hoàng kim, kết hợp nhuần nhuyễn giữa 'Đức trị' và 'Pháp trị', để lại những giá trị trường tồn về nghệ thuật trị quốc và gìn giữ non sông.",
              style: "normal"
            }
          ]
        },
        {
          id: "resources",
          title: "Tư liệu mở rộng & Khảo sát",
          content: "Tư liệu số hóa Luật Hồng Đức, Bản đồ Hồng Đức và góc khảo sát học tập.",
          blocks: [
            {
              id: "blk-ltt-res-1",
              type: "resource-list",
              title: "Hồ Sơ Tư Liệu Cổ Thời Hồng Đức",
              items: [
                { name: "Toàn văn Quốc triều hình luật (Bản dịch Viện Sử học)", type: "Tài liệu quý", url: "#", tag: "Pháp luật cổ" },
                { name: "Bản đồ Hồng Đức năm 1490 (Bản số hóa)", type: "Bản đồ cổ", url: "#", tag: "Chủ quyền quốc gia" },
                { name: "Văn bia Tiến sĩ Văn Miếu Quốc Tử Giám", type: "Di sản tư liệu", url: "#", tag: "Khoa cử Đại Việt" }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "minh-mang",
      title: "MINH MẠNG",
      period: "Thế kỷ XIX",
      summary:
        "Công cuộc kiện toàn bộ máy nhà nước quân chủ chuyên chế và cải tổ địa giới hành chính thống nhất của vương triều Nguyễn.",
      imageUrl: "/images/minh-mang.jpg",
      isReady: true,
      tag: "Thống nhất Hành chính Quốc gia",
      sections: [
        {
          id: "context",
          title: "Bối cảnh lịch sử",
          content: "Đầu thời Nguyễn, quyền lực trung ương còn phân tán ở Bắc Thành và Gia Định Thành. Vua Minh Mạng muốn thiết lập một hệ thống quản lý tập trung, quy củ từ triều đình tới địa phương.",
          blocks: [
            {
              id: "blk-mm-ctx-1",
              type: "text",
              title: "Tình Hình Phân Quyền Phức Tạp Đầu Thời Nguyễn",
              content: "Đầu thế kỷ XIX, sau khi thống nhất non sông, triều đình nhà Nguyễn tạm chia đất nước thành 3 vùng quản trị: Triều đình Huế chỉ trực tiếp quản lý miền Trung, trong khi miền Bắc do Bắc Thành cai quản và miền Nam do Gia Định Thành phụ trách. Quyền lực địa phương quá lớn, tiềm ẩn nguy cơ cát cứ đe dọa sự ổn định quốc gia.",
              style: "normal"
            },
            {
              id: "blk-mm-ctx-2",
              type: "media-text",
              title: "Quyết Tâm Thống Nhất Hành Chính Toàn Quốc",
              content: "Vua Minh Mạng (trị vì 1820 - 1841) là một vị vua cương trực, tận tụy và có tầm nhìn quản trị sắc bén. Ông quyết tâm xóa bỏ chế độ Tổng trấn phân quyền, thu trọn quyền lực về triều đình trung ương và phân định lại ranh giới hành chính khoa học trên cả nước.",
              imageUrl: "/images/minh-mang.jpg",
              caption: "Hoàng đế Minh Mạng (1791 - 1841) - Nhà cải cách hành chính quy mô nhất thời cận đại",
              layout: "left"
            }
          ]
        },
        {
          id: "content",
          title: "Nội dung đại cải tổ 30 tỉnh",
          content: "Thành lập Cơ Mật viện, Nội các; xóa bỏ Bắc Thành và Gia Định Thành; chia cả nước thành 30 tỉnh và 1 phủ Thừa Thiên (1831-1832); chuẩn hóa ngạch quan lại và chế độ giám sát.",
          blocks: [
            {
              id: "blk-mm-cnt-1",
              type: "columns-2",
              col1: {
                title: "🏛️ Thiết Chế Trung Ương: Nội Các & Cơ Mật Viện",
                content: "• Năm 1829: Thành lập Nội các xử lý văn thư và lưu trữ công văn hoàng triều.\n• Năm 1834: Thành lập Viện Cơ Mật — cơ quan tham mưu tối cao về quân sự và chính trị cơ mật.\n• Hoàn thiện Đô Sát Viện giám sát phẩm hạnh quan lại, kiểm tra sổ sách công minh.",
                tag: "Trung ương tập quyền"
              },
              col2: {
                title: "🗺️ Đại Cải Tổ Địa Giới 30 Tỉnh (1831 - 1832)",
                content: "• Bãi bỏ hoàn toàn chế độ Tổng trấn Bắc Thành và Gia Định Thành.\n• Năm 1831: Chia miền Bắc từ Quảng Trị trở ra thành 18 tỉnh.\n• Năm 1832: Chia miền Nam từ Thừa Thiên trở vào thành 12 tỉnh.\n• Toàn quốc thống nhất gồm 30 tỉnh và 1 phủ Thừa Thiên (kinh sư), do Tổng đốc và Tuần phủ đứng đầu.",
                tag: "Thống nhất lãnh thổ"
              }
            },
            {
              id: "blk-mm-cnt-2",
              type: "video",
              title: "Phim Tư Liệu: Cuộc Đại Cải Cách Hành Chính Năm 1831-1832",
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              description: "Tư liệu minh họa quá trình chia lại địa giới 30 tỉnh và ý nghĩa cấu trúc hành chính cho tới hiện đại."
            }
          ]
        },
        {
          id: "significance",
          title: "Ý nghĩa & Bài học lịch sử",
          content: "Thống nhất cơ cấu hành chính toàn vẹn trên phạm vi cả nước, tạo tiền đề cho sự phân định địa giới hành chính các tỉnh thành Việt Nam cho tới ngày nay.",
          blocks: [
            {
              id: "blk-mm-sig-1",
              type: "callout",
              title: "Nền Tảng Địa Giới Hành Chính Việt Nam Hiện Đại",
              content: "Cuộc cải cách của vua Minh Mạng đã hoàn tất quá trình nhất thể hóa nhà nước trên phạm vi toàn lãnh thổ, đặt nền móng vững chắc cho ranh giới và phân cấp hành chính của các tỉnh thành Việt Nam cơ bản duy trì cho đến ngày nay.",
              style: "amber"
            },
            {
              id: "blk-mm-sig-2",
              type: "text",
              title: "Bài Học Sâu Sắc Về Quản Trị Công",
              content: "Minh Mạng để lại bài học lớn về việc chuẩn hóa ngạch quan lại, chế độ khảo khóa nghiêm minh và nguyên tắc điều hành tập trung thông suốt từ trung ương tới địa phương.",
              style: "normal"
            }
          ]
        },
        {
          id: "resources",
          title: "Tư liệu mở rộng & Khảo sát",
          content: "Bản đồ số 30 tỉnh thời Minh Mạng, Châu bản triều Nguyễn và khảo sát học tập.",
          blocks: [
            {
              id: "blk-mm-res-1",
              type: "resource-list",
              title: "Kho Tư Liệu Địa Dư & Châu Bản Triều Nguyễn",
              items: [
                { name: "Bản đồ phân chia 30 tỉnh và 1 phủ Thừa Thiên (1832)", type: "Bản đồ số", url: "#", tag: "Địa dư học" },
                { name: "Khâm định Đại Nam hội điển sự lệ (Bản dịch)", type: "Cổ thư", url: "#", tag: "Quy chế hành chính" },
                { name: "Châu bản triều Nguyễn - Di sản Ký ức Thế giới UNESCO", type: "Tài liệu lưu trữ", url: "#", tag: "UNESCO" }
              ]
            }
          ]
        }
      ]
    }
  ],

  customBlocks: DEFAULT_CUSTOM_BLOCKS
};

export const getEmbedYoutubeUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (trimmed.includes("/embed/")) return trimmed;
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([\w-]{11})/);
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}`;
  }
  return trimmed;
};

export const extractIframeSrc = (input) => {
  if (!input || typeof input !== "string") return "";
  const trimmed = input.trim();
  if (/<iframe/i.test(trimmed)) {
    const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) {
      return srcMatch[1].trim();
    }
  }
  return trimmed;
};

export const getEmbedPlatformInfo = (rawInput) => {
  const url = extractIframeSrc(rawInput).toLowerCase();
  if (!url) return { id: "none", label: "Liên kết", badgeClass: "bg-stone-100 text-stone-700" };
  if (url.includes("liveworksheets.com")) {
    return {
      id: "liveworksheets",
      label: "Liveworksheets",
      badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
      prefersExternalCard: true,
      tip: "Liveworksheets chặn nhúng iframe trên website ngoài (refused to connect). Hệ thống tự động dùng Thẻ mở bài tập trực tiếp để học sinh bấm làm bài ngay không bị lỗi."
    };
  }
  if (url.includes("docs.google.com/forms")) {
    return { id: "google-form", label: "Google Forms", badgeClass: "bg-purple-100 text-purple-900 border-purple-200" };
  }
  if (url.includes("docs.google.com") || url.includes("drive.google.com")) {
    return { id: "google-docs", label: "Google Docs/Drive", badgeClass: "bg-blue-100 text-blue-900 border-blue-200" };
  }
  if (url.includes("wordwall.net")) {
    return { id: "wordwall", label: "Wordwall", badgeClass: "bg-indigo-100 text-indigo-900 border-indigo-200" };
  }
  if (url.includes("padlet.com")) {
    return { id: "padlet", label: "Padlet", badgeClass: "bg-rose-100 text-rose-900 border-rose-200" };
  }
  if (url.includes("quizizz.com") || url.includes("wayground.com")) {
    return { id: "quizizz", label: "Quizizz", badgeClass: "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200" };
  }
  if (url.includes("canva.com")) {
    return { id: "canva", label: "Canva", badgeClass: "bg-cyan-100 text-cyan-900 border-cyan-200" };
  }
  if (url.includes("genial.ly") || url.includes("genially.com")) {
    return { id: "genially", label: "Genially", badgeClass: "bg-amber-100 text-amber-900 border-amber-200" };
  }
  if (url.includes("azota.vn")) {
    return { id: "azota", label: "Azota", badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200" };
  }
  return { id: "external", label: "Học liệu số", badgeClass: "bg-stone-100 text-stone-800 border-stone-200" };
};

export const getEmbedUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  let trimmed = extractIframeSrc(url);
  if (!trimmed) return "";

  // Liveworksheets: giữ nguyên link /c?... hoặc /embed/..., chuẩn hóa https
  if (trimmed.includes("liveworksheets.com")) {
    trimmed = trimmed.replace(/^http:\/\//i, "https://");
    return trimmed;
  }

  // Wordwall: chuyển /resource/<id> -> /embed/<id>
  const wordwallMatch = trimmed.match(/wordwall\.net\/(?:[a-z-]+\/)?resource\/(\d+)/i);
  if (wordwallMatch && wordwallMatch[1]) {
    return `https://wordwall.net/embed/${wordwallMatch[1]}`;
  }

  // Canva: thêm ?embed nếu là link /view
  if (trimmed.includes("canva.com/design/") && trimmed.includes("/view") && !trimmed.includes("embed")) {
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${sep}embed`;
  }

  // Google Form: Ensure embedded=true is appended
  if (trimmed.includes("docs.google.com/forms")) {
    if (trimmed.includes("embedded=true")) return trimmed;
    const separator = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${separator}embedded=true`;
  }

  // Google Slides / Docs / Sheets
  if (trimmed.includes("docs.google.com/presentation/")) {
    return trimmed.replace(/\/(edit|view).*$/i, "/embed?start=false&loop=false&delayms=3000");
  }
  if (trimmed.includes("docs.google.com/document/") || trimmed.includes("docs.google.com/spreadsheets/")) {
    return trimmed.replace(/\/edit.*$/i, "/preview");
  }

  // Google Drive file preview
  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveMatch && driveMatch[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }

  // YouTube video
  if (trimmed.includes("youtube.com") || trimmed.includes("youtu.be")) {
    return getEmbedYoutubeUrl(trimmed);
  }
  return trimmed;
};

export const createDefaultSectionBlock = (type) => {
  const ts = Date.now();
  let blockData = {};
  switch (type) {
    case "text":
      blockData = {
        id: `blk-text-${ts}`,
        type: "text",
        title: "Tiêu đề đoạn văn",
        content: "Nhập nội dung phân tích bài giảng chi tiết tại đây...",
        style: "normal" // 'normal' | 'highlight' | 'quote'
      };
      break;
    case "image":
      blockData = {
        id: `blk-img-${ts}`,
        type: "image",
        imageUrl: "/images/banner-bia.jpg",
        caption: "Hình ảnh tư liệu lịch sử minh họa",
        aspect: "full" // 'full' | 'wide' | 'portrait' | 'card'
      };
      break;
    case "video":
      blockData = {
        id: `blk-vid-${ts}`,
        type: "video",
        title: "Video Phim Tư Liệu Lịch Sử",
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        description: "Mô tả gợi ý các câu hỏi học sinh cần chú ý khi theo dõi thước phim này."
      };
      break;
    case "media-text":
      blockData = {
        id: `blk-mt-${ts}`,
        type: "media-text",
        title: "Tư Liệu Hiện Vật & Di Tích Lịch Sử",
        content: "Trình bày bối cảnh, sự kiện và phân tích giá trị lịch sử gắn liền với hình ảnh/hiện vật này.",
        imageUrl: "/images/banner-bia.jpg",
        caption: "Hình ảnh hiện vật / di tích khảo cổ",
        layout: "left" // 'left' | 'right'
      };
      break;
    case "columns-2":
      blockData = {
        id: `blk-col2-${ts}`,
        type: "columns-2",
        col1: {
          title: "🏛️ Thiết Chế & Hành Chính",
          content: "Phân tích những chuyển biến sâu sắc trong cơ cấu tổ chức bộ máy và thể chế quyền lực.",
          tag: "Trọng tâm 1"
        },
        col2: {
          title: "💰 Kinh Tế & Đời Sống Xã Hội",
          content: "Đánh giá chính sách thuế khóa, ruộng đất, tiền tệ và tác động đến đời sống nhân dân.",
          tag: "Trọng tâm 2"
        }
      };
      break;
    case "callout":
      blockData = {
        id: `blk-callout-${ts}`,
        type: "callout",
        title: "Lời Căn Dặn Của Tiền Nhân",
        content: "Trích dẫn câu nói bất hủ, sắc dụ hoặc bài học kinh nghiệm sâu sắc để học sinh ghi nhớ.",
        style: "amber" // 'amber' | 'crimson' | 'blue' | 'green'
      };
      break;
    case "resource-list":
      blockData = {
        id: `blk-res-${ts}`,
        type: "resource-list",
        title: "Hồ Sơ Học Liệu Bổ Trợ",
        items: [
          { name: "Tài liệu đọc thêm chuyên sâu (PDF)", type: "Tài liệu số", url: "#", tag: "SGK nâng cao" },
          { name: "Phim tài liệu lịch sử bổ trợ", type: "YouTube", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", tag: "Phim tư liệu" }
        ]
      };
      break;
    case "embed":
      blockData = {
        id: `blk-embed-${ts}`,
        type: "embed",
        title: "Phiếu Khảo Sát & Thu Hoạch Học Tập Trực Tuyến",
        description: "Học sinh hoàn thành phiếu trả lời trực tuyến dưới đây để hệ thống tự động ghi nhận kết quả.",
        url: "https://docs.google.com/forms/d/e/1FAIpQLSc-sample/viewform?embedded=true",
        height: 600,
        provider: "google-form"
      };
      break;
    case "model3d":
      blockData = {
        id: `blk-3d-${ts}`,
        type: "model3d",
        title: "Mô Hình 3D Hiện Vật & Di Tích Lịch Sử",
        description: "Học sinh xoay mô hình 360°, chiếu AR lên bàn hoặc đối sánh các mô hình với nhau.",
        sizePreset: "medium", // 'compact' | 'medium' | 'large'
        allowCompare: true,
        models: [
          {
            id: `m3d-${ts}-1`,
            name: "Mô hình 3D #1",
            url: "",
            caption: "",
            scale: 1,
            optimizePreset: "balanced",
            fileInfo: null
          }
        ]
      };
      break;
    case "open-question":
      blockData = {
        id: `blk-openq-${ts}`,
        type: "open-question",
        title: "Câu Hỏi Mở Rộng & Suy Ngẫm",
        question: "Theo em, bài học kinh nghiệm lớn nhất rút ra từ cuộc cải cách này đối với công cuộc xây dựng đất nước hiện nay là gì?",
        hint: "Gợi ý: Liên hệ tới vai trò của nhân tài, giáo dục và tinh thần đổi mới sáng tạo.",
        placeholder: "Nhập suy nghĩ, phân tích riêng của em tại đây...",
        customBlockedWords: ""
      };
      break;
    case "survey":
      blockData = {
        id: `blk-survey-${ts}`,
        type: "survey",
        title: "Khảo Sát Mức Độ Hiểu Bài & Trao Đổi",
        showRating: true,
        ratingLabel: "1. Em tự đánh giá mức độ hiểu bài về chuyên đề này:",
        ratingOptions: [
          { id: "high", label: "Đã nắm ý chính", tone: "green" },
          { id: "medium", label: "Còn mơ hồ", tone: "amber" },
          { id: "low", label: "Cần giảng lại", tone: "red" }
        ],
        questionLabel: "2. Câu hỏi hoặc phần kiến thức em muốn trao đổi sâu hơn:",
        placeholder: "Ví dụ: Em muốn tìm hiểu rõ hơn về tính thực tiễn trong cải cách...",
        submitLabel: "Gửi câu hỏi cho Thầy/Cô",
        requireQuestion: true
      };
      break;
    default:
      blockData = {
        id: `blk-custom-${ts}`,
        type: "text",
        title: "Khối Nội Dung Mới",
        content: "Nội dung bài học...",
        style: "normal"
      };
      break;
  }

  return {
    isRequired: false,
    minStudyTime: 30,
    ...blockData
  };
};

// =========================================================================
// DANH SÁCH LỚP HỌC (QUẢN LÝ ĐỘNG THEO GIÁO VIÊN & ADMIN)
// =========================================================================
export const DEFAULT_CLASSES = [];

export const parseRosterText = (text, classId = "11A1") => {
  if (!text || typeof text !== "string") return [];
  const lines = text.split("\n");
  const result = [];
  let count = 1;

  for (let rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Loại bỏ số thứ tự ở đầu dòng: 1., 01., 1/, 1-, [1], HS01:...
    const cleanName = line
      .replace(/^(\d+|hs\d+)[\.\-\/\:\s\)]+\s*/i, "")
      .replace(/[\t,;]+/g, " ")
      .trim();

    if (cleanName.length >= 2) {
      const code = String(count).padStart(2, "0");
      const cleanClassCode = classId.replace(/[^a-zA-Z0-9]/g, "");
      const id = `HS${cleanClassCode}-${code}`;
      const email = `${cleanName.toLowerCase().replace(/[\s\W]+/g, ".")}@student.edu.vn`;

      result.push({
        id,
        name: cleanName,
        email
      });
      count++;
    }
  }

  return result;
};