// Kiểm tra phiên bản build mới trên Vercel/hosting để tránh user dùng bản JS cũ trong cache trình duyệt
let initialEntryScriptSrc = null;

const getCurrentEntryScriptSrc = () => {
  if (typeof document === "undefined") return null;
  const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
  const entry = scripts.find((s) => s.getAttribute("src")?.includes("/assets/")) || scripts[0];
  return entry ? entry.getAttribute("src") : null;
};

export const initVersionTracker = () => {
  if (!initialEntryScriptSrc) {
    initialEntryScriptSrc = getCurrentEntryScriptSrc();
  }
};

export const checkHasNewAppVersion = async () => {
  if (typeof window === "undefined" || !import.meta.env.PROD) return false;
  initVersionTracker();
  if (!initialEntryScriptSrc) return false;

  try {
    const res = await fetch(`/index.html?_v=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" }
    });
    if (!res.ok) return false;
    const html = await res.text();
    const match = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/i);
    const latestSrc = match?.[1];
    if (latestSrc && latestSrc !== initialEntryScriptSrc) {
      return true;
    }
  } catch {
    // Bỏ qua khi mất mạng tạm thời
  }
  return false;
};
