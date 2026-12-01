// Danh mục phông chữ thuần Việt, hỗ trợ 100% dấu tiếng Việt chuẩn SGK & Lịch Sử (không lỗi dấu)
export const AVAILABLE_FONTS = [
  // 1. Không chân (Sans-Serif) hiện đại, chuẩn tiếng Việt, dễ đọc
  { id: "sans", name: "Be Vietnam Pro (Thuần Việt)", css: "'Be Vietnam Pro', sans-serif", group: "Không chân hiện đại" },
  { id: "montserrat", name: "Montserrat", css: "'Montserrat', sans-serif", group: "Không chân hiện đại" },
  { id: "inter", name: "Inter", css: "'Inter', sans-serif", group: "Không chân hiện đại" },
  { id: "roboto", name: "Roboto", css: "'Roboto', sans-serif", group: "Không chân hiện đại" },
  { id: "opensans", name: "Open Sans", css: "'Open Sans', sans-serif", group: "Không chân hiện đại" },
  { id: "lexend", name: "Lexend (Dễ đọc SGK)", css: "'Lexend', sans-serif", group: "Không chân hiện đại" },
  { id: "plusjakarta", name: "Plus Jakarta Sans", css: "'Plus Jakarta Sans', sans-serif", group: "Không chân hiện đại" },
  { id: "nunito", name: "Nunito", css: "'Nunito', sans-serif", group: "Không chân hiện đại" },

  // 2. Có chân (Serif) trang trọng, chuẩn sử liệu & sách giáo khoa
  { id: "serif", name: "Playfair Display", css: "'Playfair Display', serif", group: "Có chân sử liệu" },
  { id: "notoserif", name: "Noto Serif", css: "'Noto Serif', serif", group: "Có chân sử liệu" },
  { id: "merriweather", name: "Merriweather", css: "'Merriweather', serif", group: "Có chân sử liệu" },
  { id: "lora", name: "Lora", css: "'Lora', serif", group: "Có chân sử liệu" },
  { id: "sourceserif", name: "Source Serif 4", css: "'Source Serif 4', serif", group: "Có chân sử liệu" },
  { id: "ebgaramond", name: "EB Garamond", css: "'EB Garamond', serif", group: "Có chân sử liệu" },
  { id: "cormorant", name: "Cormorant Garamond", css: "'Cormorant Garamond', serif", group: "Có chân sử liệu" },
  { id: "oswald", name: "Oswald (Tiêu đề gọn)", css: "'Oswald', sans-serif", group: "Có chân sử liệu" },

  // 3. Thư pháp / Mềm mại (hỗ trợ đầy đủ dấu tiếng Việt)
  { id: "charm", name: "Charm (Thư pháp Việt)", css: "'Charm', cursive", group: "Thư pháp & Nghệ thuật" },
  { id: "dancingscript", name: "Dancing Script", css: "'Dancing Script', cursive", group: "Thư pháp & Nghệ thuật" },
  { id: "pacifico", name: "Pacifico", css: "'Pacifico', cursive", group: "Thư pháp & Nghệ thuật" }
];

export const getFontFamilyCss = (fontKey) => {
  if (!fontKey) return "'Be Vietnam Pro', sans-serif";
  const normalized = String(fontKey).trim().toLowerCase();

  const found = AVAILABLE_FONTS.find(
    (f) => f.id.toLowerCase() === normalized || f.css.toLowerCase() === normalized
  );
  if (found) return found.css;

  // Tương thích ngược với các key cũ (chuyển các font thiếu dấu tiếng Việt sang font chuẩn Việt tương đương)
  const aliases = {
    cinzel: "'Cormorant Garamond', 'Playfair Display', serif",
    philosopher: "'Lora', serif",
    lobster: "'Charm', cursive",
    comfortaa: "'Nunito', sans-serif",
    kanit: "'Be Vietnam Pro', sans-serif",
    playfair: "'Playfair Display', serif",
    bevietnam: "'Be Vietnam Pro', sans-serif",
    noto: "'Noto Serif', serif",
    jakarta: "'Plus Jakarta Sans', sans-serif",
    dancing: "'Dancing Script', cursive",
    cormorantupright: "'Cormorant Garamond', serif",
    "open sans": "'Open Sans', sans-serif",
    "plus jakarta sans": "'Plus Jakarta Sans', sans-serif",
    "noto serif": "'Noto Serif', serif",
    "be vietnam pro": "'Be Vietnam Pro', sans-serif",
    "playfair display": "'Playfair Display', serif",
    "dancing script": "'Dancing Script', cursive",
    "cormorant garamond": "'Cormorant Garamond', serif",
    "source serif 4": "'Source Serif 4', serif",
    "eb garamond": "'EB Garamond', serif"
  };

  return aliases[normalized] || "'Be Vietnam Pro', sans-serif";
};

export const getFontDisplayName = (fontKey) => {
  if (!fontKey) return "Be Vietnam Pro";
  const normalized = String(fontKey).trim().toLowerCase();
  const found = AVAILABLE_FONTS.find(
    (f) => f.id.toLowerCase() === normalized || f.css.toLowerCase() === normalized
  );
  if (found) return found.name;

  if (normalized === "cinzel" || normalized === "cormorantupright") return "Cormorant Garamond";
  if (normalized === "serif" || normalized === "playfair") return "Playfair Display";
  if (normalized === "sans" || normalized === "bevietnam") return "Be Vietnam Pro";
  if (normalized === "philosopher") return "Lora";
  return fontKey;
};
