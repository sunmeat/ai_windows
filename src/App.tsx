import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CodeXml, Compass, Database, Download, Globe2, House, Layers3, Menu, Monitor, Moon, Search, Smartphone, Store, Sun, Terminal, Wrench, X } from "lucide-react";
import { marked } from "marked";
import { faq, glossary, groups, issues, lessons, prompts } from "./content";
import { sources } from "./content/sources";
import { CacheDemo, ToolsPage, tools } from "./tools";
import { IssueLibrary, normalize, PromptLibrary, ReferencePage, quiz, references, terms } from "./library";
import { Flow, useStored } from "./shared";

const base = import.meta.env.BASE_URL;
const navigation = [
  { href: "home", label: "Огляд", icon: House }, { href: "course", label: "Навчання", icon: BookOpen },
  { href: "tools", label: "Інструменти", icon: Wrench }, { href: "prompts", label: "Промпти", icon: Terminal },
  { href: "reference", label: "Довідка", icon: CircleHelp },
];

const getHash = () => location.hash.slice(1) || "home";
const lessonLabel = (id: number) => String(id).padStart(2, "0");

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

function InstallControl() {
  const [prompt, setPrompt] = useState<InstallEvent>();
  const [guide, setGuide] = useState(false);
  const [installed, setInstalled] = useState(() => matchMedia("(display-mode: standalone)").matches);
  useEffect(() => {
    function ready(event: Event) { event.preventDefault(); setPrompt(event as InstallEvent); }
    function finish() { setInstalled(true); setGuide(false); }
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", finish);
    return () => { window.removeEventListener("beforeinstallprompt", ready); window.removeEventListener("appinstalled", finish); };
  }, []);
  if (installed) return null;
  return <div className="install-control">
    <button className="button quiet small" aria-expanded={guide} onClick={async () => {
      if (prompt) {
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        setPrompt(undefined);
        if (outcome === "accepted") setInstalled(true);
      } else setGuide(!guide);
    }} aria-label="Встановити курс"><Download size={17}/><span>Встановити</span></button>
    {guide && <div className="install-popover"><strong>Встановлення у браузері</strong><p>У меню Edge відкрий More tools → Apps → Install this site as an app. У Chrome скористайся пунктом Install page as app, якщо він доступний.</p><a href="#lesson/9" onClick={() => setGuide(false)}>Інструкція для Edge</a></div>}
  </div>;
}

function Sidebar({ route, done, mobile, close }: { route: string; done: number[]; mobile: boolean; close: () => void }) {
  const selectedId = route.startsWith("lesson/") ? Number(route.split("/")[1]) : 0;
  const percent = Math.round(done.length / lessons.length * 100);
  const [openGroups, setOpenGroups] = useState<string[]>(() => groups.filter((group, index) => selectedId ? selectedId >= group.range[0] && selectedId <= group.range[1] : index === 0).map(group => group.short));
  const activeGroup = lessons[selectedId - 1]?.group.short;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (activeGroup) setOpenGroups(previous => previous.includes(activeGroup) ? previous : [...previous, activeGroup]);
  }, [activeGroup]);
  useEffect(() => {
    const root = panel.current;
    const current = root?.querySelector("[aria-current=page]");
    if (!root?.clientHeight || !current) return;
    const bounds = root.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < bounds.top) root.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) root.scrollTop += item.bottom - bounds.bottom;
  }, [route, openGroups, mobile]);
  return <aside ref={panel} className={`sidebar ${mobile ? "open" : ""}`} id="sidebar">
    <nav aria-label="Меню курсу">
      <div className="nav-label">Навігація</div>
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = route === href || (href !== "course" && route.startsWith(href + "/"));
        return <a key={href} href={`#${href}`} className="nav-item" aria-current={active ? "page" : undefined} onClick={close}><Icon size={17}/>{label}</a>;
      })}
      <div className="nav-label course-nav-label">Розділи курсу</div>
      {groups.map(group => {
        const items = lessons.filter(lesson => lesson.group === group);
        const tally = items.filter(lesson => done.includes(lesson.id)).length;
        const expanded = openGroups.includes(group.short);
        return <div key={group.short} className="nav-group">
          <button className="nav-item group-button" aria-expanded={expanded} onClick={() => setOpenGroups(previous => expanded ? previous.filter(item => item !== group.short) : [...previous, group.short])}>
            <ChevronRight size={15}/><span>{group.name}</span><small>{tally}/{items.length}</small>
          </button>
          {expanded && <div className="subnav">{items.map(lesson => <a className="nav-item" key={lesson.id} href={`#lesson/${lesson.id}`} onClick={close}
            aria-current={selectedId === lesson.id ? "page" : undefined}><span className="nav-number">{lessonLabel(lesson.id)}</span>{lesson.title}{done.includes(lesson.id) && <Check size={14} aria-label="Пройдено"/>}</a>)}</div>}
        </div>;
      })}
    </nav>
    <div className="nav-progress"><div><span>Твій прогрес</span><strong>{percent}%</strong></div><progress value={done.length} max={lessons.length} aria-label="Прогрес курсу"/><small>{done.length} із {lessons.length} розділів</small></div>
    <nav className="lab-switch" aria-label="Інші лабораторії">
      <div className="nav-label">Лабораторії</div>
      <a className="sibling-link" href="https://sunmeat.github.io/ai_android/"><span className="lab-symbol android"><Smartphone size={17}/></span><span><strong>Android AI Lab</strong><small>APK · Google Play</small></span><ArrowUpRight size={15} aria-hidden="true"/></a>
      <a className="sibling-link" href="https://sunmeat.github.io/ai_android/firebase/"><span className="lab-symbol firebase"><Database size={17}/></span><span><strong>Firebase AI Lab</strong><small>Vercel · хмарна база</small></span><ArrowUpRight size={15} aria-hidden="true"/></a>
    </nav>
  </aside>;
}

function PathCard({ type }: { type: "direct" | "store" }) {
  const store = type === "store";
  const Icon = store ? Store : Globe2;
  return <article className={`path-card ${type}`}>
    <div className="path-head"><span className="path-icon"><Icon size={22}/></span><span className="path-label">{store ? "Маршрут B" : "Маршрут A"}</span></div>
    <h3>{store ? "Публікація в Microsoft Store" : "Самостійне поширення"}</h3>
    <p>{store ? "Підготуй пакет у PWABuilder, заповни Partner Center і пройди сертифікацію." : "Встанови PWA через Edge або Chrome й поділися HTTPS-посиланням."}</p>
    <a href={store ? "#lesson/14" : "#lesson/11"}>{store ? "До публікації" : "До поширення"} <ArrowRight size={17}/></a>
  </article>;
}

function Course({ done, home = false }: { done: number[]; home?: boolean }) {
  return <section className={home ? "home-curriculum" : "inner-page"}>
    <div className="section-head"><div><p className="eyebrow">Програма</p>{home ? <h2>Навчальні розділи</h2> : <h1>Навчальні розділи</h1>}</div>
      {home && <a className="text-link" href="#course">Усі 24 розділи <ArrowRight size={16}/></a>}
    </div>
    <div className="curriculum-grid">{groups.map((group, index) => {
      const items = lessons.filter(lesson => lesson.group === group);
      const tally = items.filter(lesson => done.includes(lesson.id)).length;
      const Icon = [CodeXml, Monitor, Compass, Store][index];
      return <section key={group.short} className="curriculum-card">
        <div className="curriculum-icon"><Icon size={20}/></div><h3>{group.name}</h3><p>{group.description}</p>
        <progress aria-label={`Прогрес: ${group.name}`} value={tally} max={items.length}/>
        <small>{tally} із {items.length} завершено</small>
        {!home ? <div className="curriculum-lessons">{items.map(lesson => <a key={lesson.id} href={`#lesson/${lesson.id}`}><span>{lessonLabel(lesson.id)} · {lesson.title}</span>{done.includes(lesson.id) ? <Check size={16}/> : <ChevronRight size={16}/>}</a>)}</div>
          : <a className="text-link" href={`#lesson/${group.range[0]}`}>Відкрити <ArrowRight size={15}/></a>}
      </section>;
    })}</div>
  </section>;
}

function Home({ done, last }: { done: number[]; last: number }) {
  return <>
    <section className="hero"><div className="hero-copy">
      <p className="eyebrow"><span className="sparkle-dot"/> Практичний курс для початківців</p>
      <h1>Від вебсайту до <span>Microsoft Store</span></h1>
      <p>Від першого промпту до власного застосунку для Windows. Створи його з вебпроєкту, встанови й обери спосіб публікації.</p>
      <div className="actions"><a className="button primary" href={`#lesson/${last || 1}`}>{last ? "Продовжити навчання" : "Почати навчання"} <ArrowRight size={18}/></a>
        <a className="button secondary" href="#lesson/14">Перейти до публікації</a></div>
      <div className="hero-benefits"><span><Check size={15}/>Без нативного коду</span><span><Check size={15}/>Без обов’язкової Visual Studio</span><span><Check size={15}/>Безкоштовний старт за умовами сервісів</span></div>
    </div><img className="hero-illustration" src={base + "hero.svg"} width="540" height="410" alt="Схема шляху від вебзастосунку Vercel через PWA до вікна Windows і Microsoft Store"/></section>
    <div className="feature-strip"><span><BookOpen size={18}/><strong>24</strong> розділи</span><span><Wrench size={18}/><strong>10</strong> інструментів</span><span><Terminal size={18}/><strong>{prompts.length}</strong> промпти</span></div>
    <section className="routes-section"><div className="section-head"><div><p className="eyebrow">Встановлення та поширення</p><h2>Обери свій маршрут</h2></div>
      <a className="text-link" href="#tools/route"><Compass size={17}/> Помічник маршруту <ArrowRight size={16}/></a></div>
      <div className="path-grid"><PathCard type="direct"/><PathCard type="store"/></div>
    </section>
    <Course done={done} home />
  </>;
}

function LessonPage({ id, done, onMark }: { id: number; done: number[]; onMark: (id: number) => void }) {
  const lesson = lessons[id - 1];
  const lessonHtml = useMemo(() => {
    if (!lesson) return "";
    const raw = marked.parse(lesson.body, { async: false });
    let heading = 0;
    return raw.replace(/<h([23])>/g, (_, level: string) => `<h${level} id="section-${++heading}">`)
      .replace(/<table>/g, '<div class="table-scroll" role="region" aria-label="Таблиця уроку" tabindex="0"><table>')
      .replace(/<\/table>/g, "</table></div>");
  }, [lesson]);
  if (!lesson) return <div className="inner-page"><h1>Розділ не знайдено</h1><a href="#course">До програми</a></div>;
  const headingNames = [...lesson.body.matchAll(/^#{2,3} (.+)$/gm)].map(match => match[1]);
  const chapterPrompts: Partial<Record<number, number>> = { 3: 1, 5: 11, 6: 15, 8: 24, 13: 21, 16: 31, 17: 34, 20: 26, 21: 32, 22: 33, 23: 39, 24: 40 };
  const prompt = chapterPrompts[id];
  const readingDone = done.includes(id);
  const issueIndex = Number(getHash().split("/")[2]?.replace("issue-", ""));
  return <article className="lesson-page">
    <a className="back-link" href="#course">← Програма курсу</a>
    <div className="lesson-heading"><p className="eyebrow">Розділ {lessonLabel(id)} · {lesson.group.name}</p><h1>{lesson.title}</h1><p className="lede">{lesson.description}</p></div>
    <nav className="lesson-toc" aria-label="Зміст розділу"><strong>У цьому розділі</strong>
      {headingNames.map((name, index) => <a key={name} href={`#lesson/${id}/section-${index + 1}`}>{name}</a>)}
      <a href={`#lesson/${id}/flow`}>Інтерактивна схема</a>
      {id === 23 && <a href="#lesson/23/issue-1">База проблем сертифікації</a>}
      {lesson.sources.length > 0 && <a href={`#lesson/${id}/sources`}>Джерела</a>}
    </nav>
    <div className="prose" dangerouslySetInnerHTML={{ __html: lessonHtml }}/>
    <div id="flow"><Flow key={id} items={lesson.flow}/></div>
    {id === 6 && <CacheDemo/>}{id === 23 && <IssueLibrary index={issueIndex}/>}
    {prompt && <a href={`#prompts/${prompt}`} className="lesson-prompt-link"><Terminal size={20}/><span><strong>Практичний промпт</strong><small>{prompts[prompt - 1].title}</small></span><ArrowRight size={18}/></a>}
    {lesson.sources.length > 0 && <section id="sources" className="lesson-sources"><h2>Офіційні джерела</h2><p>Перевірено 04.12.2026</p><ul>{lesson.sources.map(([title, url]) => <li key={url}><a href={url}>{title} <ArrowUpRight size={14}/></a></li>)}</ul></section>}
    <div className="lesson-end"><button className={`button ${readingDone ? "quiet" : "primary"}`} aria-pressed={readingDone} onClick={() => onMark(id)}><Check size={18}/>{readingDone ? "Розділ пройдено" : "Позначити пройденим"}</button>
      <div className="actions">{id > 1 && <a className="button quiet" href={`#lesson/${id - 1}`}><ChevronLeft size={17}/>Попередній</a>}
        <a className="button quiet" href={id < lessons.length ? `#lesson/${id + 1}` : "#reference/quiz"}>{id < lessons.length ? "Наступний" : "Фінальний тест"}<ChevronRight size={17}/></a></div>
    </div>
  </article>;
}

const searchIndex = [
  ...lessons.map(lesson => ({ title: lesson.title, type: `Розділ ${lessonLabel(lesson.id)}`, body: lesson.description + " " + lesson.body + " " + lesson.flow.flat().join(" "), link: `#lesson/${lesson.id}` })),
  ...tools.map(tool => ({ title: tool.title, type: "Інструмент", body: tool.description, link: `#tools/${tool.id}` })),
  ...prompts.map(prompt => ({ title: prompt.title, type: "Промпт", body: prompt.body, link: `#prompts/${prompt.id}` })),
  ...issues.map((issue, index) => ({ title: issue.title, type: "Сертифікація", body: `${issue.symptom} ${issue.cause} ${issue.check} ${issue.fix}`, link: `#lesson/23/issue-${index + 1}` })),
  ...glossary.map(([title, body]) => ({ title, type: "Глосарій", body, link: "#reference/glossary" })),
  ...faq.map(([title, body], index) => ({ title, type: "FAQ", body, link: `#reference/faq/faq-${index + 1}` })),
  ...quiz.map(([title, ...answers]) => ({ title, type: "Фінальний тест", body: answers.join(" "), link: "#reference/quiz" })),
  { title: "Умови користування", type: "Шаблон", body: terms, link: "#reference/templates" },
  ...references.map(item => ({ title: item.title, type: "Довідка", body: item.id === "checklists" ? "Витрати домен хостинг тариф Vercel Hobby монетизація AI API база даних підпис Microsoft акаунт" : item.title, link: `#reference/${item.id}` })),
  ...Object.values(sources).map(([title, body]) => ({ title, type: "Джерело", body, link: body })),
];

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const pattern = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’ʼ‘]")).join("|");
  const parts = pattern ? text.split(new RegExp(`(${pattern})`, "giu")) : [text];
  return <>{parts.map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part)}</>;
}

function SearchPage({ query, select }: { query: string; select: () => void }) {
  const terms = normalize(query.trim()).split(/\s+/);
  const results = searchIndex.map(item => {
    const body = item.body.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#`*|]/g, "").replace(/\s+/g, " ");
    return { ...item, body };
  }).filter(item => terms.every(term => normalize(`${item.title} ${item.body}`).includes(term)));
  return <section className="inner-page" id="search-results"><h1>Результати пошуку</h1>
    <p role="status">{results.length ? `Знайдено: ${results.length}` : "Збігів немає. Спробуй інший термін."}</p>
    <div className="search-results">{results.map((item, index) => {
      const position = terms.map(term => normalize(item.body).indexOf(term)).filter(found => found >= 0).sort((a,b) => a-b)[0] ?? 0;
      const start = Math.max(position - 55, 0);
      const end = start + 180;
      return <a href={item.link} key={item.link + index} onClick={select}>
        <small>{item.type}</small><strong><Highlight text={item.title} terms={terms}/></strong>
        <p><Highlight text={(start ? "…" : "") + item.body.slice(start,end) + (end < item.body.length ? "…" : "")} terms={terms}/></p>
      </a>;
    })}</div>
  </section>;
}

export default function App() {
  const [route, setRoute] = useState(getHash);
  const [lessonDone, setLessonDone] = useStored<number[]>("progress", []);
  const [last, setLast] = useStored<number>("last-lesson", 0);
  const [theme, setTheme] = useStored<string>("theme", "system");
  const [search, setSearch] = useState("");
  const [mobile, setMobile] = useState(false);
  const [type, id, anchor] = route.split("/");
  const activeLesson = type === "lesson" && lessons[Number(id) - 1];
  const path = activeLesson ? activeLesson.title : navigation.find(item => item.href === type)?.label ?? "Windows AI Lab";
  const logo = base + "logo.svg";

  useEffect(() => {
    const update = () => { setRoute(getHash()); setSearch(""); setMobile(false); };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? media.matches ? "dark" : "light" : theme; };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  useEffect(() => {
    if (activeLesson) setLast(activeLesson.id);
    document.title = type === "home" ? "Windows AI Lab — від вебсайту до Microsoft Store" : `${path} · Windows AI Lab`;
    if (anchor) {
      const target = document.getElementById(anchor);
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView({ block: "start" });
    } else window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (mobile) { setMobile(false); document.getElementById("mobile-menu")?.focus(); }
        else if (search) setSearch("");
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); document.getElementById("global-search")?.focus();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [mobile, search]);
  useEffect(() => {
    if (!mobile) return;
    const first = document.querySelector<HTMLElement>("#sidebar [aria-current=page], #sidebar .nav-item");
    first?.focus({ preventScroll: true });
  }, [mobile]);
  function markDone(lesson: number) {
    setLessonDone(previous => previous.includes(lesson) ? previous.filter(item => item !== lesson) : [...previous, lesson]);
  }
  let content;
  if (search.trim()) content = <SearchPage query={search} select={() => setSearch("")}/>;
  else switch (type) {
    case "home": content = <Home done={lessonDone} last={last}/>; break;
    case "course": content = <Course done={lessonDone}/>; break;
    case "lesson": content = <LessonPage key={id} id={Number(id)} done={lessonDone} onMark={markDone}/>; break;
    case "tools": content = <ToolsPage key={id || "tools"} id={id}/>; break;
    case "prompts": content = <PromptLibrary key={id || "prompts"} id={id}/>; break;
    case "reference": content = <ReferencePage key={id || "reference"} id={id}/>; break;
    default: content = <div className="inner-page"><h1>Сторінку не знайдено</h1><a href="#home">Повернутися до огляду</a></div>;
  }
  return <>
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>До основного вмісту</a>
    <header className="topbar">
      <div className="top-left"><button id="mobile-menu" className="icon-button mobile-button" aria-label={mobile ? "Закрити меню" : "Відкрити меню"} aria-expanded={mobile} aria-controls="sidebar" onClick={() => setMobile(!mobile)}>{mobile ? <X size={21}/> : <Menu size={21}/>}</button>
        <a className="brand" href="#home" onClick={() => { setSearch(""); setMobile(false); }}><img src={logo} width="34" height="34" alt=""/><strong>Windows AI Lab</strong></a>
      </div>
      <form className="global-search" role="search" onSubmit={event => { event.preventDefault(); document.querySelector<HTMLAnchorElement>(".search-results a")?.focus(); }}>
        <Search size={18} aria-hidden="true"/>
        <input id="global-search" type="search" aria-label="Пошук за курсом" placeholder="Пошук за курсом" value={search} onChange={event => {
          if (!search.trim() && event.target.value.trim()) window.scrollTo(0, 0);
          setSearch(event.target.value); setMobile(false);
        }}/><kbd>Ctrl K</kbd>
      </form>
      <div className="top-actions"><label className="theme-control" title="Тема">
        {theme === "dark" ? <Moon size={17}/> : <Sun size={17}/>}
        <select aria-label="Тема" value={theme} onChange={event => setTheme(event.target.value)}>
          <option value="system">Системна</option><option value="light">Світла</option><option value="dark">Темна</option>
        </select><ChevronDown size={13}/>
      </label><InstallControl/></div>
    </header>
    <div className="layout"><Sidebar route={search.trim() ? "search" : route} done={lessonDone} mobile={mobile} close={() => {
        if (mobile) document.getElementById("main-content")?.focus({ preventScroll: true });
        setMobile(false);
        setSearch("");
      }}/>
      {mobile && <button className="mobile-scrim" aria-label="Закрити навігацію" tabIndex={-1} onClick={() => setMobile(false)}/>}
      <main id="main-content" tabIndex={-1}>
        {!search.trim() && <div className="breadcrumb"><a href="#home">Windows AI Lab</a><ChevronRight size={14}/><span>{path}</span></div>}
        {content}
        <footer><span>Windows AI Lab · незалежний навчальний проєкт</span><a href="https://github.com/sunmeat/ai_windows">Репозиторій <ArrowUpRight size={14}/></a></footer>
      </main>
    </div>
  </>;
}
