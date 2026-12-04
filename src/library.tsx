import { useState } from "react";
import { Star, Search, CircleHelp, BookOpen, ClipboardCheck, ExternalLink, ShieldCheck } from "lucide-react";
import { faq, glossary, prompts, issues } from "./content";
import { sources } from "./content/sources";
import { CopyButton, DownloadButton, download, useStored } from "./shared";

export const normalize = (text: string) => text.toLocaleLowerCase("uk-UA").replace(/[’ʼ‘]/g, "'");
const promptGroups = ["Усі", ...new Set(prompts.map(prompt => prompt.category))];

export function PromptLibrary({ id }: { id?: string }) {
  const [group, setGroup] = useState("Усі");
  const [query, setQuery] = useState("");
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [favorites, setFavorites] = useStored<number[]>("favorites", []);
  const direct = prompts.find(prompt => String(prompt.id) === id);
  const results = direct ? [direct] : prompts.filter(prompt =>
    (group === "Усі" || prompt.category === group) && (!onlyFavs || favorites.includes(prompt.id)) &&
    normalize(prompt.title + " " + prompt.body).includes(normalize(query.trim()))
  );
  function exportMarkdown() {
    download("windows-ai-lab-prompts.md", "# Бібліотека промптів Windows AI Lab\n\n" +
      prompts.map(prompt => `## ${prompt.title}\n\n**${prompt.category}**\n\n${prompt.body}\n`).join("\n"), "text/markdown;charset=utf-8");
  }
  return <section className="inner-page"><p className="eyebrow">Практика</p><h1>Бібліотека промптів</h1>
    <p className="lede">Від першого завдання для агента до виправлення сертифікації. Підстав дані свого проєкту й перевір результат.</p>
    <div className="actions">{direct && <a className="button quiet" href="#prompts">Усі промпти</a>}
      <DownloadButton action={exportMarkdown}>Завантажити бібліотеку Markdown</DownloadButton>
    </div>
    {!direct && <><div className="filter-row">
      <label className="inline-search"><Search size={18}/><input type="search" placeholder="Знайти промпт" aria-label="Знайти промпт" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <button className="button quiet" aria-pressed={onlyFavs} onClick={() => setOnlyFavs(!onlyFavs)}><Star size={17}/>Обране</button>
    </div><div className="chips">{promptGroups.map(item => <button key={item} className="chip" aria-pressed={item === group} onClick={() => setGroup(item)}>{item}</button>)}</div></>}
    <p className="muted" role="status">{results.length ? `Промптів: ${results.length}` : "Немає промптів за цими умовами."}</p>
    <div className="prompt-grid">{results.map(prompt => <article className="prompt-card" key={prompt.id}>
      <div className="prompt-top"><div><small>{prompt.category}</small><h2><a href={`#prompts/${prompt.id}`}>{prompt.title}</a></h2></div>
        <button className="icon-button" aria-pressed={favorites.includes(prompt.id)} aria-label={`Обране · ${prompt.title}`} onClick={() => setFavorites(previous => previous.includes(prompt.id) ? previous.filter(item => item !== prompt.id) : [...previous, prompt.id])}>
          <Star size={20} fill={favorites.includes(prompt.id) ? "currentColor" : "none"}/>
        </button></div>
      <pre>{prompt.body}</pre><CopyButton value={prompt.body}/>
    </article>)}</div>
  </section>;
}

export function IssueLibrary({ index }: { index?: number }) {
  const [filter, setFilter] = useState("");
  const matches = issues.map((issue, id) => ({ ...issue, id })).filter(issue =>
    normalize([issue.title, issue.symptom, issue.cause].join(" ")).includes(normalize(filter.trim())));
  return <section className="issue-list"><h2>База проблем сертифікації</h2>
    <label className="inline-search"><Search size={18}/><input type="search" placeholder="Знайти симптом" aria-label="Знайти симптом" value={filter} onChange={event => setFilter(event.target.value)}/></label>
    <p role="status">{matches.length ? `Проблем: ${matches.length}` : "Симптомів не знайдено."}</p>
    {matches.map(issue => <details className="accordion" key={issue.id} id={`issue-${issue.id + 1}`} open={index === issue.id + 1 ? true : undefined}>
      <summary>{issue.title}</summary>
      <dl><dt>Симптом</dt><dd>{issue.symptom}</dd><dt>Імовірна причина</dt><dd>{issue.cause}</dd><dt>Перевірка</dt><dd>{issue.check}</dd><dt>Виправлення</dt><dd>{issue.fix}</dd></dl>
      <pre>{issue.prompt}</pre><CopyButton value={issue.prompt}/>
    </details>)}
  </section>;
}

export const quiz = [
  ["Яка адреса годиться для пакування?", "Стабільна публічна Production URL", "Тимчасовий Preview під входом", "PWABuilder і користувачі мають відкрити стабільний домен."],
  ["Що забезпечує офлайн-запуск?", "Налаштований кеш і локальне збереження", "Сам факт встановлення", "Потрібні і ресурси застосунку, і доступ до локальних даних."],
  ["Де зберігати секрет AI API?", "У серверному середовищі", "У JS, що потрапляє до PWA", "Все в браузерному пакеті може прочитати користувач."],
  ["Як надіслати PWA друзям без Store?", "HTTPS-посилання з інструкцією", "Будь-який файл із пакета Store", "Звичайне посилання відкривають у підтримуваному браузері."],
  ["Який акаунт дає право видавця?", "Microsoft Store Developer Account", "Достатньо входу в Edge", "Права видавця та профіль налаштовують у програмі Store."],
  ["Звідки беруться Package ID та Publisher ID?", "З Product Identity свого продукту", "З навчальної симуляції", "Валідація зіставляє реальний пакет із записом продукту."],
  ["Коли декларувати живу генерацію?", "Коли модель генерує контент у застосунку за вводом користувача", "Щоразу, коли агент писав код", "Вирішальною є поведінка під час використання."],
  ["Що зробити після відмови?", "Відтворити симптом зі звіту та перевірити виправлення", "Замінити опис і подати без перевірки", "Звіт дає кроки для діагностики первинної причини."],
  ["Чи кожен вебреліз вимагає нового Windows-пакета?", "Ні, спочатку оцінюють зміни пакета, метаданих і політик", "Так, будь-який CSS потребує нового пакета", "Production URL може доставити вебзміни без пакування."],
];

export const terms = `Чернетка Terms of Use
Продукт і видавець: [застосунок, видавець і контакт].
Використання: [функції, обмеження, підтримувані платформи].
Дані й акаунти: [умови акаунта та посилання на Privacy Policy].
Оплата: [ціна, підписка, скасування або підтвердження відсутності оплати].
Контент: [права на користувацький і AI-контент, правила скарг].
Підтримка й зміни: [контакт, порядок оновлення умов, дата].
Перевір ці відомості за фактичним кодом і застосовними правилами.`;

function FinalQuiz() {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const correct = Object.values(answers).filter(value => value === "right").length;
  return <div className="form-stack">
    {quiz.map(([question, good, bad, why], index) => {
      const options = index % 2 ? [["wrong",bad],["right",good]] : [["right",good],["wrong",bad]];
      return <fieldset key={question} className="quiz-item"><legend>{index + 1}. {question}</legend>
        {options.map(([value,label]) => <label className="check" key={value}><input type="radio" name={`question-${index}`} checked={answers[index] === value} onChange={() => setAnswers(previous => ({ ...previous, [index]: value }))}/>{label}</label>)}
        {answers[index] && <p role="status"><strong>{answers[index] === "right" ? "Правильно." : "Переглянь відповідь."}</strong> {why}</p>}
      </fieldset>;
    })}
    <p role="status">Правильних відповідей: {correct} / {quiz.length}</p>
    <button className="button quiet" onClick={() => setAnswers({})}>Почати тест знову</button>
  </div>;
}

export const references = [
  { id: "glossary", title: "Глосарій", icon: BookOpen },
  { id: "faq", title: "Часті запитання", icon: CircleHelp },
  { id: "checklists", title: "Чеклісти й витрати", icon: ClipboardCheck },
  { id: "templates", title: "Шаблони документів", icon: ShieldCheck },
  { id: "sources", title: "Офіційні джерела", icon: ExternalLink },
  { id: "quiz", title: "Фінальний тест", icon: CircleHelp },
];

export function ReferencePage({ id }: { id?: string }) {
  const page = references.find(item => item.id === id);
  return <section className="inner-page">
    {page && <a className="back-link" href="#reference">← Усі матеріали</a>}
    <h1>{page?.title ?? "Довідкові матеріали"}</h1>
    {!page && <div className="tool-grid">{references.map(item => <a href={`#reference/${item.id}`} className="tool-card" key={item.id}><item.icon size={24}/><strong>{item.title}</strong></a>)}</div>}
    {id === "glossary" && <dl className="glossary">{glossary.map(([word, meaning]) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl>}
    {id === "faq" && faq.map(([question, answer], index) => <details className="accordion" id={`faq-${index + 1}`} key={question}><summary>{question}</summary><p>{answer}</p></details>)}
    {id === "checklists" && <><p><a className="button primary" href="#tools/readiness">Відкрити інтерактивні чеклісти</a></p><div className="prose">
      <h2>Витрати і способи поширення</h2><table><thead><tr><th>Стаття</th><th>Де й коли виникає</th></tr></thead><tbody>
        <tr><td>Поширення HTTPS</td><td>Немає внеску в Store. Потрібна стабільна публічна URL, інструкція Edge/Chrome та перевірка офлайн.</td></tr>
        <tr><td>Акаунт Store</td><td>Новий onboarding без внеску за документацією Microsoft, звір країну й потік.</td></tr>
        <tr><td>Домен</td><td>Домен від хостингу може бути безкоштовним. Власний домен має ціну реєстрації та поновлення.</td></tr>
        <tr><td>Хостинг</td><td>Особистий некомерційний Vercel Hobby у межах квот. Для комерції перевір сумісний тариф та витрати.</td></tr>
        <tr><td>AI API</td><td>Опційно, тариф залежить від моделі, кількості запитів й обсягу.</td></tr>
        <tr><td>База даних</td><td>Локальні справи без зовнішньої БД. Синхронізація може мати окремий тариф і квоти.</td></tr>
        <tr><td>Незалежний MSIX</td><td>Довірений підпис, сертифікат або платний сервіс залежать від каналу. Для Store після сертифікації діє потік підпису Microsoft.</td></tr>
      </tbody></table><p>Тарифи й умови перевірено 04.12.2026. <a href={sources.account[1]}>Microsoft</a> · <a href={sources.pricing[1]}>Vercel</a>.</p>
    </div></>}
    {id === "templates" && <div className="form-stack">
      <a href="#tools/privacy" className="button quiet">Конструктор Privacy Policy</a>
      <a href="#tools/notes" className="button quiet">Генератор Notes for certification</a>
      <article className="prompt-card"><h2>Умови користування</h2><pre>{terms}</pre><CopyButton value={terms}/></article>
    </div>}
    {id === "sources" && <><p className="lede">Офіційні матеріали для самостійної перевірки. Змінні правила звірено 04.12.2026.</p>
      <ul className="source-grid">{Object.values(sources).map(([title, url]) => <li key={url}><a href={url}>{title}<ExternalLink size={14}/></a></li>)}</ul></>}
    {id === "quiz" && <FinalQuiz />}
  </section>;
}
