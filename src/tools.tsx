import { useEffect, useState } from "react";
import { FileJson, ScanSearch, Image, QrCode, Store, ShieldCheck, PanelsTopLeft, ClipboardCheck, Route, StickyNote, ArrowRight, CheckCircle2 } from "lucide-react";
import QRCode from "qrcode";
import { CopyButton, DownloadButton, Field, Select, download, useStored } from "./shared";
import { auditManifest, initialManifest, makeManifest } from "./manifest";

export const tools = [
  { id: "manifest", title: "Генератор manifest", description: "Назва, іконки, старт і готовий JSON.", icon: FileJson },
  { id: "validator", title: "Валідатор manifest", description: "Локальна перевірка JSON та URL.", icon: ScanSearch },
  { id: "icon", title: "Генератор іконок", description: "PNG потрібного розміру й maskable preview.", icon: Image },
  { id: "listing", title: "Store Listing", description: "Чернетки UA/EN з лічильниками.", icon: Store },
  { id: "privacy", title: "Конструктор політики", description: "Чернетка на підставі фактичних даних.", icon: ShieldCheck },
  { id: "qr", title: "Генератор QR", description: "Сканований PNG із HTTPS-посилання.", icon: QrCode },
  { id: "simulator", title: "Симулятор Partner Center", description: "Від назви до навчальної сертифікації.", icon: PanelsTopLeft },
  { id: "readiness", title: "Готовність релізу", description: "Застосовні пункти й відкриті блокери.", icon: ClipboardCheck },
  { id: "route", title: "Помічник маршруту", description: "Наступні кроки для твого способу поширення.", icon: Route },
  { id: "notes", title: "Нотатки сертифікації", description: "Інструкції для модератора UA/EN.", icon: StickyNote },
];

export function ToolsPage({ id }: { id?: string }) {
  const tool = tools.find(candidate => candidate.id === id);
  const panels = { manifest: ManifestGenerator, validator: ManifestValidator, icon: IconGenerator, listing: ListingGenerator, privacy: PrivacyBuilder, qr: QrGenerator, simulator: Simulator, readiness: Readiness, route: RouteAssistant, notes: CertificationNotes };
  const Panel = tool && panels[tool.id as keyof typeof panels];
  if (tool && Panel) return <section className="inner-page">
    <a className="back-link" href="#tools">← Усі інструменти</a>
    <h1>{tool.title}</h1><p className="lede">{tool.description}</p>
    <div className="workbench"><Panel /></div>
  </section>;
  return <section className="inner-page"><p className="eyebrow">Практика</p><h1>Інструменти розробника</h1>
    <p className="lede">Створюй матеріали, перевіряй підготовку й тренуй етапи публікації. Форми обробляються у твоєму браузері.</p>
    <div className="tool-grid">{tools.map(tool => <a className="tool-card" href={`#tools/${tool.id}`} key={tool.id}>
      <span className="tool-icon"><tool.icon size={21} /></span><strong>{tool.title}</strong><span>{tool.description}</span><ArrowRight size={17} aria-hidden="true" />
    </a>)}</div>
  </section>;
}

function ManifestGenerator() {
  const [values, setValues] = useState(initialManifest);
  const [extras, setExtras] = useState("");
  let extraFields: Record<string, unknown> = {};
  let invalidExtras = false;
  if (extras.trim()) {
    try {
      const parsed = JSON.parse(extras);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Object required");
      extraFields = Object.fromEntries(Object.entries(parsed).filter(([key]) => ["shortcuts", "screenshots"].includes(key)));
      invalidExtras = Object.keys(extraFields).length !== Object.keys(parsed).length;
    } catch { invalidExtras = true; }
  }
  const json = JSON.stringify({ ...makeManifest(values), ...extraFields }, null, 2);
  const edit = (key: keyof typeof values, value: string) => setValues(previous => ({ ...previous, [key]: value }));
  const fields: [keyof typeof values, string][] = [["name","Повна назва"],["short_name","Коротка назва"],["description","Опис"],["id","Ідентифікатор"],["start_url","Стартовий URL"],["scope","Межа scope"],["lang","Мова"],["theme_color","Колір теми"],["background_color","Фон запуску"],["icon192","Шлях PNG 192×192"],["icon512","Шлях PNG 512×512"],["maskable","Шлях maskable PNG"]];
  const audit = auditManifest(json, "https://example.org/app/manifest.webmanifest");
  const valid = !invalidExtras && audit.errors.length === 0;
  return <div className="work-grid">
    <div className="form-stack">{fields.map(([key, label]) => <Field key={key} label={label} value={values[key]} set={value => edit(key, value)} />)}
      <Select label="Режим display" value={values.display} set={value => edit("display", value)} options={[["standalone","Standalone"],["minimal-ui","Minimal UI"],["fullscreen","Fullscreen"],["browser","Browser"]]}/>
      <Field label="Опційні shortcuts і screenshots (JSON)" value={extras} set={setExtras} multiline help="Введи JSON-об’єкт тільки з полями shortcuts і screenshots."/>
    </div>
    <div><h2>Попередній перегляд</h2><p><strong>{values.name || values.short_name}</strong> · {values.display}</p><p>{values.description}</p>
      {invalidExtras && <p role="alert">Додаткові поля потребують JSON-об’єкта з дозволеними ключами.</p>}
      {audit.errors.map(message => <p role="alert" key={message}>{message}</p>)}
      <pre className="code-output">{json}</pre><div className="actions"><CopyButton value={valid ? json : ""}/>{valid && <DownloadButton action={() => download("manifest.webmanifest", json, "application/manifest+json")}>Завантажити JSON</DownloadButton>}</div>
    </div>
  </div>;
}

function ManifestValidator() {
  const [raw, setRaw] = useState("");
  const [base, setBase] = useState("https://example.org/app/manifest.webmanifest");
  const [result, setResult] = useState<ReturnType<typeof auditManifest>>();
  return <div className="form-stack">
    <Field label="Адреса manifest у Production" value={base} set={setBase}/>
    <label className="field">Локальний файл<input type="file" accept=".json,.webmanifest,application/json,application/manifest+json" onChange={async event => {
      const file = event.target.files?.[0];
      if (file) { setRaw(await file.text()); setResult(undefined); }
    }}/></label>
    <Field label="Вміст manifest" value={raw} set={value => { setRaw(value); setResult(undefined); }} multiline/>
    <div><button className="button primary" onClick={() => setResult(auditManifest(raw, base))}>Перевірити manifest</button></div>
    {result && <div className="notice" role="status"><strong>{result.errors.length ? "Є помилки" : "Базові поля пройшли локальну перевірку"}</strong>
      <ul>{[...result.errors, ...result.notes].map((message, index) => <li key={index}>{message}</li>)}</ul>
      <p>Перевір HTTP-відповіді, реальні іконки й установлення в браузері. Локальний аудит не підтверджує сертифікацію.</p>
    </div>}
  </div>;
}

function IconGenerator() {
  const [image, setImage] = useState<HTMLImageElement>();
  const [size, setSize] = useState("192");
  const [mode, setMode] = useState("basic");
  const [color, setColor] = useState("#0067c0");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!image) return;
    const canvas = document.createElement("canvas");
    const length = Number(size);
    canvas.width = canvas.height = length;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = color;
    context.fillRect(0, 0, length, length);
    const area = length * (mode === "maskable" ? 0.55 : 0.87);
    const scale = Math.min(area / image.naturalWidth, area / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (length - width) / 2, (length - height) / 2, width, height);
    setPreview(canvas.toDataURL("image/png"));
  }, [image, size, color, mode]);
  return <div className="work-grid"><div className="form-stack">
    <label className="field">Вихідне зображення<input type="file" accept="image/*" onChange={async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const localImage = new window.Image();
      localImage.src = url;
      try { await localImage.decode(); setImage(localImage); setError(""); }
      catch { setImage(undefined); setPreview(""); setError("Не вдалося прочитати зображення."); }
      finally { URL.revokeObjectURL(url); }
    }}/></label>
    <Select label="Розмір PNG" value={size} set={setSize} options={["48","128","192","256","512","1024"].map(item => [item, `${item} × ${item}`])}/>
    <Select label="Тип іконки" value={mode} set={setMode} options={[["basic","Звичайна"],["maskable","Maskable"]]}/>
    <Field label="Фон" type="color" value={color} set={setColor}/>
    {error && <p role="alert">{error}</p>}
  </div><div><h2>Попередній перегляд PNG</h2>{preview ? <>
    <div className={`image-preview ${mode}`}><img src={preview} width="200" height="200" alt="Згенерована іконка"/></div>
    {mode === "maskable" && <p>Коло позначає безпечну зону. У PNG направляючої немає.</p>}
    <a className="button quiet" download={`icon-${size}${mode === "maskable" ? "-maskable" : ""}.png`} href={preview}>Завантажити PNG</a>
  </> : <p>Вибери SVG, PNG, JPEG або інший підтримуваний файл.</p>}</div></div>;
}

function QrGenerator() {
  const [url, setUrl] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setImage("");
    try {
      const target = new URL(url);
      if (target.protocol !== "https:" || target.username || target.password) throw new Error("Invalid URL");
      setImage(await QRCode.toDataURL(target.href, { width: 448, margin: 4, errorCorrectionLevel: "M" }));
    } catch { setError("Введи коректну HTTPS-адресу без облікових даних. Для довгого URL скороти шлях."); }
  }
  return <div className="work-grid"><form className="form-stack" onSubmit={create}>
    <Field label="HTTPS-посилання" value={url} set={setUrl}/>
    <div><button className="button primary">Створити QR</button></div>{error && <p role="alert">{error}</p>}
  </form><div>{image ? <div className="form-stack">
    <img className="qr-image" src={image} width="240" height="240" alt="QR-код для введеної адреси"/>
    <a className="button quiet" href={image} download="pwa-qr.png">Завантажити QR PNG</a>
  </div> : <p>Після створення перевір код камерою іншого пристрою.</p>}</div></div>;
}

const listingFields = [
  { key: "title", label: "Зарезервована назва", multiline: false, limit: null },
  { key: "short", label: "Короткий опис", multiline: true, limit: 1000 },
  { key: "description", label: "Повний опис", multiline: true, limit: 10000 },
  { key: "features", label: "Можливості (по одній на рядок)", multiline: true, limit: null },
  { key: "release", label: "Що нового", multiline: true, limit: 1500 },
  { key: "keywords", label: "Пошукові терміни", multiline: false, limit: null },
  { key: "support", label: "Посилання підтримки", multiline: false, limit: null },
] as const;
type ListingValues = Record<(typeof listingFields)[number]["key"], string>;
const emptyListing: ListingValues = { title: "", short: "", description: "", features: "", release: "", keywords: "", support: "" };

function ListingGenerator() {
  const [language, setLanguage] = useState("uk");
  const [forms, setForms] = useState<Record<string, ListingValues>>({ uk: emptyListing, en: emptyListing });
  const current = forms[language];
  const features = current.features.split("\n").filter(line => line.trim());
  const featureRule = features.length > 20 || features.some(line => line.length > 200);
  const exportText = ["uk", "en"].map(lang => `## ${lang.toUpperCase()}\n` + listingFields.map(({ key, label }) => `### ${label}\n${forms[lang][key]}`).join("\n\n")).join("\n\n");
  return <div className="work-grid"><div className="form-stack">
    <Select label="Мова чернетки" value={language} set={setLanguage} options={[["uk","Українська"],["en","English"]]}/>
    {listingFields.map(({ key, label, multiline, limit }) => <div className="listing-field" key={key}>
      <Field label={label} multiline={multiline} value={current[key]} set={value => setForms(previous => ({ ...previous, [language]: { ...current, [key]: value } }))}
        help={limit ? `${current[key].length} / ${limit}` : key === "features" ? `${features.length} / 20 рядків, до 200 символів на рядок` : undefined}/>
      {(limit && current[key].length > limit || key === "features" && featureRule) && <small className="error-text">Перевищено ліміт поля.</small>}
      <CopyButton key={language + key} value={current[key]}/>
    </div>)}
  </div><div className="form-stack"><div className="listing-preview">
    <small>Навчальний перегляд · {language.toUpperCase()}</small>
    <Store size={26}/><h2>{current.title || "Назва застосунку"}</h2><p>{current.short || "Короткий опис з’явиться тут."}</p>
    {current.description && <p>{current.description}</p>}
    {features.length > 0 && <ul>{features.map((line, index) => <li key={index}>{line}</li>)}</ul>}
    {current.release && <><h3>Що нового</h3><p>{current.release}</p></>}
  </div><CopyButton value={exportText}/>
  <p><a href="#lesson/21">Джерело лімітів і правила скриншотів</a></p></div></div>;
}

function PrivacyBuilder() {
  const [fields, setFields] = useState({
    name: "", owner: "", contact: "", data: "", processors: "", retention: "", deletion: "",
  });
  const labels = { name: "Назва застосунку", owner: "Розробник або організація", contact: "Контакт", data: "Дані, мета й де вони зберігаються", processors: "Сторонні сервіси та їхні ролі", retention: "Строки збереження", deletion: "Як отримати або видалити дані" };
  const missing = Object.keys(fields).filter(key => !fields[key as keyof typeof fields].trim()) as (keyof typeof fields)[];
  const value = (key: keyof typeof fields) => fields[key].trim() || `[${labels[key]}]`;
  const text = `Політика конфіденційності · ${value("name")}
Розробник: ${value("owner")}. Контакт: ${value("contact")}.

Дані та мета
${value("data")}

Сторонні сервіси
${value("processors")}

Збереження
${value("retention")}

Доступ та видалення
${value("deletion")}`;
  return <div className="work-grid"><div className="form-stack">
    {(Object.keys(labels) as (keyof typeof fields)[]).map(key => <Field key={key} label={labels[key]} value={fields[key]}
      multiline={["data","processors","retention","deletion"].includes(key)}
      set={value => setFields(previous => ({ ...previous, [key]: value }))}/>)}
    <p>Вкажи Firebase, Supabase, Vercel, Gemini, OpenAI, Anthropic чи інших провайдерів лише за фактичного використання. Якщо поле не застосовується, поясни чому.</p>
  </div><div><h2>Чернетка Privacy Policy</h2><p>Звір текст з аудитом і правовими вимогами свого продукту.</p>
    <pre className="code-output">{text}</pre><CopyButton value={text}/>
    {missing.length > 0 && <p>Ще потрібні відомості: {missing.map(key => labels[key]).join(", ")}.</p>}
  </div></div>;
}

function CertificationNotes() {
  const [language, setLanguage] = useState("uk");
  const [body, setBody] = useState({ url: "", steps: "", access: "", requirements: "" });
  const labels = language === "uk"
    ? { url: "Публічна адреса", steps: "Кроки для перевірки", access: "Як отримати тестовий доступ", requirements: "Мережа, дозволи й інші умови" }
    : { url: "Production URL", steps: "Steps to review", access: "Test access instructions", requirements: "Network, permissions and prerequisites" };
  const text = (Object.keys(labels) as (keyof typeof labels)[]).map(key => `${labels[key]}\n${body[key].trim() || `[${labels[key]}]`}`).join("\n\n");
  return <div className="work-grid"><div className="form-stack"><Select label="Мова нотатки" value={language} set={setLanguage} options={[["uk","Українська"],["en","English"]]}/>
    {(Object.keys(labels) as (keyof typeof labels)[]).map(key => <Field key={key} label={labels[key]} value={body[key]} set={value => setBody(previous => ({ ...previous, [key]: value }))} multiline={key !== "url"} />)}
    <div><button className="button quiet" type="button" onClick={() => setBody(previous => ({ ...previous, ...(language === "uk" ? {
      steps: "Відкрий застосунок. Додай справу «Перевірити реліз», признач категорію, знайди справу через пошук і познач її виконаною. Закрий і відкрий застосунок повторно. Після першого запуску повтори дії без мережі.",
      access: "Базові «Мої справи» відкриваються без входу.",
      requirements: "Для першого запуску потрібен інтернет. Справи зберігаються локально.",
    } : {
      steps: "Launch the app. Add a task named Review release, assign a category, find it using search, and mark it complete. Close and reopen the app. After the first launch, repeat the actions offline.",
      access: "The basic My Tasks app opens without an account.",
      requirements: "An internet connection is required for the first launch. Tasks are stored locally.",
    }) }))}>Підставити приклад «Мої справи»</button></div>
    <p>Додай лише спосіб отримання доступу. Пароль внось у відповідний захищений канал Microsoft.</p>
  </div><div><h2>Нотатка для перевірки</h2><pre className="code-output">{text}</pre><CopyButton value={text}/></div></div>;
}

const checks = {
  baseline: [["production","HTTPS Production відкривається без входу"],["manifest","Manifest та іконки перевірено"],["install","Встановлення й видалення перевірено"],["offline","Дані й офлайн-запуск перевірено"],["accessibility","Перевірено клавіатуру, тему, масштаб і дозволи"]],
  store: [["identity","Product Identity збігається з пакетом"],["listing","Готові Store listing, знімки та контакти"],["ratings","Заповнені декларації й IARC"],["notes","Перевірено Notes і параметри випуску"]],
  package: [["signing","Довірений підпис і hash файла підтверджено"],["update","Інсталяцію та сумісне оновлення перевірено"]],
  ai: [["ai-declaration","AI розкрито в застосовних деклараціях і метаданих"],["ai-abuse","Перевірено секрети, ліміти, скарги та фільтри"]],
  account: [["account","Є робочий тестовий доступ і пояснення видалення акаунта"]],
  post: [["feedback","Відгуки й аналітику перевірено"],["existing","Встановлена попередня версія поновлюється без втрати даних"],["changes","Актуальні release notes і декларації"]],
};

function Readiness() {
  const [route, setRoute] = useState("store");
  const [ai, setAi] = useState(false);
  const [account, setAccount] = useState(false);
  const [done, setDone] = useStored<string[]>("readiness", []);
  const active = route === "post" ? [...checks.post] : [...checks.baseline,
    ...(route === "store" ? checks.store : route === "package" ? checks.package : []),
    ...(ai ? checks.ai : []), ...(account ? checks.account : [])];
  const missing = active.filter(([id]) => !done.includes(id));
  return <div className="form-stack">
    <Select label="Чекліст" value={route} set={setRoute} options={[["pwa","PWA-посилання"],["store","Microsoft Store"],["package","Незалежний пакет"],["post","Після публікації"]]}/>
    {route !== "post" && <div className="actions">
      <label className="check"><input type="checkbox" checked={ai} onChange={event => setAi(event.target.checked)}/>Є генеративний AI</label>
      <label className="check"><input type="checkbox" checked={account} onChange={event => setAccount(event.target.checked)}/>Є акаунти користувачів</label>
    </div>}
    <div className="check-list">{active.map(([id, label]) => <label key={id} className="check">
      <input type="checkbox" checked={done.includes(id)} onChange={event => setDone(previous => event.target.checked ? [...previous, id] : previous.filter(item => item !== id))}/>{label}
    </label>)}</div>
    <div className="notice" role="status"><strong>{missing.length ? `Відкриті пункти: ${missing.length}` : "Перевірено всі застосовні пункти"}</strong>
      {missing.length > 0 && <ul>{missing.map(([id, label]) => <li key={id}>{label}</li>)}</ul>}
    </div>
  </div>;
}

function RouteAssistant() {
  const [goal, setGoal] = useState("self");
  const [monetization, setMonetization] = useState(false);
  const routes: Record<string, [number, string][]> = {
    self: [[4,"Отримай Production URL"],[5,"Додай PWA"],[9,"Встанови через Edge або Chrome"]],
    friends: [[5,"Підготуй PWA"],[11,"Поділися URL і QR"],[13,"Перевір на чистому профілі"]],
    students: [[11,"Підготуй інструкцію та QR"],[13,"Перевір на пристроях групи"],[9,"Покажи Edge і резервний Chrome"]],
    store: [[14,"Відкрий акаунт"],[16,"Зарезервуй назву"],[17,"Згенеруй пакет"],[22,"Надішли подання"]],
    package: [[12,"Визнач підпис і довіру"],[13,"Тестуй установку"],[12,"Виклади через GitHub Releases"]],
  };
  return <div className="form-stack"><Select label="Мета поширення" value={goal} set={setGoal} options={[
    ["self","Встановити собі"],["friends","Поділитися з друзями"],["students","Дати студентам"],["store","Microsoft Store"],["package","Незалежний пакет"],
  ]}/><label className="check"><input type="checkbox" checked={monetization} onChange={event => setMonetization(event.target.checked)}/>Планую монетизацію</label>
    <div className="notice" aria-live="polite"><ol>{routes[goal].map(([id, name]) => <li key={name}><a href={`#lesson/${id}`}>{name}</a></li>)}</ol>
      {monetization && <p>Звір умови хостингу, commerce, виплати та декларації до запуску оплат. <a href="#lesson/18">Ціни й доступність</a>.</p>}
    </div>
  </div>;
}

function Simulator() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [packageId, setPackageId] = useState("");
  const [publisher, setPublisher] = useState("");
  const [format, setFormat] = useState("");
  const [version, setVersion] = useState("");
  const [ai, setAi] = useState(false);
  const [declared, setDeclared] = useState(false);
  const [ratings, setRatings] = useState(false);
  const [listing, setListing] = useState(false);
  const [error, setError] = useState("");
  const trainingId = "Lab.Training." + name.trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24);
  const trainingPublisher = "CN=WindowsAILabTraining";
  const stages = ["Резервування", "Пакет і Product Identity", "Декларації", "Результат"];
  function advance(event: React.FormEvent) {
    event.preventDefault();
    if (step === 0 && !/^[a-z0-9][a-z0-9 -]{2,34}$/i.test(name.trim())) { setError("Для ідентифікатора вправи введи латинську назву від 3 до 35 символів."); return; }
    if (step === 0 && ["windows","microsoft","reserved"].includes(name.trim().toLowerCase())) { setError("У симуляторі ця назва зайнята. Запропонуй власний варіант."); return; }
    if (step === 1 && (packageId.trim() !== trainingId || publisher.trim() !== trainingPublisher)) { setError("Ідентичність пакета не збігається. Скопіюй обидва значення з навчального Product Identity."); return; }
    if (step === 1 && (!/\.(msixbundle|appxbundle)$/i.test(format) || !/^\d+\.\d+\.\d+\.0$/.test(version) || Number(version.split(".")[0]) === 0 || version.split(".").some(part => Number(part) > 65535))) {
      setError("Для вправи потрібен .msixbundle або .appxbundle та версія з чотирьох чисел, наприклад 1.0.0.0."); return;
    }
    if (step === 2 && (!ratings || !listing || (ai && !declared))) { setError("Заповни рейтинг, матеріали й застосовну AI-декларацію."); return; }
    setError("");
    setStep(step + 1);
  }
  return <form onSubmit={advance} className="form-stack">
    <div className="notice">Навчальна симуляція. Використовуй вигадані дані. Файли й форми не надсилаються до Microsoft.</div>
    <ol className="sim-steps">{stages.map((title,index) => <li key={title} aria-current={step === index ? "step" : undefined}>{title}</li>)}</ol>
    {step === 0 && <Field label="Навчальна назва латиницею" value={name} set={setName} />}
    {step === 1 && <>
      <div className="notice"><strong>Навчальний Product Identity</strong><p>Package ID · <code>{trainingId}</code><br/>Publisher ID · <code>{trainingPublisher}</code></p></div>
      <Field label="Package ID" value={packageId} set={setPackageId}/>
      <Field label="Publisher ID" value={publisher} set={setPublisher}/>
      <Field label="Назва файла пакета" value={format} set={setFormat} help="Введи назву або вибери локальний файл, щоб підставити його ім’я."/>
      <label className="field">Вибрати файл для симуляції<input type="file" accept=".msixbundle,.appxbundle" onChange={event => setFormat(event.target.files?.[0]?.name ?? "")}/></label>
      <Field label="Версія пакета" value={version} set={setVersion}/>
    </>}
    {step === 2 && <div className="check-list">
      <label className="check"><input type="checkbox" checked={ratings} onChange={event => setRatings(event.target.checked)}/>Анкета IARC завершена</label>
      <label className="check"><input type="checkbox" checked={listing} onChange={event => setListing(event.target.checked)}/>Опис і скриншоти готові</label>
      <label className="check"><input type="checkbox" checked={ai} onChange={event => setAi(event.target.checked)}/>Увімкнено генеративні функції</label>
      {ai && <label className="check"><input type="checkbox" checked={declared} onChange={event => setDeclared(event.target.checked)}/>AI задекларовано в описі та Properties</label>}
    </div>}
    {step === 3 && <div className="notice" role="status"><CheckCircle2 size={20}/><strong>Навчальне подання пройшло перевірку полів.</strong><p>Тут справжній Partner Center почав би сертифікацію.</p></div>}
    {error && <p role="alert" className="error-text">{error}</p>}
    <div className="actions">
      {step > 0 && step < 3 && <button type="button" className="button quiet" onClick={() => { setError(""); setStep(step - 1); }}>Назад</button>}
      {step < 3 ? <button className="button primary">{["Зарезервувати навчальну назву","Перевірити пакет","Симулювати подання"][step]}</button>
        : <button type="button" className="button quiet" onClick={() => {
          setStep(0); setName(""); setPackageId(""); setPublisher(""); setFormat(""); setVersion(""); setAi(false); setDeclared(false); setRatings(false); setListing(false);
        }}>Почати нову вправу</button>}
    </div>
  </form>;
}

export function CacheDemo() {
  const [strategy, setStrategy] = useState("first");
  const [online, setOnline] = useState(true);
  const [cached, setCached] = useState(true);
  const [result, setResult] = useState("");
  function simulate() {
    if (strategy === "first" && cached) setResult("Відповідь із кешу. Мережевий запит не потрібен.");
    else if (strategy === "stale" && cached) setResult(online ? "Стара відповідь із кешу зараз, нова з мережі для наступного запиту." : "Відповідь із кешу. Оновлення чекає мережі.");
    else if (online) setResult("Відповідь із мережі. Дозволений публічний ресурс можна зберегти в кеші.");
    else if (cached) setResult("Мережа недоступна. Повернено наявну відповідь із кешу.");
    else setResult("Мережа й кеш недоступні. Показано офлайн-пояснення.");
  }
  return <section className="notice form-stack"><h2>Тренажер кешування</h2><Select label="Стратегія" value={strategy} set={setStrategy} options={[["first","Cache First"],["network","Network First"],["stale","Stale While Revalidate"]]}/>
    <div className="actions"><label className="check"><input type="checkbox" checked={online} onChange={event => setOnline(event.target.checked)}/>Online</label>
    <label className="check"><input type="checkbox" checked={cached} onChange={event => setCached(event.target.checked)}/>Є копія в кеші</label></div>
    <div><button className="button quiet" onClick={simulate}>Симулювати запит</button></div>
    <p role="status">{result}</p>
  </section>;
}
