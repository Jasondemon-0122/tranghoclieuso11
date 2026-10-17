// Danh mục phông chữ Google Fonts tiếng Việt chuẩn SGK & Lịch Sử
export const AVAILABLE_FONTS = [
  // 1. Sans-Serif hiện đại, dễ đọc, chuẩn SGK
  { id: "montserrat", name: "Montserrat", css: "'Montserrat', sans-serif" },
  { id: "sans", name: "Be Vietnam Pro", css: "'Be Vietnam Pro', sans-serif" },
  { id: "inter", name: "Inter", css: "'Inter', sans-serif" },
  { id: "roboto", name: "Roboto", css: "'Roboto', sans-serif" },
  { id: "opensans", name: "Open Sans", css: "'Open Sans', sans-serif" },
  { id: "plusjakarta", name: "Plus Jakarta Sans", css: "'Plus Jakarta Sans', sans-serif" },
  { id: "nunito", name: "Nunito", css: "'Nunito', sans-serif" },
  { id: "kanit", name: "Kanit", css: "'Kanit', sans-serif" },
  { id: "comfortaa", name: "Comfortaa", css: "'Comfortaa', cursive" },

  // 2. Serif cổ điển, hào hùng, phong cách sử liệu
  { id: "cinzel", name: "Cinzel", css: "'Cinzel', serif" },
  { id: "serif", name: "Playfair Display", css: "'Playfair Display', serif" },
  { id: "merriweather", name: "Merriweather", css: "'Merriweather', serif" },
  { id: "lora", name: "Lora", css: "'Lora', serif" },
  { id: "notoserif", name: "Noto Serif", css: "'Noto Serif', serif" },
  { id: "cormorant", name: "Cormorant Upright", css: "'Cormorant Upright', serif" },
  { id: "philosopher", name: "Philosopher", css: "'Philosopher', sans-serif" },
  { id: "oswald", name: "Oswald", css: "'Oswald', sans-serif" },

  // 3. Thư pháp, mềm mại, nghệ thuật
  { id: "lobster", name: "Lobster", css: "'Lobster', cursive" },
  { id: "charm", name: "Charm", css: "'Charm', cursive" },
  { id: "dancingscript", name: "Dancing Script", css: "'Dancing Script', cursive" },
  { id: "pacifico", name: "Pacifico", css: "'Pacifico', cursive" }
];

export const getFontFamilyCss = (fontKey) => {
  if (!fontKey) return "'Montserrat', sans-serif";
  const normalized = String(fontKey).trim().toLowerCase();
  
  const found = AVAILABLE_FONTS.find(
    (f) => f.id.toLowerCase() === normalized
  );
  if (found) return found.css;

  const aliases = {
    playfair: "'Playfair Display', serif",
    bevietnam: "'Be Vietnam Pro', sans-serif",
    noto: "'Noto Serif', serif",
    jakarta: "'Plus Jakarta Sans', sans-serif",
    dancing: "'Dancing Script', cursive",
    cormorantupright: "'Cormorant Upright', serif",
    "open sans": "'Open Sans', sans-serif",
    "plus jakarta sans": "'Plus Jakarta Sans', sans-serif",
    "noto serif": "'Noto Serif', serif",
    "be vietnam pro": "'Be Vietnam Pro', sans-serif",
    "playfair display": "'Playfair Display', serif",
    "dancing script": "'Dancing Script', cursive"
  };

  return aliases[normalized] || "'Montserrat', sans-serif";
};

export const getFontDisplayName = (fontKey) => {
  if (!fontKey) return "Montserrat";
  const normalized = String(fontKey).trim().toLowerCase();
  const found = AVAILABLE_FONTS.find(
    (f) => f.id.toLowerCase() === normalized
  );
  if (found) return found.name;

  if (normalized === "serif" || normalized === "playfair") return "Playfair Display";
  if (normalized === "sans" || normalized === "bevietnam") return "Be Vietnam Pro";
  return fontKey;
};

