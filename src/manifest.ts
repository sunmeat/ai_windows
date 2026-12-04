export const initialManifest = {
  id: "./", name: "Мої справи", short_name: "Справи",
  description: "Керуй справами, категоріями та пошуком навіть офлайн.",
  start_url: "./", scope: "./", lang: "uk", display: "standalone",
  background_color: "#f3f3f3", theme_color: "#0067c0",
  icon192: "icons/icon-192.png", icon512: "icons/icon-512.png", maskable: "icons/icon-maskable.png",
};

export function makeManifest(values: typeof initialManifest) {
  const { icon192, icon512, maskable, ...fields } = values;
  const icons = [{ src: icon192, sizes: "192x192", type: "image/png", purpose: "any" },
    { src: icon512, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: maskable, sizes: "512x512", type: "image/png", purpose: "maskable" }]
    .filter(icon => icon.src.trim());
  return { ...fields, icons };
}

export function auditManifest(raw: string, base: string) {
  const errors: string[] = [];
  const notes: string[] = [];
  let data: unknown;
  try { data = JSON.parse(raw); }
  catch { return { errors: ["Синтаксис JSON некоректний."], notes }; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { errors: ["Manifest має бути JSON-об’єктом."], notes };
  const manifest = data as Record<string, unknown>;
  const displayModes = ["standalone", "fullscreen", "minimal-ui", "browser", "window-controls-overlay", "tabbed"];
  if (!["name", "short_name"].some(key => typeof manifest[key] === "string" && manifest[key].trim())) errors.push("Вкажи name або short_name.");
  if (typeof manifest.start_url !== "string" || !manifest.start_url.trim()) errors.push("Вкажи start_url для передбачуваного запуску.");
  if (manifest.display !== undefined && !displayModes.includes(String(manifest.display))) errors.push("Поле display містить невідоме значення.");
  if (!manifest.display || manifest.display === "browser") notes.push("Розглянь standalone для окремого вікна.");
  if (!manifest.id) notes.push("Додай стабільний id для збереження ідентичності PWA.");
  if (!manifest.lang) notes.push("Додай lang, наприклад uk.");
  try {
    const manifestUrl = new URL(base);
    if (manifestUrl.protocol !== "https:") notes.push("Для публікації використовуй HTTPS.");
    const start = new URL(String(manifest.start_url || "./"), manifestUrl);
    const scope = new URL(String(manifest.scope || "./"), manifestUrl);
    if (start.origin !== manifestUrl.origin || scope.origin !== manifestUrl.origin) errors.push("start_url і scope мають відповідати origin вебпроєкту.");
    if (!start.pathname.startsWith(scope.pathname)) errors.push("start_url виходить за межі scope.");
    if (manifest.id && new URL(String(manifest.id), start.origin).origin !== start.origin) errors.push("id має бути в тому самому origin.");
    const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
    if (!icons.length) errors.push("Додай масив icons.");
    const supported = icons.filter((icon): icon is Record<string, unknown> => {
      if (!icon || typeof icon.src !== "string" || !icon.src.trim()) {
        errors.push("Кожна іконка потребує src.");
        return false;
      }
      try {
        if (!["http:", "https:"].includes(new URL(icon.src, manifestUrl).protocol)) {
          errors.push("Іконка потребує відносного або HTTP(S) URL.");
          return false;
        }
      } catch {
        errors.push("Іконка містить недійсний URL.");
        return false;
      }
      return true;
    });
    for (const size of ["192x192", "512x512"]) {
      if (!supported.some(icon => String(icon.sizes || "").toLowerCase().split(/\s+/).some(item => item === size || item === "any"))) notes.push(`Перевір наявність іконки ${size}.`);
    }
    if (!supported.some(icon => String(icon.purpose || "").split(/\s+/).includes("maskable"))) notes.push("Розглянь окрему maskable-іконку.");
  } catch { errors.push("Невалідний базовий URL manifest або один із шляхів."); }
  return { errors, notes };
}
